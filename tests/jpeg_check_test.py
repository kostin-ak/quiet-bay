"""Publication checks at JPEG marker boundaries, without external image libraries."""
import base64
import io
import unittest
import zipfile

from tools import check_public


def segment(code, payload):
    return bytes([255, code]) + (len(payload) + 2).to_bytes(2, 'big') + payload


SOI, EOI = b'\xff\xd8', b'\xff\xd9'
FRAME = segment(0xC2, bytes([8, 0, 1, 0, 1, 1, 1, 0x11, 0]))
SOS = segment(0xDA, bytes([1, 1, 0, 0, 0, 0]))
EMAIL = b'example' + b'@' + b'domain.test'
# A marker-level fixture. The same bytes must be detected in metadata but not
# among pixels, even after a stuffed byte or a restart marker.
SCAN = SOS + b'\x11\xff\x00' + EMAIL + b'\xff\xd1' + EMAIL
IMAGE = SOI + FRAME + SCAN + EOI


class PublicJPEG(unittest.TestCase):
    def test_entropy_is_skipped_only_in_a_jpeg_scan(self):
        check_public.verify('sample.JPEG', IMAGE)
        check_public.verify('progressive.jpg', SOI + FRAME + SCAN + b'\xff' + segment(0xFE, b'OK') + SCAN + EOI)
        with self.assertRaisesRegex(ValueError, 'Possible private data'):
            check_public.verify('copy.bin', IMAGE)

    def test_all_metadata_and_comments_including_between_and_after_scans(self):
        for marker in (*range(0xE0, 0xF0), 0xFE):
            payload = segment(marker, b'Exif\0\0' + EMAIL)
            for prefix, suffix in [(SOI, FRAME + SCAN), (SOI + FRAME + SCAN, SCAN), (SOI + FRAME + SCAN, b'')]:
                with self.subTest(marker=marker, offset=len(prefix)), self.assertRaisesRegex(ValueError, 'Possible private data'):
                    check_public.verify('cover.jpg', prefix + payload + suffix + EOI)

    def test_bad_lengths_invalid_boundaries_and_tail_are_rejected(self):
        for raw in [IMAGE[:-1], IMAGE + b'X', IMAGE + EOI, SOI + EOI, SOI + SCAN + EOI,
                    SOI + FRAME + SOS + EOI, SOI + FRAME + b'gap' + SCAN + EOI,
                    SOI + segment(0xC0, b'x') + SCAN + EOI, SOI + FRAME + segment(0xDA, b'x') + b'x' + EOI,
                    IMAGE[:-2] + b'\xff\xfe\x00', IMAGE[:-2] + b'\xff\xfe\x00\x01' + EOI,
                    IMAGE[:-2] + b'\xff\xe1\xff\xff' + EOI]:
            with self.subTest(size=len(raw)), self.assertRaisesRegex(ValueError, 'Invalid JPEG'):
                check_public.verify('cover.jpg', raw)

    def test_embedded_images_are_checked_in_archives_and_block_bundles(self):
        def verify_asset(raw):
            check_public.public_block('bundle', {'assets': {'cover.jpg': 'data:image/jpeg;base64,'
                                                            + base64.b64encode(raw).decode()}})

        def verify_zip(raw):
            stream = io.BytesIO()
            with zipfile.ZipFile(stream, 'w') as archive:
                archive.writestr('assets/cover.jpg', raw)
            check_public.public_archive('archive', stream.getvalue())

        for verify in (verify_asset, verify_zip):
            verify(IMAGE)
            with self.assertRaisesRegex(ValueError, 'Possible private data'):
                verify(IMAGE[:-2] + segment(0xFE, EMAIL) + EOI)

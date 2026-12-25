"""Archive boundary tests for generated and user-authored imprint presets."""

from copy import deepcopy
import unittest

from studio import blockpack, imprints


def manifest():
    return dict(version=1, id='tracks', title='Следы', group='ground', renderer='tracks', bounds=[0, 0, 1920, 1080])


class ImprintsArchive(unittest.TestCase):
    def test_generated_presets_round_trip_without_changing_script_order(self):
        value = manifest()
        value['script'] = {'sizeHint': 'footSize * 2'}
        value['defaults'] = {'footSize': 1.2}
        imprints.configure(value)
        self.assertEqual(value['defaults']['footSize'], 1.2)
        self.assertIn('trackArea', {control['key'] for control in value['controls']})
        self.assertEqual(value['imprints']['ski']['parts'][0]['width'], '$skiWidth')
        restored = blockpack.unpack_block(blockpack.pack_block(value))
        self.assertEqual(list(restored['script']), ['sizeHint', 'snowToneDepth'])
        self.assertEqual(restored, value)
        self.assertEqual(imprints.configure(value), restored)

    def test_bad_geometry_is_rejected_at_archive_boundary(self):
        base = imprints.configure(manifest())
        for invalid in [
            {'foo': {'mode': 'stamp', 'surface': 'any', 'parts': [{'type': 'ellipse', 'color': '#fff', 'rx': '=x[0]'}]}},
            {'foo': {'mode': 'segment', 'surface': 'snow', 'parts': [{'type': 'stroke', 'color': 'url(https://example.test/a)'}]}},
            {'foo': {'mode': 'stamp', 'surface': 'any', 'parts': [{'type': 'stroke', 'color': '#fff', 'foo': 1}]}},
            {'foo': {'mode': 'stamp', 'surface': 'any', 'parts': [{'type': 'ellipse', 'color': '#fff'}] * 9}},
            {'foo': {'mode': 'stamp', 'surface': 'any', 'parts': [{'type': 'ellipse', 'color': '$__proto__'}]}},
        ]:
            with self.subTest(invalid=invalid):
                value = deepcopy(base)
                value['imprints'] = invalid
                with self.assertRaises(ValueError):
                    blockpack.pack_block(value)

    def test_named_scripted_segment_is_portable(self):
        value = manifest()
        value['imprints'] = {'wheel': {'mode': 'segment', 'surface': 'any', 'weather': 3, 'parts': [
            {'type': 'stroke', 'color': '#5e433766', 'width': '=clamp(length / 16, 1, 3)', 'offset': -2},
            {'type': 'stroke', 'color': '#5e433766', 'width': 2, 'offset': 2},
        ]}}
        self.assertEqual(blockpack.unpack_block(blockpack.pack_block(value)), value)


if __name__ == '__main__':
    unittest.main()

"""Reject local profiles and common private data before publishing Scene Harbor files."""
from pathlib import Path, PurePosixPath
import hashlib
import html
import io
import json
import re
import sys
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from studio import baypack, blockpack, collection

PRIVATE = re.compile(
    rb'(?i)(?:[a-z]:[\\/]+users[\\/]+(?!public[\\/])|[/]home/[^/\s]+/|'
    rb'github_pat_[a-z0-9_]{20,}|gh[pousr]_[a-z0-9]{25,}|'
    rb'-----BEGIN (?:OPENSSH |RSA |EC )?PRIVATE KEY-----|'
    rb'(?<![\w.+-])[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|'
    rb'(?:password|api[_-]?key|secret|token)["\x27]?\s*[:=]\s*["\x27][a-z0-9._-]{16,})'
)
BLOCKED = ('.local.js', '.local.json', '.lnk', '.mdmp', '.tmp', '.log', '.dmp', '.key', '.pem', '.pfx', '.pyc')
LIMITS = {'.baychar': baypack.MAX_PACK, '.bayblock': blockpack.MAX_BLOCK, '.bayscene': blockpack.MAX_SCENE,
          '.bayevent': blockpack.MAX_SCENE, '.baypack': collection.MAX_PACK}
MAX_BLOCK_BUNDLE = 8 * 1024 * 1024
BLOCK_BUNDLE_START = 'window.BayBlocks.load('
BLOCK_BUNDLE_END = re.compile(r',\s*"([a-f0-9]{16})"\);\s*')


def safe_path(name):
    public_text('a filename', name.encode('utf-8'))
    path = PurePosixPath(name.replace('\\', '/').lower())
    pairs = zip(path.parts, path.parts[1:])
    if (path.is_absolute() or '..' in path.parts or ':' in str(path) or str(path).endswith(BLOCKED)
            or any(part.startswith(('.env', 'lens.local.')) for part in path.parts)
            or ('blocks', 'local') in pairs):
        raise ValueError(f'Local file excluded from publication: {name}')
    return path


def public_text(name, data):
    if PRIVATE.search(data):
        raise ValueError(f'Possible private data in {name}. Inspect locally.')


def public_file(name, data):
    """Scan all JPEG segments except entropy-coded pixels, including between progressive scans."""
    if not name.lower().endswith(('.jpg', '.jpeg')):
        return public_text(name, data)
    invalid = f'Invalid JPEG structure: {name}'
    if not data.startswith(b'\xff\xd8'):
        raise ValueError(invalid)
    offset = 2
    frame = scanned = False
    while offset < len(data):
        while data[offset:offset+2] == b'\xff\xff':
            offset += 1
        marker = blockpack.JPEG_MARKER.match(data, offset)
        if not marker:
            raise ValueError(invalid)
        code, start = marker[1][0], marker.end()
        if code == 0xD9:
            if not scanned or start != len(data):
                raise ValueError(invalid)
            return
        if code in (0x01, 0xD8) or start + 2 > len(data):
            raise ValueError(invalid)
        length = int.from_bytes(data[start:start+2], 'big')
        offset = start + length
        if length < 2 or offset > len(data):
            raise ValueError(invalid)
        public_text(name, data[start+2:offset])
        if 0xC0 <= code <= 0xCF and code not in (0xC4, 0xC8, 0xCC):
            if length < 11 or length != 8 + 3 * data[start+7]:
                raise ValueError(invalid)
            frame = True
        if code == 0xDA:
            if not frame or not 8 <= length <= 14 or length != 6 + 2 * data[start+2]:
                raise ValueError(invalid)
            # Stuffed FF 00 bytes and restart markers belong to the compressed stream.
            following = blockpack.JPEG_MARKER.search(data, offset)
            if not following or following.start() == offset:
                raise ValueError(invalid)
            offset = following.start()
            scanned = True
    raise ValueError(invalid)


def public_archive(name, data):
    """Scan original members after format-specific validation of the whole dependency tree."""
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        public_text(name, archive.comment)
        if not data.startswith(b'PK\x03\x04') or not data[-22-len(archive.comment):].startswith(b'PK\x05\x06'):
            raise ValueError(f'Unexpected data outside ZIP: {name}')
        for entry in archive.infolist():
            path = safe_path(entry.orig_filename)
            if entry.orig_filename != entry.filename:
                raise ValueError(f'Unexpected ZIP member name in {name}')
            label = f'{name}:{path}'
            public_text(label, entry.comment)
            public_text(label, entry.extra)
            raw = archive.read(entry)
            if path.suffix in LIMITS:
                public_archive(label, raw)
                continue
            public_file(label, raw)
            if path.suffix == '.json' and b'\\' in raw:
                public_text(label, blockpack.json_bytes(blockpack.read_json(raw)))
            if path.suffix in {'.svg', '.html'} and b'&' in raw:
                public_text(label, html.unescape(raw.decode('utf-8-sig')).encode())


def public_block(name, block):
    public_text(name, blockpack.json_bytes({key: value for key, value in block.items() if key != 'assets'}))
    for path, source in block.get('assets', {}).items():
        prefix = blockpack.asset_prefix(path)
        data = blockpack.decode_base64(source[len(prefix):], blockpack.MAX_ASSET)
        public_file(f'{name}:{path}', data)


def public_block_bundle(name, data):
    if len(data) > MAX_BLOCK_BUNDLE:
        raise ValueError(f'Block bundle is too large: {name}')
    text = data.decode('ascii')
    if not text.startswith(BLOCK_BUNDLE_START):
        raise ValueError(f'Unexpected block bundle: {name}')
    payload = text[len(BLOCK_BUNDLE_START):]
    decoder = json.JSONDecoder(object_pairs_hook=blockpack.json_object, parse_constant=blockpack.invalid_constant,
                               parse_int=blockpack.json_integer)
    bundle, offset = decoder.raw_decode(payload)
    revision = BLOCK_BUNDLE_END.fullmatch(payload[offset:])
    if (not revision or hashlib.sha256(payload[:offset].encode('ascii')).hexdigest()[:16] != revision[1]
            or not isinstance(bundle, dict) or bundle.keys() != {'blocks', 'templates'}
            or not isinstance(bundle['blocks'], list) or not isinstance(bundle['templates'], list)):
        raise ValueError(f'Invalid block bundle: {name}')
    ids = set()
    for block in bundle['blocks']:
        block = blockpack.unpack_block(blockpack.pack_block(block))
        if block['id'] in ids:
            raise ValueError(f'Duplicate block {block["id"]}: {name}')
        ids.add(block['id'])
        public_block(name, block)
    for project in bundle['templates']:
        blockpack.validate_project(project)
        if not blockpack.dependencies(project) <= ids:
            raise ValueError(f'Missing block dependency in {name}')
        public_text(name, blockpack.json_bytes(project))
    return bundle


def verify(name, data):
    path = safe_path(name)
    if path.suffix == '.baypack':
        collection.unpack(data)
    elif path.suffix == '.baychar':
        baypack.checked(data)
    elif path.suffix == '.bayblock':
        blockpack.unpack_block(data)
    elif path.suffix in {'.bayscene', '.bayevent'}:
        blockpack.unpack_scene(data)
    elif path.name == 'blocks.js':
        return public_block_bundle(name, data)
    else:
        return public_file(name, data)
    public_archive(name, data)


def check(root):
    if blockpack.reparse_point(root) or not root.is_dir():
        raise ValueError('Expected a regular directory to check for publication')
    for path in root.rglob('*'):
        if blockpack.reparse_point(path):
            raise ValueError('Unexpected symbolic link')
        name = path.relative_to(root).as_posix()
        public_path = safe_path(name)
        if path.is_file():
            limit = MAX_BLOCK_BUNDLE if public_path.name == 'blocks.js' else LIMITS.get(public_path.suffix)
            if limit and path.stat().st_size > limit:
                raise ValueError(f'Archive is too large: {name}')
            try:
                verify(name, path.read_bytes())
            except ValueError as exc:
                exc.add_note(f'While checking {name}')
                raise


if __name__ == '__main__':
    check(Path(sys.argv[1]))

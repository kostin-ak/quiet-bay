"""Build a shareable ZIP from the Git index, never from live Studio settings."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'dist'


def build():
    with tempfile.TemporaryDirectory() as folder:
        tree = Path(folder) / 'QuietBay'
        tree.mkdir()
        subprocess.run(['git', 'checkout-index', '--all', '--prefix=' + tree.as_posix() + '/'],
                       cwd=ROOT, check=True)
        version = json.loads((tree / 'package.json').read_text(encoding='utf-8'))['version']
        if not re.fullmatch(r'\d+\.\d+\.\d+', version):
            raise ValueError('Expected a numeric release version')
        if os.getenv('GITHUB_REF_TYPE') == 'tag' and os.getenv('GITHUB_REF_NAME') != 'v' + version:
            raise ValueError('Tag must match package.json')
        for path in tree.rglob('*'):
            if path.is_symlink() or path.name.endswith(('.local.js', '.lnk', '.tmp', '.log', '.mdmp')):
                raise ValueError(f'Private file or link in index: {path.name}')
        subprocess.run([sys.executable, 'manager.pyw', '--pack'], cwd=tree, check=True)
        pack = (tree / 'characters.js').read_text(encoding='utf-8')
        models, _ = json.JSONDecoder().raw_decode(pack.split('(', 1)[1])
        if not models or not all(models.values()):
            raise ValueError('Missing or invalid character')
        for page in tree.rglob('*.html'):
            for src in re.findall(r'<script[^>]+src="([^"]+)"', page.read_text(encoding='utf-8')):
                if not (page.parent / src).is_file():
                    raise ValueError(f'Missing {src} in {page.name}')
        OUTPUT.mkdir(exist_ok=True)
        archive = OUTPUT / f'QuietBay-{version}.zip'
        with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as out:
            for path in sorted(tree.rglob('*')):
                if path.is_file() and '.github' not in path.parts:
                    info = zipfile.ZipInfo(path.relative_to(tree.parent).as_posix())
                    info.compress_type = zipfile.ZIP_DEFLATED
                    out.writestr(info, path.read_bytes())
        with zipfile.ZipFile(archive) as out:
            if out.testzip() or out.read('QuietBay/settings.local.js').strip() != b'window.BaySettings({});':
                raise ValueError('Corrupt package or nonempty local profile')
        checksum = hashlib.sha256(archive.read_bytes()).hexdigest()
        archive.with_suffix('.zip.sha256').write_text(f'{checksum}  {archive.name}\n', encoding='ascii')
        print(f'{archive.name}: {len(models)} characters, SHA-256 {checksum}')


if __name__ == '__main__':
    build()

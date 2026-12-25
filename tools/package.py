"""Build a Scene Harbor release from the Git index without reading live Studio settings."""
from contextlib import contextmanager
import hashlib
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tools.check_public import blockpack, check, verify
from studio import collection, programs

OUTPUT = ROOT / 'dist'
RELEASE_ROOT = 'SceneHarbor'
REQUIRED_TEMPLATES = {'bay', 'orbit', 'dunes', 'town', 'rail', 'reef', 'attic'}


@contextmanager
def staged_sources(tree):
    """Use only the checked-out index as the trusted source for archived programs."""
    def select(folder):
        programs.ROOT = folder
        for read in (programs.source, programs.registered, programs.studio_packs):
            read.cache_clear()

    previous = programs.ROOT
    select(tree.resolve())
    try:
        yield
    finally:
        select(previous)


def studio_content(tree):
    """Check that the offline Studio loads only the declared scripts and styles."""
    files = {'tools/blocks.py', 'tools/packs.py', 'content/bay/library.py', 'content/bay/modules.py',
             'content/bay/sky.py', 'content/effects/library.py', 'content/studio.json', 'content/runtime.json',
             'content/bay/appearance.json', 'studio/appearance.py', 'studio/collection.py', 'studio/export_runtime.py',
             'studio/imprints.py', 'studio/routes.py',
             'studio/programs.py', 'studio/shipped.py', 'blocks.js', 'characters.js', 'character-downloads.js',
             'blocks/packs/sky-workshop.baypack','blocks/packs/studies.baypack','content/worlds/mixes.json'}
    files.update('content/panels/sky-atlas/' + path for path in ('bindings.json', 'panel.html', 'panel.css', 'panel.js'))
    packs = programs.studio_packs()
    if not packs:
        raise ValueError('Missing Studio pack declarations')
    files.update('blocks/packs/' + pack['file'] for pack in packs)
    files.update(path for pack in packs for path in pack.get('assets', []))
    for kind, name, separator in [('modules', 'studio-modules.js', '\n;\n'), ('styles', 'studio-modules.css', '\n')]:
        sources = (programs.source(path).decode('utf-8-sig') for pack in packs for path in pack[kind])
        if (tree / name).read_bytes() != separator.join(sources).encode('utf-8'):
            raise ValueError(f'Unexpected code in {name}')
        files.add(name)
    return files


class PageResources(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == 'script' and attrs.get('src'):
            self.paths.add(attrs['src'])
        elif tag == 'link' and attrs.get('href') and 'stylesheet' in (attrs.get('rel') or '').split():
            self.paths.add(attrs['href'])


def verify_page_resources(tree):
    tree = tree.resolve()
    for page in tree.rglob('*.html'):
        parser = PageResources()
        parser.feed(page.read_text(encoding='utf-8'))
        parser.close()
        for path in sorted(parser.paths):
            target = (page.parent / path).resolve()
            if not target.is_relative_to(tree) or not target.is_file() or '.github' in target.relative_to(tree).parts:
                raise ValueError(f'Missing {path} in {page.relative_to(tree).as_posix()}')


def builder_content(tree):
    """Check every public archive is represented in the generated collection."""
    blocks = {}
    templates = {}
    files = set()
    for path in blockpack.archive_files(tree, 'library', '.bayblock'):
        block = blockpack.unpack_block(blockpack.read_path(path, blockpack.MAX_BLOCK))
        block_id = block['id']
        if block_id in blocks:
            raise ValueError(f'Duplicate public block ID: {block_id}')
        blocks[block_id] = block
        files.add(path.relative_to(tree).as_posix())
    if not blocks:
        raise ValueError('Missing public block library')
    for path in blockpack.archive_files(tree, 'templates', '.bayscene'):
        project, dependencies = blockpack.unpack_scene(blockpack.read_path(path, blockpack.MAX_SCENE))
        for key, block in dependencies.items():
            if key in blocks and blockpack.json_bytes(blocks[key]) != blockpack.json_bytes(block):
                raise ValueError(f'Conflicting dependency {key}: {path.name}')
        blocks.update(dependencies)
        project_id = project.get('id', project['title'])
        if project_id in templates:
            raise ValueError(f'Duplicate scene ID: {project_id}')
        templates[project_id] = project
        files.add(path.relative_to(tree).as_posix())
    missing = REQUIRED_TEMPLATES - templates.keys()
    if missing:
        raise ValueError('Missing stock scenes: ' + ', '.join(sorted(missing)))
    tour_file = 'blocks/packs/world-tour.baypack'
    tour = collection.unpack(blockpack.runtime_file(tree, tour_file, collection.MAX_PACK))
    worlds = {key: templates[key] for key in REQUIRED_TEMPLATES - {'bay'}}
    dependencies = set().union(*(blockpack.dependencies(scene) for scene in worlds.values()))
    if (tour['id'] != 'world-tour' or tour['templates'] != worlds
            or tour['blocks'] != {key: blocks[key] for key in dependencies}):
        raise ValueError('World Tour differs from the shipped worlds or their dependencies')
    files.add(tour_file)
    bundle = verify('blocks.js', (tree / 'blocks.js').read_bytes())
    expected = {'blocks': [blocks[key] for key in sorted(blocks)], 'templates': list(templates.values())}
    if blockpack.json_bytes(bundle) != blockpack.json_bytes(expected):
        raise ValueError('The generated block library and public archives differ')
    return len(blocks), len(templates), files


def build():
    OUTPUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=OUTPUT) as folder, staged_sources(Path(folder) / RELEASE_ROOT):
        tree = Path(folder) / RELEASE_ROOT
        tree.mkdir()
        subprocess.run(['git', 'checkout-index', '--all', '--prefix=' + tree.as_posix() + '/'],
                       cwd=ROOT, check=True)
        version = json.loads((tree / 'package.json').read_text(encoding='utf-8'))['version']
        if not re.fullmatch(r'\d+\.\d+\.\d+', version):
            raise ValueError('Expected a numeric release version')
        if os.getenv('GITHUB_REF_TYPE') == 'tag' and os.getenv('GITHUB_REF_NAME') != 'v' + version:
            raise ValueError('Tag must match package.json')
        check(tree)
        subprocess.run([sys.executable, '-B', 'manager.pyw', '--pack'], cwd=tree, check=True)
        pack = (tree / 'characters.js').read_text(encoding='utf-8')
        models, _ = json.JSONDecoder().raw_decode(pack.split('(', 1)[1])
        if not models or not all(models.values()):
            raise ValueError('Missing or invalid character')
        blocks, templates, builder_files = builder_content(tree)
        builder_files.update(studio_content(tree))
        verify_page_resources(tree)
        archive = Path(folder) / f'{tree.name}-{version}.zip'
        with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as out:
            for path in sorted(tree.rglob('*')):
                if path.is_file() and '.github' not in path.parts:
                    info = zipfile.ZipInfo(path.relative_to(tree.parent).as_posix())
                    info.compress_type = zipfile.ZIP_DEFLATED
                    out.writestr(info, path.read_bytes())
        with zipfile.ZipFile(archive) as out:
            profile = f'{tree.name}/settings.local.js'
            if out.testzip() or out.read(profile).strip() != b'window.BaySettings({});':
                raise ValueError('Corrupt package or nonempty local profile')
            expected_members = {f'{tree.name}/{name}' for name in builder_files}
            if not expected_members <= set(out.namelist()):
                raise ValueError('Missing release files: ' + ', '.join(sorted(expected_members - set(out.namelist()))))
            for name in out.namelist():
                if name != profile:
                    verify(name, out.read(name))
        checksum = hashlib.sha256(archive.read_bytes()).hexdigest()
        sidecar = archive.with_suffix('.zip.sha256')
        sidecar.write_text(f'{checksum}  {archive.name}\n', encoding='ascii')
        archive.replace(OUTPUT / archive.name)
        sidecar.replace(OUTPUT / sidecar.name)
        print(f'{archive.name}: {len(models)} characters, {blocks} blocks, {templates} scenes, SHA-256 {checksum}')


if __name__ == '__main__':
    build()

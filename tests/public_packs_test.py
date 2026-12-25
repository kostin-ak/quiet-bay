"""Publication checks with an isolated content index and synthetic collection."""
import io
import json
from pathlib import Path
import tempfile
import unittest
import zipfile

from studio import baypack, blockpack as bp, collection, programs
from tools import check_public, package


PRIVATE = b'author' + b'@' + b'example.test'
SCRIPT = 'content/example.js'
STYLE = 'content/example.css'


def members(data):
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        return {key: archive.read(key) for key in archive.namelist()}


def modified(data, key, change):
    files = members(data)
    files[key] = change(files[key])
    return bp.write_archive(files, collection.MAX_PACK)


class PublicPacks(unittest.TestCase):
    def setUp(self):
        self.root = root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        (root / 'content').mkdir()
        (root / 'index.html').write_bytes(b'<html></html>')
        (root / SCRIPT).write_bytes(b'const localExample = 1')
        (root / STYLE).write_bytes(b'.module { color: red }')
        index = [{'id': 'demo', 'file': 'demo.baypack', 'modules': [SCRIPT], 'styles': [STYLE]}]
        (root / 'content/studio.json').write_text(json.dumps(index), encoding='utf-8')
        self.enterContext(package.staged_sources(root))

        block = {'version': 1, 'id': 'tower', 'title': 'Tower', 'renderer': 'vector', 'bounds': [0, 0, 9, 9],
                 'group': 'town', 'nodes': [], 'programs': [SCRIPT, STYLE]}
        (root / 'blocks/library').mkdir(parents=True)
        (root / 'blocks/library/tower.bayblock').write_bytes(bp.pack_block(block))
        (root / 'characters').mkdir()
        svg = ('<svg xmlns="http://www.w3.org/2000/svg" data-id="own_kit" data-name="Kit" viewBox="0 0 90 60">'
               '<g data-bone="body" data-pivot="12 15"><rect width="32" height="44"/></g></svg>')
        (root / 'characters/own_kit.baychar').write_bytes(baypack.pack(svg))
        scene = {'version': 1, 'id': 'town', 'title': 'Town', 'layers': [{'id': 'one', 'block': 'tower'}]}
        event = {**scene, 'id': 'blink', 'events': [{'id': 'hide', 'trigger': 'click', 'source': 'one',
                                                     'actions': [{'target': 'one', 'to': {'opacity': 0}}]}]}
        panel = {'id': 'edit', 'title': 'Edit', 'web': {'html': '<button>OK</button>', 'css': '', 'js': ''},
                 'bindings': []}
        self.data = collection.export(root, {'id': 'demo', 'title': 'Demo', 'characters': ['own_kit'],
                                             'scenes': [scene], 'events': [event], 'panels': [panel]})

    def test_collection_scans_shared_sources_and_panel_files(self):
        check_public.verify(f'{package.RELEASE_ROOT}/blocks/packs/demo.baypack', self.data)
        for key in ['panels/edit/panel.html', 'panels/edit/panel.css', 'panels/edit/panel.js']:
            with self.subTest(key=key), self.assertRaisesRegex(ValueError, 'Possible private data'):
                check_public.verify('sample.baypack', modified(self.data, key, lambda _: PRIVATE))
        for key, inner, old in [('blocks/tower.bayblock', 'block.json', b'Tower'),
                                ('scenes/town.bayscene', 'scene.json', b'Town'),
                                ('events/blink.bayevent', 'scene.json', b'Town'),
                                ('characters/own_kit.baychar', 'manifest.json', b'Kit')]:
            data = modified(self.data, key, lambda raw: modified(raw, inner, lambda v: v.replace(old, PRIVATE)))
            with self.subTest(key=key), self.assertRaisesRegex(ValueError, 'Possible private data'):
                check_public.verify('sample.baypack', data)

    def test_encoded_data_and_archive_metadata(self):
        encoded = PRIVATE.replace(b'@', br'\u0040')
        data = modified(self.data, 'pack.json', lambda v: v.replace(b'Demo', encoded))
        html = modified(self.data, 'panels/edit/panel.html', lambda _: PRIVATE.replace(b'@', b'&#64;'))
        commented = io.BytesIO(self.data)
        with zipfile.ZipFile(commented, 'a') as archive:
            archive.comment = PRIVATE
        for raw in [data, html, commented.getvalue()]:
            with self.assertRaisesRegex(ValueError, 'Possible private data'):
                check_public.verify('sample.baypack', raw)
        with self.assertRaisesRegex(ValueError, 'outside ZIP'):
            check_public.verify('sample.baypack', self.data + PRIVATE)

    def test_trusted_sources_still_checked_for_private_data(self):
        (self.root / SCRIPT).write_bytes(b'// ' + PRIVATE)
        def inject(block):
            return modified(block, 'programs/' + SCRIPT, lambda _: (self.root / SCRIPT).read_bytes())

        updated = modified(self.data, 'blocks/tower.bayblock', inject)
        with package.staged_sources(self.root), self.assertRaisesRegex(ValueError, 'Possible private data'):
            check_public.verify('sample.baypack', updated)

    def test_staged_code_must_match_archive_and_offline_studio(self):
        for suffix, source in [('js', SCRIPT), ('css', STYLE)]:
            (self.root / ('studio-modules.' + suffix)).write_bytes(programs.source(source))
        self.assertIn('tools/packs.py', package.studio_content(self.root))
        (self.root / 'studio-modules.js').write_bytes(b'const injected = 1')
        with self.assertRaisesRegex(ValueError, 'Unexpected code'):
            package.studio_content(self.root)
        (self.root / SCRIPT).write_bytes(b'const localExample = 2')
        with package.staged_sources(self.root), self.assertRaises(ValueError):
            check_public.verify('sample.baypack', self.data)

"""Player exports use only the modules and models the scene needs."""

import http.client
import io
import json
from pathlib import Path
import runpy
import shutil
import tempfile
import threading
import unittest
from unittest import mock
from urllib.parse import parse_qs, urlsplit
import zipfile

from studio import baypack, blockpack as bp, export_runtime


ROOT = Path(__file__).resolve().parents[1]
PARTICLE_SOURCE = 'content/effects/particles.js'


def player(folder):
    for name in ('LICENSE', 'NOTICE', 'project.json', 'index.html', 'preview.jpg'):
        shutil.copyfile(ROOT / name, folder / name)
    for name in ('src', 'scenarios', 'content'):
        shutil.copytree(ROOT / name, folder / name, ignore=shutil.ignore_patterns('__pycache__', 'local'))
    shutil.copytree(ROOT / 'blocks/packs', folder / 'blocks/packs',
                    ignore=lambda _, files: set(files) - {'quiet-bay.baypack', 'sky-workshop.baypack'})
    for name in ('characters', 'characters/sources', 'blocks/library'):
        (folder / name).mkdir(parents=True, exist_ok=True)
    for name in ('settings.local.js', 'characters.js', 'blocks.js', 'character-downloads.js'):
        (folder / name).write_bytes(b'PRIVATE_WORKSPACE_SENTINEL')
    (folder / 'characters/own_kit.baychar').write_bytes(baypack.pack(svg('own_kit')))
    (folder / 'characters/own_cat.svg').write_text(svg('own_cat'), encoding='utf-8')
    (folder / 'characters/not_requested.baychar').write_bytes(baypack.pack(svg('not_requested')))


def svg(key):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" data-id="{key}" data-name="Kit" viewBox="0 0 90 60">'
            '<g data-bone="body" data-pivot="12 15"><rect x="1" y="2" width="70" height="48" fill="#ffc340"/>'
            '</g></svg>')


def brush(renderer='vector', **fields):
    value = {'version': 1, 'id': 'subject', 'group': 'scene', 'renderer': renderer,
             'title': 'A sample', 'bounds': [0, 0, 1920, 1080],
             'nodes': [{'type': 'circle', 'cx': 0, 'cy': 0, 'r': 6, 'fill': '#ffd942'}]}
    if renderer == 'particles':
        value.update(phase='motion', programs=[PARTICLE_SOURCE], defaults={'rate': 48, 'glyphSize': 20})
    if renderer == 'actor':
        value.update(phase='motion', bounds=[885, 490, 150, 100], defaults={'item': 'own_kit'})
    return {**value, **fields}


def project():
    return {'version': 1, 'id': 'sample', 'title': 'Test <view>', 'layers': [{'id': 'one', 'block': 'subject'}]}


def archive_files(data):
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        return {name: archive.read(name) for name in archive.namelist()}


def extract_cases(destination):
    """Build the Edge fixtures from shipped assets and a disposable actor library."""
    from content.bay import library as bay_library

    destination = Path(destination).resolve()

    def save(name, raw):
        for relative, content in archive_files(raw).items():
            target = destination / name / relative
            if not target.resolve().is_relative_to(destination / name):
                raise ValueError('Invalid package path')
            target.parent.mkdir(exist_ok=True, parents=True)
            target.write_bytes(content)

    for name in ('orbit', 'town', 'dunes', 'reef', 'attic', 'rail'):
        template, _ = bp.unpack_scene((ROOT / 'blocks/templates' / (name + '.bayscene')).read_bytes(), template=True)
        library = {key: bp.unpack_block((ROOT / 'blocks/library' / (key + '.bayblock')).read_bytes())
                   for key in bp.dependencies(template)}
        save(name, bp.pack_wallpaper(ROOT, template, library))
    with tempfile.TemporaryDirectory() as work:
        folder = Path(work)
        player(folder)
        save('particles', bp.pack_wallpaper(folder, project(), {}, [brush('particles')]))
        save('actor', bp.pack_wallpaper(folder, project(), {}, [brush('actor')], include_characters=['own_kit']))
        # Build the bundled bay in a disposable directory. This exercises the
        # module archives even while loose program sources are being edited.
        with mock.patch.multiple(bay_library, LIB=folder / 'blocks/library', SCENES=folder / 'blocks/templates',
                                 layers=[], blocks={}):
            bay_library.scene()
        for path in (ROOT / 'characters/sources').glob('*.svg'):
            shutil.copyfile(path, folder / 'characters/sources' / path.name)
            archive = baypack.pack(path.read_text(encoding='utf-8-sig'))
            (folder / 'characters' / (path.stem + '.baychar')).write_bytes(archive)
        catalog = bp.catalog(folder)
        bay = next(p for p in catalog.templates if p['id'] == 'bay')
        save('bay', bp.pack_wallpaper(folder, bay, catalog.blocks))


class StandaloneTest(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        player(self.root)

    def test_minimal_page_has_no_character_scenario_widget_or_bay_sources(self):
        # The lightweight project also works if all excluded resources are absent.
        for name in ('content/widgets', 'content/bay', 'scenarios', 'characters'):
            (self.root / name).rename(self.root / ('off-' + name.rsplit('/', 1)[-1]))
        for renderer in ('vector', 'particles'):
            with self.subTest(renderer=renderer):
                files = archive_files(bp.pack_wallpaper(self.root, project(), {}, [brush(renderer)]))
                self.assertEqual(PARTICLE_SOURCE in files, renderer == 'particles')
                self.assertNotIn('characters.js', files)
                for name, data in files.items():
                    self.assertFalse(name.startswith(('content/widgets/', 'content/bay/', 'scenarios/')))
                    self.assertNotIn(b'PRIVATE_WORKSPACE_SENTINEL', data)
                page = files['index.html']
                for omitted in (b'characters.js', b'content/widgets/', b'content/bay/', b'scenarios/', b'coinbase.com'):
                    self.assertNotIn(omitted, page)
                self.assertIn(b'content/environment/provider.js', page)
                self.assertIn(b'src/core/app.js', page)
                self.assertIn(b'Test &lt;view&gt;', page)
                properties = json.loads(files['project.json'])['general']
                self.assertFalse(properties['supportsaudioprocessing'])
                self.assertNotIn('quotes', properties['properties'])

    def test_content_is_read_from_the_verified_archive(self):
        block = brush('particles')
        path = self.root / 'blocks/library/subject.bayblock'
        path.write_bytes(bp.pack_block(block))
        library = bp.catalog(self.root).blocks
        # The declared file is supplied by the verified archive. The export directory
        # can therefore be missing its loose runtime copy.
        (self.root / PARTICLE_SOURCE).unlink()
        files = archive_files(bp.pack_wallpaper(self.root, project(), library))
        original = archive_files(path.read_bytes())
        self.assertEqual(files[PARTICLE_SOURCE], original['programs/' + PARTICLE_SOURCE])
        original['programs/' + PARTICLE_SOURCE] = b'changed'
        path.write_bytes(bp.write_archive(original, bp.MAX_BLOCK))
        with self.assertRaises(ValueError):
            bp.pack_wallpaper(self.root, project(), library)

    def test_explicit_actor_permissions_are_scoped_to_referenced_models(self):
        actor = brush('actor')
        with self.assertRaises(export_runtime.CharacterConsent) as error:
            bp.pack_wallpaper(self.root, project(), {}, [actor])
        self.assertEqual(error.exception.characters, ['own_kit'])
        files = archive_files(bp.pack_wallpaper(self.root, project(), {}, [actor],
                                                include_characters=['own_kit', 'not_requested']))
        self.assertIn(b'"own_kit.baychar"', files['characters.js'])
        self.assertNotIn(b'not_requested', files['characters.js'])
        self.assertIn('content/bay/actors/rigs.js', files)
        self.assertIn('content/widgets/widgets.css', files)
        self.assertIn('scenarios/animals.js', files)
        for bad in (None, True, '*', ['../foo'], ['own_kit', 'own_kit'], ['constructor']):
            with self.subTest(allow=bad), self.assertRaises(ValueError):
                bp.pack_wallpaper(self.root, project(), {}, [actor], include_characters=bad)
        (self.root / 'characters/own_kit.baychar').write_bytes(baypack.pack(svg('other')))
        with self.assertRaisesRegex(ValueError, 'own_kit'):
            bp.pack_wallpaper(self.root, project(), {}, [actor], include_characters=['own_kit'])

    def test_rule_actors_and_alternate_svg_use_the_same_consent_check(self):
        value = {'layers': [], 'rules': {'scene': {
            'route': {'actor': 'own_kit'}, 'cast': [{'actor': 'own_cat'}], 'tracks': [{'actor': 'own_cat'}],
        }}}
        with mock.patch.object(export_runtime, 'local_model', side_effect=AssertionError('premature access')):
            with self.assertRaises(export_runtime.CharacterConsent) as error:
                bp.wallpaper_characters(self.root, value, {}, include_characters=['own_kit'])
            self.assertEqual(error.exception.characters, ['own_cat'])
        models = bp.wallpaper_characters(self.root, value, {}, include_characters=['own_cat', 'own_kit'])
        self.assertIn(b'"own_cat.baychar"', models)
        self.assertIn(b'"own_kit.baychar"', models)
        self.assertNotIn(b'not_requested', models)

    def test_loose_custom_sources_do_not_join_implicit_stock_cast(self):
        private_source = self.root / 'characters/sources/own_kit.svg'
        private_source.write_text(svg('own_kit'), encoding='utf-8')
        with self.assertRaises(export_runtime.CharacterConsent):
            bp.wallpaper_characters(self.root, project(), {'subject': brush('actor')})
        shared = bp.wallpaper_characters(self.root, project(), {'subject': brush('stories')})
        self.assertNotIn(b'own_kit', shared)

    def test_consent_challenge_is_returned_by_the_studio_api(self):
        manager = runpy.run_path(str(ROOT / 'manager.pyw'))
        manager['make_server'].__globals__['monitors'] = lambda: []
        server = manager['make_server'](self.root, self.root / 'uninstalled')
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        self.addCleanup(server.server_close)
        self.addCleanup(worker.join)
        self.addCleanup(server.shutdown)
        token = parse_qs(urlsplit(server.panel_url).query)['token'][0]

        def ask(**options):
            data = {'project': project(), 'blocks': [brush('actor')], **options}
            connection = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=7)
            try:
                connection.request('POST', '/api/scenes/wallpaper', json.dumps(data).encode(),
                                   {'Content-Type': 'application/json', 'X-Bay-Token': token})
                response = connection.getresponse()
                return response.status, response.read()
            finally:
                connection.close()

        status, response = ask()
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(response)['required_characters'], ['own_kit'])
        status, response = ask(include_characters=['own_kit'])
        self.assertEqual(status, 200)
        self.assertIn(b'"own_kit.baychar"', archive_files(response)['characters.js'])


if __name__ == '__main__':
    unittest.main()

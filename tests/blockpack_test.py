import base64
import http.client
import io
import json
from pathlib import Path
import runpy
import stat
import struct
import tempfile
import threading
import unittest
from urllib.parse import parse_qs, urlsplit
import warnings
import zipfile
import zlib

from studio import blockpack
from tools import check_public


ROOT = Path(__file__).resolve().parents[1]


def block(block_id='tower', **fields):
    return {'version': 1, 'id': block_id, 'title': 'Tower', 'group': 'town', 'renderer': 'vector',
            'bounds': [800, 400, 100, 180], 'nodes': [], **fields}


def scene(*layers, **fields):
    return {'version': 1, 'title': 'The Town', 'layers': list(layers), **fields}


def layer(layer_id='tower-1', block_id='tower', **fields):
    return {'id': layer_id, 'block': block_id, **fields}


def zip_bytes(entries):
    stream = io.BytesIO()
    with warnings.catch_warnings(), zipfile.ZipFile(stream, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        warnings.simplefilter('ignore', UserWarning)
        for name, raw in entries:
            archive.writestr(name, raw)
    return stream.getvalue()


def svg_data(raw):
    return 'data:image/svg+xml;base64,' + base64.b64encode(raw).decode('ascii')


def png_image(raster, extra=b''):
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))

    header = struct.pack('>IIBBBBB', 1, 1, 8, 6, 0, 0, 0)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + extra
            + chunk(b'IDAT', zlib.compress(raster)) + chunk(b'IEND', b''))


class BlockArchivesTest(unittest.TestCase):
    def test_round_trip_retains_script_order_and_image(self):
        image = b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path d="M0 0L8 8"/></svg>'
        source = block(
            phase='front', defaults={'speed': 5}, order=10,
            script={'_second': '2', 'first': '_second + speed'},
            nodes=[{'type': 'image', 'asset': 'tower.svg', 'width': 8, 'height': 8}],
            assets={'tower.svg': svg_data(image)},
            variants=[{'when': {'weekday': [1, 5], 'frozen': [False], 'ground': [0, 3]}, 'set': {'speed': 1}}],
        )
        package = blockpack.pack_block(source)
        self.assertEqual(package, blockpack.pack_block(source))
        with zipfile.ZipFile(io.BytesIO(package)) as archive:
            self.assertEqual(archive.namelist(), ['assets/tower.svg', 'block.json'])
            self.assertNotIn('assets', json.loads(archive.read('block.json')))
        recovered = blockpack.unpack_block(package)
        self.assertEqual(recovered, source)
        self.assertEqual(list(recovered['script']), ['_second', 'first'])

    def test_rejects_bad_names_executable_svg_and_remote_image(self):
        svg = b'<svg xmlns="http://www.w3.org/2000/svg"/>'
        active = [
            b'<svg><script>alert(1)</script></svg>',
            b'<svg onload="alert(1)"/>',
            b'<svg><a href="javascript:alert(1)"/></svg>',
            b'<svg><path fill="url(https://example.test/a.svg)"/></svg>',
            b'<!DOCTYPE svg [<!ENTITY x "hello">]><svg>&x;</svg>',
        ]
        cases = [block(assets={name: svg_data(svg)}) for name in ('../tower.svg', 'con.svg', 'tower.js')]
        cases += [block(assets={'tower.svg': svg_data(raw)}) for raw in active]
        cases += [block(nodes=[{'type': 'image', 'asset': 'https://example.test/tower.svg'}])]
        for case in cases:
            with self.subTest(case=case), self.assertRaises(ValueError):
                blockpack.pack_block(case)

    def test_rejects_unexpected_zip_members_and_oversize_entries(self):
        manifest = blockpack.json_bytes(block())
        link = zipfile.ZipInfo('assets/link.svg')
        link.create_system = 3
        link.external_attr = (stat.S_IFLNK | 0o777) << 16
        cases = [
            [('block.json', manifest), ('../escape.svg', b'<svg/>')],
            [('block.json', manifest), ('assets/escape.svg', b'<svg/>'), ('assets/Escape.svg', b'<svg/>')],
            [('block.json', manifest), ('block.json', manifest)],
            [('block.json', manifest), ('block.js', b'console.log(1)')],
            [('block.json', manifest), (link, b'elsewhere')],
            [('block.json', manifest), ('assets/big.svg', b'0' * (blockpack.MAX_ASSET + 1))],
            [('block.json', manifest.replace(b'"version":1', b'"version":1,"version":1'))],
            [('block.json', manifest.replace(b'"version":1', b'"version":1,"__proto__":{}'))],
        ]
        for members in cases:
            with self.subTest(files=[name for name, _ in members]), self.assertRaises(ValueError):
                blockpack.unpack_block(zip_bytes(members))
        archive = zip_bytes([('block.json', manifest), ('assets/escape.svg', b'<svg/>')])
        with self.assertRaises(ValueError):
            blockpack.unpack_block(archive.replace(b'assets/escape.svg', b'assets\\escape.svg'))

    def test_png_is_bounded_by_its_declared_dimensions(self):
        png = png_image(b'\x00\x00\x00\x00\xff')
        archive = zip_bytes([('block.json', blockpack.json_bytes(block())), ('assets/color.png', png)])
        self.assertIn('color.png', blockpack.unpack_block(archive)['assets'])
        with self.assertRaises(ValueError):
            blockpack.check_asset('bad.png', png_image(bytes(256 * 1024)))

    def test_rejects_non_numeric_fields_and_prototype_keys(self):
        cases = [block(block_id='lpt1'), block(bounds=[0, 0, '10', 10]), block(order=float('inf')),
                 block(defaults={'constructor': 'bad'}), block(nodes=[{'width': float('nan')}])]
        for case in cases:
            with self.subTest(case=case), self.assertRaises(ValueError):
                blockpack.pack_block(case)

    def test_embedded_events_belong_to_the_block(self):
        event = {'id': 'tap', 'trigger': 'click', 'source': 'self', 'actions': [
            {'target': 'self', 'from': {'x': 0}, 'to': {'x': 10}}]}
        source = block(events=[event])
        self.assertEqual(blockpack.unpack_block(blockpack.pack_block(source)), source)
        for events in ([event, event], [{**event, 'source': 'other-layer'}],
                       [{**event, 'actions': [{'target': 'other-layer'}]}]):
            with self.subTest(events=events), self.assertRaises(ValueError):
                blockpack.pack_block(block(events=events))


class SceneArchivesTest(unittest.TestCase):
    def test_scene_round_trip_with_draft_block_and_event(self):
        project = scene(
            layer(scaleX=-1), layer('clock', 'clock', parent='tower-1', group='Market', phase='front'),
            id='market', description='A square with a tower',
            events=[{'id': 'light', 'trigger': 'scenario', 'source': 'chapter_reward',
                     'condition': 'night > 0', 'interval': 0, 'offset': -2, 'duration': 3,
                     'when': {'hours': [20, 6]}, 'actions': [
                         {'target': 'clock', 'from': {'opacity': 0}, 'to': {'opacity': 1},
                          'start': 0, 'end': 3, 'ease': 'pulse', 'script': {'rotation': 'time * 2'}}]}],
        )
        tower, clock = block(), block('clock')
        archive = blockpack.pack_scene(project, {'tower': tower}, [clock])
        self.assertEqual(blockpack.unpack_scene(archive), (project, {'clock': clock, 'tower': tower}))
        self.assertEqual(blockpack.unpack_scene(blockpack.pack_scene(scene(), {})), (scene(), {}))

    def test_archive_rejects_missing_or_misnamed_dependencies(self):
        project = blockpack.json_bytes(scene(layer()))
        missing = zip_bytes([('scene.json', project)])
        with self.assertRaises(ValueError):
            blockpack.unpack_scene(missing)
        self.assertEqual(blockpack.unpack_scene(missing, template=True), (scene(layer()), {}))
        bad = zip_bytes([('scene.json', project), ('blocks/tower.bayblock', blockpack.pack_block(block('other')))])
        with self.assertRaises(ValueError):
            blockpack.unpack_scene(bad)
        with self.assertRaises(ValueError):
            blockpack.pack_scene(scene(layer()), {})

    def test_rejects_nonportable_and_invalid_scene_data(self):
        cases = [scene(__monitors=[]), scene(layer(parent='missing')), scene(layer(parent='tower-1')),
                 scene(layer(scaleX='-1')), scene(layer(), events=[{'actions': [{'target': 'missing'}]}])]
        for case in cases:
            with self.subTest(case=case), self.assertRaises(ValueError):
                blockpack.pack_scene(case, {'tower': block()})


class LocalLibraryTest(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.public = self.root / 'blocks' / 'library'
        self.public.mkdir(parents=True)
        (self.public / 'tower.bayblock').write_bytes(blockpack.pack_block(block()))

    def test_public_id_cannot_be_overwritten_and_local_prior_is_required(self):
        with self.assertRaises(blockpack.Conflict):
            blockpack.save_local(self.root, [block(title='Different')], prior=block())
        private = block('clock')
        changed = block('clock', title='New Clock')
        blockpack.save_local(self.root, [private])
        with self.assertRaises(blockpack.Conflict):
            blockpack.save_local(self.root, [changed])
        blockpack.save_local(self.root, [changed], prior=private)
        self.assertEqual(blockpack.catalog(self.root).blocks, {'tower': block(), 'clock': changed})
        with self.assertRaises(blockpack.Conflict):
            blockpack.save_local(self.root, [private], prior=private)

    def test_failed_publish_rolls_back_batch(self):
        def fail():
            raise OSError('could not write bundle')

        with self.assertRaises(OSError):
            blockpack.save_local(self.root, [block('street'), block('clock')], publish=fail)
        self.assertEqual(blockpack.catalog(self.root).blocks, {'tower': block()})


class PublicPackageTest(unittest.TestCase):
    def test_scans_inner_block_and_scene_data(self):
        sample_path = '/home/' + 'test-account' + '/profile.txt'
        private = block(title=sample_path)
        with self.assertRaisesRegex(ValueError, 'Possible private data'):
            check_public.verify('blocks/library/tower.bayblock', blockpack.pack_block(private))
        with self.assertRaisesRegex(ValueError, 'Possible private data'):
            check_public.verify('blocks/templates/town.bayscene', blockpack.pack_scene(scene(layer()), {'tower': private}))
        self.assertIsNone(check_public.verify('blocks/library/tower.bayblock', blockpack.pack_block(block())))

    def test_rejects_profile_and_local_block_paths(self):
        for path in ('settings.local.js', 'SceneHarbor/blocks/local/tower.bayblock', 'blocks\\LOCAL\\tower.bayblock'):
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, 'Local file excluded'):
                check_public.verify(path, b'not inspected')
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            (root / 'blocks' / 'local').mkdir(parents=True)
            with self.assertRaisesRegex(ValueError, 'Local file excluded'):
                check_public.check(root)

    def test_block_bundle_is_data_only_with_all_template_dependencies(self):
        bundle = blockpack.blocks_script([block()], [scene(layer())])[0].encode('ascii')
        self.assertEqual(check_public.verify('blocks.js', bundle), {'blocks': [block()], 'templates': [scene(layer())]})
        missing = blockpack.blocks_script([], [scene(layer())])[0].encode('ascii')
        with self.assertRaisesRegex(ValueError, 'Missing block dependency'):
            check_public.verify('blocks.js', missing)
        with self.assertRaises(ValueError):
            check_public.verify('blocks.js', bundle + b'console.log(1);')


class StudioApiTest(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        library = self.root / 'blocks' / 'library'
        library.mkdir(parents=True)
        (library / 'tower.bayblock').write_bytes(blockpack.pack_block(block()))
        self.installed = self.root / 'installed'
        self.installed.mkdir()
        (self.installed / '.quiet-bay').touch()
        manager = runpy.run_path(str(ROOT / 'manager.pyw'))
        manager['make_server'].__globals__['monitors'] = lambda: []
        self.server = manager['make_server'](self.root, self.installed)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.addCleanup(self.close_server)
        self.token = parse_qs(urlsplit(self.server.panel_url).query)['token'][0]

    def close_server(self):
        self.server.shutdown()
        self.thread.join()
        self.server.server_close()

    def request(self, path, body=None, *, auth=True):
        connection = http.client.HTTPConnection('127.0.0.1', self.server.server_port, timeout=5)
        try:
            headers = {'Content-Type': 'application/json'}
            if auth:
                headers['X-Bay-Token'] = self.token
            data = None if body is None else json.dumps(body).encode()
            connection.request('GET' if body is None else 'POST', path, data, headers)
            response = connection.getresponse()
            raw = response.read()
            return response.status, raw if response.headers['Content-Type'] == 'application/zip' else json.loads(raw)
        finally:
            connection.close()

    def test_token_is_required_for_every_builder_endpoint(self):
        for path in ('/api/blocks/export', '/api/blocks/unpack', '/api/blocks/save',
                     '/api/scenes/export', '/api/scenes/unpack', '/api/scenes/wallpaper'):
            with self.subTest(path=path):
                self.assertEqual(self.request(path, {}, auth=False)[0], 403)

    def test_scene_unpack_is_read_only_and_remaps_repeated_conflicts(self):
        original = scene(layer(), layer('tower-2', x=100))
        imported = block(title='Imported Tower')
        status, archive = self.request('/api/scenes/export', {'project': original, 'blocks': [imported]})
        self.assertEqual(status, 200)
        request = {'archive': base64.b64encode(archive).decode('ascii')}
        status, response = self.request('/api/scenes/unpack', request)
        self.assertEqual(status, 200)
        remapped = response['blocks'][0]
        self.assertNotEqual(remapped['id'], 'tower')
        self.assertEqual({layer['block'] for layer in response['project']['layers']}, {remapped['id']})
        self.assertFalse((self.root / 'blocks' / 'local').exists())
        self.assertFalse((self.root / 'settings.local.js').exists())
        status, saved = self.request('/api/blocks/save', {'blocks': response['blocks']})
        self.assertEqual(status, 200)
        self.assertEqual(saved['blocks'], response['blocks'])
        self.assertEqual(self.request('/api/scenes/unpack', request), (200, response))
        self.assertEqual(self.request('/api/blocks/save', {'blocks': response['blocks']}), (200, saved))
        self.assertEqual(self.request('/api/blocks/save', {'block': imported})[0], 409)
        self.assertEqual((self.root / 'blocks.js').read_bytes(), (self.installed / 'blocks.js').read_bytes())

    def test_block_exchange_and_monitor_profiles(self):
        clock = block('clock')
        status, archive = self.request('/api/blocks/export', {'block': clock})
        self.assertEqual(status, 200)
        body = {'archive': base64.b64encode(archive).decode('ascii')}
        self.assertEqual(self.request('/api/blocks/unpack', body), (200, {'block': clock}))
        status, saved = self.request('/api/blocks/save', {'block': clock})
        self.assertEqual(status, 200)
        profiles = {'*': {'project': scene(layer())}, '1920,0': {'project': scene(layer('clock-1', 'clock'))}}
        self.assertEqual(self.request('/api/settings', {**profiles, '__blocks': 'untrusted'}),
                         (200, {'ok': True, 'installed': True}))
        self.assertEqual(self.request('/api/settings')[1]['settings'], profiles)
        local = (self.root / 'settings.local.js').read_text(encoding='utf-8')
        installed = (self.installed / 'settings.local.js').read_text(encoding='utf-8')
        self.assertEqual(local, installed)
        self.assertIn(saved['revision'], local)
        self.assertNotIn('untrusted', local)

    def test_wallpaper_archive_is_self_contained_and_excludes_local_state(self):
        (self.root / 'index.html').write_text(
            '<html><head><title>Bay</title><link href="src/wallpaper.css" rel="stylesheet"></head>'
            '<body><script src="src/core.js"></script><script src="blocks.js"></script>'
            '<script src="settings.local.js"></script><script src="characters.js"></script></body></html>',
            encoding='utf-8',
        )
        runtime = self.root / 'src'
        runtime.mkdir()
        (runtime / 'core.js').write_text('window.BayRig = {};', encoding='utf-8')
        (runtime / 'wallpaper.css').write_text('canvas { display: block }', encoding='utf-8')
        for name in ('LICENSE', 'NOTICE', 'project.json', 'preview.jpg'):
            (self.root / name).write_bytes((ROOT / name).read_bytes())
        jpeg = (self.root / 'preview.jpg').read_bytes()
        meta = b'Exif\x00\x00PRIVATE_WORKSPACE_SENTINEL'
        (self.root / 'preview.jpg').write_bytes(jpeg[:2] + b'\xff\xe1' + struct.pack('>H', len(meta) + 2)
                                                + meta + jpeg[2:])
        for name in ('settings.local.js', 'lens.local.js', 'character-downloads.js', 'blocks.js', 'characters.js'):
            (self.root / name).write_text('PRIVATE_WORKSPACE_SENTINEL', encoding='utf-8')
        (runtime / 'debug.js').write_text('PRIVATE_WORKSPACE_SENTINEL', encoding='utf-8')
        sources = self.root / 'characters' / 'sources'
        sources.mkdir(parents=True)
        for name in ('cat', 'hare'):
            (sources / f'{name}.svg').write_bytes((ROOT / 'characters' / 'sources' / f'{name}.svg').read_bytes())
            (sources.parent / f'{name}.baychar').write_bytes((ROOT / 'characters' / f'{name}.baychar').read_bytes())
        (sources.parent / 'private.baychar').write_bytes(b'PRIVATE_WORKSPACE_SENTINEL')
        actor = block('cat-look', renderer='actor', defaults={'item': 'cat'})
        project = scene(layer('cat-look-1', 'cat-look'), title='Cat <lookout>')
        status, archive = self.request('/api/scenes/wallpaper', {'project': project, 'blocks': [actor]})
        self.assertEqual(status, 200)
        with zipfile.ZipFile(io.BytesIO(archive)) as files:
            self.assertEqual(set(files.namelist()), {'index.html', 'project.json', 'preview.jpg', 'LICENSE', 'NOTICE',
                                                    'blocks.js', 'characters.js', 'wallpaper-config.js',
                                                    'src/core.js', 'src/wallpaper.css'})
            self.assertIsNone(files.testzip())
            for name in files.namelist():
                self.assertNotIn(b'PRIVATE_WORKSPACE_SENTINEL', files.read(name))
            page = files.read('index.html')
            self.assertIn(b'<title>Cat &lt;lookout&gt;</title>', page)
            self.assertIn(b'wallpaper-config.js', page)
            self.assertNotIn(b'settings.local.js', page)
            self.assertEqual(json.loads(files.read('project.json'))['title'], project['title'])
            self.assertIn(b'window.BayStandalone = true', files.read('wallpaper-config.js'))
            self.assertIn(b'"cat.baychar"', files.read('characters.js'))
            self.assertNotIn(b'"hare.baychar"', files.read('characters.js'))
            self.assertIn(b'"cat-look"', files.read('blocks.js'))
            self.assertNotIn(b'"tower"', files.read('blocks.js'))
        private_actor = {**actor, 'defaults': {'item': 'private'}}
        status, error = self.request('/api/scenes/wallpaper', {'project': project, 'blocks': [private_actor]})
        self.assertEqual(status, 400)
        self.assertIn('private', error['error'])


if __name__ == '__main__':
    unittest.main()

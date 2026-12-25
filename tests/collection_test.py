"""Synthetic Studio collections. These checks never load the user's actual profile."""

import base64
import http.client
import io
import json
import os
from pathlib import Path
import runpy
import tempfile
import threading
import unittest
from unittest import mock
from urllib.parse import parse_qs, urlsplit
import zipfile

from studio import baypack, blockpack as bp, collection


ROOT = Path(__file__).resolve().parents[1]


def cat(key='own_kit', tint='#abcdef', extra=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" data-id="{key}" data-name="Kit" viewBox="0 0 90 60">'
            f'<metadata>{{"speed":70}}</metadata><g data-bone="body" data-pivot="12 15">'
            f'<rect x="1" y="2" width="32" height="44" fill="{tint}"/>{extra}</g></svg>')


def block(key, **overrides):
    return {'version': 1, 'id': key, 'title': 'Tower', 'renderer': 'vector', 'bounds': [0, 0, 64, 64],
            'group': 'town', 'nodes': [], **overrides}


def save_block(root, entry):
    directory = root / 'blocks' / 'library'
    directory.mkdir(parents=True, exist_ok=True)
    (directory / (entry['id'] + '.bayblock')).write_bytes(bp.pack_block(entry))


def source(root, tint='#abcdef'):
    (root / 'characters').mkdir(parents=True)
    (root / 'characters' / 'own_kit.baychar').write_bytes(baypack.pack(cat(tint=tint)))
    (root / 'characters' / 'own_neighbour.svg').write_text(cat('own_neighbour'), encoding='utf-8')
    (root / 'characters' / 'private.svg').write_text(cat('private'), encoding='utf-8')
    (root / 'settings.local.js').write_bytes(b'PRIVATE_WORKSPACE_SENTINEL')
    save_block(root, block('clock'))
    save_block(root, block('private'))
    save_block(root, block('pet', renderer='actor', defaults={'item': 'own_kit'},
                           controls=[{'key': 'item', 'label': 'Pet', 'type': 'select',
                                      'options': [['own_kit', 'Kit'], ['own_neighbour', 'Neighbour']]}],
                           variants=[{'when': {'weather': ['clear']}, 'set': {'item': 'own_kit'}}]))


def project(key):
    return {'version': 1, 'id': key, 'title': 'Town', 'layers': [
        {'id': 'friend', 'block': 'pet', 'params': {'item': 'own_kit'},
         'variants': [{'when': {'time': ['night']}, 'set': {'item': 'own_kit'}}]}],
        'events': [{'id': 'visit', 'trigger': 'click', 'source': 'friend', 'actions': [
            {'target': 'friend', 'from': {'item': 'own_kit'}, 'to': {'item': 'own_neighbour'}}]}]}


def spec():
    buttons = [
        {'kind': 'add', 'label': 'Add a clock', 'block': 'clock'},
        {'kind': 'control', 'label': 'Opacity', 'property': 'opacity', 'layer': 'friend', 'block': 'pet'},
        {'kind': 'preset', 'label': 'Kit', 'property': 'item', 'value': 'own_kit', 'block': 'pet'},
        {'kind': 'scene', 'label': 'Town', 'scene': 'town'},
        {'kind': 'event', 'label': 'Visitor', 'event': 'visit'},
    ]
    return {'id': 'own_collection', 'title': 'My world', 'author': 'N.',
            'scenes': [project('town')], 'events': [project('visit')],
            'panels': [{'id': 'control', 'title': 'Customization', 'sections': [
                {'title': 'At home', 'items': buttons}]}]}


def web_panel():
    return {'id': 'web-tools', 'title': 'Custom inspector',
            'web': {'html': '<button>Включить</button>', 'css': '', 'js': 'const panelMarker = "PANEL_SOURCE"'},
            'bindings': [{**item, 'key': f'item{i}'} for i, item in enumerate(
                spec()['panels'][0]['sections'][0]['items'])]}


def read_archive(raw):
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        return {name: archive.read(name) for name in archive.namelist()}


class CollectionsTest(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.source = self.root / 'source'
        self.target = self.root / 'target'
        source(self.source)
        self.data = collection.export(self.source, spec())

    def test_deterministic_portable_export_explicit_content_only(self):
        self.assertEqual(self.data, collection.export(self.source, spec()))
        files = read_archive(self.data)
        self.assertEqual(set(files), {
            'pack.json', 'blocks/clock.bayblock', 'blocks/pet.bayblock',
            'characters/own_kit.baychar', 'characters/own_neighbour.baychar',
            'scenes/town.bayscene', 'events/visit.bayevent',
        })
        for name, data in files.items():
            self.assertNotIn(b'PRIVATE_WORKSPACE_SENTINEL', data)
            if name.startswith(('scenes/', 'events/')):
                self.assertEqual(set(read_archive(data)), {'scene.json'})
        preview = collection.preview(self.target, self.data)
        self.assertFalse(self.target.exists())
        self.assertFalse(preview['installed'])
        self.assertEqual(preview['panels'], spec()['panels'])
        self.assertEqual(preview['renamed'], [])
        self.assertEqual(preview['characters'][0]['title'], 'Kit')

    def test_install_reopen_and_retry(self):
        preview = collection.preview(self.target, self.data)
        result = collection.install(self.target, self.data, preview['receipt'])
        self.assertTrue(result['installed'])
        catalog = bp.catalog(self.target)
        self.assertEqual(catalog.templates, [project('town')])
        self.assertEqual(set(catalog.blocks), {'clock', 'pet'})
        self.assertEqual(result['characters'][0]['svg'], baypack.checked(
            (self.target / 'characters' / 'own_kit.baychar').read_bytes()))
        shelf = collection.installed_packs(self.target)
        self.assertEqual(shelf[0]['events'], [project('visit')])
        self.assertEqual(shelf[0]['templates'], ['town'])
        self.assertEqual(shelf[0]['panels'], spec()['panels'])
        self.assertEqual(self.data, collection.export(self.target, spec()))
        retry = collection.install(self.target, self.data, preview['receipt'])
        self.assertEqual(retry['reused'], {'blocks': ['clock', 'pet'], 'characters': ['own_kit', 'own_neighbour'],
                                           'templates': ['town'], 'events': ['visit']})
        self.assertEqual(collection.installed_packs(self.target), shelf)

    def test_route_members_are_resolved_without_changing_other_fields(self):
        project = {'layers': [], 'rules': {'scripted': {
            'actor': 'own_kit', 'route': {'actor': 'own_neighbour'},
            'cast': [{'actor': 'own_kit'}], 'tracks': [{'actor': 'own_bird'}],
            'title': 'own_kit',
        }}}
        actors, _ = collection._actors({}, [project])
        self.assertEqual(actors, {'own_kit', 'own_neighbour', 'own_bird'})
        collection._actors({}, [project], {'own_kit': 'own_new', 'own_neighbour': 'other', 'own_bird': 'finch'})
        rule = project['rules']['scripted']
        self.assertEqual(rule['actor'], 'own_new')
        self.assertEqual(rule['route']['actor'], 'other')
        self.assertEqual(rule['cast'][0]['actor'], 'own_new')
        self.assertEqual(rule['tracks'][0]['actor'], 'finch')
        self.assertEqual(rule['title'], 'own_kit')

    def test_import_routes_and_event_actors_twice_after_character_collisions(self):
        names = {'own_main', 'own_route', 'own_partner', 'own_track', 'own_layer', 'own_variant', 'own_switch'}
        (self.target / 'characters').mkdir(parents=True)
        for key in names:
            for root, tint in [(self.source, '#abcdef'), (self.target, '#de2211')]:
                (root / 'characters' / (key + '.svg')).write_text(cat(key, tint), encoding='utf-8')
        def lane(key):
            return {'actor': key, 'speed': 40, 'points': [{'x': 45, 'y': 80, 'action': 'walk', 'wait': 0}]}

        selection = spec()
        for scene in selection['scenes'] + selection['events']:
            scene['rules'] = {'user_walk': {'title': 'own_main', 'actor': 'own_main', 'route': lane('own_route'),
                                            'cast': [lane('own_partner')], 'tracks': [lane('own_track')]}}
            layer = scene['layers'][0]
            layer['params']['item'] = 'own_layer'
            layer['variants'][0]['set']['item'] = 'own_variant'
            scene['events'][0]['actions'][0]['to']['item'] = 'own_switch'
        raw = collection.export(self.source, selection)
        result = collection.install(self.target, raw)
        rename = {item['from']: item['to'] for item in result['renamed'] if item['kind'] == 'characters'}
        self.assertEqual(rename.keys(), names)
        for scene in result['templates'] + result['events']:
            rule = scene['rules']['user_walk']
            self.assertEqual(rule['title'], 'own_main')
            self.assertEqual(rule['actor'], rename['own_main'])
            self.assertEqual(rule['route']['actor'], rename['own_route'])
            self.assertEqual(rule['cast'][0]['actor'], rename['own_partner'])
            self.assertEqual(rule['tracks'][0]['actor'], rename['own_track'])
            self.assertEqual(scene['layers'][0]['params']['item'], rename['own_layer'])
            self.assertEqual(scene['layers'][0]['variants'][0]['set']['item'], rename['own_variant'])
            self.assertEqual(scene['events'][0]['actions'][0]['to']['item'], rename['own_switch'])
        again = collection.install(self.target, raw, result['receipt'])
        self.assertEqual(again['renamed'], result['renamed'])
        self.assertEqual(len(collection.installed_packs(self.target)), 1)

    def test_character_referenced_only_by_a_panel_preset(self):
        save_block(self.source, block('player', renderer='actor',
                   controls=[{'key': 'item', 'label': 'Actor', 'type': 'text'}]))
        panel = web_panel()
        panel['bindings'] = [{'kind': 'preset', 'key': 'kit', 'label': 'Kit', 'block': 'player',
                              'property': 'item', 'value': 'own_kit'}]
        data = collection.export(self.source, {'id': 'pet', 'title': 'Cat', 'panels': [panel]})
        self.assertEqual(set(collection.unpack(data)['characters']), {'own_kit'})
        source(self.target, '#111111')
        result = collection.install(self.target, data)
        renamed = result['characters'][0]['id']
        self.assertNotEqual(renamed, 'own_kit')
        self.assertEqual(result['panels'][0]['bindings'][0]['value'], renamed)

    def test_legacy_character_reserves_its_internal_name_even_when_exchange_rejects_it(self):
        folder = self.target / 'characters'
        folder.mkdir(parents=True)
        path = folder / 'legacy.svg'
        legacy = cat(tint='')
        path.write_text(legacy, encoding='utf-8')
        result = collection.install(self.target, self.data)
        self.assertIn('own_kit', [r['from'] for r in result['renamed'] if r['kind'] == 'characters'])
        self.assertFalse((folder / 'own_kit.baychar').exists())
        self.assertEqual(path.read_text(encoding='utf-8'), legacy)

    def test_rights_to_an_existing_file_are_never_assumed_during_rollback(self):
        link = os.link
        unrelated = self.target / 'blocks' / 'local' / 'clock.bayblock'

        def create_race(staged, path):
            if path.name == 'pet.bayblock':
                unrelated.unlink()
                unrelated.write_bytes(b'changed elsewhere')
                path.write_bytes(b'unrelated file')
            link(staged, path)

        with mock.patch.object(collection.os, 'link', side_effect=create_race), self.assertRaises(bp.Conflict):
            collection.install(self.target, self.data)
        self.assertEqual(unrelated.read_bytes(), b'changed elsewhere')
        self.assertEqual(unrelated.with_name('pet.bayblock').read_bytes(), b'unrelated file')
        self.assertEqual(collection.installed_packs(self.target), [])

    def test_library_disallows_links_in_the_pack_shelf(self):
        folder = self.target / 'blocks' / 'local'
        folder.mkdir(parents=True)
        escape = self.root / 'elsewhere'
        escape.mkdir()
        try:
            (folder / 'packs').symlink_to(escape, target_is_directory=True)
        except OSError:
            # Some Windows profiles cannot create directory symlinks.
            with mock.patch.object(bp, 'reparse_point', side_effect=lambda path: path.name == 'packs'):
                with self.assertRaises(ValueError):
                    collection.install(self.target, self.data)
        else:
            with self.assertRaises(ValueError):
                collection.install(self.target, self.data)
        self.assertEqual(list(escape.iterdir()), [])
        self.assertFalse(list(self.target.rglob('*.bayblock')))

    def test_remap_every_reference_without_replacing_installed_characters(self):
        other = self.root / 'other'
        source(other, tint='#ddea31')
        collection.install(self.target, collection.export(other, spec()))
        original = (self.target / 'characters' / 'own_kit.baychar').read_bytes()
        preview = collection.preview(self.target, self.data)
        self.assertFalse(preview['installed'])
        renamed = {v['kind']: v['to'] for v in preview['renamed']}
        self.assertEqual(set(renamed), {'characters', 'blocks', 'templates', 'events', 'packs'})
        result = collection.install(self.target, self.data, preview['receipt'])
        self.assertEqual(result['id'], renamed['packs'])
        pet = next(b for b in result['blocks'] if b['renderer'] == 'actor')
        rig = renamed['characters']
        self.assertEqual(pet['defaults']['item'], rig)
        self.assertEqual(pet['controls'][0]['options'][0][0], rig)
        self.assertEqual(pet['variants'][0]['set']['item'], rig)
        for group in ('templates', 'events'):
            layer = result[group][0]['layers'][0]
            self.assertEqual(layer['block'], renamed['blocks'])
            self.assertEqual(layer['params']['item'], rig)
            self.assertEqual(layer['variants'][0]['set']['item'], rig)
            self.assertEqual(result[group][0]['events'][0]['actions'][0]['from']['item'], rig)
        items = result['panels'][0]['sections'][0]['items']
        self.assertEqual(items[1]['block'], renamed['blocks'])
        self.assertEqual(items[2]['value'], rig)
        self.assertEqual(items[3]['scene'], renamed['templates'])
        self.assertEqual(items[4]['event'], renamed['events'])
        self.assertEqual((self.target / 'characters' / 'own_kit.baychar').read_bytes(), original)
        retry = collection.install(self.target, self.data, preview['receipt'])
        self.assertEqual(retry['renamed'], preview['renamed'])
        self.assertEqual(len(collection.installed_packs(self.target)), 2)
        self.assertEqual(len(bp.catalog(self.target).templates), 2)

    def test_stale_preview_and_failed_publish_do_not_change_library(self):
        receipt = collection.preview(self.target, self.data)['receipt']
        save_block(self.target, block('clock', title='Existing'))
        with self.assertRaises(bp.Conflict):
            collection.install(self.target, self.data, receipt)
        self.assertFalse((self.target / 'characters').exists())
        (self.target / 'blocks.js').write_bytes(b'old')

        def fail():
            (self.target / 'blocks.js').write_bytes(b'new')
            (self.target / 'characters.js').write_bytes(b'new')
            raise OSError('simulated publish failure')

        with self.assertRaises(OSError):
            collection.install(self.target, self.data, publish=fail)
        self.assertEqual((self.target / 'blocks.js').read_bytes(), b'old')
        self.assertFalse((self.target / 'characters.js').exists())
        self.assertEqual(list(self.target.rglob('*.baychar')), [])
        self.assertEqual(collection.installed_packs(self.target), [])
        self.assertEqual(bp.catalog(self.target).blocks, {'clock': block('clock', title='Existing')})
        self.assertFalse(list(self.target.rglob('*.tmp')))

    def test_shared_cast_includes_stock_sources_without_private_library(self):
        sources = self.source / 'characters' / 'sources'
        sources.mkdir()
        (sources / 'otter.svg').write_text(cat('otter'), encoding='utf-8')
        (sources / 'unlisted.svg').write_text(cat('unlisted'), encoding='utf-8')
        save_block(self.source, block('actor-otter', renderer='actor', defaults={'item': 'otter'}))
        save_block(self.source, block('stories', renderer='stories'))
        scene = {'version': 1, 'title': 'Market', 'layers': [{'id': 'stories', 'block': 'stories'}]}
        spec = {'id': 'life', 'title': 'Life', 'scenes': [scene]}
        with mock.patch.object(bp.programs, 'ROOT', self.source):
            data = collection.export(self.source, spec)
        result = collection.preview(self.target, data)
        self.assertEqual([model['id'] for model in result['characters']], ['otter'])
        self.assertTrue(bp.valid_id(result['templates'][0]['id']))

    def test_local_replacement_of_a_stock_actor_still_needs_approval(self):
        source_file = self.source / 'characters/sources/own_kit.svg'
        source_file.parent.mkdir()
        source_file.write_text(cat(), encoding='utf-8')
        save_block(self.source, block('actor-own_kit', renderer='actor', defaults={'item': 'own_kit'}))
        selection = {'id': 'pet', 'title': 'Kit', 'characters': ['own_kit']}
        with mock.patch.object(bp.programs, 'ROOT', self.source):
            self.assertEqual(collection.export(self.source, selection, review=True)['personal'], [])
            (self.source / 'characters/own_kit.baychar').write_bytes(baypack.pack(cat(tint='#ff1122')))
            review = collection.export(self.source, selection, review=True)
            self.assertEqual(review['personal'], [{'id': 'own_kit', 'title': 'Kit', 'required': False}])
            with self.assertRaises(ValueError):
                collection.request(self.source, '/api/packs/export', selection, dict)

    def test_preserve_local_content_when_event_and_template_ids_match(self):
        selection = spec()
        selection['events'][0]['id'] = 'town'
        selection['panels'][0]['sections'][0]['items'][-1]['event'] = 'town'
        data = collection.export(self.source, selection)
        result = collection.install(self.target, data)
        self.assertEqual(result['templates'][0]['id'], 'town')
        self.assertEqual(result['events'][0]['id'], 'town')
        self.assertEqual(result['renamed'], [])

    def test_invalid_archive_payload_names_ids_and_active_content(self):
        files = read_archive(self.data)
        header = bp.read_json(files['pack.json'])
        missing_dependency = {key: value for key, value in files.items() if key != 'characters/own_kit.baychar'}
        missing_dependency['pack.json'] = bp.json_bytes({**header, 'characters': ['own_neighbour']})
        no_block = {key: value for key, value in files.items() if key != 'blocks/pet.bayblock'}
        no_block['pack.json'] = bp.json_bytes({**header, 'blocks': ['clock']})
        nested = read_archive(files['blocks/pet.bayblock'])
        cases = [
            {**files, '../outside': b'bad'},
            {**files, 'extra.js': b'bad'},
            {**files, 'pack.json': bp.json_bytes({**header, 'version': 42})},
            {**files, 'pack.json': bp.json_bytes({**header, 'id': 'nul'})},
            {**files, 'pack.json': bp.json_bytes({**header, 'settings': {}})},
            {**files, 'blocks/clock.bayblock': bp.pack_block(block('other'))},
            {**files, 'blocks/pet.bayblock': bp.write_archive({**nested, 'code.js': b'bad'}, bp.MAX_BLOCK)},
            {**files, 'characters/own_kit.baychar': baypack.pack(cat(extra='<script/>'))},
            {**files, 'characters/own_kit.baychar': baypack.pack(cat(extra='<path d="M1 1" onload="bad"/>'))},
            {**files, 'characters/own_kit.baychar': baypack.pack(cat('another'))},
            missing_dependency, no_block,
        ]
        for number, content in enumerate(cases):
            with self.subTest(case=number), self.assertRaises(ValueError):
                collection.preview(self.target, bp.write_archive(content, collection.MAX_PACK))
        self.assertFalse(self.target.exists())

    def test_panel_binding_errors(self):
        for bad in [
            {'kind': 'event', 'event': 'unknown'},
            {'kind': 'scene', 'scene': 'overseas'},
            {'kind': 'command', 'script': 'untrusted'},
            {'kind': 'control', 'block': 'pet', 'property': 'constructor'},
            {'kind': 'control', 'block': 'pet', 'property': 'not_defined'},
            {'kind': 'preset', 'block': 'pet', 'property': 'visible', 'value': 1},
            {'kind': 'preset', 'block': 'pet', 'property': 'opacity', 'value': 2},
            {'kind': 'preset', 'block': 'pet', 'property': 'item', 'value': 'missing'},
        ]:
            selection = spec()
            selection['panels'][0]['sections'][0]['items'] = [{'label': 'Bad', **bad}]
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                collection.export(self.source, selection)

    def test_isolated_panel_files_and_remapped_bindings(self):
        selection = spec()
        selection['panels'].append(web_panel())
        raw = collection.export(self.source, selection)
        files = read_archive(raw)
        contents = bp.read_json(files['pack.json'])['panels'][1]
        self.assertIs(contents['web'], True)
        self.assertNotIn(b'PANEL_SOURCE', files['pack.json'])
        for kind, text in web_panel()['web'].items():
            path = f'panels/web-tools/panel.{kind}'
            self.assertEqual(files[path].decode('utf-8-sig'), text)
        other = self.root / 'other'
        source(other, tint='#decaff')
        collection.install(self.target, collection.export(other, selection))
        preview = collection.preview(self.target, raw)
        remaps = {e['kind']: e['to'] for e in preview['renamed']}
        panel = preview['panels'][1]
        self.assertEqual(panel['web'], web_panel()['web'])
        self.assertEqual(panel['bindings'][1]['block'], remaps['blocks'])
        self.assertEqual(panel['bindings'][2]['value'], remaps['characters'])
        self.assertEqual(panel['bindings'][3]['scene'], remaps['templates'])
        self.assertEqual(panel['bindings'][4]['event'], remaps['events'])
        self.assertEqual(panel['bindings'][4]['key'], 'item4')
        result = collection.install(self.target, raw, preview['receipt'])
        self.assertEqual(result['panels'][1], panel)
        self.assertFalse(list(self.target.rglob('panel.*')))
        catalog = bp.catalog(self.target)
        self.assertNotIn('PANEL_SOURCE', bp.blocks_script(catalog.blocks.values(), catalog.templates)[0])

    def test_web_panel_paths_sources_and_binding_limits(self):
        panel = {**web_panel(), 'bindings': []}
        data = {'id': 'panel', 'title': 'Panel', 'panels': [panel]}
        raw = collection.export(self.source, data)
        self.assertEqual(collection.preview(self.target, raw)['panels'], [panel])
        files = read_archive(raw)
        index = bp.read_json(files['pack.json'])
        js = 'panels/web-tools/panel.js'
        invalid = [
            {name: content for name, content in files.items() if name != js},
            {**files, 'panels/other/panel.js': b'bad'},
            {**files, 'panels/web-tools/extra.js': b'bad'},
            {**files, 'panels/../panel.html': b'bad'},
            {**files, 'pack.json': bp.json_bytes({**index, 'panels': [panel]})},
            {**files, js: b'\xff'},
            {**files, js: b'\0'},
            {**files, js: b'a' * (collection.MAX_WEB_FILE + 1)},
            {**files, 'panels/web-tools/panel.html': b' '},
        ]
        for i, content in enumerate(invalid):
            with self.subTest(case=i), self.assertRaises(ValueError):
                collection.preview(self.target, bp.write_archive(content, collection.MAX_PACK))
        binding = web_panel()['bindings'][0]
        for bindings in [[binding, binding], [{**binding, 'key': '__proto__'}],
                         [{**binding, 'key': 'two words'}], [{**binding, 'script': 'bad'}],
                         [{**binding, 'block': 'unknown'}], [binding] * 65]:
            with self.subTest(binding=bindings[0]), self.assertRaises(ValueError):
                collection.export(self.source, {**data, 'panels': [{**panel, 'bindings': bindings}]})
        with mock.patch.object(collection, 'MAX_WEB_TOTAL', 12), self.assertRaises(ValueError):
            collection.preview(self.target, raw)

    def test_single_asset_packs_and_limits(self):
        base = {'id': 'kit', 'title': 'Kit'}
        for field, selected in [('characters', ['own_neighbour']), ('blocks', ['clock']), ('blocks', ['pet'])]:
            result = collection.preview(self.target, collection.export(self.source, {**base, field: selected}))
            self.assertEqual([entry['id'] for entry in result[field]], selected)
            if selected == ['pet']:
                self.assertEqual(len(result['characters']), 2)
        for bad in [base, {**base, 'blocks': ['a'] * 257}, {**base, 'characters': ['con']},
                    {**base, 'blocks': ['not_here']}, {**base, 'characters': ['ghost']},
                    {**base, 'blocks': ['clock'], 'profile': {}}, {**base, 'panels': [{}] * 17}]:
            with self.subTest(bad=list(bad)), self.assertRaises(ValueError):
                collection.export(self.source, bad)
        with mock.patch.object(collection, 'MAX_CONTENT', 256), self.assertRaises(ValueError):
            collection.preview(self.target, self.data)


class StudioPacksTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        source(self.root)
        self.installed = self.root / 'installed'
        self.installed.mkdir()
        (self.installed / '.quiet-bay').touch()
        (self.installed / 'settings.local.js').write_bytes(b'private')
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

    def post(self, endpoint, body, *, auth=True):
        client = http.client.HTTPConnection('127.0.0.1', self.server.server_port, timeout=5)
        try:
            headers = {'Content-Type': 'application/json'}
            if auth:
                headers['X-Bay-Token'] = self.token
            client.request('POST', '/api/packs/' + endpoint, json.dumps(body).encode(), headers)
            response = client.getresponse()
            raw = response.read()
            return response.status, raw if response.headers['Content-Type'] == 'application/zip' else json.loads(raw)
        finally:
            client.close()

    def test_export_needs_exact_approval_and_unchanged_models(self):
        selection = spec()
        status, review = self.post('review', selection)
        self.assertEqual(status, 200)
        self.assertEqual(review['characters'], ['own_kit', 'own_neighbour'])
        self.assertNotIn('svg', review['personal'][0])
        self.assertEqual(self.post('export', selection)[0], 400)
        request = {**selection, 'receipt': review['receipt']}
        for wrong in [['own_kit'], [*review['characters'], 'private'], ['own_kit', 'own_kit']]:
            with self.subTest(wrong=wrong):
                self.assertEqual(self.post('export', {**request, 'include_characters': wrong})[0], 400)
        (self.root / 'characters/own_kit.baychar').write_bytes(baypack.pack(cat(tint='#ff3311')))
        self.assertEqual(self.post('export', {**request, 'include_characters': review['characters']})[0], 409)
        self.assertEqual(self.post('export', {'id': 'tiny', 'title': 'Clock', 'blocks': ['clock']})[0], 200)

    def test_install_and_reopen_from_http(self):
        for route in ('review', 'export', 'unpack', 'install', 'list'):
            self.assertEqual(self.post(route, {}, auth=False)[0], 403)
        selection = spec()
        selection['panels'].append(web_panel())
        _, review = self.post('review', selection)
        approved = [item['id'] for item in review['personal']]
        status, raw = self.post('export', {**selection, 'include_characters': approved, 'receipt': review['receipt']})
        self.assertEqual(status, 200)
        request = {'archive': base64.b64encode(raw).decode('ascii')}
        self.assertEqual(self.post('unpack', {'archive': ''})[0], 400)
        status, preview = self.post('unpack', request)
        self.assertEqual(status, 200)
        self.assertFalse(preview['installed'])
        self.assertEqual(self.post('list', {}), (200, {'packs': []}))
        self.assertEqual(self.post('install', {**request, 'receipt': 'obsolete'})[0], 409)
        status, final = self.post('install', {**request, 'receipt': preview['receipt']})
        self.assertEqual(status, 200)
        self.assertTrue(final['installed'])
        self.assertIn(final['revision'], (self.root / 'blocks.js').read_text(encoding='utf-8'))
        self.assertIn(final['rigs'], (self.root / 'characters.js').read_text(encoding='utf-8'))
        self.assertIn('"town"', (self.root / 'blocks.js').read_text(encoding='utf-8'))
        self.assertEqual(self.post('list', {})[1]['packs'], collection.installed_packs(self.root))
        self.assertEqual(self.post('list', {})[1]['packs'][0]['panels'][1], web_panel())
        for name in ('blocks.js', 'characters.js', 'character-downloads.js'):
            self.assertNotIn(b'PANEL_SOURCE', (self.root / name).read_bytes())
        for path in ('/panels/web-tools/panel.js', '/blocks/local/packs/own_collection.json'):
            client = http.client.HTTPConnection('127.0.0.1', self.server.server_port, timeout=5)
            try:
                client.request('GET', path)
                self.assertEqual(client.getresponse().status, 404)
            finally:
                client.close()
        self.assertEqual((self.root / 'settings.local.js').read_bytes(), b'PRIVATE_WORKSPACE_SENTINEL')
        self.assertEqual((self.installed / 'settings.local.js').read_bytes(), b'private')
        self.assertFalse((self.installed / 'blocks.js').exists())


if __name__ == '__main__':
    unittest.main()

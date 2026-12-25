"""Import each shipped .bayscene into a fresh library without sibling files."""
from pathlib import Path
import json
import shutil
import tempfile
import unittest

from studio import blockpack, collection
from tools import check_public, package


TEMPLATES = Path(__file__).resolve().parents[1] / 'blocks' / 'templates'
STUDIES = TEMPLATES.parent / 'packs/studies.baypack'


class PortableScenes(unittest.TestCase):
    def test_gallery_studies_match_public_recipes_and_dependencies(self):
        data = STUDIES.read_bytes()
        check_public.verify('blocks/packs/studies.baypack', data)
        pack = collection.unpack(data)
        recipes = json.loads((TEMPLATES.parents[1] / 'content/worlds/mixes.json').read_text(encoding='utf-8'))
        self.assertEqual(pack['id'], 'studies')
        self.assertEqual(pack['templates'].keys(), {'oasismoon', 'lakestation', 'oasismarket', 'squareorbit'})
        self.assertEqual(pack['templates'].keys(), recipes.keys())
        self.assertFalse(pack['panels'] or pack['events'])
        stock = collection.unpack(STUDIES.with_name('quiet-bay.baypack').read_bytes())
        self.assertTrue(stock['characters'])
        self.assertEqual(pack['characters'], stock['characters'])
        originals, blocks, used = {}, {}, set()
        for key in ('bay', 'dunes', 'town', 'orbit'):
            originals[key], items = blockpack.unpack_scene((TEMPLATES / f'{key}.bayscene').read_bytes())
            blocks.update(items)
        for key, scene in pack['templates'].items():
            spec = recipes[key]
            base = originals[spec['base']]
            removed = set(spec.get('remove', []))
            middle = [layer for layer in base['layers'] if not layer['id'].startswith('hud-')
                      and removed.isdisjoint((layer['id'], layer.get('parent')))]
            sky, front = ([dict(entry, id=f'preview-{side}-{i}') for i, entry in enumerate(spec.get(side, []))]
                          for side in ('sky', 'front'))
            # The only invalidated cue targets the removed chimney at Lake Station.
            events = [e for e in base['events'] if e['id'] != 'hearth-winter']
            self.assertEqual(scene, dict(base, id=key, title=spec['title'], layers=sky+middle+front, events=events))
            used.update(blockpack.dependencies(scene))
        self.assertEqual(pack['blocks'], {key: blocks[key] for key in used})
        lake = pack['templates']['lakestation']
        trains = [layer for layer in lake['layers'] if pack['blocks'][layer['block']]['renderer'] == 'train']
        self.assertEqual(len(trains), 5)
        self.assertTrue(all(t['parent'] == 'bridge' and t['params']['mode'] == 'service' for t in trains))
        cue = next(e for e in lake['events'] if e['id'] == 'bridge-express')
        self.assertEqual(cue['source'], pack['blocks']['stories']['defaults']['bind_train'])
        self.assertIn('weather', cue['when'])

    def test_gallery_studies_install_once_alongside_or_without_stock_worlds(self):
        data = STUDIES.read_bytes()
        pack = collection.unpack(data)
        for stock in (set(), package.REQUIRED_TEMPLATES):
            with self.subTest(stock=bool(stock)), tempfile.TemporaryDirectory() as work:
                root = Path(work)
                folder = root / 'blocks/templates'
                folder.mkdir(parents=True)
                for key in stock:
                    shutil.copyfile(TEMPLATES / f'{key}.bayscene', folder / f'{key}.bayscene')
                first = collection.install(root, data)
                self.assertEqual(set(first['reused']['blocks']), pack['blocks'].keys() if stock else set())
                again = collection.install(root, data, first['receipt'])
                self.assertFalse(again['renamed'])
                self.assertEqual(set(again['reused']['characters']), pack['characters'].keys())
                self.assertEqual(len(collection.installed_packs(root)), 1)
                catalog = blockpack.catalog(root)
                projects = {s['id']: s for s in catalog.templates}
                self.assertEqual(projects.keys(), stock | pack['templates'].keys())
                for key, scene in pack['templates'].items():
                    self.assertEqual(projects[key], scene)
                    self.assertLessEqual(blockpack.dependencies(scene), catalog.blocks.keys())

    def test_world_tour_installs_all_other_worlds_and_click_events(self):
        data = (TEMPLATES.parent / 'packs/world-tour.baypack').read_bytes()
        pack = collection.unpack(data)
        self.assertEqual(pack['id'], 'world-tour')
        self.assertEqual(pack['title'], 'Другие миры')
        self.assertEqual(pack['templates'].keys(), package.REQUIRED_TEMPLATES - {'bay'})
        self.assertEqual(pack['events'].keys(), {'play-record', 'call-courier', 'flare'})
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            collection.install(root, data, collection.preview(root, data)['receipt'])
            library = blockpack.catalog(root)
            self.assertEqual(library.blocks, pack['blocks'])
            self.assertEqual({s['id']: s for s in library.templates}, pack['templates'])
            [saved] = collection.installed_packs(root)
            for part in saved['events']:
                [event] = part['events']
                self.assertEqual(event['trigger'], 'click')
                self.assertIn(event['source'], {layer['id'] for layer in part['layers']})
                self.assertLessEqual(blockpack.dependencies(part), library.blocks.keys())
            self.assertEqual({s['id']: s for s in saved['events']}, pack['events'])

    def test_import_and_export_in_empty_library(self):
        scenes = {path.stem: path for path in TEMPLATES.glob('*.bayscene')}
        self.assertLessEqual(package.REQUIRED_TEMPLATES, scenes.keys())
        for key, path in scenes.items():
            with self.subTest(scene=key), tempfile.TemporaryDirectory() as work:
                root = Path(work)
                scene, blocks = blockpack.unpack_scene(path.read_bytes())
                self.assertEqual(scene['id'], key)
                self.assertEqual(blocks.keys(), blockpack.dependencies(scene))
                project, imports = blockpack.remap_scene(scene, blocks, {}, set())
                blockpack.save_local(root, imports)
                exported = blockpack.pack_scene(project, blockpack.catalog(root).blocks)
                self.assertEqual(blockpack.unpack_scene(exported), (scene, blocks))

    def test_public_template_cannot_omit_a_required_block(self):
        project = {'version': 1, 'title': 'Missing', 'layers': [{'id': 'tower', 'block': 'clock'}]}
        data = blockpack.write_archive({'scene.json': blockpack.json_bytes(project)}, blockpack.MAX_SCENE)
        with self.assertRaises(ValueError):
            check_public.verify('blocks/templates/incomplete.bayscene', data)

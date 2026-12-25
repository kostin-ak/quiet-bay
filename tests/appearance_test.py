"""Only declared visual settings may travel with a scene."""
import io
import json
from pathlib import Path
import shutil
import tempfile
import unittest
import zipfile

from studio import blockpack as bp, collection


ROOT = Path(__file__).resolve().parents[1]
COLORS = ['#AbCdEf', '#FF0000', '#123456', '#123abc']
LOOK = {
    'cat': {'breed': 'fold', 'colors': {'fur': '#ffffff'}, 'size': 1.15, 'temper': 'calm'},
    'theme': {'preset': 'glacier', 'water': '#063d70', 'contrast': -13},
    'ornaments': {'mode': 'always', 'lights': COLORS, 'balls': COLORS, 'gifts': 6, 'glow': 'wave'},
    'orchard': True, 'gardenStyle': 'roots', 'autumnColor': '#ec9925', 'leafRate': 250,
    'widgets': {'date': True, 'seconds': False, 'timex': 44.5, 'opacity': 15, 'gain': 300,
                'worldclocksize': 120, 'notey': 82, 'countdownx': 24, 'quotessize': 40},
}
SCENE = {'version': 1, 'id': 'example', 'title': 'Example', 'layers': [], 'appearance': LOOK}


class SceneAppearance(unittest.TestCase):
    def test_round_trip_through_scene_and_installed_pack(self):
        project, _ = bp.unpack_scene(bp.pack_scene(SCENE, {}))
        self.assertEqual(project, SCENE)
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            data = collection.export(root, {'id': 'decor', 'title': 'Decor', 'scenes': [project]})
            collection.install(root, data)
            self.assertEqual(bp.catalog(root).templates, [SCENE])
            self.assertFalse((root / 'settings.local.js').exists())

    def test_player_only_embeds_project_data(self):
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            for name in ('LICENSE', 'NOTICE', 'preview.jpg'):
                shutil.copyfile(ROOT / name, root / name)
            (root / 'project.json').write_bytes(b'{}')
            (root / 'index.html').write_bytes(b'<head><title>Test</title></head>'
                                              b'<script src="settings.local.js"></script><script src="blocks.js"></script>')
            (root / 'settings.local.js').write_bytes(b'window.BaySettings({"*":{"cat":{"name":"LOCAL_ONLY"}}});')
            with zipfile.ZipFile(io.BytesIO(bp.pack_wallpaper(root, SCENE, {}))) as archive:
                self.assertNotIn('settings.local.js', archive.namelist())
                self.assertTrue(all(b'LOCAL_ONLY' not in archive.read(name) for name in archive.namelist()))
                config = archive.read(bp.WALLPAPER_SETTINGS).decode().split('window.BaySettings(')[1]
                self.assertEqual(json.loads(config.split(');')[0]), {'*': {'project': SCENE}})

    def test_private_and_unrecognized_fields_are_rejected(self):
        bad = [{'cat': {'name': 'Kit'}}, {'theme': {'name': 'Palette'}}, {'yard': {'orchard': True}},
               {'cat': {'colors': {'title': 'Coat'}}}, {'script': {}}, {'latitude': 1}, {'longitude': 2},
               {'screenLayout': []}, {'monitors': {}}, {'__proto__': {}}, {'theme': {'constructor': {}}}]
        bad.extend({'widgets': {key: value}} for key, value in {
            'caption': 'Draft', 'note': True, 'eventtitle': 'Meeting', 'eventdate': '2030-01-01',
            'countdown': True, 'worldclock': True, 'worldzone': 'UTC', 'quotes': True,
            'layoutprofile': 'auto', 'edit': False, 'unknownx': 10}.items())
        for value in bad:
            with self.subTest(value=value), self.assertRaises(ValueError):
                bp.pack_scene({**SCENE, 'appearance': value}, {})
        data = bp.write_archive({'scene.json': bp.json_bytes({**SCENE, 'appearance': bad[0]})}, bp.MAX_SCENE)
        with self.assertRaises(ValueError):
            bp.unpack_scene(data)
        index = {'id': 'decor', 'title': 'Decor', 'version': 1, 'scenes': ['example']}
        forged = bp.write_archive({'pack.json': bp.json_bytes(index), 'scenes/example.bayscene': data},
                                  collection.MAX_PACK)
        with self.assertRaisesRegex(ValueError, 'оформлении сцены'):
            collection.unpack(forged)

    def test_types_enumerations_bounds_and_palette_lengths(self):
        for value in (None, [], 'text', {'orchard': 1}, {'leafRate': True}, {'theme': []},
                      {'theme': {'warmth': float('nan')}}, {'theme': {'contrast': 51}},
                      {'theme': {'preset': 'custom'}}, {'cat': {'breed': 'other'}},
                      {'cat': {'colors': {'fur': '#11223300'}}}, {'gardenStyle': 'text'},
                      {'ornaments': {'lights': COLORS[:3]}}, {'ornaments': {'balls': COLORS[:3] + ['red']}},
                      {'widgets': {'seconds': 'true'}}, {'widgets': {'gain': 301}},
                      {'widgets': {'datex': -1}}, {'widgets': {'timey': float('inf')}}):
            with self.subTest(value=value), self.assertRaises(ValueError):
                bp.validate_project({**SCENE, 'appearance': value})

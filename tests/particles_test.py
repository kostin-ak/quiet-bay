"""Round trips for authored particle blocks and an autonomous wallpaper export."""

from io import BytesIO
from pathlib import Path
import unittest
from zipfile import ZipFile

from content.effects.library import PROGRAM, blocks
from studio import blockpack


ROOT = Path(__file__).resolve().parents[1]


class ParticleArchives(unittest.TestCase):
    def test_all_particle_examples_bundle_the_trusted_program(self):
        presets = blocks()
        self.assertEqual(len(presets), 10)
        self.assertEqual(len({preset['id'] for preset in presets}), len(presets))
        for preset in presets:
            with self.subTest(preset=preset['id']):
                self.assertEqual(preset['renderer'], 'particles')
                self.assertTrue(preset['nodes'])
                self.assertEqual(preset['programs'], [PROGRAM])
                packed = blockpack.pack_block(preset)
                self.assertEqual(blockpack.unpack_block(packed), preset)
                with ZipFile(BytesIO(packed)) as archive:
                    self.assertEqual(archive.read('programs/' + PROGRAM), (ROOT / PROGRAM).read_bytes())

    def test_autonomous_particle_project_excludes_the_bay_runtime(self):
        preset = next(item for item in blocks() if item['id'] == 'particles-confetti')
        scene = dict(version=1, title='Синтетическое конфетти', background='#172436',
                     layers=[dict(id='paper', block=preset['id'])], events=[])
        result = blockpack.pack_wallpaper(ROOT, scene, {preset['id']: preset}, [])
        with ZipFile(BytesIO(result)) as archive:
            page = archive.read('index.html').decode()
            self.assertIn(f'src="{PROGRAM}"', page)
            self.assertLess(page.index('src/blocks/vector.js'), page.index(PROGRAM))
            self.assertFalse(any(name.startswith('content/bay/') for name in archive.namelist()))
            self.assertNotIn('characters.js', archive.namelist())
            self.assertEqual(archive.read(PROGRAM), (ROOT / PROGRAM).read_bytes())


if __name__ == '__main__':
    unittest.main()

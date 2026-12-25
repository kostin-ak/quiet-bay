import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

from studio import installation


ROOT = Path(__file__).resolve().parents[1]
POWERSHELL = shutil.which('powershell.exe') if os.name == 'nt' else None


class InstallationTest(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        temporary_root = Path(temporary.name).resolve()
        self.root = temporary_root / 'studio copy'
        self.root.mkdir()
        self.engine = temporary_root / 'Steam Library' / 'Wallpaper Engine'
        self.engine.mkdir(parents=True)
        (self.engine / 'wallpaper64.exe').write_bytes(b'Not an executable')
        self.projects = installation.project_directory(self.engine)
        self.legacy = self.projects / 'QuietBay'
        for folder in ('src', 'scenarios', 'content', 'studio', 'tools'):
            (self.root / folder).mkdir()
        for name in ('characters.js', 'preview.jpg', 'LICENSE', 'NOTICE', 'project.json', 'blocks.js', 'src/scene.js'):
            (self.root / name).write_bytes(b'Synthetic release')
        (self.root / 'index.html').write_bytes(b'<!-- scenarios:start --><!-- scenarios:end -->')
        (self.root / 'scenarios/example.js').write_bytes(b'// synthetic scene')
        (self.root / 'src/keep.local.js').write_bytes(b'local sentinel')

    def make_legacy(self):
        self.legacy.mkdir(parents=True)
        (self.legacy / installation.MARKER).touch()
        (self.legacy / 'settings.local.js').write_bytes(b'keep installed settings')
        (self.legacy / 'index.html').write_bytes(b'old index')
        (self.legacy / 'project.json').write_bytes(b'old project')

    def test_only_owned_local_paths_are_remembered(self):
        preference = self.root / installation.LOCAL_FILE
        for value in ('relative', r'C:relative', r'\\invalid.example\share', str(self.engine)):
            preference.write_text(json.dumps({'engine': value}), encoding='utf-8')
            self.assertIsNone(installation.remembered_engine(self.root))
        self.make_legacy()
        self.assertEqual(installation.find_installed(self.root), self.legacy)
        preference.unlink()
        with mock.patch.object(installation, 'standard_engines', return_value=(self.engine,)):
            self.assertEqual(installation.find_installed(self.root), self.legacy)
        preference.write_text(json.dumps({'engine': str(self.engine)}), encoding='utf-8')
        (self.legacy / installation.MARKER).unlink()
        self.assertIsNone(installation.remembered_engine(self.root))
        with mock.patch.object(installation, 'standard_engines', return_value=()):
            self.assertIsNone(installation.find_installed(self.root))

    def test_checked_files_replace_metadata_last_and_keep_existing_settings(self):
        self.make_legacy()
        (self.root / 'settings.local.js').write_bytes(b'new source settings')
        replaced = []
        replace = os.replace

        def watch(source, target):
            replaced.append(Path(target))
            return replace(source, target)

        with mock.patch.object(installation.os, 'replace', side_effect=watch):
            project = installation.install(self.root, self.engine)
        self.assertEqual(project, self.legacy / 'project.json')
        self.assertFalse((self.projects / 'SceneHarbor').exists())
        self.assertEqual([path.name for path in replaced if path.is_relative_to(self.legacy)][-2:],
                         ['index.html', 'project.json'])
        self.assertEqual((self.legacy / 'settings.local.js').read_bytes(), b'keep installed settings')
        self.assertEqual(project.read_bytes(), (self.root / 'project.json').read_bytes())
        self.assertFalse((self.legacy / 'src/keep.local.js').exists())
        self.assertEqual(installation.remembered_engine(self.root), self.engine)

    def test_failed_staging_keeps_previous_installation(self):
        self.make_legacy()
        (self.root / 'preview.jpg').unlink()
        with self.assertRaises(FileNotFoundError):
            installation.install(self.root, self.engine)
        self.assertEqual((self.legacy / 'index.html').read_bytes(), b'old index')
        self.assertEqual((self.legacy / 'project.json').read_bytes(), b'old project')
        self.assertEqual(list(self.projects.iterdir()), [self.legacy])
        self.assertFalse((self.root / installation.LOCAL_FILE).exists())

    def test_fresh_install_and_explicit_restore_protect_other_directories(self):
        clean = self.projects / 'SceneHarbor'
        clean.mkdir(parents=True)
        (clean / 'unrelated.txt').write_bytes(b'leave alone')
        with self.assertRaisesRegex(ValueError, 'Unrelated folder'):
            installation.install(self.root, self.engine)
        self.assertEqual((clean / 'unrelated.txt').read_bytes(), b'leave alone')
        alternate = clean.rename(self.projects / 'Alternate project')
        (alternate / 'project.json').touch()
        self.assertEqual(installation.restore_project(self.engine, alternate.name), alternate / 'project.json')
        for value in ('', '..', '../Alternate project', r'..\Alternate project', 'CON', str(alternate)):
            with self.assertRaises(ValueError):
                installation.restore_project(self.engine, value)
        profile = b'window.BaySettings({"preview":true});\r\n'
        (self.root / 'settings.local.js').write_bytes(profile)
        self.assertEqual(installation.install(self.root, self.engine), clean / 'project.json')
        self.assertTrue((clean / installation.MARKER).is_file())
        self.assertEqual((clean / 'settings.local.js').read_bytes(), profile)

    def copy_manager(self):
        shutil.copyfile(ROOT / 'manager.pyw', self.root / 'manager.pyw')
        for path in (ROOT / 'studio').glob('*.py'):
            shutil.copyfile(path, self.root / 'studio' / path.name)

    def test_pack_with_an_isolated_studio_and_no_saved_engine(self):
        self.copy_manager()
        code = ('import runpy, sys; from studio import installation; '
                'installation.find_installed = lambda *a: sys.exit(71); '
                'sys.argv = ["manager.pyw", "--pack"]; runpy.run_path("manager.pyw", run_name="__main__")')
        subprocess.run([sys.executable, '-B', '-c', code], cwd=self.root, check=True, capture_output=True, timeout=60)
        self.assertIn(b'BayBlocks.load', (self.root / 'blocks.js').read_bytes())
        self.assertTrue((self.root / 'studio-modules.js').is_file())
        self.assertFalse((self.root / installation.LOCAL_FILE).exists())

    @unittest.skipUnless(POWERSHELL, 'Requires Windows PowerShell')
    def test_powershell_files_only_and_restore_leave_engine_unstarted(self):
        self.copy_manager()
        self.make_legacy()
        shutil.copyfile(ROOT / 'install.ps1', self.root / 'install.ps1')
        shutil.copyfile(ROOT / 'tools' / 'sync-scenarios.ps1', self.root / 'tools' / 'sync-scenarios.ps1')
        alternate = self.projects / 'Previous world'
        alternate.mkdir()
        (alternate / 'project.json').touch()

        def invoke(*args):
            command = [POWERSHELL, '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File',
                       str(self.root / 'install.ps1'), '-FilesOnly', *args]
            env = {**os.environ, 'SCENE_HARBOR_RESTORE_PROJECT': alternate.name,
                   'PATH': str(Path(sys.executable).parent) + os.pathsep + os.environ.get('PATH', '')}
            return subprocess.run(command, cwd=self.root.parent, env=env, check=True, capture_output=True,
                                  text=True, errors='replace', timeout=60).stdout.strip()

        self.assertEqual(Path(invoke('-Engine', str(self.engine))), self.legacy / 'project.json')
        self.assertIn(b'<script src="scenarios/example.js"></script>', (self.legacy / 'index.html').read_bytes())
        self.assertEqual((self.legacy / 'settings.local.js').read_bytes(), b'keep installed settings')
        self.assertEqual(Path(invoke('-Restore')), alternate / 'project.json')
        self.assertEqual(Path(invoke('-Restore', '-RestoreProject', 'QuietBay')), self.legacy / 'project.json')


if __name__ == '__main__':
    unittest.main()

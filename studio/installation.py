"""Locate a local Wallpaper Engine installation and stage releases safely."""

import argparse
import ctypes
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile


ROOT = Path(__file__).resolve().parents[1]
LOCAL_FILE = 'installation.local.json'
MARKER = '.quiet-bay'
PROJECT_NAMES = ('SceneHarbor', 'QuietBay')
PROJECT_FILES = ('index.html', 'project.json')
ASSETS = ('characters.js', 'blocks.js', 'preview.jpg', 'LICENSE', 'NOTICE')


def local_path(value):
    """Reject relative paths, device paths, UNC paths and mapped network drives."""
    if not isinstance(value, (str, Path)) or '\0' in str(value):
        raise ValueError('Wallpaper Engine requires an absolute local path')
    path = Path(value)
    if not path.is_absolute():
        raise ValueError('Wallpaper Engine requires an absolute local path')
    if os.name == 'nt' and (not re.fullmatch(r'[A-Za-z]:', path.drive) or
                            ':' in str(path)[2:] or
                            ctypes.windll.kernel32.GetDriveTypeW(path.anchor) not in (2, 3, 6)):
        raise ValueError('Wallpaper Engine requires an absolute local path')
    return path


def engine_path(value):
    engine = local_path(local_path(value).resolve(strict=True))
    executable = engine / 'wallpaper64.exe'
    if not executable.is_file() or executable.resolve(strict=True) != executable:
        raise ValueError(f'Wallpaper Engine not found in {engine}')
    projects = project_directory(engine)
    if projects.resolve() != projects or (projects.exists() and not projects.is_dir()):
        raise ValueError(f'Invalid Wallpaper Engine projects directory: {projects}')
    return engine


def project_directory(engine):
    return engine / 'projects' / 'myprojects'


def has_marker(project):
    if project is None:
        return False
    marker = project / MARKER
    try:
        return marker.is_file() and marker.resolve(strict=True) == marker
    except (OSError, RuntimeError):
        return False


def owned_project(engine):
    projects = project_directory(engine)
    return next((projects / name for name in PROJECT_NAMES if has_marker(projects / name)), None)


def remembered_engine(root):
    file = root / LOCAL_FILE
    try:
        if not file.is_file() or file.resolve(strict=True) != file:
            return None
        with file.open('rb') as stream:
            data = stream.read(4097)
        if len(data) > 4096:
            return None
        data = json.loads(data)
        if not isinstance(data, dict):
            return None
        engine = engine_path(data.get('engine'))
        if owned_project(engine) is not None:
            return engine
    except (OSError, RuntimeError, ValueError):
        pass
    return None


def standard_engines():
    yield Path(r'C:\Program Files\Wallpaper Engine')
    for key in ('ProgramW6432', 'ProgramFiles', 'ProgramFiles(x86)'):
        value = os.environ.get(key)
        if value:
            base = Path(value)
            yield base / 'Wallpaper Engine'
            yield base / 'Steam' / 'steamapps' / 'common' / 'wallpaper_engine'


def find_engine(root, explicit=None, *, marked=False):
    if explicit is not None:
        return engine_path(explicit)
    current = remembered_engine(root)
    if current is not None:
        return current
    first = None
    for candidate in dict.fromkeys(standard_engines()):
        try:
            engine = engine_path(candidate)
        except (OSError, RuntimeError, ValueError):
            continue
        if owned_project(engine) is not None:
            return engine
        if first is None:
            first = engine
    return None if marked else first


def find_installed(root):
    engine = find_engine(Path(root).resolve(), marked=True)
    return owned_project(engine) if engine is not None else None


def remember(root, engine, project):
    if project not in (project_directory(engine) / name for name in PROJECT_NAMES) or not has_marker(project):
        raise ValueError('Missing .quiet-bay marker for the installed project')
    path = root / LOCAL_FILE
    if remembered_engine(root) == engine:
        return
    fd, name = tempfile.mkstemp(prefix='.installation-', suffix='.tmp', dir=root)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as stream:
            json.dump({'engine': str(engine)}, stream, ensure_ascii=True)
            stream.write('\n')
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(name, path)
    finally:
        Path(name).unlink(missing_ok=True)


def restore_project(engine, name):
    if (not name or name in ('.', '..') or name != name.strip(' .') or
            re.search(r'[<>:"/\\|?*\x00-\x1f]', name) or
            re.match(r'^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)', name, re.I)):
        raise ValueError('Choose a project folder with -RestoreProject or SCENE_HARBOR_RESTORE_PROJECT')
    project = project_directory(engine) / name / 'project.json'
    if not project.is_file() or project.resolve(strict=True) != project:
        raise ValueError(f'Missing local project: {project}')
    return project


def release_files(root):
    yield from map(Path, ASSETS)
    for folder in ('src', 'content', 'scenarios'):
        yield from (path.relative_to(root) for path in sorted((root / folder).rglob('*'))
                    if path.is_file() and path.suffix.lower() in ('.js', '.css')
                    and not path.name.lower().endswith('.local.js'))
    yield from map(Path, PROJECT_FILES)


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').digest()


def install(root, engine):
    projects = project_directory(engine)
    dest = owned_project(engine) or projects / PROJECT_NAMES[0]
    existing = dest.exists()
    if dest.resolve() != dest or (existing and not has_marker(dest)):
        raise ValueError(f'Unrelated folder: {dest}')

    projects.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.scene-harbor-', dir=projects) as folder:
        staged = Path(folder) / 'payload'
        files = {}
        for file in release_files(root):
            source, target = root / file, staged / file
            installed = dest / file
            if source.resolve(strict=True) != source or installed.resolve() != installed:
                raise ValueError(f'Linked release file: {file}')
            if installed.exists() and not installed.is_file():
                raise ValueError(f'Invalid target file: {installed}')
            target.parent.mkdir(parents=True, exist_ok=True)
            files[file] = digest(source)
            shutil.copyfile(source, target)
            if digest(target) != files[file]:
                raise OSError(f'Copy failed: {file}')

        if existing:
            if not has_marker(dest):
                raise ValueError(f'Missing .quiet-bay marker: {dest}')
            for file, expected in files.items():
                target = dest / file
                target.parent.mkdir(parents=True, exist_ok=True)
                os.replace(staged / file, target)
                if digest(target) != expected:
                    raise OSError(f'Copy failed: {file}')
        else:
            # The directory appears only after every file is staged and verified.
            (staged / MARKER).touch(exist_ok=False)
            profile = root / 'settings.local.js'
            target = staged / profile.name
            if profile.is_file():
                if profile.resolve(strict=True) != profile:
                    raise ValueError('Linked workspace settings file')
                shutil.copyfile(profile, target)
                if digest(profile) != digest(target):
                    raise OSError('Copy failed: settings.local.js')
            else:
                target.write_bytes(b'window.BaySettings({});\n')
            staged.rename(dest)
    remember(root, engine, dest)
    return dest / 'project.json'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=('locate', 'install', 'restore'))
    parser.add_argument('--engine')
    parser.add_argument('--restore-project')
    args = parser.parse_args()
    try:
        engine = find_engine(ROOT, args.engine)
        if engine is None:
            raise ValueError('Wallpaper Engine not found. Specify its installation directory with -Engine.')
        project = None
        if args.action == 'install':
            project = install(ROOT, engine)
        elif args.action == 'restore':
            project = restore_project(engine, args.restore_project)
        print(json.dumps({'engine': str(engine), 'project': str(project) if project else None}, ensure_ascii=True))
    except (OSError, RuntimeError, ValueError) as error:
        parser.exit(1, f'{error}\n')


if __name__ == '__main__':
    main()

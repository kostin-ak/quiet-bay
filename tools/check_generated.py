"""Verify that a fresh build matches the indexed public archives across zlib versions."""

from io import BytesIO
from pathlib import Path
import subprocess
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
FOLDERS = ('blocks/packs', 'blocks/library', 'blocks/templates')
ARCHIVES = ('.bayblock', '.baychar', '.bayevent', '.baypack', '.bayscene')


def compare(name, committed, current):
    if committed == current:
        return
    if not name.endswith(ARCHIVES):
        raise SystemExit(f'Stale generated file: {name}')
    with ZipFile(BytesIO(committed)) as a, ZipFile(BytesIO(current)) as b:
        if sorted(a.namelist()) != sorted(b.namelist()):
            raise SystemExit(f'Stale file list in {name}')
        for item in a.namelist():
            compare(f'{name}/{item}', a.read(item), b.read(item))


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def main():
    tracked = {p.decode() for p in git('ls-files', '-z', '--', *FOLDERS).split(b'\0')
               if p and p.decode().endswith(ARCHIVES)}
    generated = {p.relative_to(ROOT).as_posix() for folder in FOLDERS for p in (ROOT/folder).glob('*')
                 if p.name.endswith(ARCHIVES) and p.is_file()}
    if not tracked or tracked != generated:
        raise SystemExit(f'Check archive names in the index: {sorted(generated ^ tracked)}')
    changed = git('diff', '--name-only', '-z', '--', *FOLDERS).decode().split('\0')
    for file in sorted(tracked.intersection(changed)):
        compare(file, git('show', ':' + file), (ROOT / file).read_bytes())
    print(f'{len(tracked)} generated archives match their tracked content.')


if __name__ == '__main__':
    main()

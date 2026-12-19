"""Reject local profiles and common private data before producing public files."""
from pathlib import Path
import io
import re
import sys
import zipfile

PRIVATE = re.compile(
    rb'(?i)(?:[a-z]:[\\/]+users[\\/]+(?!public[\\/])|[/]home/[^/\s]+/|'
    rb'github_pat_[a-z0-9_]{20,}|gh[pousr]_[a-z0-9]{25,}|'
    rb'-----BEGIN (?:OPENSSH |RSA |EC )?PRIVATE KEY-----|'
    rb'[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|'
    rb'(?:password|api[_-]?key|secret|token)\s*[:=]\s*["\x27][a-z0-9._-]{16,})'
)
BLOCKED = ('.local.js', '.lnk', '.mdmp', '.tmp', '.log', '.dmp', '.key', '.pem', '.pfx', '.pyc')


def verify(name, data):
    if name.lower().endswith(BLOCKED) or Path(name).name.startswith('.env'):
        raise ValueError(f'Local file excluded from publication: {name}')
    if name.endswith('.baychar'):
        with zipfile.ZipFile(io.BytesIO(data)) as pack:
            for member in pack.infolist():
                if member.file_size > 1024 * 1024 or member.filename.endswith('.baychar'):
                    raise ValueError(f'Unexpected character pack contents: {name}')
                verify(member.filename, pack.read(member))
    elif PRIVATE.search(data):
        raise ValueError(f'Possible private data in {name}. Inspect locally.')


def check(root):
    for path in root.rglob('*'):
        if path.is_symlink():
            raise ValueError('Unexpected symbolic link')
        if path.is_file():
            verify(path.relative_to(root).as_posix(), path.read_bytes())


if __name__ == '__main__':
    check(Path(sys.argv[1]))

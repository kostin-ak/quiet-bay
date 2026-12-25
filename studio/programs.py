"""Package the source of registered brushes, without executing imported JavaScript.

Only unpacked sources listed by the installed content index may be bundled.
All copies are compared byte for byte with those sources. The runtime never
turns the contents of an imported ZIP or a field of a manifest into code.
"""
from functools import lru_cache
import json
import os
from pathlib import Path
import re
import stat

ROOT = Path(__file__).resolve().parents[1]
NAME = re.compile(r'(?:content|scenarios)/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+\.(?:js|css|json|html)')
MAX_FILES = 80
MAX_FILE = 256 * 1024


@lru_cache(maxsize=1)
def studio_packs():
    manifest = ROOT / 'content' / 'studio.json'
    if not manifest.is_file():
        return []
    return json.loads(manifest.read_text(encoding='utf-8'))


@lru_cache(maxsize=1)
def registered():
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    files={x for pack in studio_packs() for key in ('modules','styles','assets') for x in pack.get(key, []) if NAME.fullmatch(x)}
    files.update(x for pack in studio_packs() for x in pack.get('data', {}).values() if NAME.fullmatch(x))
    return frozenset(files) | frozenset(name for name in re.findall(r'(?:src|href)="([^"]+)"', html)
                     if NAME.fullmatch(name))


@lru_cache(maxsize=256)
def source(name):
    if not isinstance(name, str) or name not in registered():
        raise ValueError('Этот модуль отсутствует в поставке Студии')
    path = ROOT / name
    for part in (path, *path.relative_to(ROOT).parents):
        attrs = os.lstat(ROOT / part)
        if stat.S_ISLNK(attrs.st_mode) or getattr(attrs, 'st_file_attributes', 0) & 0x400:
            raise ValueError('Недопустимая ссылка на модуль')
    if not path.is_file() or path.stat().st_size > MAX_FILE:
        raise ValueError('Неверный размер модуля')
    raw = path.read_bytes()
    if not 0 < len(raw) <= MAX_FILE:
        raise ValueError('Пустой или слишком большой модуль')
    return raw


def member(name):
    return MAX_FILE if name.startswith('programs/') and name[9:] in registered() else 0


def check(names):
    if not isinstance(names, list) or len(names) > MAX_FILES or not all(
            isinstance(path, str) and path in registered() for path in names) or len(names) != len(set(names)):
        raise ValueError('Неверный перечень штатных модулей')


def files(block):
    paths = block.get('programs', [])
    check(paths)
    return {'programs/' + path: source(path) for path in paths}


def verify(block, members):
    for name, trusted in files(block).items():
        if members.pop(name, None) != trusted:
            raise ValueError('Версия модуля отличается от установленной. Обновите Студию или пакет')
    if any(name.startswith('programs/') for name in members):
        raise ValueError('В архиве обнаружен модуль без описания')

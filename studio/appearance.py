"""Check portable scene settings against the schema shipped with Studio."""
from functools import lru_cache
import re

from . import blockpack as bp, programs


@lru_cache(maxsize=1)
def _schema(root):
    return bp.read_json(bp.runtime_file(root, 'content/bay/appearance.json', 32 * 1024))


def _matches(value, spec):
    if isinstance(spec, dict):
        return (isinstance(value, dict) and value.keys() <= spec.keys()
                and all(_matches(item, spec[key]) for key, item in value.items()))
    if isinstance(spec, list):
        if len(spec) == 2 and all(bp.number(n) for n in spec):
            return bp.number(value, *spec)
        return isinstance(value, str) and value in spec
    if spec == 'bool':
        return type(value) is bool
    if spec == 'color':
        return isinstance(value, str) and re.fullmatch(r'#[0-9a-fA-F]{6}', value) is not None
    if spec == 'colors4':
        return isinstance(value, list) and len(value) == 4 and all(_matches(v, 'color') for v in value)
    return False


def validate(value):
    bp.require(_matches(value, _schema(programs.ROOT)),
               'В оформлении сцены есть неизвестные настройки или недопустимые значения')

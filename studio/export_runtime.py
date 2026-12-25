"""Resolve standalone wallpaper dependencies without bundling Scene Harbor Studio."""

import io
import re
import xml.etree.ElementTree as ET
import zipfile

from . import baypack, blockpack as bp


def dependencies(renderers):
    # Only the installed distribution can declare independently usable modules.
    # An imported block cannot extend the list of scripts copied into the player.
    registry = bp.read_json(bp.runtime_file(bp.programs.ROOT, 'content/runtime.json'))
    if not renderers <= registry.keys():
        return None
    paths = {path for name in renderers for path in registry[name]}
    bp.require(paths <= bp.programs.registered(), 'Проверьте зависимости автономных модулей')
    return paths


RESOURCE_TAG = re.compile(r'<script\b[^>]*>\s*</script\s*>|<link\b[^>]*>', re.I)


class CharacterConsent(ValueError):
    """Report required local models before opening any of them."""

    def __init__(self, models):
        self.characters = sorted(models)
        super().__init__('Подтвердите экспорт локальных персонажей «' + '», «'.join(self.characters) + '»')


def minimal_source(path, extras):
    return (path.startswith(('src/', 'content/environment/')) or path in extras
            or path in {'blocks.js', bp.WALLPAPER_SETTINGS})


def cover(root, project):
    """Use a shipped scene thumbnail without capturing a screen or a Studio session."""
    key = project.get('id')
    if bp.valid_id(key):
        template = f'blocks/templates/{key}.bayscene'
        image = f'studio/blocks/covers/{key}.jpg'
        if (root / template).is_file() and (root / image).is_file():
            original, _ = bp.unpack_scene(bp.runtime_file(root, template, bp.MAX_SCENE), template=True)
            if original.get('id') == key and bp.dependencies(project) == bp.dependencies(original):
                return bp.clean_jpg(bp.runtime_file(root, image))
    return bp.clean_jpg(bp.runtime_file(root, 'preview.jpg'))


def prune(page, extras):
    # The source document is the local, trusted player shell. Parse each include
    # with the same allowlist as the final page. Reject any unpruned references.
    def keep(match):
        references = bp.RuntimeReferences()
        references.feed(match[0])
        references.close()
        if all(minimal_source(name, extras) for name in references.files):
            return match[0]
        return ''

    page = RESOURCE_TAG.sub(keep, page)
    page = re.sub(r'\s*<!-- scenarios:(?:start|end) -->', '', page)
    return re.sub(r'(?:[ \t]*\r?\n){2,}', '\n', page)


def verified_block(root, value, installed, sources):
    """Use the verified archive bytes, with a round trip for unsaved overrides."""
    archive = None
    if installed and value.get('programs'):
        key = value['id']
        bp.require(bp.valid_id(key))
        for folder in ('library', 'local'):
            path = bp.library_folder(root, folder) / (key + '.bayblock')
            if not path.is_file():
                continue
            archive = bp.read_path(path, bp.MAX_BLOCK)
            normal = bp.unpack_block(archive)
            if bp.json_bytes(normal) != bp.json_bytes(value):
                raise bp.Conflict(f'Блок «{key}» изменился. Откройте проект заново')
            break
    if archive is None:
        archive = bp.pack_block(value)
        normal = bp.unpack_block(archive)
    if normal.get('programs'):
        # unpack_block has matched each declared module to the trusted local
        # registry, byte for byte. Never copy unlisted ZIP members to the player.
        with zipfile.ZipFile(io.BytesIO(archive)) as package:
            for name in normal['programs']:
                if name not in sources:
                    sources[name] = package.read('programs/' + name)
    return normal


def approved_models(values):
    bp.require(isinstance(values, (list, tuple)) and len(values) <= 96 and all(
        bp.valid_id(key) and baypack.KEY.fullmatch(key) for key in values) and len(values) == len(set(values)),
        'Неверный список разрешённых персонажей')
    return set(values)


def bundled_cast(sources):
    """A loose SVG alone cannot authorize exporting someone's local model."""
    catalog = bp.library_folder(bp.programs.ROOT, 'library')
    names = set()
    for path in sources.glob('*.svg'):
        key = path.stem
        if not bp.valid_id(key) or not baypack.KEY.fullmatch(key):
            continue
        declaration = catalog / ('actor-' + key + '.bayblock')
        if declaration.is_file() and not bp.reparse_point(declaration):
            names.add(key)
    return names


def rule_models(project):
    models = set()
    rules = project.get('rules', {})
    bp.require(isinstance(rules, dict), 'Неверный список правил сценариев')
    for rule in rules.values():
        bp.require(isinstance(rule, dict), 'Неверное правило персонажа')
        cast, tracks = rule.get('cast') or [], rule.get('tracks') or []
        bp.require(isinstance(cast, list) and isinstance(tracks, list), 'Проверьте участников сценария')
        for member in [rule, rule.get('route'), *cast, *tracks]:
            if isinstance(member, dict) and 'actor' in member:
                key = member['actor']
                bp.require(bp.valid_id(key) and baypack.KEY.fullmatch(key), 'Неверный ID участника сценария')
                models.add(key)
    return models


def local_model(root, key):
    # A user opts into exact IDs, not a directory scan. The file and the
    # embedded model must both identify the authorized character.
    from . import collection

    for suffix in ('.baychar', '.svg'):
        name = f'characters/{key}{suffix}'
        if not (root / name).is_file():
            continue
        raw = bp.runtime_file(root, name, baypack.MAX_PACK)
        try:
            if suffix == '.svg':
                raw = baypack.pack(raw.decode('utf-8-sig'))
            model = collection._rig(raw)
            bp.require(model['id'] == key)
        except (ValueError, KeyError, TypeError, ET.ParseError, RecursionError, OverflowError) as exc:
            raise ValueError(f'Проверьте файл и ID персонажа «{key}»') from exc
        return model['svg']
    raise ValueError(f'Не найден файл персонажа «{key}»')

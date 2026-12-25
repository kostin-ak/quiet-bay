"""Portable groups of assets. A collection never carries a profile or an install path."""

from contextlib import ExitStack
from hashlib import sha256
import io
import os
import re
import xml.etree.ElementTree as ET
import zipfile

from . import baypack as rigs, blockpack as bp, export_runtime
from .blockpack import require


MAX_PACK = 8 * 1024 * 1024
MAX_REQUEST = 12 * 1024 * 1024
MAX_CONTENT = 24 * 1024 * 1024
MAX_RECORD = 8 * 1024 * 1024
MAX_INDEX = 512 * 1024
MAX_WEB_FILE = 96 * 1024
MAX_WEB_TOTAL = 768 * 1024
PANEL_FILES = ('html', 'css', 'js')
PANEL_MEMBER = re.compile(r'panels/([a-z][a-z0-9_-]{0,63})/panel\.(?:html|css|js)')
BINDING_KEY = re.compile(r'[A-Za-z_$][A-Za-z0-9_$]{0,63}')
LIMITS = {'blocks': 256, 'characters': 96, 'scenes': 32, 'events': 128}
SUFFIXES = {'blocks': '.bayblock', 'characters': '.baychar', 'scenes': '.bayscene', 'events': '.bayevent'}
META = {'version', 'id', 'title', 'description', 'author'}
INDEX_FIELDS = META | LIMITS.keys() | {'panels'}
RECORD_FIELDS = META | {'blocks', 'characters', 'templates', 'events', 'panels'}
ENDPOINTS = {f'/api/packs/{action}' for action in ('review', 'export', 'unpack', 'install', 'list')}


TRANSFORM = {
    'x': ('range', -100000, 100000), 'y': ('range', -100000, 100000),
    'rotation': ('range', -100000, 100000), 'scaleX': ('range', -32, 32),
    'scaleY': ('range', -32, 32), 'opacity': ('range', 0, 1), 'visible': ('toggle', 0, 1),
}
BUTTON_FIELDS = {
    'control': {'block', 'property', 'layer'}, 'preset': {'block', 'property', 'layer', 'value'},
    'add': {'block'}, 'scene': {'scene'}, 'event': {'event'},
}


def _control(block, item):
    key = item['property']
    control = next((entry for entry in block.get('controls', []) if entry['key'] == key), None)
    if not control and key in TRANSFORM:
        kind, minimum, maximum = TRANSFORM[key]
        control = {'type': kind, 'min': minimum, 'max': maximum}
    require(control, f'Нет свойства «{key}» в блоке «{block["id"]}»')
    if item['kind'] != 'preset':
        return
    value, kind = item['value'], control['type']
    if kind == 'range':
        valid = bp.number(value, control['min'], control['max'])
    elif kind == 'toggle':
        valid = type(value) is bool
    elif kind == 'color':
        valid = isinstance(value, str) and re.fullmatch(r'#[a-fA-F0-9]{6}(?:[a-fA-F0-9]{2})?', value)
    elif kind == 'select':
        valid = any(value == option[0] and isinstance(value, bool) == isinstance(option[0], bool)
                    for option in control['options'])
    else:
        valid = bp.string(value, 1024)
    require(valid, f'Проверьте значение кнопки «{item["label"]}»')


def _web_size(web):
    require(isinstance(web, dict) and web.keys() == set(PANEL_FILES), 'Нужны HTML, CSS и JS веб-панели')
    total = 0
    for kind in PANEL_FILES:
        text = web[kind]
        require(bp.string(text, MAX_WEB_FILE, nonempty=kind == 'html'), 'Проверьте исходники веб-панели')
        size = len(text.encode('utf-8'))
        require(size <= MAX_WEB_FILE, 'Файл веб-панели больше 96 КиБ')
        total += size
    return total


def _groups(panel):
    """Return one group of bindings or the individual sections of a declarative panel."""
    if 'web' in panel:
        bindings = panel.get('bindings')
        require(isinstance(bindings, list) and len(bindings) <= 64, 'В веб-панели допускается до 64 привязок')
        keys = set()
        for item in bindings:
            require(isinstance(item, dict) and isinstance(item.get('key'), str)
                    and BINDING_KEY.fullmatch(item['key']) and item['key'] not in bp.BAD_FIELDS
                    and item['key'] not in keys, 'Неверный или повторяющийся ключ привязки')
            keys.add(item['key'])
        return [bindings]
    sections = panel.get('sections')
    require(isinstance(sections, list) and 1 <= len(sections) <= 16, 'В панели должно быть от 1 до 16 разделов')
    for section in sections:
        require(isinstance(section, dict) and section.keys() == {'title', 'items'}
                and bp.string(section['title'], 160, nonempty=True), 'Неверный раздел панели')
        require(isinstance(section['items'], list) and 1 <= len(section['items']) <= 64,
                'В разделе должно быть от 1 до 64 элементов')
    return [section['items'] for section in sections]


def _panels(panels, scenes, events, blocks=None, remap=None):
    """Check references, never evaluating a panel's opaque source strings."""
    ids, used, total, web_bytes = set(), set(), 0, 0
    require(isinstance(panels, list) and len(panels) <= 16, 'В паке допускается до 16 панелей')
    for panel in panels:
        require(isinstance(panel, dict) and bp.valid_id(panel.get('id')) and panel['id'] not in ids
                and bp.string(panel.get('title'), 160, nonempty=True)
                and bp.string(panel.get('description', ''), 4096), 'Неверная панель пака')
        ids.add(panel['id'])
        header_fields = {'id', 'title', 'description'}
        labels = {'kind', 'label'}
        if 'web' in panel:
            header_fields.update(('web', 'bindings'))
            labels.add('key')
            web_bytes += _web_size(panel['web'])
            require(web_bytes <= MAX_WEB_TOTAL, 'Общий объём веб-панелей больше 768 КиБ')
        else:
            header_fields.add('sections')
        require(panel.keys() <= header_fields, 'Неизвестное поле панели')
        for items in _groups(panel):
            total += len(items)
            require(total <= 512, 'Максимум 512 элементов управления на пак')
            for item in items:
                require(isinstance(item, dict) and bp.string(item.get('label'), 160, nonempty=True)
                        and isinstance(item.get('kind'), str) and item['kind'] in BUTTON_FIELDS,
                        'Неверный элемент панели')
                fields = BUTTON_FIELDS[item['kind']]
                require(fields - {'layer'} <= item.keys() <= fields | labels, 'Неверные поля элемента панели')
                for key in ('scene', 'event', 'block', 'layer'):
                    if key not in item:
                        continue
                    target = item[key]
                    require(bp.valid_id(target), 'Неверная ссылка в панели')
                    if key == 'scene':
                        require(target in scenes, f'Нет сцены «{target}» в паке')
                    elif key == 'event':
                        require(target in events, f'Нет события «{target}» в паке')
                    elif key == 'block':
                        used.add(target)
                        require(blocks is None or target in blocks, f'Нет блока «{target}» в паке')
                    if remap and key != 'layer':
                        item[key] = remap[key].get(target, target)
                if 'property' in item:
                    require(bp.field(item['property']), 'Проверьте имя свойства панели')
                    if blocks is not None:
                        _control(blocks[item['block']], item)
    return used


def _header(data):
    require(type(data.get('version')) is int and data['version'] == 1, 'Неподдерживаемая версия пака')
    require(bp.valid_id(data.get('id')), 'Неверный ID пака')
    require(bp.string(data.get('title'), 160, nonempty=True), 'Укажите название пака')
    require(bp.string(data.get('description', ''), 4096) and bp.string(data.get('author', ''), 160),
            'Проверьте описание и автора пака')
    return {key: data.get(key, '') for key in META}


def _items(data, kind):
    items = data.get(kind, [])
    require(isinstance(items, list) and len(items) <= LIMITS[kind], f'Слишком много элементов в {kind}')
    return items


def _ids(data, kind):
    items = _items(data, kind)
    require(all(bp.valid_id(key) and (kind != 'characters' or rigs.KEY.fullmatch(key)) for key in items)
            and len(set(items)) == len(items), f'Неверный или повторяющийся ID в {kind}')
    return items


def _project(value, event):
    bp.validate_project(value)
    if event:
        require(value.get('events') or value.get('rules'), 'В .bayevent нет событий или маршрутов')
    return value


def _filename(kind, key):
    return f'{kind}/{key}{SUFFIXES[kind]}'


def _web_path(key, kind):
    return f'panels/{key}/panel.{kind}'


def _archive_panels(panels, files):
    result = []
    for panel in panels:
        if 'web' not in panel:
            result.append(panel)
            continue
        result.append({**panel, 'web': True})
        for kind in PANEL_FILES:
            files[_web_path(panel['id'], kind)] = panel['web'][kind].encode('utf-8')
    return result


def _load_panels(index, files, expected):
    # External source files live solely inside the ZIP. The authenticated library
    # API returns them as strings. No HTML or script is written to a web root.
    panels = index.get('panels', [])
    require(isinstance(panels, list) and len(panels) <= 16, 'Неверный список панелей')
    for panel in panels:
        require(isinstance(panel, dict) and bp.valid_id(panel.get('id')), 'Неверная панель')
        if 'web' not in panel:
            continue
        require(panel['web'] is True, 'В pack.json укажите web: true, исходники панели положите в panels/')
        source = {}
        for kind in PANEL_FILES:
            path = _web_path(panel['id'], kind)
            require(path in files, f'Отсутствует файл «{path}»')
            expected.add(path)
            try:
                source[kind] = files[path].decode('utf-8')
            except UnicodeError as exc:
                raise ValueError(f'Проверьте кодировку UTF-8 в «{path}»') from exc
        panel['web'] = source


def _member_limit(name):
    if name == 'pack.json':
        return MAX_INDEX
    match = PANEL_MEMBER.fullmatch(name)
    if match and bp.valid_id(match[1]):
        return MAX_WEB_FILE
    group, _, base = name.partition('/')
    key, _, extension = base.rpartition('.')
    if not bp.valid_id(key) or '.' + extension != SUFFIXES.get(group):
        return 0
    return {'characters': rigs.MAX_PACK, 'blocks': bp.MAX_BLOCK}.get(group, bp.MAX_SCENE)


# The character format allows metadata and bones beyond a static SVG. Match the
# Canvas interpreter's subset. The model never becomes a DOM node in the page.
def _numbers(value, count):
    parts = value.replace(',', ' ').split()
    require(len(parts) == count and all(abs(float(x)) <= 4096 for x in parts), 'Неверные координаты модели')
    return [float(x) for x in parts]


def _animation(profile):
    if 'habits' in profile:
        require(isinstance(profile['habits'], list) and all(isinstance(item, str) and rigs.KEY.fullmatch(item)
                for item in profile['habits']), 'Проверьте повадки персонажа')
    for key in ('speed', 'scale', 'stride', 'period', 'lift', 'swing', 'print', 'alertness'):
        require(key not in profile or bp.number(profile[key]), 'Проверьте параметры анимации')
    clips = profile.get('clips', {})
    require(isinstance(clips, dict) and len(clips) <= 48, 'Недопустимый набор клипов')
    for key, clip in clips.items():
        require(rigs.KEY.fullmatch(key) and isinstance(clip, dict) and bp.string(clip.get('title'), 60)
                and bp.number(clip.get('seconds'), 0.15, 120) and isinstance(clip.get('bones', {}), dict),
                'Неверный клип персонажа')
        for frames in clip.get('bones', {}).values():
            require(isinstance(frames, list) and 2 <= len(frames) <= 128 and all(
                isinstance(frame, list) and len(frame) == 4 and all(bp.number(v, -4096, 4096) for v in frame)
                for frame in frames), 'Неверные ключевые кадры')
            require(frames[0][0] == 0 and frames[-1][0] == 1
                    and all(a[0] <= b[0] for a, b in zip(frames, frames[1:])), 'Неверное время ключевых кадров')


def _rig(package):
    members = bp.read_archive(package, max_size=rigs.MAX_PACK, max_content=rigs.MAX_FILE * len(rigs.FILES),
                              max_members=len(rigs.FILES),
                              member_limit=lambda name: rigs.MAX_FILE if name in rigs.FILES else 0)
    for name, raw in members.items():
        if name.endswith('.json'):
            bp.data_tree(bp.read_json(raw))
    svg = rigs.checked(package)
    node = rigs.xml(svg)
    _animation(bp.read_json(node[0].text.encode()))
    key, title = node.get('data-id'), node.get('data-name', '').strip()
    require(bp.valid_id(key) and rigs.KEY.fullmatch(key) and bp.string(title, 48, nonempty=True)
            and not re.search(r'[<>&"\']', title), 'Неверный ID или имя персонажа')
    _, _, w, h = _numbers(node.get('viewBox', ''), 4)
    require(w > 0 and h > 0, 'Проверьте viewBox персонажа')
    stack = [(node, 0)]
    shapes = count = 0
    while stack:
        el, depth = stack.pop()
        count += 1
        require(count <= 515 and depth < 20, 'Слишком сложная модель персонажа')
        tag = el.tag.removeprefix(bp.SVG_NS)
        require(tag in {'svg', 'g', 'path', 'ellipse', 'circle', 'rect', 'metadata', 'title', 'desc'},
                'Небезопасный элемент модели персонажа')
        if tag in {'path', 'ellipse', 'circle', 'rect'}:
            shapes += 1
        if tag == 'path':
            require(el.get('d', '').lstrip().startswith(('M', 'm')), 'Неверный контур персонажа')
        for attr, value in el.attrib.items():
            require(not re.search(r'^(on|style$|transform$|href$|filter$|mask$|clip-path$)|[{}:]',
                                  attr, flags=re.I), 'Небезопасный атрибут персонажа')
            if attr in {'fill', 'stroke', 'data-winter'}:
                require(re.fullmatch(r'none|#[a-fA-F0-9]{3}(?:[a-fA-F0-9]{3})?', value),
                        'Для персонажа нужен сплошной цвет')
        if 'data-bone' in el.attrib:
            require(re.fullmatch(r'[a-zA-Z][a-zA-Z0-9_-]{0,39}', el.get('data-bone'))
                    and el.get('data-bone') not in bp.BAD_FIELDS, 'Недопустимая кость')
            _numbers(el.get('data-pivot', ''), 2)
        stack.extend((child, depth + 1) for child in el)
    require(shapes, 'В персонаже нет геометрии')
    return {'id': key, 'title': title, 'svg': svg}


def _character_catalog(root):
    folder = root / 'characters'
    require(not bp.reparse_point(folder), 'Небезопасный путь к персонажам')
    models, occupied = {}, set()
    if folder.is_dir():
        for path in sorted(folder.iterdir()):
            if path.suffix.lower() not in ('.baychar', '.svg'):
                continue
            stem = path.stem.lower()
            occupied.add(stem)
            try:
                raw = bp.read_path(path, rigs.MAX_PACK)
                if path.suffix.lower() == '.svg':
                    raw = rigs.pack(raw.decode('utf-8-sig'))
                try:
                    model = _rig(raw)
                except ValueError:
                    # A legacy file can expose an ID different from its filename.
                    # Reserve it even when the stricter exchange format rejects its contents.
                    legacy_id = rigs.xml(rigs.checked(raw)).get('data-id')
                    if bp.valid_id(legacy_id):
                        occupied.add(legacy_id)
                    continue
            except (OSError, ValueError, KeyError, TypeError, ET.ParseError, RecursionError, OverflowError):
                continue
            key = model['id']
            occupied.add(key)
            models.setdefault(key, model)
    return models, occupied


def _actors(blocks, projects, rename=None, *, panels=()):
    """Use one traversal for dependency discovery and for collision remapping."""
    refs = set()

    def reference(data, key):
        if not isinstance(data, dict) or key not in data:
            return
        value = data[key]
        require(bp.valid_id(value) and rigs.KEY.fullmatch(value), 'Неверная ссылка на персонажа')
        refs.add(value)
        if rename and value in rename:
            data[key] = rename[value]

    def actions(events, ids):
        for event in events:
            for action in event.get('actions', []):
                if action['target'] in ids:
                    for side in ('from', 'to'):
                        reference(action.get(side), 'item')

    def variants(obj):
        for rule in obj.get('variants', []):
            reference(rule.get('set'), 'item')

    for block in blocks.values():
        if block['renderer'] == 'actor':
            reference(block.get('defaults'), 'item')
            variants(block)
            actions(block.get('events', []), {'self'})
            for control in block.get('controls', []):
                if control['key'] == 'item':
                    for pair in control.get('options', []):
                        value = {'item': pair[0]}
                        reference(value, 'item')
                        pair[0] = value['item']
    for panel in panels:
        for items in _groups(panel):
            for item in items:
                if (item['kind'] == 'preset' and item['property'] == 'item'
                        and blocks[item['block']]['renderer'] == 'actor'):
                    reference(item, 'value')
    shared = False
    for project in projects:
        actor_layers = set()
        for layer in project['layers']:
            if blocks[layer['block']]['renderer'] == 'actor':
                actor_layers.add(layer['id'])
                variants(layer)
                reference(layer.get('params'), 'item')
        actions(project.get('events', []), actor_layers)
        for rule in project.get('rules', {}).values():
            require(isinstance(rule, dict), 'Неверное правило персонажа')
            reference(rule, 'actor')
            reference(rule.get('route'), 'actor')
            for group in ('cast', 'tracks'):
                participants = rule.get(group, [])
                require(isinstance(participants, list), 'Проверьте список участников сценария')
                for actor in participants:
                    reference(actor, 'actor')
        if rename is None:
            direct, needs_cast = bp.actor_items(project, blocks)
            refs.update(direct)
            shared |= needs_cast
    return refs, shared


def _selected_projects(data, kind):
    projects = {}
    for value in _items(data, kind):
        project = _project(value, kind == 'events')
        key = project.get('id')
        if not key and kind == 'events' and len(project.get('events', [])) == 1:
            key = project['events'][0]['id']
        key = key or f'{kind}-' + sha256(bp.json_bytes(project)).hexdigest()[:12]
        if key in projects:
            key = key[:51] + '-' + sha256(bp.json_bytes(project)).hexdigest()[:12]
        require(key not in projects, 'В паке два одинаковых проекта')
        projects[key] = _project({**project, 'id': key}, kind == 'events')
    return projects


def _portable(block):
    if 'assets' not in block:
        return block
    return {**block, 'assets': {name: bp.clean_image(name, data) for name, data in block['assets'].items()}}


def _models(root, requested, shared):
    """Only registered actors are implicit. Read other models by exact ID."""
    models, personal = {}, set()
    if not requested and not shared:
        return models, personal
    sources = root / 'characters/sources'
    require(not bp.reparse_point(sources.parent) and not bp.reparse_point(sources),
            'Небезопасный путь к исходным моделям')
    stock = export_runtime.bundled_cast(sources)
    if not shared:
        stock &= requested
    require(len(requested | stock) <= LIMITS['characters'], 'Слишком много персонажей')
    for key in sorted(stock):
        source = bp.read_path(sources / (key + '.svg'), rigs.MAX_FILE).decode('utf-8-sig')
        model = _rig(rigs.pack(source))
        require(model['id'] == key, 'Несовпадение ID штатного персонажа')
        models[key] = model['svg']
    for key in sorted(requested):
        require(rigs.KEY.fullmatch(key), 'Неверный ID персонажа')
        svg = export_runtime.local_model(root, key)
        if models.get(key) != svg:
            personal.add(key)
        models[key] = svg
    return models, personal


def export(root, data, *, review=False, approved=None, receipt=None):
    """Build tools call directly. HTTP callers must approve the reviewed local models."""
    require(isinstance(data, dict) and data.keys() <= INDEX_FIELDS, 'Неверный запрос на экспорт пака')
    index = _header({'version': 1, **data})
    blocks = set(_ids(data, 'blocks'))
    characters = set(_ids(data, 'characters'))
    scenes = _selected_projects(data, 'scenes')
    events = _selected_projects(data, 'events')
    projects = [*scenes.values(), *events.values()]
    index['panels'] = data.get('panels', [])
    blocks.update(_panels(index['panels'], scenes, events))
    require(blocks or characters or projects or any('web' in p for p in index['panels']),
            'Сначала выберите содержимое пака')
    for group, items in [('scenes', scenes), ('events', events)]:
        index[group] = sorted(items)
        for project in items.values():
            blocks.update(bp.dependencies(project))
    library = bp.catalog(root).blocks if blocks else {}
    for missing in sorted(blocks - library.keys()):
        raise ValueError(f'Отсутствует блок «{missing}»')
    index['blocks'] = sorted(blocks)
    _ids(index, 'blocks')
    selected = {key: _portable(library[key]) for key in index['blocks']}
    _panels(index['panels'], scenes, events, selected)
    direct, shared = _actors(selected, projects, panels=index['panels'])
    models, personal = _models(root, characters | direct, shared)
    index['characters'] = sorted(models)
    _ids(index, 'characters')
    # Bind approval to the actual model contents, even if an ID is reused after review.
    stamp = sha256(bp.json_bytes({k: models[k] for k in personal})).hexdigest() if personal else None
    if review:
        return {'blocks': index['blocks'], 'characters': index['characters'], 'receipt': stamp,
                'personal': [{'id': key, 'title': rigs.xml(models[key]).get('data-name'), 'required': key in direct}
                             for key in sorted(personal)]}
    if approved is not None:
        require(approved == personal, 'Подтвердите состав личных моделей перед экспортом')
        if personal and receipt != stamp:
            raise bp.Conflict('Модель изменилась. Проверьте состав пака ещё раз')
    files = {_filename('blocks', key): bp.pack_block(block) for key, block in selected.items()}
    for group, items in [('scenes', scenes), ('events', events)]:
        for key, project in items.items():
            files[_filename(group, key)] = bp.write_archive({'scene.json': bp.json_bytes(project)}, bp.MAX_SCENE)
    for key, svg in models.items():
        files[_filename('characters', key)] = rigs.pack(svg)
    index['panels'] = _archive_panels(index['panels'], files)
    files['pack.json'] = bp.json_bytes(index)
    archive = bp.write_archive(files, MAX_PACK)
    # A pack that would exceed the reader's aggregate limits must never be offered for download.
    unpack(archive)
    return archive


def unpack(archive):
    files = bp.read_archive(archive, max_size=MAX_PACK, max_content=MAX_REQUEST,
                            max_members=sum(LIMITS.values()) + 1 + 16 * len(PANEL_FILES), member_limit=_member_limit,
                            allow_empty=lambda name: PANEL_MEMBER.fullmatch(name) and name.endswith(('.css', '.js')))
    require('pack.json' in files, 'В паке отсутствует pack.json')
    index = bp.read_json(files.pop('pack.json'))
    require(isinstance(index, dict) and index.keys() <= INDEX_FIELDS, 'Неверное оглавление пака')
    head = _header(index)
    expected = {_filename(group, key) for group in LIMITS for key in _ids(index, group)}
    _load_panels(index, files, expected)
    require(expected and expected == files.keys(), 'Состав архива не совпадает с оглавлением пака')
    contents = {}
    total = 0
    for kind in LIMITS:
        items = {}
        for key in sorted(index.get(kind, [])):
            raw = files.pop(_filename(kind, key))
            if kind == 'characters':
                value = _rig(raw)
            elif kind == 'blocks':
                value = bp.unpack_block(raw)
            else:
                value, duplicates = bp.unpack_scene(raw, template=True)
                require(not duplicates, 'Вложенная сцена должна ссылаться на общие блоки пака')
                _project(value, kind == 'events')
            require(value.get('id') == key, f'Несовпадение ID в {_filename(kind, key)}')
            items[key] = value
            # Nested ZIP files have already passed the individual format checks.
            # Include trusted source files too, even though manifests reference them by name.
            with zipfile.ZipFile(io.BytesIO(raw)) as nested:
                total += max(len(bp.json_bytes(value)), sum(entry.file_size for entry in nested.infolist()))
            require(total <= MAX_CONTENT, 'Слишком большой объём распакованных данных')
        contents['templates' if kind == 'scenes' else kind] = items
    blocks = contents['blocks']
    projects = [*contents['templates'].values(), *contents['events'].values()]
    for project in projects:
        require(bp.dependencies(project) <= blocks.keys(), 'В паке отсутствует блок сцены')
    panels = index.get('panels', [])
    _panels(panels, contents['templates'], contents['events'], blocks)
    actors, _ = _actors(blocks, projects, panels=panels)
    require(actors <= contents['characters'].keys(), 'В паке отсутствует персонаж сцены')
    shelf_entry = {**index, 'templates': list(contents['templates'].values()), 'events': list(contents['events'].values())}
    shelf_entry.pop('scenes', None)
    require(len(bp.json_bytes(shelf_entry)) <= MAX_RECORD, 'Слишком большой каталог сцен в паке')
    return {**head, **contents, 'panels': panels}


def _shelf(root):
    folder = bp.library_folder(root, 'local') / 'packs'
    require(not bp.reparse_point(folder), 'Небезопасный путь к локальным пакам')
    return folder


def _check_record(record, key):
    require(isinstance(record, dict) and record.keys() == RECORD_FIELDS and record['id'] == key)
    _header(record)
    _ids(record, 'characters')
    blocks = _ids(record, 'blocks')
    for kind in ('templates', 'events'):
        entries = record[kind]
        require(isinstance(entries, list) and len(entries) <= LIMITS['scenes' if kind == 'templates' else kind])
        for project in entries:
            _project(project, kind == 'events')
            require(project.get('id') and bp.dependencies(project) <= set(blocks))
    _panels(record['panels'], {p['id'] for p in record['templates']}, {p['id'] for p in record['events']})
    require(len(bp.json_bytes(record)) <= MAX_RECORD, 'Слишком большой каталог сцен в паке')


def _shelf_index(root):
    records, occupied = {}, set()
    folder = _shelf(root)
    if folder.is_dir():
        for path in sorted(folder.iterdir()):
            if path.suffix.lower() != '.json' or not bp.valid_id(path.stem.lower()):
                continue
            occupied.add(path.stem.lower())
            try:
                record = bp.read_json(bp.read_path(path, MAX_RECORD))
                _check_record(record, path.stem)
                records[path.stem] = record
            except (OSError, ValueError):
                continue
    return records, occupied


def installed_packs(root):
    records, _ = _shelf_index(root)
    return [{**record, 'templates': [p['id'] for p in record['templates']]} for record in records.values()]


def add_templates(root, catalog):
    """Populate the normal template picker from installed collections, without modifying built-ins."""
    try:
        records, _ = _shelf_index(root)
    except (ValueError, OSError):
        return
    seen = {project.get('id') for project in catalog.templates}
    for record in records.values():
        for project in record['templates']:
            if project['id'] not in seen and bp.dependencies(project) <= catalog.blocks.keys():
                seen.add(project['id'])
                catalog.templates.append(project)


def _with_id(kind, value, key):
    renamed = {**value, 'id': key}
    if kind == 'characters':
        node = rigs.xml(value['svg'])
        node.set('data-id', key)
        renamed = _rig(rigs.pack(ET.tostring(node, encoding='unicode')))
    return renamed


def _resolve(kind, incoming, current, occupied, renamed, reused):
    """Reuse identical resources. A content suffix makes repeated imports idempotent."""
    taken = occupied | incoming.keys()
    mapping, result = {}, {}
    for original, value in incoming.items():
        name = original
        if original in occupied and bp.json_bytes(value) != bp.json_bytes(current.get(original)):
            digest = sha256(bp.json_bytes(value)).hexdigest()[:10]
            limit = 48 if kind == 'characters' else 64
            for number in range(1, LIMITS['blocks'] + 2):
                suffix = '-' + digest + (f'-{number}' if number > 1 else '')
                name = original[:limit-len(suffix)] + suffix
                replacement = _with_id(kind, value, name)
                if name not in taken or (name in current and name not in incoming and name not in result
                                         and bp.json_bytes(replacement) == bp.json_bytes(current[name])):
                    value = replacement
                    break
            else:
                raise bp.Conflict(f'Не удалось найти свободный ID «{original}»')
            mapping[original] = name
            renamed.append({'kind': kind, 'from': original, 'to': name})
        if name in current:
            reused[kind].append(name)
        taken.add(name)
        result[name] = value
    return mapping, result


def _record(result):
    return {**{field: result[field] for field in META}, 'panels': result['panels'],
            'blocks': [b['id'] for b in result['blocks']], 'characters': [c['id'] for c in result['characters']],
            'templates': result['templates'], 'events': result['events']}


def preview(root, archive):
    pack = unpack(archive)
    catalog = bp.catalog(root)
    records, names = _shelf_index(root)
    reused = {kind: [] for kind in ('blocks', 'characters', 'templates', 'events', 'packs')}
    renamed = []
    models, occupied = _character_catalog(root) if pack['characters'] else ({}, set())
    characters, rigs_in_pack = _resolve('characters', pack['characters'], models, occupied, renamed, reused)
    projects = [*pack['templates'].values(), *pack['events'].values()]
    if characters:
        _actors(pack['blocks'], projects, characters, panels=pack['panels'])
    mapping, blocks = _resolve('blocks', pack['blocks'], catalog.blocks, catalog.occupied, renamed, reused)
    for project in projects:
        for layer in project['layers']:
            layer['block'] = mapping.get(layer['block'], layer['block'])
    templates = {p['id']: p for p in catalog.templates if p.get('id')}
    events = {p['id']: p for record in records.values() for p in record['events']}
    remap = {'block': mapping}
    result = {**_header(pack), 'blocks': list(blocks.values()), 'characters': list(rigs_in_pack.values()),
              'panels': pack['panels']}
    for kind, current in [('templates', templates), ('events', events)]:
        key = 'scene' if kind == 'templates' else 'event'
        remap[key], resolved = _resolve(kind, pack[kind], current, set(current), renamed, reused)
        result[kind] = list(resolved.values())
    _panels(result['panels'], pack['templates'], pack['events'], remap=remap)
    record = _record(result)
    _, resolved = _resolve('packs', {pack['id']: record}, records, names, renamed, reused)
    result['id'], record = next(iter(resolved.items()))
    _check_record(record, result['id'])
    receipt = sha256(sha256(archive).digest() + bp.json_bytes(record)).hexdigest()
    result.update(receipt=receipt, renamed=renamed, installed=bool(reused.pop('packs')), reused=reused)
    return result


def install(root, archive, receipt=None, publish=dict):
    folder = bp.library_folder(root, 'local')
    folder.mkdir(parents=True, exist_ok=True)
    with bp.CatalogLock(folder / '.write.lock'):
        result = preview(root, archive)
        if receipt is not None and receipt != result['receipt']:
            raise bp.Conflict('Библиотека изменилась. Сначала снова проверьте пак')
        models = root / 'characters'
        pending = {}
        for block in result['blocks']:
            if block['id'] not in result['reused']['blocks']:
                pending[folder / (block['id'] + '.bayblock')] = bp.pack_block(block)
        if result['characters']:
            require(not bp.reparse_point(models), 'Небезопасный путь к персонажам')
            models.mkdir(exist_ok=True)
        for model in result['characters']:
            if model['id'] not in result['reused']['characters']:
                pending[models / (model['id'] + '.baychar')] = rigs.pack(model['svg'])
        if not result['installed']:
            shelf = _shelf(root)
            shelf.mkdir(exist_ok=True)
            pending[shelf / (result['id'] + '.json')] = bp.json_bytes(_record(result))
        # Link new files without replacing existing names. Keep the staging links
        # through publication, so rollback can check ownership even after a race.
        applied = {}
        with ExitStack() as stack:
            try:
                for path, data in pending.items():
                    staged = stack.enter_context(bp.staged_archive(path.parent, data))
                    try:
                        os.link(staged, path)
                    except FileExistsError as exc:
                        raise bp.Conflict(f'ID «{path.stem}» уже занят') from exc
                    applied[path] = staged
                result.update(_publish(root, publish))
            except Exception:
                for path, staged in reversed(list(applied.items())):
                    if not bp.reparse_point(path) and path.exists() and path.samefile(staged):
                        path.unlink()
                raise
        result['installed'] = True
        return result


def _publish(root, update):
    """Keep generated editor indexes consistent if any subsequent index fails."""
    scripts = [root / name for name in ('blocks.js', 'characters.js', 'character-downloads.js')]
    require(not any(bp.reparse_point(path) for path in scripts), 'Небезопасный путь к локальному индексу')
    old = {path: bp.read_path(path, MAX_CONTENT * 4) if path.exists() else None for path in scripts}
    try:
        return update() or {}
    except Exception:
        for path, data in old.items():
            if bp.reparse_point(path) or not path.is_file():
                continue
            if data is None:
                path.unlink()
            elif path.read_bytes() != data:
                with bp.staged_archive(root, data) as staged:
                    os.replace(staged, path)
        raise


def request(root, endpoint, data, publish):
    if endpoint == '/api/packs/review':
        return export(root, data, review=True)
    if endpoint == '/api/packs/export':
        selection = data.copy()
        approved = export_runtime.approved_models(selection.pop('include_characters', []))
        receipt = selection.pop('receipt', None)
        return export(root, selection, approved=approved, receipt=receipt)
    if endpoint == '/api/packs/list':
        require(not data, 'В список паков не нужно передавать параметры')
        return {'packs': installed_packs(root)}
    require(data.keys() <= {'archive', 'receipt'}, 'Неверный запрос на установку пака')
    raw = bp.decode_base64(data.get('archive'), MAX_PACK)
    if endpoint == '/api/packs/install':
        return install(root, raw, data.get('receipt'), publish)
    require(endpoint == '/api/packs/unpack')
    return preview(root, raw)

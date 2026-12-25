"""Read and write Scene Harbor block and scene archives in memory."""

import base64
import binascii
from contextlib import contextmanager
from dataclasses import dataclass
import hashlib
from html import escape
from html.parser import HTMLParser
import io
import json
import os
import re
import stat
import struct
import tempfile
import xml.etree.ElementTree as ET
import zipfile
import zlib

from . import baypack, programs


MAX_BLOCK = 512 * 1024
MAX_SCENE = 2 * 1024 * 1024
MAX_BLOCK_CONTENT = 1536 * 1024
MAX_SCENE_CONTENT = 4 * 1024 * 1024
MAX_BLOCK_JSON = 128 * 1024
MAX_PROJECT_JSON = 256 * 1024
MAX_ASSET = 256 * 1024
MAX_ASSETS = 12
MAX_BLOCKS = 256
MAX_LAYERS = 512
MAX_REQUEST = 6 * 1024 * 1024
MAX_WALLPAPER = 8 * 1024 * 1024
MAX_RUNTIME_FILE = 1024 * 1024

ID = re.compile(r'[a-z][a-z0-9_-]{0,63}')
RESERVED = re.compile(r'con|prn|aux|nul|com[0-9]|lpt[0-9]')
FIELD = re.compile(r'[a-zA-Z_][a-zA-Z0-9_-]{0,63}')
VARIABLE = re.compile(r'[a-zA-Z_][a-zA-Z0-9_]{0,63}')
ASSET = re.compile(r'[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}\.(?:svg|png|jpg|webp)')
BLOCK_PATH = re.compile(r'blocks/([a-z][a-z0-9_-]{0,63})\.bayblock')
BAD_FIELDS = {'__proto__', 'prototype', 'constructor'}
MIME_TYPES = {'svg': 'image/svg+xml', 'png': 'image/png', 'jpg': 'image/jpeg', 'webp': 'image/webp'}
PHASES = {'land', 'motion', 'hud', 'front'}
SCRIPT_RESERVED = BAD_FIELDS | {'pi', 'tau', 'e', 'true', 'false'}
BLENDS = {
    'source-over', 'source-in', 'source-out', 'source-atop', 'destination-over',
    'destination-in', 'destination-out', 'destination-atop', 'lighter', 'copy', 'xor',
    'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn',
    'hard-light', 'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity',
}
BLOCK_FIELDS = {'version', 'id', 'title', 'group', 'renderer', 'bounds', 'description', 'phase',
                'defaults', 'controls', 'variants', 'nodes', 'script', 'order', 'assets', 'events', 'programs', 'imprints'}
PROJECT_FIELDS = {'version', 'id', 'title', 'description', 'background', 'layers', 'events', 'rules', 'focusRule',
                  'appearance'}
LAYER_FIELDS = {'id', 'block', 'name', 'x', 'y', 'scaleX', 'scaleY', 'rotation', 'opacity', 'visible',
                'locked', 'blend', 'params', 'variants', 'parent', 'script', 'phase', 'group'}
CONTROL_FIELDS = {'key', 'label', 'type', 'min', 'max', 'step', 'options', 'formula'}
CONTROL_TYPES = {'color', 'range', 'toggle', 'text', 'select'}
WHEN_ENUMS = {
    'season': {'winter', 'spring', 'summer', 'autumn'},
    'time': {'dawn', 'day', 'dusk', 'night'},
    'weather': {'clear', 'clouds', 'fog', 'rain', 'storm', 'snow'},
}
WHEN_RANGES = {'hours': (0, 24), 'temp': (-150, 150), 'wind': (0, 400), 'ground': (-10000, 10000)}
TRIGGERS = ('timer', 'click', 'enter', 'hour', 'weather', 'load', 'scenario')
EASES = ('smooth', 'in', 'out', 'step', 'pulse', 'linear')


class Conflict(ValueError):
    """The requested ID is already owned by a different block."""


def require(condition, message='Неверный формат конструктора обоев'):
    if not condition:
        raise ValueError(message)


def valid_id(value):
    return (isinstance(value, str) and ID.fullmatch(value) is not None
            and RESERVED.fullmatch(value) is None and value not in BAD_FIELDS)


def number(value, lower=-9007199254740991, upper=9007199254740991):
    return type(value) in (int, float) and lower <= value <= upper


def string(value, limit, *, nonempty=False):
    return (isinstance(value, str) and len(value) <= limit
            and (not nonempty or bool(value.strip()))
            and all(not 0xD800 <= ord(char) <= 0xDFFF and char != '\x00' for char in value))


def field(value):
    return isinstance(value, str) and FIELD.fullmatch(value) is not None and value not in BAD_FIELDS


def flat(value):
    return (isinstance(value, dict) and len(value) <= 128 and all(
        field(key) and (type(item) is bool or number(item) or string(item, 1024))
        for key, item in value.items()))


def data_tree(value, depth=0):
    """Check flexible vector nodes and event parameters before serializing to JavaScript."""
    require(depth <= 48, 'Слишком глубокая вложенность в данных сцены')
    if isinstance(value, dict):
        require(len(value) <= 256)
        for key, item in value.items():
            require(string(key, 128, nonempty=True) and key not in BAD_FIELDS)
            data_tree(item, depth + 1)
    elif isinstance(value, list):
        require(len(value) <= 4096)
        for item in value:
            data_tree(item, depth + 1)
    else:
        require(value is None or type(value) is bool or number(value) or string(value, 16384))


def validate_script(value):
    require(isinstance(value, dict) and len(value) <= 48 and all(
        isinstance(key, str) and VARIABLE.fullmatch(key) and key not in SCRIPT_RESERVED
        and string(expr, 320, nonempty=True) for key, expr in value.items()),
        'В формулах нужны текстовые выражения')


def validate_when(value):
    require(isinstance(value, dict) and value.keys() <= WHEN_ENUMS.keys() | WHEN_RANGES.keys()
            | {'month', 'holiday', 'weekday', 'frozen'}, 'Неизвестное условие показа')
    for key, items in value.items():
        require(isinstance(items, list) and 0 < len(items) <= 32, 'Неверное условие показа')
        if key in WHEN_ENUMS:
            require(all(isinstance(item, str) and item in WHEN_ENUMS[key] for item in items))
        elif key in WHEN_RANGES:
            require(len(items) == 2 and all(number(item, *WHEN_RANGES[key]) for item in items)
                    and (key == 'hours' or items[0] <= items[1]))
        elif key == 'month':
            require(all(type(item) is int and 1 <= item <= 12 for item in items))
        elif key == 'weekday':
            require(all(type(item) is int and 0 <= item <= 6 for item in items))
        elif key == 'frozen':
            require(all(type(item) is bool for item in items))
        else:
            require(all(string(item, 64, nonempty=True) for item in items))


def validate_variants(value):
    require(isinstance(value, list) and len(value) <= 64, 'Неверный список вариантов блока')
    for variant in value:
        require(isinstance(variant, dict) and variant.keys() <= {'when', 'set', 'enabled'}
                and flat(variant.get('set')) and type(variant.get('enabled', True)) is bool)
        validate_when(variant.get('when', {}))


def validate_controls(controls):
    require(isinstance(controls, list) and len(controls) <= 64, 'Неверный список настроек блока')
    keys = set()
    for control in controls:
        require(isinstance(control, dict) and control.keys() <= CONTROL_FIELDS)
        key, kind = control.get('key'), control.get('type')
        require(field(key) and key not in keys and string(control.get('label'), 160, nonempty=True))
        require(isinstance(kind, str) and kind in CONTROL_TYPES)
        keys.add(key)
        for limit in ('min', 'max', 'step'):
            if limit in control:
                require(number(control[limit]))
        if kind == 'range':
            require('min' in control and 'max' in control and control['min'] < control['max']
                    and control.get('step', 1) > 0)
        if 'options' in control or kind == 'select':
            options = control.get('options')
            require(isinstance(options, list) and 0 < len(options) <= 96 and all(
                isinstance(pair, list) and len(pair) == 2
                and (type(pair[0]) is bool or number(pair[0]) or string(pair[0], 1024))
                and string(pair[1], 160, nonempty=True) for pair in options))
        if 'formula' in control:
            require(string(control['formula'], 1024, nonempty=True))


def canonical(value):
    if isinstance(value, dict):
        # Formulas can refer to earlier assignments in the same script.
        return {key: item if key == 'script' else canonical(item) for key, item in sorted(value.items())}
    if isinstance(value, list):
        return [canonical(item) for item in value]
    if type(value) is float and value.is_integer():
        return int(value)
    return value


def json_bytes(value):
    return json.dumps(canonical(value), ensure_ascii=False, allow_nan=False,
                      separators=(',', ':')).encode('utf-8')


def json_object(pairs):
    value = {}
    for key, item in pairs:
        require(key not in value and key not in BAD_FIELDS, 'Повторяющийся или запрещённый ключ JSON')
        value[key] = item
    return value


def invalid_constant(_):
    raise ValueError('В данных есть недопустимое число')


def json_integer(value):
    require(len(value) <= 17, 'В данных есть недопустимое число')
    return int(value)


def read_json(raw):
    try:
        return json.loads(raw.decode('utf-8-sig'), object_pairs_hook=json_object,
                          parse_constant=invalid_constant, parse_int=json_integer)
    except (UnicodeError, json.JSONDecodeError, RecursionError, OverflowError) as exc:
        raise ValueError('Неверный JSON конструктора обоев') from exc


def phase(value):
    return isinstance(value, str) and value in PHASES


def validate_events(events, targets, limit):
    require(isinstance(events, list) and len(events) <= limit and all(isinstance(event, dict) for event in events),
            'Неверный список событий')
    data_tree(events)
    ids = set()
    for event in events:
        event_id = event.get('id')
        require(valid_id(event_id) and event_id not in ids, 'Неверный или повторяющийся ID события')
        ids.add(event_id)
        require('title' not in event or string(event['title'], 160), 'Неверное название события')
        require('enabled' not in event or type(event['enabled']) is bool)
        validate_when(event.get('when', {}))
        for key in ('interval', 'duration', 'offset'):
            minimum = -86400 if key == 'offset' else 0
            require(key not in event or number(event[key], minimum, 86400), 'Неверное время события')
        trigger = event.get('trigger', 'timer')
        require(trigger in TRIGGERS, 'Неизвестный способ запуска события')
        source = event.get('source', '')
        require(string(source, 96) and (not source or trigger not in ('click', 'enter') or source in targets),
                'Неверный источник события')
        require('condition' not in event or string(event['condition'], 320), 'Неверная формула события')
        actions = event.get('actions', [])
        require(isinstance(actions, list) and len(actions) <= 128)
        for action in actions:
            require(isinstance(action, dict) and isinstance(action.get('target'), str)
                    and action['target'] in targets, 'Событие ссылается на отсутствующий слой')
            require(flat(action.get('from', {})) and flat(action.get('to', {})))
            require(all(key not in action or number(action[key], 0, 86400) for key in ('start', 'end')))
            require(action.get('ease', 'linear') in EASES, 'Неизвестный способ интерполяции события')
            validate_script(action.get('script', {}))
            if 'command' in action:
                require(valid_id(action['command']) and flat(action.get('args', {})), 'Неверная команда события')


def validate_block(value):
    require(isinstance(value, dict) and value.keys() <= BLOCK_FIELDS, 'Неизвестное поле блока')
    require(type(value.get('version')) is int and value['version'] == 1, 'Неподдерживаемая версия блока')
    require(valid_id(value.get('id')), 'Неверный ID блока')
    require(string(value.get('title'), 160, nonempty=True), 'Название блока обязательно')
    require(valid_id(value.get('group')) and valid_id(value.get('renderer')), 'Неверная группа или тип блока')
    bounds = value.get('bounds')
    require(isinstance(bounds, list) and len(bounds) == 4
            and all(number(coord, -100000, 100000) for coord in bounds)
            and bounds[2] > 0 and bounds[3] > 0, 'Неверные границы блока')
    require('description' not in value or string(value['description'], 4096))
    require('phase' not in value or phase(value['phase']), 'Неверный этап отрисовки')
    require('order' not in value or number(value['order']))
    require(flat(value.get('defaults', {})), 'Неверные параметры блока')
    if 'imprints' in value:
        from . import imprints
        require(value['renderer'] == 'tracks')
        imprints.validate(value['imprints'])
    programs.check(value.get('programs', []))
    validate_controls(value.get('controls', []))
    validate_variants(value.get('variants', []))
    validate_script(value.get('script', {}))
    nodes = value.get('nodes', [])
    require(isinstance(nodes, list) and len(nodes) <= 512 and all(isinstance(node, dict) for node in nodes))
    data_tree(nodes)
    validate_events(value.get('events', []), {'self'}, 32)
    manifest = {key: item for key, item in value.items() if key != 'assets'}
    require(len(json_bytes(manifest)) <= MAX_BLOCK_JSON, 'Слишком большой манифест блока')
    return manifest


def validate_project(value):
    require(isinstance(value, dict) and value.keys() <= PROJECT_FIELDS, 'Неизвестное поле проекта')
    require(type(value.get('version')) is int and value['version'] == 1, 'Неподдерживаемая версия сцены')
    require('id' not in value or valid_id(value['id']), 'Неверный ID сцены')
    require(string(value.get('title'), 160, nonempty=True), 'Название сцены обязательно')
    require('description' not in value or string(value['description'], 4096))
    require('background' not in value or string(value['background'], 128, nonempty=True))
    if 'appearance' in value:
        from . import appearance
        appearance.validate(value['appearance'])
    layers = value.get('layers')
    require(isinstance(layers, list) and len(layers) <= MAX_LAYERS, 'Неверный список слоёв')
    parents = {}
    for layer in layers:
        require(isinstance(layer, dict) and layer.keys() <= LAYER_FIELDS, 'Неизвестное поле слоя')
        layer_id = layer.get('id')
        require(valid_id(layer_id) and valid_id(layer.get('block')) and layer_id not in parents, 'Неверный ID слоя')
        parent = layer.get('parent')
        require(parent is None or valid_id(parent), 'Неверный ID родительского слоя')
        parents[layer_id] = parent
        require('name' not in layer or string(layer['name'], 160))
        require('group' not in layer or string(layer['group'], 160))
        require('phase' not in layer or phase(layer['phase']), 'Неверный этап отрисовки')
        for key in ('x', 'y', 'rotation', 'scaleX', 'scaleY', 'opacity'):
            limit = (0, 1) if key == 'opacity' else (-100000, 100000)
            require(key not in layer or number(layer[key], *limit), 'Неверное число в параметрах слоя')
        require(all(key not in layer or type(layer[key]) is bool for key in ('visible', 'locked')))
        if 'blend' in layer:
            require(isinstance(layer['blend'], str) and layer['blend'] in BLENDS, 'Неизвестный режим наложения')
        require(flat(layer.get('params', {})), 'Неверные параметры слоя')
        validate_variants(layer.get('variants', []))
        validate_script(layer.get('script', {}))
    checked = {None}
    for layer_id in parents:
        chain = set()
        while layer_id not in checked:
            require(layer_id in parents and layer_id not in chain, 'Неверная связь между слоями')
            chain.add(layer_id)
            layer_id = parents[layer_id]
        checked.update(chain)
    if 'rules' in value:
        from . import routes
        routes.validate(value['rules'])
    if 'focusRule' in value:
        focus = value['focusRule']
        require(isinstance(focus, str) and focus in value.get('rules', {}), 'Главный сценарий не найден')
    validate_events(value.get('events', []), parents, 128)
    require(len(json_bytes(value)) <= MAX_PROJECT_JSON, 'Слишком большой проект сцены')
    return value


SVG_NS = '{http://www.w3.org/2000/svg}'
SVG_TAGS = {'svg', 'g', 'defs', 'title', 'desc', 'path', 'rect', 'circle', 'ellipse', 'line',
            'polyline', 'polygon', 'linearGradient', 'radialGradient', 'stop', 'clipPath'}
SVG_ATTRIBUTES = {
    'id', 'version', 'viewBox', 'width', 'height', 'preserveAspectRatio', 'x', 'y', 'x1', 'y1',
    'x2', 'y2', 'cx', 'cy', 'fx', 'fy', 'r', 'rx', 'ry', 'd', 'points', 'transform',
    'fill', 'fill-rule', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-linecap',
    'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset',
    'stroke-opacity', 'opacity', 'color', 'clip-path', 'clip-rule', 'clipPathUnits',
    'gradientUnits', 'gradientTransform', 'spreadMethod', 'offset', 'stop-color', 'stop-opacity',
}
SVG_REF = re.compile(r'url\(\s*#[a-zA-Z_][a-zA-Z0-9_.-]{0,63}\s*\)')
IMAGE_LIMIT = 4096


def image_size(width, height):
    require(0 < width <= IMAGE_LIMIT and 0 < height <= IMAGE_LIMIT and width * height <= 4194304,
            'Слишком большие размеры изображения блока')


def validate_svg(raw):
    text = raw.decode('utf-8-sig')
    require(not re.search(r'<!DOCTYPE|<!ENTITY|<\?(?!xml\s)', text, re.I), 'Небезопасный SVG')
    root = ET.fromstring(text)
    require(root.tag in ('svg', SVG_NS + 'svg'), 'Изображение должно быть SVG')
    stack = [(root, 0)]
    count = 0
    while stack:
        element, depth = stack.pop()
        count += 1
        require(count <= 512 and depth <= 24, 'Слишком сложное изображение SVG')
        require(element.tag.removeprefix(SVG_NS) in SVG_TAGS, 'Небезопасный элемент SVG')
        for key, value in element.attrib.items():
            require(key in SVG_ATTRIBUTES and string(value, 16384), 'Небезопасный атрибут SVG')
            require(not any(char in value for char in '\\;') and '/*' not in value, 'Небезопасный атрибут SVG')
            if re.search(r'url\s*\(', value, re.I):
                require(key in {'fill', 'stroke', 'clip-path'} and SVG_REF.fullmatch(value),
                        'SVG не может загружать внешние ресурсы')
        stack.extend((child, depth + 1) for child in element)
    for key in ('width', 'height'):
        if key in root.attrib:
            size = re.fullmatch(r'(\d+(?:\.\d+)?)(px|%)?', root.get(key))
            require(size and len(size[1]) <= 16 and 0 < float(size[1]) <= IMAGE_LIMIT, 'Неверный размер SVG')


def check_png_metadata(tag, raw):
    _, separator, tail = raw.partition(b'\x00')
    require(separator and tail, 'Неверные метаданные PNG')
    if tag == b'iTXt':
        require(tail[:2] in (b'\x00\x00', b'\x01\x00'), 'Неверные метаданные PNG')
        if tail[0] == 0:
            return
        tail = tail[2:]
        for _ in range(2):
            _, separator, tail = tail.partition(b'\x00')
            require(separator, 'Неверные метаданные PNG')
    else:
        require(tail[0] == 0, 'Неверные метаданные PNG')
        tail = tail[1:]
    decoder = zlib.decompressobj()
    require(len(decoder.decompress(tail, MAX_ASSET + 1)) <= MAX_ASSET and decoder.eof and not decoder.unused_data,
            'Слишком большой объём метаданных PNG')


def validate_png(raw):
    require(raw.startswith(b'\x89PNG\r\n\x1a\n') and len(raw) >= 45, 'Неверное изображение PNG')
    require(raw[8:16] == b'\x00\x00\x00\x0dIHDR', 'Неверный заголовок PNG')
    width, height = struct.unpack_from('>II', raw, 16)
    image_size(width, height)
    # Permit the largest PNG pixel format and row overhead, including Adam7 passes.
    remaining = width * height * 8 + height * 8
    raster = zlib.decompressobj()
    offset = 8
    seen_data = False
    while offset + 12 <= len(raw):
        size, tag = struct.unpack_from('>I4s', raw, offset)
        end = offset + size + 8
        require(end + 4 <= len(raw) and tag not in (b'acTL', b'fcTL', b'fdAT'), 'Неверное изображение PNG')
        require(zlib.crc32(raw[offset + 4:end]) == struct.unpack_from('>I', raw, end)[0], 'Повреждён PNG')
        if tag == b'IEND':
            require(seen_data and raster.eof and size == 0 and end + 4 == len(raw), 'Неверное завершение PNG')
            return
        if tag == b'IDAT':
            seen_data = True
            data = raw[offset + 8:end]
            while data:
                remaining -= len(raster.decompress(data, min(65536, remaining + 1)))
                require(remaining >= 0 and not raster.unused_data, 'Слишком большой объём данных PNG')
                data = raster.unconsumed_tail
        if tag in (b'zTXt', b'iTXt', b'iCCP'):
            check_png_metadata(tag, raw[offset + 8:end])
        offset = end + 4
    raise ValueError('Неверное завершение PNG')


def validate_jpg(raw):
    require(len(raw) >= 16 and raw.startswith(b'\xff\xd8') and raw.endswith(b'\xff\xd9'),
            'Неверное изображение JPEG')
    offset = 2
    while offset + 3 < len(raw):
        require(raw[offset] == 255, 'Неверный заголовок JPEG')
        offset += 1
        if raw[offset] == 255:
            continue
        marker = raw[offset]
        size = struct.unpack_from('>H', raw, offset + 1)[0]
        require(2 <= size and offset + size < len(raw), 'Неверный заголовок JPEG')
        if marker in {0xC0, 0xC1, 0xC2}:
            require(size >= 8, 'Неверный заголовок JPEG')
            height, width = struct.unpack_from('>HH', raw, offset + 4)
            image_size(width, height)
            return
        require(marker not in {0xD9, 0xDA}, 'Нет размеров изображения JPEG')
        offset += size + 1
    raise ValueError('Нет размеров изображения JPEG')


def validate_webp(raw):
    require(len(raw) >= 25 and raw[:4] == b'RIFF' and raw[8:12] == b'WEBP'
            and struct.unpack_from('<I', raw, 4)[0] == len(raw) - 8, 'Неверное изображение WebP')
    offset = 12
    frame = False
    while offset + 8 <= len(raw):
        tag, size = struct.unpack_from('<4sI', raw, offset)
        end = offset + 8 + size
        require(end + size % 2 <= len(raw) and tag not in (b'ANIM', b'ANMF'), 'Неверное изображение WebP')
        chunk = raw[offset + 8:end]
        if tag == b'VP8X':
            require(size == 10 and not chunk[0] & 2, 'Неверный заголовок WebP')
            image_size(int.from_bytes(chunk[4:7], 'little') + 1, int.from_bytes(chunk[7:10], 'little') + 1)
        if tag in (b'VP8 ', b'VP8L'):
            require(not frame, 'В блоке допустимо только статичное изображение WebP')
            if tag == b'VP8 ':
                require(size >= 10 and chunk[3:6] == b'\x9d\x01\x2a', 'Неверный кадр WebP')
                width, height = struct.unpack_from('<HH', chunk, 6)
                image_size(width & 0x3FFF, height & 0x3FFF)
            else:
                require(size >= 5 and chunk[0] == 0x2F, 'Неверный кадр WebP')
                bits = struct.unpack_from('<I', chunk, 1)[0]
                image_size((bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1)
            frame = True
        offset = end + size % 2
    require(frame and offset == len(raw), 'Неверное изображение WebP')


IMAGE_CHECKS = {'svg': validate_svg, 'png': validate_png, 'jpg': validate_jpg, 'webp': validate_webp}


def decode_base64(value, limit):
    require(isinstance(value, str) and len(value) <= 4 * ((limit + 2) // 3), 'Слишком большой архив или ресурс')
    try:
        raw = base64.b64decode(value, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError('Неверные данные base64') from exc
    require(0 < len(raw) <= limit, 'Слишком большой или пустой архив или ресурс')
    return raw


def asset_kind(name):
    require(isinstance(name, str) and ASSET.fullmatch(name) and not RESERVED.fullmatch(name.split('.')[0].lower()),
            'Неверное имя ресурса блока')
    return name.rsplit('.', 1)[1]


def check_asset(name, raw):
    require(0 < len(raw) <= MAX_ASSET, 'Слишком большое или пустое изображение блока')
    try:
        IMAGE_CHECKS[asset_kind(name)](raw)
    except (ET.ParseError, UnicodeError, struct.error, zlib.error) as exc:
        raise ValueError('Неверное изображение блока') from exc


def asset_prefix(name):
    return 'data:' + MIME_TYPES[asset_kind(name)] + ';base64,'


def check_images(nodes, assets):
    pending = list(nodes)
    while pending:
        node = pending.pop()
        if not isinstance(node, dict):
            continue
        if node.get('type') == 'image':
            asset = node.get('asset')
            require(isinstance(asset, str) and asset in assets, 'Узел изображения ссылается на отсутствующий ресурс')
        if isinstance(node.get('children'), list):
            pending.extend(node['children'])
        if isinstance(node.get('clip'), dict):
            pending.append(node['clip'])


def read_archive(data, *, max_size, max_content, max_members, member_limit, allow_empty=None):
    require(0 < len(data) <= max_size, 'Слишком большой или пустой ZIP-архив')
    try:
        require(data.startswith(b'PK\x03\x04'), 'Неверный заголовок ZIP-архива')
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            members = archive.infolist()
            require(0 < len(members) <= max_members, 'Неверное число файлов в архиве')
            names = set()
            limits = {}
            total = 0
            for entry in members:
                name = entry.filename
                limit = member_limit(name)
                mode = stat.S_IFMT(entry.external_attr >> 16)
                require(limit and name == entry.orig_filename and name.lower() not in names
                        and not entry.is_dir() and mode in (0, stat.S_IFREG)
                        and not entry.flag_bits & (1 | 0x20 | 0x40)
                        and entry.compress_type in (zipfile.ZIP_DEFLATED, zipfile.ZIP_STORED),
                        'Недопустимый или повторяющийся файл в архиве')
                require((entry.file_size > 0 or allow_empty and allow_empty(name)) and entry.file_size <= limit,
                        'Слишком большой или пустой файл в архиве')
                names.add(name.lower())
                limits[name] = limit
                total += entry.file_size
            require(total <= max_content, 'Слишком большой объём данных в архиве')
            files = {}
            for entry in members:
                with archive.open(entry) as stream:
                    raw = stream.read(limits[entry.filename] + 1)
                require(len(raw) == entry.file_size, 'Неверный размер файла в архиве')
                files[entry.filename] = raw
            return files
    except (zipfile.BadZipFile, NotImplementedError, RuntimeError, EOFError, zlib.error, OSError) as exc:
        raise ValueError('Неверная структура ZIP-архива') from exc


def write_archive(files, limit):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w') as archive:
        for name, raw in sorted(files.items()):
            archive.writestr(zipfile.ZipInfo(name), raw, compress_type=zipfile.ZIP_DEFLATED)
    require(buffer.tell() <= limit, 'Слишком большой ZIP-архив')
    return buffer.getvalue()


def block_member(name):
    if name.startswith('programs/'):
        return programs.member(name)
    if name == 'block.json':
        return MAX_BLOCK_JSON
    if name.startswith('assets/') and ASSET.fullmatch(name[7:]):
        return MAX_ASSET
    return 0


def pack_block(block):
    manifest = validate_block(block)
    assets = block.get('assets', {})
    require(isinstance(assets, dict) and len(assets) <= MAX_ASSETS, 'Слишком много ресурсов блока')
    files = {'block.json': json_bytes(manifest), **programs.files(manifest)}
    names = set()
    check_images(manifest.get('nodes', []), assets)
    for name, data in assets.items():
        prefix = asset_prefix(name)
        require(name.lower() not in names, 'Повторяющееся имя ресурса блока')
        names.add(name.lower())
        require(isinstance(data, str) and data.startswith(prefix), 'Неверный формат изображения блока')
        raw = decode_base64(data[len(prefix):], MAX_ASSET)
        check_asset(name, raw)
        files['assets/' + name] = raw
    require(sum(len(raw) for raw in files.values()) <= MAX_BLOCK_CONTENT, 'Слишком большой объём данных блока')
    return write_archive(files, MAX_BLOCK)


def unpack_block(data):
    files = read_archive(data, max_size=MAX_BLOCK, max_content=MAX_BLOCK_CONTENT,
                         max_members=1 + MAX_ASSETS + programs.MAX_FILES, member_limit=block_member)
    require('block.json' in files, 'В архиве отсутствует block.json')
    manifest = read_json(files.pop('block.json'))
    require(isinstance(manifest, dict) and 'assets' not in manifest, 'Ресурсы блока должны лежать в assets/')
    validate_block(manifest)
    programs.verify(manifest, files)
    assets = {}
    for path, raw in sorted(files.items()):
        name = path[7:]
        check_asset(name, raw)
        assets[name] = asset_prefix(name) + base64.b64encode(raw).decode('ascii')
    check_images(manifest.get('nodes', []), assets)
    if assets:
        manifest['assets'] = assets
    return manifest


def scene_member(name):
    if name == 'scene.json':
        return MAX_PROJECT_JSON
    return MAX_BLOCK if BLOCK_PATH.fullmatch(name) else 0


def dependencies(project):
    return {layer['block'] for layer in project['layers']}


def scene_blocks(project, library, supplied):
    validate_project(project)
    require(isinstance(supplied, (list, tuple)) and len(supplied) <= MAX_BLOCKS, 'Неверный список зависимостей сцены')
    required = dependencies(project)
    require(len(required) <= MAX_BLOCKS, 'Слишком много зависимостей сцены')
    overrides = {}
    for block in supplied:
        manifest = validate_block(block)
        block_id = manifest['id']
        require(block_id in required and block_id not in overrides, 'Лишняя или повторяющаяся зависимость сцены')
        overrides[block_id] = block
    blocks = {}
    for block_id in sorted(required):
        block = overrides.get(block_id, library.get(block_id))
        require(block is not None, f'В каталоге отсутствует блок «{block_id}»')
        blocks[block_id] = block
    return blocks


def pack_scene(project, library, supplied=()):
    blocks = scene_blocks(project, library, supplied)
    files = {'scene.json': json_bytes(project)}
    total = len(files['scene.json'])
    for block_id, block in blocks.items():
        archive = pack_block(block)
        total += len(json_bytes(block))
        require(total <= MAX_SCENE_CONTENT, 'Слишком большой объём данных сцены')
        files[f'blocks/{block_id}.bayblock'] = archive
    return write_archive(files, MAX_SCENE)


def blocks_script(blocks, templates):
    payload = json.dumps({'blocks': list(blocks), 'templates': templates}, ensure_ascii=True,
                         separators=(',', ':'))
    revision = hashlib.sha256(payload.encode()).hexdigest()[:16]
    return f'window.BayBlocks.load({payload}, "{revision}");\n', revision


RUNTIME_SOURCE = re.compile(r'(?:src|scenarios|content/(?:environment|effects|widgets|bay))/'
                            r'(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+\.(?:js|css)')
WALLPAPER_SETTINGS = 'wallpaper-config.js'
WALLPAPER_GENERATED = {'blocks.js', 'characters.js', WALLPAPER_SETTINGS}
WALLPAPER_CSP = ('default-src \'none\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; '
                 'img-src \'self\' data:; connect-src https://api.open-meteo.com '
                 'https://services.swpc.noaa.gov https://api.coinbase.com; base-uri \'none\'; '
                 'form-action \'none\'')


class RuntimeReferences(HTMLParser):
    def __init__(self):
        super().__init__()
        self.files = set()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == 'script':
            path = attrs.get('src')
            require(path and path.endswith('.js') and (path in WALLPAPER_GENERATED or RUNTIME_SOURCE.fullmatch(path)),
                    'В странице обоев найден неподдерживаемый скрипт')
            self.files.add(path)
        if tag == 'link' and 'stylesheet' in (attrs.get('rel') or '').split():
            path = attrs.get('href')
            require(path and path.endswith('.css') and RUNTIME_SOURCE.fullmatch(path),
                    'В странице обоев найден неподдерживаемый файл стилей')
            self.files.add(path)


def runtime_file(root, relative, limit=MAX_RUNTIME_FILE):
    parts = relative.split('/')
    path = root
    for part in parts:
        path /= part
        require(not reparse_point(path), 'Небезопасный путь к файлу обоев')
    require(path.is_file(), f'В проекте отсутствует файл обоев «{relative}»')
    return read_path(path, limit)


def wallpaper_page(raw, title, *, extras=None):
    minimal = extras is not None
    from . import export_runtime

    try:
        page = raw.decode('utf-8-sig')
    except UnicodeError as exc:
        raise ValueError('Неверная кодировка страницы обоев') from exc
    page, count = re.subn(r'(<script\s+src\s*=\s*["\'])settings\.local\.js(["\'])',
                          lambda match: match[1] + WALLPAPER_SETTINGS + match[2], page)
    require(count == 1, 'В странице обоев отсутствует файл настроек сцены')
    page, count = re.subn(r'<title>[^<]*</title>', lambda _: f'<title>{escape(title)}</title>', page)
    require(count == 1, 'В странице обоев отсутствует название')
    csp = WALLPAPER_CSP.replace(' https://api.coinbase.com', '') if minimal else WALLPAPER_CSP
    policy = f'<meta http-equiv="Content-Security-Policy" content="{escape(csp, quote=True)}">'
    page, count = re.subn(r'<head>', lambda tag: tag[0] + '\n    ' + policy, page)
    require(count == 1, 'Неверный заголовок страницы обоев')
    required = WALLPAPER_GENERATED
    if minimal:
        page = export_runtime.prune(page, extras)
        required = WALLPAPER_GENERATED - {'characters.js'}
    references = RuntimeReferences()
    references.feed(page)
    references.close()
    require(required <= references.files, 'В странице обоев отсутствуют файлы сцены')
    if minimal:
        require(all(export_runtime.minimal_source(path, extras) for path in references.files),
                'Не удалось отделить модули обоев')
        require(extras <= references.files, 'Отсутствует модуль автономного экспорта')
    return page.encode('utf-8'), references.files - WALLPAPER_GENERATED


def actor_items(project, blocks):
    direct = set()
    actor_layers = set()
    shared = False
    for layer in project['layers']:
        block = blocks[layer['block']]
        renderer = block['renderer']
        shared |= renderer in {'stories', 'visits', 'trick-or-treat', 'perch'}
        if renderer == 'actor':
            actor_layers.add(layer['id'])
            variants = block.get('variants', []) + layer.get('variants', [])
            variants = [variant['set'] for variant in variants if variant.get('enabled', True)]
            for values in [block.get('defaults', {}), layer.get('params', {}), *variants]:
                if 'item' in values:
                    direct.add(values['item'])
            direct.update(event_actor_items(block.get('events', []), {'self'}))
    direct.update(event_actor_items(project.get('events', []), actor_layers))
    require(all(valid_id(item) for item in direct), 'В сцене указан неверный персонаж')
    return direct, shared


def event_actor_items(events, actor_layers):
    items = set()
    for event in events:
        for action in event.get('actions', []):
            if action['target'] in actor_layers:
                for values in [action.get('from', {}), action.get('to', {})]:
                    if 'item' in values:
                        items.add(values['item'])
    return items


def wallpaper_characters(root, project, blocks, *, include_characters=()):
    from . import export_runtime

    approved = export_runtime.approved_models(include_characters)
    requested, shared = actor_items(project, blocks)
    requested.update(export_runtime.rule_models(project))
    require(all(baypack.KEY.fullmatch(key) for key in requested), 'Неверный ID участника сцены')
    models = {}
    if shared or requested:
        sources = root / 'characters' / 'sources'
        require(not reparse_point(sources.parent) and not reparse_point(sources),
                'Небезопасный путь к каталогу персонажей')
        names = export_runtime.bundled_cast(sources)
        private = requested - names
        if private - approved:
            raise export_runtime.CharacterConsent(private - approved)
        require(not shared or sources.is_dir(), 'Отсутствует каталог штатных персонажей')
        for key in sorted(private):
            models[key + '.baychar'] = export_runtime.local_model(root, key)
        for key in sorted(names if shared else requested & names):
            filename = key + '.baychar'
            archive = runtime_file(root, 'characters/' + filename, baypack.MAX_PACK)
            source = runtime_file(root, f'characters/sources/{key}.svg', baypack.MAX_FILE)
            model = baypack.checked(archive)
            require(model == baypack.checked(baypack.pack(source.decode('utf-8-sig')))
                    and baypack.xml(model).get('data-id') == key, 'Архив штатного персонажа был изменён')
            models[filename] = model
    payload = json.dumps(models, ensure_ascii=True, separators=(',', ':'))
    revision = hashlib.sha256(payload.encode()).hexdigest()[:16]
    return f'window.BayRigs.load({payload}, "{revision}");\n'.encode('utf-8')


JPEG_MARKER = re.compile(rb'\xff([^\x00\xff\xd0-\xd7])')


def clean_jpg(raw):
    """Keep the image coding segments, including all scans, without APP or comment data."""
    validate_jpg(raw)
    result = bytearray(raw[:2])
    offset = 2
    scan = False
    while offset < len(raw):
        marker = JPEG_MARKER.search(raw, offset)
        require(marker is not None, 'Неверный кадр JPEG')
        start = marker.start()
        while start > offset and raw[start - 1] == 255:
            start -= 1
        require(scan or start == offset, 'Неверный кадр JPEG')
        result.extend(raw[offset:start])
        code = marker[1][0]
        if code == 0xD9:
            require(marker.end() == len(raw), 'Неверное завершение JPEG')
            result.extend(b'\xff\xd9')
            return bytes(result)
        require(marker.end() + 2 <= len(raw), 'Неверный сегмент JPEG')
        size = struct.unpack_from('>H', raw, marker.end())[0]
        offset = marker.end() + size
        require(size >= 2 and offset <= len(raw) and code not in (0x01, 0xD8), 'Неверный сегмент JPEG')
        if (not 0xE0 <= code <= 0xEF and code != 0xFE) or (
                code == 0xEE and size == 14 and raw[marker.end() + 2:offset].startswith(b'Adobe')):
            result.extend(raw[start:offset])
        scan = code == 0xDA
    raise ValueError('Неверное завершение JPEG')


def clean_image(name, source):
    raw = decode_base64(source[len(asset_prefix(name)):], MAX_ASSET)
    if name.endswith('.svg'):
        root = ET.fromstring(raw.decode('utf-8-sig'))
        for element in root.iter():
            for child in list(element):
                if child.tag.removeprefix(SVG_NS) in ('title', 'desc'):
                    element.remove(child)
        raw = ET.tostring(root, encoding='utf-8')
    elif name.endswith('.jpg'):
        raw = clean_jpg(raw)
    elif name.endswith('.png'):
        # Retain pixel data and the standard display parameters, omit textual and camera metadata.
        chunks = [raw[:8]]
        offset = 8
        while offset < len(raw):
            size, tag = struct.unpack_from('>I4s', raw, offset)
            end = offset + size + 12
            if tag in (b'IHDR', b'PLTE', b'IDAT', b'IEND', b'tRNS', b'gAMA', b'cHRM', b'sRGB', b'sBIT', b'iCCP'):
                chunks.append(raw[offset:end])
            offset = end
        raw = b''.join(chunks)
    elif name.endswith('.webp'):
        chunks = [b'WEBP']
        offset = 12
        while offset < len(raw):
            tag, size = struct.unpack_from('<4sI', raw, offset)
            end = offset + 8 + size + size % 2
            if tag == b'VP8X':
                chunks.append(raw[offset:offset + 8] + bytes([raw[offset + 8] & ~12]) + raw[offset + 9:end])
            elif tag not in (b'EXIF', b'XMP '):
                chunks.append(raw[offset:end])
            offset = end
        body = b''.join(chunks)
        raw = b'RIFF' + struct.pack('<I', len(body)) + body
    return asset_prefix(name) + base64.b64encode(raw).decode('ascii')


def wallpaper_manifest(root, project):
    reference = read_json(runtime_file(root, 'project.json', MAX_PROJECT_JSON))
    existing = reference.get('general', {}).get('properties', {})
    # Copy only the supplied descriptions of these runtime controls, with safe local defaults.
    properties = {}
    for key, default in [('forecast', 'clear'), ('auroramode', 'sim'), ('quotes', False)]:
        if key in existing:
            options = {name: existing[key][name] for name in ('type', 'text', 'options') if name in existing[key]}
            properties[key] = {**options, 'order': len(properties), 'value': default}
    return {'title': project['title'], 'description': project.get('description', ''), 'type': 'web',
            'file': 'index.html', 'preview': 'preview.jpg', 'visibility': 'private',
            'general': {'properties': properties, 'supportsaudioprocessing': True}}


def pack_wallpaper(root, project, library, supplied=(), *, include_characters=()):
    from . import export_runtime

    blocks = scene_blocks(project, library, supplied)
    portable = {}
    sources = {}
    size = 0
    for block_id, block in blocks.items():
        normal = export_runtime.verified_block(root, block, library.get(block_id) is block, sources)
        size += len(json_bytes(normal))
        require(size <= MAX_SCENE_CONTENT, 'Слишком большой объём данных сцены')
        if 'assets' in normal:
            normal['assets'] = {name: clean_image(name, source) for name, source in normal['assets'].items()}
        portable[block_id] = normal
    renderers = {block['renderer'] for block in portable.values()}
    extras = export_runtime.dependencies(renderers)
    minimal = extras is not None
    page, references = wallpaper_page(runtime_file(root, 'index.html'), project['title'], extras=extras)
    files = {path: sources[path] if path in sources else runtime_file(root, path) for path in references}
    files['index.html'] = page
    manifest = wallpaper_manifest(root, project)
    if minimal:
        export_runtime.approved_models(include_characters)
        manifest['general']['properties'].pop('quotes', None)
        manifest['general']['supportsaudioprocessing'] = False
        for block in portable.values():
            if 'programs' in block:
                block['programs'] = [path for path in block['programs'] if path in references]
    else:
        files['characters.js'] = wallpaper_characters(root, project, portable, include_characters=include_characters)
    files['project.json'] = json_bytes(manifest)
    files['LICENSE'] = runtime_file(root, 'LICENSE')
    files['NOTICE'] = runtime_file(root, 'NOTICE')
    files['preview.jpg'] = export_runtime.cover(root, project)
    files['blocks.js'] = blocks_script(portable.values(), [project])[0].encode('utf-8')
    # This file is generated from the explicitly requested scene and never reads the active Studio profile.
    settings = {'*': {'project': project}}
    config = json.dumps(settings, ensure_ascii=True, separators=(',', ':'))
    files[WALLPAPER_SETTINGS] = f'window.BayStandalone = true;\nwindow.BaySettings({config});\n'.encode('utf-8')
    return write_archive(files, MAX_WALLPAPER)


def unpack_scene(data, *, template=False):
    files = read_archive(data, max_size=MAX_SCENE, max_content=MAX_SCENE_CONTENT,
                         max_members=1 + MAX_BLOCKS, member_limit=scene_member)
    require('scene.json' in files, 'В архиве отсутствует scene.json')
    raw_project = files.pop('scene.json')
    project = validate_project(read_json(raw_project))
    required = dependencies(project)
    blocks = {}
    total = len(raw_project)
    for path, raw in sorted(files.items()):
        block = unpack_block(raw)
        block_id = path.removeprefix('blocks/').removesuffix('.bayblock')
        require(block_id == block['id'] and block_id in required, 'Неверное имя зависимости сцены')
        total += len(json_bytes(block))
        require(total <= MAX_SCENE_CONTENT, 'Слишком большой объём данных сцены')
        blocks[block_id] = block
    require(template or required == blocks.keys(), 'В архиве отсутствуют зависимости сцены')
    return project, blocks


def remap_scene(project, blocks, library, occupied):
    """Keep the content of conflicting dependencies under a deterministic fresh ID."""
    replacements = {}
    reserved = occupied | blocks.keys()
    for block_id, block in blocks.items():
        if block_id not in occupied or (block_id in library and json_bytes(block) == json_bytes(library[block_id])):
            continue
        # A stable suffix avoids new duplicates on repeated imports.
        digest = hashlib.sha256(json_bytes(block)).hexdigest()[:10]
        for index in range(1, MAX_BLOCKS + 2):
            suffix = '-' + digest + (f'-{index}' if index > 1 else '')
            candidate = block_id[:64 - len(suffix)] + suffix
            renamed = {**block, 'id': candidate}
            if candidate not in reserved or (candidate in library and candidate not in blocks
                    and json_bytes(library[candidate]) == json_bytes(renamed)):
                break
        else:
            raise Conflict(f'Не удалось подобрать свободный ID для блока «{block_id}»')
        replacements[block_id] = renamed
        reserved.add(candidate)
    if replacements:
        project = {**project, 'layers': [
            {**layer, 'block': replacements[layer['block']]['id']} if layer['block'] in replacements else layer
            for layer in project['layers']
        ]}
    return project, [replacements.get(block_id, block) for block_id, block in blocks.items()]


def reparse_point(path):
    try:
        info = path.lstat()
    except FileNotFoundError:
        return False
    return stat.S_ISLNK(info.st_mode) or bool(getattr(info, 'st_file_attributes', 0) & 0x400)


def library_folder(root, name):
    base = root / 'blocks'
    folder = base / name
    require(not reparse_point(base) and not reparse_point(folder), 'Небезопасный путь к каталогу блоков')
    return folder


def archive_files(root, folder, extension):
    try:
        path = library_folder(root, folder)
        if path.is_dir():
            return sorted(item for item in path.iterdir() if item.suffix.lower() == extension)
    except (OSError, ValueError):
        pass
    return []


def read_path(path, limit):
    require(not reparse_point(path) and path.is_file(), 'Небезопасный путь к архиву')
    with path.open('rb') as stream:
        data = stream.read(limit + 1)
    require(len(data) <= limit, 'Слишком большой архив')
    return data


@dataclass
class Catalog:
    blocks: dict
    templates: list
    occupied: set
    editable: dict


def catalog(root):
    result = Catalog({}, [], set(), {})
    for folder in ('library', 'local'):
        for path in archive_files(root, folder, '.bayblock'):
            name_id = path.stem.lower()
            if valid_id(name_id):
                result.occupied.add(name_id)
            try:
                block = unpack_block(read_path(path, MAX_BLOCK))
            except (OSError, ValueError):
                continue
            block_id = block['id']
            result.occupied.add(block_id)
            if block_id not in result.blocks:
                result.blocks[block_id] = block
                if folder == 'local' and path.name == block_id + '.bayblock':
                    result.editable[block_id] = path
    template_ids = set()
    for path in archive_files(root, 'templates', '.bayscene'):
        try:
            project, blocks = unpack_scene(read_path(path, MAX_SCENE), template=True)
        except (OSError, ValueError):
            continue
        template_id = project.get('id')
        if template_id in template_ids or dependencies(project) - (result.blocks.keys() | blocks.keys()):
            continue
        if any(key in result.blocks and json_bytes(result.blocks[key]) != json_bytes(block)
               for key, block in blocks.items()):
            continue
        result.templates.append(project)
        result.occupied.update(blocks)
        result.blocks.update({key: block for key, block in blocks.items() if key not in result.blocks})
        if template_id is not None:
            template_ids.add(template_id)
    from . import collection
    collection.add_templates(root, result)
    return result


class CatalogLock:
    """Serialize local writes across Studio processes on the same filesystem."""

    def __init__(self, path):
        self.path = path
        self.stream = None

    def __enter__(self):
        require(not reparse_point(self.path), 'Небезопасный путь к локальному каталогу блоков')
        self.stream = self.path.open('a+b')
        try:
            if os.name == 'nt':
                import msvcrt
                self.stream.seek(0)
                msvcrt.locking(self.stream.fileno(), msvcrt.LK_LOCK, 1)
            else:
                import fcntl
                fcntl.flock(self.stream, fcntl.LOCK_EX)
        except OSError:
            self.stream.close()
            raise

    def __exit__(self, *_):
        self.stream.close()


@contextmanager
def staged_archive(folder, data):
    fd, path = tempfile.mkstemp(prefix='.bay-', suffix='.tmp', dir=folder)
    try:
        with os.fdopen(fd, 'wb') as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        yield path
    finally:
        try:
            os.unlink(path)
        except FileNotFoundError:
            pass


def save_local(root, blocks, prior=None, publish=lambda: None):
    require(isinstance(blocks, list) and 0 < len(blocks) <= MAX_BLOCKS, 'Неверный список блоков')
    archives = {}
    normalized = []
    total = 0
    for value in blocks:
        package = pack_block(value)
        block = unpack_block(package)
        block_id = block['id']
        require(block_id not in archives, 'Повторяющийся ID блока в списке')
        archives[block_id] = package
        normalized.append(block)
        total += len(json_bytes(block))
        require(total <= MAX_SCENE_CONTENT, 'Слишком большой объём данных блоков')
    if prior is not None:
        require(len(blocks) == 1, 'Можно заменить только один блок за раз')
        prior = unpack_block(pack_block(prior))
        require(prior['id'] == normalized[0]['id'], 'Нельзя заменить блок с другим ID')
    folder = library_folder(root, 'local')
    folder.mkdir(parents=True, exist_ok=True)
    with CatalogLock(folder / '.write.lock'):
        current = catalog(root)
        pending = {}
        for block in normalized:
            block_id = block['id']
            previous = current.blocks.get(block_id)
            if prior is not None:
                if block_id not in current.editable or json_bytes(prior) != json_bytes(previous):
                    raise Conflict(f'Блок «{block_id}» изменён или доступен только для чтения')
                path = current.editable[block_id]
                pending[path] = (archives[block_id], read_path(path, MAX_BLOCK))
            elif block_id not in current.occupied:
                pending[folder / (block_id + '.bayblock')] = (archives[block_id], None)
            elif previous is None or json_bytes(block) != json_bytes(previous):
                raise Conflict(f'ID «{block_id}» уже занят')
        applied = {}
        try:
            for path, (data, old) in pending.items():
                with staged_archive(folder, data) as staged:
                    if old is None:
                        try:
                            os.link(staged, path)
                        except FileExistsError as exc:
                            raise Conflict(f'ID «{path.stem}» уже занят') from exc
                    else:
                        os.replace(staged, path)
                    applied[path] = old
            revision = publish()
        except Exception:
            for path, old in applied.items():
                if old is None:
                    path.unlink()
                else:
                    with staged_archive(folder, old) as staged:
                        os.replace(staged, path)
            raise
    return normalized, revision

"""Procedural imprint presets and archive validation for the tracks renderer."""

from copy import deepcopy
import math
import re


NAME = re.compile(r'[a-z][a-z0-9_-]{0,47}')
PARAMETER = re.compile(r'\$[A-Za-z_][A-Za-z0-9_]{0,63}')
COLOR = re.compile(r'#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})')
TOKEN = re.compile(
    r'\s+|(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?|'
    r'[A-Za-z_][A-Za-z0-9_]*|===|!==|\*\*|<=|>=|==|!=|&&|\|\||[()!+*/%?:,<>-]'
)
SURFACES = {'snow', 'ice', 'wet', 'any'}
RESERVED = {'$constructor', '$prototype', '$__proto__', '$pi', '$tau', '$e', '$true', '$false'}


def need(condition, message):
    if not condition:
        raise ValueError(f'Следы: {message}')


def numeric(value):
    if type(value) in (float, int):
        return -32768 <= value <= 32768 and math.isfinite(value)
    if not isinstance(value, str):
        return False
    if PARAMETER.fullmatch(value):
        return value not in RESERVED
    if not value.startswith('=') or len(value) > 321 or not value[1:].strip():
        return False
    offset = 1
    nesting = tokens = 0
    while offset < len(value):
        token = TOKEN.match(value, offset)
        if token is None:
            return False
        offset = token.end()
        word = token[0]
        if not word.isspace():
            tokens += 1
        if word == '(':
            nesting += 1
        elif word == ')':
            nesting -= 1
        if tokens > 160 or not 0 <= nesting <= 24 or word in {'constructor', 'prototype', '__proto__'}:
            return False
    return nesting == 0


def validate(value):
    """Validate the portable boundaries. The browser compiler checks expression grammar."""
    need(isinstance(value, dict) and len(value) <= 24, 'допустимо до 24 пресетов')
    for kind, preset in value.items():
        need(isinstance(kind, str) and NAME.fullmatch(kind) and kind != 'grass', 'неверное имя пресета')
        need(isinstance(preset, dict) and preset.keys() <= {'mode', 'surface', 'size', 'step', 'weather', 'parts'},
             f'неверные поля пресета «{kind}»')
        mode = preset.get('mode')
        surface = preset.get('surface')
        need(mode in ('stamp', 'segment') and isinstance(surface, str) and surface in SURFACES,
             f'задайте форму и поверхность пресета «{kind}»')
        for key in ('size', 'step', 'weather'):
            need(key not in preset or numeric(preset[key]), f'неверное значение «{kind}.{key}»')
        parts = preset.get('parts')
        need(isinstance(parts, list) and 1 <= len(parts) <= 8, f'в пресете «{kind}» нужно от 1 до 8 деталей')
        for part in parts:
            need(isinstance(part, dict), f'деталь пресета «{kind}» должна быть объектом')
            shape = part.get('type')
            common = {'type', 'color', 'opacity'}
            if mode == 'segment' and shape == 'stroke':
                allowed = common | {'width', 'offset', 'screenY'}
            elif mode == 'stamp' and shape == 'ellipse':
                allowed = common | {'x', 'y', 'rx', 'ry', 'angle'}
            elif mode == 'stamp' and shape == 'stroke':
                allowed = common | {'x', 'y', 'x2', 'y2', 'width'}
            else:
                raise ValueError(f'Следы: неверная деталь пресета «{kind}»')
            need(part.keys() <= allowed, f'неверные поля детали пресета «{kind}»')
            paint = part.get('color')
            need(isinstance(paint, str) and (COLOR.fullmatch(paint) or (PARAMETER.fullmatch(paint) and paint not in RESERVED)),
                 f'неверный цвет пресета «{kind}»')
            need(all(numeric(v) for key, v in part.items() if key not in {'type', 'color'}),
                 f'неверное число или формула в пресете «{kind}»')
    return value


def ellipse(rx, ry, *, x=0, y=0, color='$snowTone', opacity='=.64 * snowToneDepth'):
    return dict(type='ellipse', x=x, y=y, rx=rx, ry=ry, color=color, opacity=opacity)


def stamp(*parts, surface='snow'):
    return dict(mode='stamp', surface=surface, parts=list(parts))


def stroke(width, color, opacity, **position):
    return dict(type='stroke', width=width, color=color, opacity=opacity, **position)


def groove(width):
    return dict(mode='segment', surface='snow', parts=[
        stroke(width, '$grooveColor', '=.44 * grooveGain'),
        stroke(1.2, '$grooveLight', '=.44 * grooveGain', screenY=1.7),
    ])


PRESETS = {
    'boot': stamp(ellipse(2.45, 1.86, x=1.45), ellipse(1.15, 1.48, x=-2.75)),
    'oval': stamp(ellipse('=size', '=size * .5')),
    'tread': stamp(
        ellipse('=size * 1.05', '=size * .56', x=.5, opacity='=.38 * snowToneDepth'),
        stroke('=size * .17', '$snowTone', '=.63 * snowToneDepth', x='=size * .57', y='=-size * .38', x2='=size * .57', y2='=size * .38'),
        stroke('=size * .16', '$snowTone', '=.63 * snowToneDepth', x='=size * .16', y='=-size * .45', x2='=size * .16', y2='=size * .45'),
        stroke('=size * .24', '$snowTone', '=.63 * snowToneDepth', x='=-size * .54', y='=-size * .33', x2='=-size * .54', y2='=size * .33'),
    ),
    'paw': stamp(ellipse('=size', '=size * .54', opacity='=.58 * snowToneDepth')),
    'pads': stamp(
        ellipse('=size * .65', '=size * .48', x='=-size * .25', opacity='=.62 * snowToneDepth'),
        ellipse('=size * .3', '=size * .24', x='=size * .48', y='=-size * .37', opacity='=.57 * snowToneDepth'),
        ellipse('=size * .28', '=size * .22', x='=size * .69', opacity='=.57 * snowToneDepth'),
        ellipse('=size * .3', '=size * .24', x='=size * .48', y='=size * .37', opacity='=.57 * snowToneDepth'),
    ),
    'ski': groove('$skiWidth'),
    'sled': groove('$sledWidth'),
    'skate': dict(mode='segment', surface='ice', parts=[
        stroke('$skateWidth', '$iceColor', '=.27 * skateDepth'),
        stroke(1, '$iceLight', '=.6 * skateDepth', screenY=-1),
    ]),
    'mud': stamp(ellipse('=size', '=size * .48', color='$mudTone', opacity='=.6 * mudDepth'), surface='wet'),
}

RANGES = [
    ('footSize', 'Размер отпечатка', .1, 5, .05, 1),
    ('footDepth', 'Глубина отпечатка', 0, 3, .05, 1),
    ('footStep', 'Минимальное расстояние между отпечатками', 0, 48, 1, 0),
    ('skiWidth', 'Ширина лыжни', .1, 24, .1, 3.3),
    ('sledWidth', 'Ширина борозды полоза', .1, 24, .1, 2),
    ('skateWidth', 'Ширина следа конька', .1, 24, .1, 1.9),
    ('grooveDepth', 'Глубина лыжни и борозд (−1 из профиля)', -1, 3, .05, -1),
    ('skateDepth', 'Глубина следа конька', 0, 3, .05, 1),
    ('skiStep', 'Шаг построения лыжни', .5, 28, .5, 5),
    ('sledStep', 'Шаг построения борозды', .5, 28, .5, 5),
    ('skateStep', 'Шаг построения следа конька', .5, 28, .5, 4),
    ('edgeSeconds', 'Время жизни следов на льду, с (−1 из профиля)', -1, 1800, 1, -1),
    ('edgeLimit', 'Число сегментов на льду (0 из профиля)', 0, 1200, 1, 0),
    ('snowResistance', 'Устойчивость следов к снегопаду', .05, 8, .05, 1),
    ('rainResistance', 'Устойчивость следов к дождю', .05, 8, .05, 1),
    ('skateCover', 'Снегостойкость следов коньков', .05, 8, .01, .46),
    ('trailWidth', 'Ширина протоптанной полосы', .35, 3, .05, 1),
    ('trailDepth', 'Глубина протоптанной полосы', 0, 3, .05, 1),
    ('traceDepth', 'Общая видимость следов', 0, 3, .05, 1),
    ('pathPasses', 'Проходов до тропинки (0 из профиля)', 0, 32, 1, 0),
    ('regrowDays', 'Восстановление травы, дней (0 из профиля)', 0, 30, .25, 0),
    ('mudDepth', 'Выраженность грязи', 0, 3, .05, 1),
    ('mudDryMinutes', 'Высыхание грязи, мин (−1 из профиля)', -1, 720, 1, -1),
]

COLORS = [
    ('snowColor', 'Следы на снегу', '#435772'), ('pathColor', 'Цвет протоптанной полосы', '#ae7e57'),
    ('mudColor', 'Цвет грязи', '#54392c'), ('grooveColor', 'Тень лыжни и полозьев', '#344f75'),
    ('grooveLight', 'Светлая кромка лыжни и полозьев', '#f7fcff'),
    ('iceColor', 'Тень следов коньков', '#386488'), ('iceLight', 'Светлая кромка следов коньков', '#f4ffff'),
]


def configure(block):
    """Extend the generated tracks block, preserving existing project-specific values."""
    defaults = block.setdefault('defaults', {})
    controls = block.setdefault('controls', [])
    keys = {control['key'] for control in controls}

    def control(key, label, value, kind, **settings):
        defaults.setdefault(key, value)
        if key not in keys:
            controls.append(dict(key=key, label=label, type=kind, **settings))
            keys.add(key)

    control('trackArea', 'Область следов', 'foreground', 'select',
            options=[['foreground', 'Передний план бухты'], ['scene', 'Вся сцена']])
    control('footShape', 'Отпечаток обуви', 'sole', 'select',
            options=[['sole', 'Носок и каблук'], ['oval', 'Сплошная подошва'], ['tread', 'Протектор']])
    control('pawShape', 'Отпечаток лапы', 'oval', 'select',
            options=[['oval', 'Овал'], ['pads', 'Подушечки']])
    for key, label, minimum, maximum, step, default in RANGES:
        control(key, label, default, 'range', min=minimum, max=maximum, step=step)
    control('customTrackColors', 'Собственные цвета снега, грунта и грязи', False, 'toggle')
    control('autoMud', 'Грязь на дорожке бухты после дождя', True, 'toggle')
    for key, label, value in COLORS:
        control(key, label, value, 'color')

    block.setdefault('script', {}).setdefault('snowToneDepth', 'clamp(footDepth, 0, 3)')
    variants = block.setdefault('variants', [])
    storm = dict(when=dict(weather=['storm']), set=dict(rainResistance=.85))
    if storm not in variants:
        variants.append(storm)

    presets = block.setdefault('imprints', {})
    for kind, definition in PRESETS.items():
        presets.setdefault(kind, deepcopy(definition))
    validate(presets)
    return block

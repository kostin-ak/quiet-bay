"""Validation for declarative multi-track directions stored in scenes and events."""

import re
from . import blockpack as bp


def key(value):
    return (isinstance(value, str) and re.fullmatch(r'[A-Za-z0-9_][A-Za-z0-9_-]{0,95}', value)
            and value not in bp.BAD_FIELDS)


def condition(value):
    return (isinstance(value, dict) and key(value.get('key')) and
            value.get('op', 'eq') in ('gte', 'gt', 'lt', 'lte', 'eq', 'ne') and
            (bp.number(value.get('value')) or type(value.get('value')) is bool or
             bp.string(value.get('value'), 512)))


def track(value, index, count):
    bp.require(isinstance(value, dict) and key(value.get('actor')) and bp.number(value.get('speed'), 10, 450),
               'Проверьте персонажа и скорость на дорожке')
    points = value.get('points')
    bp.require(isinstance(points, list) and 1 <= len(points) <= 80, 'В маршруте должно быть от 1 до 80 точек')
    bp.require(bp.number(value.get('delaySec', 0), 0, 600) and bp.number(value.get('gap', 0), -240, 240),
               'Проверьте задержку и интервал')
    if value.get('link') and value['link'] != 'parallel':
        target = value.get('target', 0)
        bp.require(type(target) is int and 0 <= target < index, 'Партнёр должен идти раньше')
    if 'cue' in value:
        bp.require(type(value['cue']) is int and 0 <= value['cue'] < 80, 'Нет такой точки встречи')
    for point in points:
        bp.require(isinstance(point, dict) and bp.number(point.get('x'), 0, 1920) and
                   bp.number(point.get('y'), 0, 1080) and bp.number(point.get('wait'), 0, 120)
                   and key(point.get('action')) and point.get('facing', 0) in (-1, 0, 1)
                   and (not point.get('condition') or condition(point['condition'])), 'Неверная точка маршрута')
        event = point.get('event')
        if event:
            bp.require(isinstance(event, dict) and key(event.get('item')) and
                       event.get('op') in ('place', 'carry', 'give', 'toggle', 'remove'),
                       'Неверное действие с предметом')
            if event['op'] == 'give':
                bp.require(type(event.get('to')) is int and 0 <= event['to'] < count,
                           'Получатель должен быть участником сценария')


def validate(rules):
    bp.require(isinstance(rules, dict) and len(rules) <= 4096, 'Ожидался набор правил для сценариев')
    for name, value in rules.items():
        bp.require(key(name) and isinstance(value, dict), 'Некорректная запись сценария')
        bp.data_tree(value)
        bp.require('title' not in value or bp.string(value['title'], 256), 'Длинное название сценария')
        bp.require('enabled' not in value or type(value['enabled']) is bool)
        bp.require(not value.get('afterScene') or key(value['afterScene']), 'Неверный предшественник')
        bp.require(not value.get('source') or key(value['source']))
        bp.require('route' in value or not name.startswith('user_'), 'В пользовательском сценарии нет маршрута')
        cast = value.get('cast', [])
        bp.require(isinstance(cast, list) and len(cast) <= 7 and (not cast or 'route' in value),
                   'Сценарий поддерживает до восьми дорожек')
        if 'route' in value:
            for i, t in enumerate([value['route'], *cast]):
                track(t, i, 1 + len(cast))
        tests = value.get('when', [])
        bp.require(isinstance(tests, list) and all(condition(test) for test in tests),
                   'Неверное условие сценария')
        for field, a, b in [('rate', .5, 2), ('delay', 0, 3600), ('cooldown', 0, 86400), ('chance', 0, 100)]:
            bp.require(field not in value or bp.number(value[field], a, b), 'Неверный параметр ' + field)
    visited = set()
    for name in rules:
        chain = set()
        while name in rules and name not in visited:
            bp.require(name not in chain, 'Циклическая связь между сценариями')
            chain.add(name)
            name = rules[name].get('afterScene')
        visited.update(chain)

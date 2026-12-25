"""Portable particle blocks. Their emitter settings and vector glyphs live in block.json."""


PROGRAM = 'content/effects/particles.js'
RANGES = {
    'rate': ('Частиц в секунду', 0, 144, 1, 18), 'capacity': ('Частиц одновременно', 1, 96, 1, 64),
    'life': ('Время жизни, с', .08, 24, .01, 2), 'lifeSpread': ('Разброс времени жизни, с', 0, 12, .05, .5),
    'emitX': ('Источник X', -1, 2, .01, .5), 'emitY': ('Источник Y', -1, 2, .01, .5),
    'areaX': ('Ширина области выброса', 0, 2, .01, 0), 'areaY': ('Высота области выброса', 0, 2, .01, 0),
    'direction': ('Направление, °', -360, 360, 1, -90), 'spread': ('Разброс направления, °', 0, 360, 1, 35),
    'speed': ('Начальная скорость', 0, 1200, 1, 55), 'speedSpread': ('Разброс скорости', 0, 800, 1, 12),
    'gravity': ('Ускорение по вертикали', -1800, 1800, 1, 0), 'forceX': ('Ускорение по горизонтали', -1800, 1800, 1, 0),
    'windInfluence': ('Влияние ветра', -40, 40, .1, 0), 'drag': ('Сопротивление', 0, 12, .01, .15),
    'floor': ('Линия отскока (−1 выключает)', -1, 2, .01, -1), 'bounce': ('Упругость отскока', 0, 1, .01, 0),
    'sway': ('Амплитуда колебаний', 0, 160, 1, 0), 'swayHz': ('Частота колебаний, Гц', 0, 12, .05, 1),
    'particleSize': ('Размер частицы', .025, 12, .005, 1), 'sizeSpread': ('Разброс размера', 0, 1, .01, .35),
    'endScale': ('Масштаб к концу жизни', 0, 4, .01, 1), 'glyphSize': ('Размер рисунка частицы', 2, 128, 1, 16),
    'particleOpacity': ('Непрозрачность частицы', 0, 1, .01, 1), 'fadeIn': ('Доля жизни на появление', 0, 1, .01, .08),
    'fadeOut': ('Доля жизни на исчезновение', 0, 1, .01, .35),
    'startAngle': ('Начальный поворот, °', -360, 360, 1, 0), 'angleSpread': ('Разброс поворота, °', 0, 360, 1, 180),
    'spin': ('Вращение, °/с', -1440, 1440, 1, 0), 'spinSpread': ('Разброс вращения, °/с', 0, 1440, 1, 45),
    'emitterSeed': ('Начальное число генератора', 0, 65535, 1, 1),
    'burst': ('Ручной выброс частиц', 0, 96, 1, 0), 'burstSize': ('Частиц в периодическом выбросе', 0, 96, 1, 0),
    'burstEvery': ('Интервал выбросов, с (0 однократно)', 0, 120, .05, 0),
}


def block(key, title, description, bounds, nodes, params, colors, *, variants=(), script=None, events=()):
    defaults = {name: args[-1] for name, args in RANGES.items()}
    defaults.update(warmStart=True, clip=True, orient='fixed')
    defaults.update(params)
    controls = [dict(key=name, label=label, type='range', min=lo, max=hi, step=step)
                for name, (label, lo, hi, step, _) in RANGES.items()]
    controls.extend([
        dict(key='warmStart', label='Заполнить область при запуске', type='toggle'),
        dict(key='clip', label='Ограничить рисунок границами блока', type='toggle'),
        dict(key='orient', label='Ориентация частицы', type='select',
             options=[['fixed', 'По повороту частицы'], ['velocity', 'По направлению движения']]),
    ])
    for name, label, value in colors:
        defaults[name] = value
        controls.append(dict(key=name, label=label, type='color'))
    return dict(version=1, id='particles-' + key, group='effects', title=title, description=description,
                renderer='particles', phase='motion', programs=[PROGRAM], bounds=bounds, defaults=defaults,
                controls=controls, variants=list(variants), script=dict(script or {}), events=list(events), nodes=nodes)


def variant(axis, conditions, **values):
    return dict(when={axis: conditions}, set=values)


def pulse(key, title, trigger, count, when=None, condition=None):
    event = dict(id=key, title=title, enabled=True, trigger=trigger, duration=.4, when=when or {}, actions=[
        {'target': 'self', 'start': 0, 'end': .4, 'ease': 'out', 'from': {'burst': count}, 'to': {'burst': 0}},
    ])
    if trigger in ('click', 'enter'):
        event['source'] = 'self'
    if condition:
        event['condition'] = condition
    return event


def circle(r, fill, cx=0, cy=0, **style):
    return dict(type='circle', cx=cx, cy=cy, r=r, fill=fill, **style)


def ellipse(rx, ry, fill, cx=0, cy=0, **style):
    return dict(type='ellipse', cx=cx, cy=cy, rx=rx, ry=ry, fill=fill, **style)


def line(x1, y1, x2, y2, stroke, width, **style):
    return dict(type='line', x1=x1, y1=y1, x2=x2, y2=y2, stroke=stroke, strokeWidth=width, lineCap='round', **style)


def path(d, fill, **style):
    return dict(type='path', d=d, fill=fill, **style)


def glow(r, tint, end='#ffffff00', x=0, y=0):
    return dict(type='radial', x1=x, y1=y, r1=0, x2=x, y2=y, r2=r, stops=[[0, tint], [1, end]])


def blocks():
    return [
        block('sparks', 'Искры над углями', 'Раскалённые точки подхватывает ветер. Вечером вокруг них заметнее тёплое свечение.',
              [500, 575, 920, 505], [circle(8, glow(8, '$halo')), ellipse(2.6, 1.15, '$ember'), circle(.72, '$hot', 1, -.35)],
              dict(rate=27, capacity=76, life=2.15, lifeSpread=.65, emitY=.88, areaX=.18, speed=92,
                   speedSpread=56, spread=60, gravity=-22, windInfluence=6, drag=.42, sway=6,
                   swayHz=1.2, particleSize=1.15, glyphSize=18, endScale=.25, fadeOut=.75, orient='velocity'),
              [('halo', 'Ореол', '#f28a2f9f'), ('ember', 'Уголь', '#ff9c4a'), ('hot', 'Светлая сердцевина', '#fff1be')],
              variants=[variant('weather', ['rain', 'storm'], rate=8)],
              script={'particleOpacity': 'clamp(0.43 + 0.57 * night)'}),

        block('snowflakes', 'Резные снежинки', 'Медленный снег с шестью лучами, ветровым сносом и мягким исчезновением у земли.',
              [0, 0, 1920, 1080], [
                  circle(3.3, glow(3.3, '$iceHalo')),
                  dict(type='repeat', count=6, children=[dict(type='group', transform=dict(rotation='=index * 60'), children=[
                      line(0, -.2, 0, -4.5, '$ice', .58),
                      line(-1.05, -2.72, 0, -3.48, '$ice', .46), line(1.05, -2.72, 0, -3.48, '$ice', .46),
                  ])]),
                  circle(.7, '$ice'),
              ], dict(rate=12, capacity=88, life=9.6, lifeSpread=2, emitY=-.04, areaX=1.07, direction=90,
                      spread=26, speed=95, speedSpread=30, gravity=10, windInfluence=3.1, drag=.13, sway=19,
                      swayHz=.26, glyphSize=12, spin=12, spinSpread=25, fadeIn=.12, fadeOut=.27),
              [('ice', 'Лучи', '#ecf7ffe0'), ('iceHalo', 'Свечение', '#b8d9ed70')],
              variants=[variant('weather', ['snow'], rate=25), variant('season', ['summer'], rate=5)],
              script={'sway': 'sway + min(wind, 24) * 0.9'}),

        block('leaves', 'Медные листья', 'Отдельные листья видны по жилкам. Шквалы изменяют их траектории и насыщенность потока.',
              [0, 0, 1920, 1080], [
                  path('M-7 0 Q-1 -7 7 -2 Q4 5 -4 5 Z', '$copper', visible='=seed < .45'),
                  path('M-7 0 Q-1 -7 7 -2 Q4 5 -4 5 Z', '$gold', visible='=seed >= .45 && seed < .77'),
                  path('M-7 0 Q-1 -7 7 -2 Q4 5 -4 5 Z', '$russet', visible='=seed >= .77'),
                  path('M-8 3 Q-2 2 5 -1 M-3 2 L-2 -2 M0 1 L3 2', None, stroke='$vein', strokeWidth=.55, lineCap='round'),
              ], dict(rate=13, capacity=61, life=7, lifeSpread=2.5, emitY=-.04, areaX=1.12, direction=72,
                      speed=105, speedSpread=41, spread=30, gravity=21, windInfluence=9, drag=.35,
                      sway=36, swayHz=.42, particleSize=1.15, glyphSize=19, spin=65, spinSpread=92, fadeOut=.3),
              [('copper', 'Медь', '#d67135'), ('gold', 'Золото', '#ebbc60'), ('russet', 'Тёмный лист', '#963f42'),
               ('vein', 'Жилки', '#6a3b2bbb')],
              variants=[variant('season', ['autumn'], rate=24), variant('weather', ['storm'], rate=32, spread=71)],
              script={'rate': 'clamp(rate * (0.75 + min(wind, 22) / 28), 0, 144)'}),

        block('bubbles', 'Пузырьки в воде', 'Прозрачные круги с цветной кромкой поднимаются из глубины и качаются на течении.',
              [492, 235, 936, 756], [
                  circle(6, glow(6, '#042e5645', '#74d5ff3e', -1, 1), stroke='$rim', strokeWidth=.65),
                  path('M-4 -1 Q-3 -4 0 -4 M2 4 Q4 3 4 1', None, stroke='$glint', strokeWidth=.8, lineCap='round'),
                  circle(.55, '#f2fbffd0', -2.2, -3.3),
              ], dict(rate=14, capacity=72, life=6.6, lifeSpread=1.5, emitY=.94, areaX=.73, direction=-90,
                      speed=68, speedSpread=26, spread=27, gravity=-16, windInfluence=.4, drag=.12, sway=28,
                      swayHz=.21, particleSize=1.45, glyphSize=15, angleSpread=17, spinSpread=13, endScale=1.65,
                      fadeIn=.15, fadeOut=.22),
              [('rim', 'Кромка пузырька', '#87def3ad'), ('glint', 'Блики', '#f4fdffdb')],
              variants=[variant('time', ['night'], rim='#80adf3a5', glint='#e1eeffb5')],
              script={'particleOpacity': 'clamp(0.95 - night * 0.29)'}),

        block('ash', 'Пепел и обугленные хлопья', 'Неровные хлопья поднимаются над тёмным передним планом и гаснут в воздухе.',
              [350, 245, 1220, 835], [
                  path('M-5 -2 L-1 -4 L3 -2 L5 2 L1 4 L-4 3 Z', '$flake'),
                  path('M-4 -1 L-1 -3 L2 -2 M-2 2 L1 3 L4 1', None, stroke='$edge', strokeWidth=.55, opacity=.6),
                  line(-2.8, 2, .6, 2.8, '$faintRed', .65),
              ], dict(rate=17, capacity=70, life=6, lifeSpread=1.8, emitY=.91, areaX=.44, direction=-111, spread=79,
                      speed=58, speedSpread=33, gravity=-19, forceX=-7, windInfluence=5, drag=.34, sway=18,
                      swayHz=.42, particleSize=.92, glyphSize=13, sizeSpread=.68, spin=74, spinSpread=119,
                      endScale=.52, fadeIn=.14, fadeOut=.6),
              [('flake', 'Пепел', '#5f5362c7'), ('edge', 'Кромка', '#c4b8c2bb'), ('faintRed', 'Тлеющий край', '#d6755777')],
              variants=[variant('weather', ['rain', 'storm'], rate=2)],
              script={'particleOpacity': 'clamp(0.67 + 0.33 * night)'}),

        block('drops', 'Ливень в свету', 'Длинные капли вытягиваются вдоль движения. Интенсивность зависит от погоды и ветра.',
              [0, 0, 1920, 1080], [line(-9.5, 0, 10.5, 0, '$water', .9), line(4, 0, 10, 0, '$shine', 1.32), circle(.78, '$shine', 10.3, 0)],
              dict(rate=50, capacity=96, life=1.7, lifeSpread=.3, emitY=-.015, areaX=1.15, direction=79,
                   speed=615, speedSpread=180, spread=14, gravity=166, windInfluence=22, drag=.1, glyphSize=24,
                   particleSize=1.33, angleSpread=0, spinSpread=0, orient='velocity', fadeIn=.1, fadeOut=.25),
              [('water', 'Слабый след капли', '#b2c5e17a'), ('shine', 'Светлая часть капли', '#b5c8e3b5')],
              variants=[variant('weather', ['storm'], rate=96, direction=66, speed=715), variant('weather', ['fog'], rate=20)],
              script={'direction': 'direction - clamp(wind * 0.34, 0, 12)'}),

        block('fountain', 'Хрустальный фонтан', 'Дуги воды поднимаются над источником, разбиваются о нижнюю границу и мерцают в сумерках.',
              [562, 361, 796, 655], [
                  ellipse(5, 1.1, '$softWater', -1, 0), path('M-4 0 Q2 -2.8 4 0 Q2 2.8 -4 0 Z', '$fountainWater'),
                  line(1, -.65, 3.1, -.2, '$fountainGlint', .65),
              ], dict(rate=42, capacity=96, life=2.85, lifeSpread=.7, emitY=.86, areaX=.08, direction=-90,
                      speed=325, speedSpread=95, spread=72, gravity=337, windInfluence=2.5, drag=.12, floor=.87,
                      bounce=.28, particleSize=1.25, glyphSize=14, angleSpread=0, spinSpread=0, orient='velocity',
                      fadeIn=.035, fadeOut=.37),
              [('softWater', 'Полупрозрачная кромка', '#559dd1a4'), ('fountainWater', 'Вода', '#85d6eed7'),
               ('fountainGlint', 'Блики', '#f2fbff')],
              variants=[variant('time', ['night'], fountainWater='#7eabedcf', softWater='#5d70dec2')],
              script={'rate': 'rate * (1 - 0.34 * night)'}),

        block('confetti', 'Бумажное конфетти', 'Цветные полоски разлетаются веером. Щелчок по области запускает дополнительный выброс.',
              [340, 70, 1240, 960], [
                  dict(type='rect', x=-3.9, y=-1.85, width=7.8, height=3.7, fill='$paperA', visible='=seed < .28'),
                  dict(type='rect', x=-3.9, y=-1.85, width=7.8, height=3.7, fill='$paperB', visible='=seed >= .28 && seed < .55'),
                  dict(type='rect', x=-3.9, y=-1.85, width=7.8, height=3.7, fill='$paperC', visible='=seed >= .55 && seed < .78'),
                  dict(type='rect', x=-3.9, y=-1.85, width=7.8, height=3.7, fill='$paperD', visible='=seed >= .78'),
                  line(-3.2, -.85, -1, -.85, '#ffffff62', .5),
              ], dict(rate=0, capacity=96, life=6.2, lifeSpread=1.8, emitY=.69, areaX=.055, direction=-90,
                      speed=290, speedSpread=145, spread=115, gravity=148, windInfluence=7, drag=.48,
                      particleSize=1.85, glyphSize=13, spin=154, spinSpread=207, sway=21, swayHz=.65,
                      warmStart=False, burstSize=57, burstEvery=8.5, fadeIn=.025, fadeOut=.34),
              [('paperA', 'Коралловый', '#f58188'), ('paperB', 'Бирюзовый', '#58c8bf'),
               ('paperC', 'Солнечный', '#f0d477'), ('paperD', 'Лиловый', '#9d8ef0')],
              variants=[variant('time', ['night'], particleOpacity=.82)],
              events=[pulse('click-pulse', 'Конфетти по щелчку', 'click', 68)]),

        block('stardust', 'Звёздная пыль', 'Мелкие огни расползаются от источника и постепенно растворяются. Ночью свечение усиливается.',
              [278, 54, 1364, 800], [
                  circle(8, glow(8, '$starHalo'), opacity='=.55 + .45 * sin(pi * progress)'),
                  path('M-4 0 L-.8 -.8 L0 -5.3 L.8 -.8 L4 0 L.8 .8 L0 5.3 L-.8 .8 Z', '$starCore'), circle(.7, '#fff8dc'),
              ], dict(rate=16, capacity=69, life=6.3, lifeSpread=2.6, emitY=.58, areaX=.43, areaY=.21, direction=-90,
                      spread=360, speed=27, speedSpread=19, gravity=-6, windInfluence=.9, drag=.08, sway=12,
                      swayHz=.36, particleSize=1.4, glyphSize=19, endScale=.2, spin=22, spinSpread=71,
                      fadeIn=.2, fadeOut=.57),
              [('starHalo', 'Ореол звезды', '#98b5ff92'), ('starCore', 'Свет звезды', '#cee4ff')],
              variants=[variant('time', ['night'], rate=28, starHalo='#98a6ffb5'), variant('weather', ['fog'], rate=9)],
              script={'particleOpacity': 'clamp(0.38 + 0.62 * night)'}),

        block('seeds', 'Семена на ветру', 'Пушинки несут вытянутые семена и поворачиваются подхваченные восходящим потоком.',
              [0, 112, 1920, 968], [
                  line(-3, 2, 0, -2.2, '$stem', .85),
                  ellipse(1.13, .57, '$seedColor', -3.2, 2.3, transform=dict(rotation=-29, originX=-3.2, originY=2.3)),
                  path('M0 -2 Q-.2 -5 -3 -5.5 M0 -2 Q1 -5 1 -6 M0 -2 Q2.5 -4.7 4 -4.2 M0 -2 Q3.2 -3.9 5 -2.7',
                       None, stroke='$fluff', strokeWidth=.47, lineCap='round'),
              ], dict(rate=15, capacity=72, life=7.3, lifeSpread=2.1, emitX=.2, emitY=.88, areaX=.58, areaY=.12,
                      direction=-29, spread=53, speed=62, speedSpread=21, gravity=-14, windInfluence=9, drag=.28,
                      sway=28, swayHz=.41, particleSize=1.25, glyphSize=16, angleSpread=90, spin=45, spinSpread=83,
                      endScale=.7, fadeIn=.16, fadeOut=.5),
              [('stem', 'Черенок', '#e3ceb3ba'), ('seedColor', 'Семя', '#c99967'), ('fluff', 'Пушок', '#fff3cbcb')],
              variants=[variant('season', ['summer'], rate=24), variant('weather', ['rain', 'storm'], rate=3)],
              script={'sway': 'sway + min(wind, 18) * 1.7'}),
    ]

"""Controls shared by the library manifest and the portable Sky workshop panel."""


def _slider(key, label, value, low, high, step):
    return value, dict(key=key, label=label, type='range', min=low, max=high, step=step)


def _toggle(key, label, value):
    return value, dict(key=key, label=label, type='toggle')


def _color(key, label, value):
    return value, dict(key=key, label=label, type='color')


def _select(key, label, value, *choices):
    return value, dict(key=key, label=label, type='select', options=[list(pair) for pair in choices])


PRESETS = (
    ('natural', 'Погода и местное время'),
    ('manual', 'Свои цвета по времени суток'),
    ('glacier', 'Ледниковый воздух'),
    ('copper', 'Медный свет'),
    ('violet', 'Сиреневые сумерки'),
    ('deep', 'Глубокая синь'),
)

SKY_CONTROLS = [
    _select('skyPalette', 'Палитра неба', 'natural', *PRESETS),
    _slider('skyMix', 'Доля выбранной палитры', 1, 0, 1, .01),
    _slider('skyHeight', 'Высота перехода к горизонту, ед.', 680, 200, 1250, 5),
    _slider('skyAngle', 'Угол градиента, °', 0, -180, 180, 1),
    _slider('skyMidpoint', 'Положение среднего цвета', .5, .05, .95, .01),
    _slider('skyCurve', 'Крутизна перехода', 1, .35, 3, .05),
    _slider('skyWeather', 'Влияние облачности на палитру', 1, 0, 1, .01),
    _color('skyHaloColor', 'Цвет рассеянного света', '#ffe1b9'),
    _slider('skyHalo', 'Рассеянный свет у солнца', 0, 0, 1, .01),
    _slider('skyHaloSize', 'Радиус рассеянного света, ед.', 710, 120, 1600, 10),
]

for period, title, values in (
    ('day', 'День', ('#286ab1', '#71c1dc', '#ffedbd')),
    ('dawn', 'Рассвет', ('#334c85', '#bc7993', '#fad1a4')),
    ('dusk', 'Закат', ('#382e79', '#bd6188', '#ffb15f')),
    ('night', 'Ночь', ('#080f32', '#222e68', '#756cb5')),
    ('overcast', 'Пасмурная погода', ('#263f77', '#768fc0', '#ffe2c5')),
):
    for stop, label, value in zip(('Top', 'Mid', 'Low'), ('зенит', 'середина', 'горизонт'), values):
        SKY_CONTROLS.append(_color(period + stop, f'{title}, {label}', value))


EXTRAS = {
    'sky': SKY_CONTROLS,
    'celestial': [
        _select('body', 'Светила', 'auto', ('auto', 'По местному времени'), ('sun', 'Только солнце'),
                ('moon', 'Только луна'), ('both', 'Солнце и луна'), ('none', 'Без светил')),
        _select('lightPosition', 'Координаты светил', 'orbit', ('orbit', 'По небесной дуге'), ('manual', 'Ручные')),
        _slider('sunX', 'Солнце по горизонтали, %', 50, 0, 100, .25),
        _slider('sunY', 'Солнце по вертикали, %', 23, 0, 100, .25),
        _slider('moonX', 'Луна по горизонтали, %', 26, 0, 100, .25),
        _slider('moonY', 'Луна по вертикали, %', 23, 0, 100, .25),
        _slider('orbitWidth', 'Ширина солнечной дуги', 1, .2, 1.8, .05),
        _slider('orbitHeight', 'Сдвиг дуги по вертикали, ед.', 0, -320, 320, 2),
        _slider('cloudShade', 'Затенение светил облаками', .86, 0, 1, .01),
        _slider('sunSize', 'Размер солнечного диска', 1, .15, 3, .05),
        _color('sunDisk', 'Солнечный диск', '#fffce5'),
        _color('sunGlow', 'Солнечный ореол', '#fff5b3'),
        _slider('sunHalo', 'Яркость солнечного ореола', .68, 0, 1, .01),
        _slider('sunHaloSize', 'Радиус солнечного ореола, ед.', 485, 40, 1000, 5),
        _slider('moonSize', 'Размер лунного диска', 1, .15, 3, .05),
        _color('moonDisk', 'Светлая сторона Луны', '#e1f5ff'),
        _color('moonShade', 'Теневая сторона Луны', '#c7ddff'),
        _color('moonGlow', 'Лунный ореол', '#d3edff'),
        _slider('moonHalo', 'Яркость лунного ореола', .23, 0, 1, .01),
        _slider('moonHaloSize', 'Радиус лунного ореола, ед.', 210, 30, 750, 5),
        _select('moonPhase', 'Лунная фаза', 'calendar', ('calendar', 'По календарю'), ('manual', 'Ручная')),
        _slider('moonPhaseValue', 'Лунная фаза от новолуния до новолуния', .5, 0, 1, .01),
        _slider('moonLean', 'Наклон лунного серпа, °', 0, -180, 180, 1),
        _toggle('holidayMoon', 'Особая Луна на Хэллоуин', True),
    ],
    'stars': [
        _slider('starSeed', 'Вариант расстановки звёзд', 71, 0, 99999, 1),
        _slider('starHeight', 'Высота нижней границы, ед.', 600, 100, 1050, 5),
        _slider('starBias', 'Сгущение к зениту', 1, .35, 3, .05),
        _slider('starSize', 'Размер звёзд', 1, .2, 3, .05),
        _color('starTint', 'Свет звёзд', '#fffaf2'),
        _color('starGlow', 'Цвет ореолов звёзд', '#c3e5ff'),
        _slider('starHalo', 'Яркость ореолов звёзд', .64, 0, 1, .01),
        _slider('starDay', 'Видимость звёзд днём', 0, 0, 1, .01),
        _slider('starCloud', 'Затенение звёзд облаками', 1, 0, 1, .01),
    ],
    'aurora': [
        _color('auroraEdge', 'Цвет свечения у края', '#72f9ff'),
        _color('auroraCore', 'Яркая полоса', '#65ffdd'),
        _color('auroraMist', 'Окраска у зенита', '#60f9cc'),
        _slider('auroraRibbons', 'Число лент', 2, 1, 5, 1),
        _slider('auroraOffset', 'Сдвиг по вертикали, ед.', 0, -220, 320, 2),
        _slider('auroraDepth', 'Высота лент', 1, .2, 2, .05),
        _slider('auroraWave', 'Амплитуда складок', 1, 0, 2.5, .05),
        _slider('auroraCloud', 'Затенение сияния облаками', 1, 0, 1, .01),
        _slider('auroraDay', 'Видимость сияния днём', 0, 0, 1, .01),
    ],
    'haze': [
        _select('hazeMode', 'Появление дымки', 'weather', ('weather', 'По погоде'), ('fog', 'Только в туман'), ('fixed', 'Постоянно')),
        _toggle('hazeTint', 'Свой цвет дымки', False),
        _color('hazeColor', 'Цвет дымки', '#e4eefb'),
        _slider('hazeTop', 'Верх дымки, ед.', 450, 0, 1000, 5),
        _slider('hazeDepth', 'Высота дымки, ед.', 295, 15, 1050, 5),
        _slider('hazeSoftness', 'Кривая плотности', 1, .35, 3, .05),
        _slider('hazeDensity', 'Дополнительная плотность', 1, 0, 3, .05),
    ],
    'clouds': [
        _select('cloudMode', 'Количество облаков', 'weather', ('weather', 'По погоде'), ('manual', 'Ручное')),
        _slider('cloudCover', 'Облачность в ручном режиме', .55, 0, 1, .01),
        _slider('cloudWidth', 'Ширина облаков', 1, .3, 2.1, .05),
        _slider('cloudHeight', 'Высота облаков', 1, .25, 2.1, .05),
        _slider('cloudOffset', 'Сдвиг облаков по вертикали, ед.', 0, -250, 430, 2),
        _toggle('cloudTint', 'Свои цвета облаков', False),
        _color('cloudBody', 'Основной цвет облаков', '#eaf3fa'),
        _color('cloudEdge', 'Нижняя подсветка', '#ffe4c5'),
    ],
}


def configure(block):
    extras = EXTRAS.get(block['renderer'], [])
    controls = {item['key']: item for item in block.get('controls', [])}
    defaults = block.setdefault('defaults', {})
    for value, item in extras:
        defaults.setdefault(item['key'], value)
        controls[item['key']] = item
    primary = {item['key'] for _, item in extras}
    block['controls'] = [item for _, item in extras] + [item for key, item in controls.items() if key not in primary]
    if block['renderer'] == 'sky':
        block['description'] = ('Палитры по местному времени с переходами между днём, рассветом, закатом и ночью. '
                                'Выберите «Свои цвета по времени суток», чтобы редактировать пять трёхцветных градиентов.')
    if block['renderer'] == 'clouds':
        block['description'] = 'Облака над долиной. Плотность, форма, высота, скорость и цвет настраиваются отдельно.'


def _items(block, **controls):
    return [dict(kind='control', block=block, property=key, label=label) for key, label in controls.items()]


def make_panel():
    return dict(id='sky-workshop', title='Мастерская неба',
                description=('Палитры неба, солнечная дуга, лунная фаза и прозрачность атмосферы. '
                             'Для своих цветов выберите ручную палитру, для ручных координат включите соответствующий режим.'),
                sections=[
                    dict(title='Палитры и свет', items=[
                        *[dict(kind='preset', block='sky', property='skyPalette', value=code, label=label)
                          for code, label in PRESETS],
                        *_items('sky', skyMix='Смешение', skyHeight='Горизонт', skyAngle='Угол градиента',
                                skyMidpoint='Положение среднего цвета', skyCurve='Кривая градиента', skyWeather='Погодная окраска',
                                skyHalo='Рассеянный свет', skyHaloColor='Цвет рассеянного света', skyHaloSize='Радиус рассеяния'),
                    ]),
                    dict(title='Ручные цвета по времени суток', items=_items('sky',
                        dayTop='День · зенит', dayMid='День · середина', dayLow='День · горизонт',
                        dawnTop='Рассвет · зенит', dawnMid='Рассвет · середина', dawnLow='Рассвет · горизонт',
                        duskTop='Закат · зенит', duskMid='Закат · середина', duskLow='Закат · горизонт',
                        nightTop='Ночь · зенит', nightMid='Ночь · середина', nightLow='Ночь · горизонт',
                        overcastTop='Пасмурно · зенит', overcastMid='Пасмурно · середина', overcastLow='Пасмурно · горизонт')),
                    dict(title='Солнце', items=_items('celestial', body='Светила', lightPosition='Режим координат',
                        sunX='По горизонтали', sunY='По вертикали', orbitWidth='Ширина дуги', orbitHeight='Высота дуги',
                        sunSize='Диск', sunDisk='Цвет диска', sunGlow='Цвет ореола', sunHalo='Яркость ореола',
                        sunHaloSize='Радиус ореола', cloudShade='Затенение облаками', strength='Яркость светил')),
                    dict(title='Луна', items=_items('celestial', moonX='По горизонтали', moonY='По вертикали',
                        moonSize='Диск', moonDisk='Светлая сторона', moonShade='Теневая сторона', moonGlow='Цвет ореола',
                        moonHalo='Яркость ореола', moonHaloSize='Радиус ореола', moonPhase='Режим фазы',
                        moonPhaseValue='Фаза', moonLean='Наклон серпа')),
                    dict(title='Облака и дымка', items=[
                        *_items('clouds', cloudMode='Режим облачности', cloudCover='Покрытие облаками',
                                cloudWidth='Ширина облаков', cloudHeight='Высота облаков', cloudOffset='Вертикальный сдвиг',
                                cloudTint='Свои цвета облаков', cloudBody='Цвет облаков', cloudEdge='Подсветка облаков',
                                speed='Скорость облаков', strength='Яркость облаков'),
                        *_items('haze', hazeMode='Появление дымки', hazeTop='Верх дымки', hazeDepth='Высота дымки',
                                hazeDensity='Плотность дымки', hazeSoftness='Кривая плотности', hazeTint='Свой цвет дымки', hazeColor='Цвет дымки'),
                    ]),
                    dict(title='Звёзды и северное сияние', items=[
                        *_items('stars', count='Число звёзд', strength='Яркость звёзд', starHeight='Высота звёздного поля',
                                starBias='Сгущение звёзд', starSize='Размер звёзд', starTint='Цвет звёзд', starHalo='Ореолы звёзд'),
                        *_items('aurora', always='Сияние каждую ночь', strength='Яркость сияния', auroraRibbons='Число лент',
                                auroraCore='Яркая полоса', auroraMist='Окраска у зенита', auroraEdge='Край ленты',
                                auroraDepth='Высота лент', auroraWave='Амплитуда складок'),
                        dict(kind='add', block='aurora', label='Добавить слой сияния'),
                        dict(kind='add', block='haze', label='Добавить слой дымки'),
                    ]),
                ])

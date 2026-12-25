"""Small, editable interactions for the bundled Quiet Bay project and pack."""


def clock_lantern():
    return {
        'version': 1, 'id': 'clock-lantern', 'title': 'Отблеск на циферблате',
        'group': 'effects', 'renderer': 'vector', 'bounds': [1090, 668, 52, 52], 'phase': 'motion',
        'description': 'Поставьте на часы. В бухте события зажигают этот огонёк каждый час и по щелчку.',
        'defaults': {'lamp': '#ffe3a2', 'radius': 19},
        'controls': [{'key': 'lamp', 'label': 'Свет', 'type': 'color'},
                     {'key': 'radius', 'label': 'Радиус', 'type': 'range', 'min': 5, 'max': 26, 'step': 1}],
        'variants': [
            {'when': {'season': ['winter']}, 'set': {'lamp': '#ffdf91'}},
            {'when': {'time': ['day']}, 'set': {'radius': 14}},
            {'when': {'weather': ['rain', 'storm', 'fog']}, 'set': {'radius': 25}},
        ],
        'nodes': [
            {'type': 'circle', 'cx': 26, 'cy': 26, 'r': '$radius', 'fill': {'type': 'radial',
             'x1': 26, 'y1': 26, 'r1': 0, 'x2': 26, 'y2': 26, 'r2': '$radius',
             'stops': [[0, '#fffce1'], [.12, '$lamp'], [.46, '#ffb45255'], [1, '#ff914200']]}},
            {'type': 'circle', 'cx': 26, 'cy': 26, 'r': 2.4, 'fill': '#fffcde'},
        ],
    }


def cues():
    bell = [dict(target='clock-lantern', start=.88*i, end=.88*i+.8,
                 ease='pulse', **{'from': {'opacity': 0}, 'to': {'opacity': .98-i*.17}}) for i in range(3)]
    return [
        dict(id='bridge-express', title='Заказать рейс', trigger='click', source='bridge', duration=1,
             when={'weather': ['clear', 'clouds', 'rain', 'snow']},
             actions=[dict(target='stories', command='story', args={'id': 'train'})]),
        dict(id='bell-hour', title='Огни колокольни каждый час', trigger='hour', duration=2.6, actions=bell),
        dict(id='bell-touch', title='Сигнал с башни', trigger='click', source='belfry', duration=2.6, actions=bell),
        dict(id='pier-welcome', title='Фонарь встречает гостя', trigger='enter', source='pier', duration=3,
             when={'time': ['dusk', 'night', 'dawn']},
             actions=[{'target': 'pier-glow', 'ease': 'pulse', 'to': {'strength': 1.65}}]),
        dict(id='hearth-winter', title='Хозяин подбросил дров', trigger='scenario', source='firewood', duration=11,
             when={'season': ['winter', 'autumn', 'spring']},
             actions=[{'target': 'smoke', 'ease': 'pulse', 'to': {'strength': 1.52, 'always': True}}]),
        dict(id='gust', title='Первая рябь перед дождём', trigger='weather', duration=12,
             when={'weather': ['rain', 'storm'], 'frozen': [False]},
             actions=[{'target': 'waves', 'ease': 'pulse', 'to': {'strength': 1.65}}]),
    ]


def parts(project):
    """Standalone events in the pack reference exactly the layers they use."""
    layers = {layer['id']: layer for layer in project['layers']}
    for event in project['events']:
        need = {action['target'] for action in event['actions']}
        if event['trigger'] in ('click', 'enter'):
            need.add(event['source'])
        if event['trigger'] == 'scenario':
            need.add('stories')
        if event['id'] == 'bridge-express':
            need.update(key for key in layers if key.startswith('train-'))
        for key in list(need):
            while layers[key].get('parent'):
                key = layers[key]['parent']
                need.add(key)
        yield dict(version=1, id=event['id'], title=event['title'],
                   layers=[l for k, l in layers.items() if k in need], events=[event])

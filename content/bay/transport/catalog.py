"""Independent services and a spline track for the rail workshop."""
MODELS = {
    'express': ('Скорый экспресс', ['#c14f47', '#e7d9b1', '#762e40', '#df8f82'], 39, 5),
    'local': ('Пригородная электричка', ['#4a8a7b', '#dfc365', '#315c62', '#8dbeb0'], 26, 3),
    'freight': ('Товарный поезд', ['#9d6c43', '#d8ac67', '#513a3a', '#98594a'], 20, 7),
    'night': ('Ночной состав', ['#414e76', '#bf9860', '#25334c', '#627392'], 33, 5),
    'steam': ('Паровоз с тендером', ['#7e6041', '#a0523b', '#273539', '#647272'], 25, 4),
}


def routes(add, slider, toggle, choice, color, layers):
    shape = [
        slider('startY', 'Начало пути по Y', -300, 300, 1, 0),
        slider('bendA', 'Первый изгиб', -350, 350, 1, 0),
        slider('bendB', 'Второй изгиб', -350, 350, 1, 0),
        slider('endY', 'Конец пути по Y', -300, 300, 1, 0),
    ]
    add('rail-line', 'Рельсы и шпалы', 'transport', [628, 613, 360, 43],
        description='Привяжите состав к этому слою. Рельсы и все вагоны будут следовать одной кривой.',
        controls=shape + [slider('gauge','Шаг шпал',3,28,.25,7),
                          color('ballast','Насыпь','#49546a'),color('steel','Рельсы','#8496a6'),
                          color('ties','Шпалы','#826449')], stock=False)
    for code,(title,paint,pace,cars) in MODELS.items():
        key='train-'+code
        add(key, title, 'transport', [628,601,360,45], phase='motion', renderer='train', stock=False,
            params={'type':code}, controls=[
                choice('mode','Движение',[['timetable','По расписанию'],['service','Через диспетчер бухты'],
                                           ['manual','Позиция вручную или из события']]),
                toggle('inherit','Число вагонов и скорость от диспетчера',False),
                choice('course','Направление',[['east','Вправо'],['west','Влево'],['alternate','По очереди']]),
                slider('pace','Скорость, ед./с',2,250,1,pace),
                slider('cars','Вагоны',0,12,1,cars),
                slider('depart','Первый рейс, с',-180,3600,.5,-5),
                slider('period','Между рейсами, с · 0 для одного',0,3600,.5,45),
                slider('progress','Позиция на маршруте',0,1,.001,.5),
                toggle('parallel','Разводить встречные составы',True),
                slider('offsetY','Высота колеи',-240,240,.5,0),
                toggle('closedFog','Остановка в тумане',True),
                toggle('headlight','Свет фар',True),
                choice('windows','Свет в салоне',[['auto','По освещению'],['warm','Тёплый'],
                         ['cool','Холодный'],['off','Погасить']]),
                *([] if code=='freight' else [
                     toggle('passengers','Силуэты пассажиров', True),
                     choice('livery','Полосы на вагонах',[['line','Классика'],['twin','Двойная'],
                            ['plain','Минимум деталей']])]),
                *([toggle('plume','Дым из трубы',True)] if code=='steam' else []),
                *[color(k,label,v) for (k,label),v in zip([('bodyColor','Корпус'),('stripe','Полоса'),
                    ('carriage','Детали'),('roof','Крыша')],paint)],*shape],
            description='Привяжите к слою рельсов для общей кривой. Без привязки изгибы можно менять здесь. '
                        'Диспетчер использует расписание истории «Горная железная дорога».')
        layers.append(dict(id=key,block=key,parent='bridge',params=dict(mode='service',inherit=True)))

'use strict';
const { Layout, WidgetDefaults, WidgetZones } = require('../content/environment/schema.js');
const fs = require('node:fs');
const properties = {};
let order = 0;
function add(key, type, text, value, more = {}) {
  properties[key] = { order: order++, type, text, value, ...more };
}
const check = (key, text, value = true) => add(key, 'bool', text, value);
const slider = (key, text, value, min, max) =>
  add(key, 'slider', text, value, { min, max, precision: 0, editable: true });
const combo = (key, text, values) =>
  add(key, 'combo', text, String(values[0][0]), {
    options: values.map(([value, label]) => ({ label, value: String(value) })),
  });
function group(key, text) {
  add(key, 'group', text);
}
add('schemecolor', 'color', 'Основной цвет', '0.09 0.16 0.3');
check('edit', 'Редактор на рабочем столе', false);
check('seconds', 'Показывать секунды');
combo('forecast', 'Погода', [
  ['auto', 'Open-Meteo'],
  ['clear', 'Ясно'],
  ['clouds', 'Облачно'],
  ['fog', 'Туман'],
  ['rain', 'Дождь'],
  ['storm', 'Гроза'],
  ['snow', 'Снег'],
]);
group('placegroup', 'Место и время');
add('latitude', 'textinput', 'Широта', '54.99');
add('longitude', 'textinput', 'Долгота', '73.37');
combo(
  'season',
  'Месяц пейзажа',
  [
    'По календарю',
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь',
  ].map((v, i) => [i, v]),
);
slider('hour', 'Час освещения (−1 по часам)', -1, -1, 23);
combo('festival', 'Праздники', [
  ['auto', 'По календарю'],
  ['hearts','14 февраля'],
  ['kites','День защиты детей'],
  ['pumpkins','Хэллоуин'],
  ['none', 'Выключить'],
  ['winter', 'Зимние украшения'],
  ["newyear","Новый год"],
  ["christmas","Рождество"],
  ["flowers","8 марта"],
  ["space","День космонавтики"],
  ["labour","Первомай"],
  ["knowledge","День знаний"],
  ["music","День музыки"],
  ["family","День семьи"],
  ['easter', 'Пасха'],
  ['fireworks', 'Вечерний салют'],
]);
slider('snow', 'Снег на земле (−1 автоматически)', -1, -1, 100);
group('fxgroup', 'Анимация и нагрузка');
combo('quality', 'Качество эффектов', [
  [1, 'Обычное'],
  [0.5, 'Экономное'],
  [1.5, 'Высокое'],
]);
slider('fps', 'Ограничение кадров в секунду', 24, 10, 60);
check('lightning', 'Вспышки молний');
check('aurora', 'Северное сияние');
check('hallowdecor','Хэллоуин · дом, пугало и луна');
check('haunting','Хэллоуин · летучие мыши и дух озера');
slider('pumpkincount','Хэллоуин · тыквы',20,0,20);
combo('costume','Хэллоуин · костюмы',[['auto','Разные'],['witch','Ведьма'],['vampire','Вампир'],['cat','Чёрный кот'],['pumpkin','Тыквоголовый'],['off','Без костюмов']]);
combo('auroramode','Источник сияния',[['sim','Имитация'],['real','Прогноз NOAA OVATION и Kp']]);
slider('auroranights', 'Сияние, максимум ночей в месяц', 3, 0, 8);
combo('view','Вид на бухту',[['auto','По монитору'],['normal','Дом справа'],['mirror','Дом слева']]);
combo('lake', 'Поверхность озера', [
  ['auto', 'По сезону и температуре'],
  ['water', 'Открытая вода'],
  ['ice', 'Лёд'],
]);
slider('breeze', 'Ветер, м/с (−1 автоматически)', -1, -1, 25);
check('happenings','События в бухте');
slider('frequency','Частота событий, %',100,25,200);
check('interactive', 'Отклик на курсор');
check('wildlife', 'Птицы и светлячки');
group('layoutgroup', 'Раскладка виджетов');
combo('layoutprofile', 'Профиль раскладки', [
  ['auto', 'По монитору'],
  ['1', 'Профиль 1'],
  ['2', 'Профиль 2'],
  ['3', 'Профиль 3'],
  ['4', 'Профиль 4'],
]);
slider('opacity', 'Непрозрачность виджетов, %', 100, 15, 100);
for (const [id, [title, on, x, y, size]] of Object.entries(Layout)) {
  group(id + 'group', title);
  check(id, 'Показывать', on);
  if (id === 'note') add('caption', 'textinput', 'Текст', WidgetDefaults.caption);
  if (id === 'spectrum') slider('gain', 'Чувствительность, %', 100, 10, 250);
  if (id === 'worldclock') combo('worldzone', 'Часовой пояс', WidgetZones);
  if (id === 'countdown') {
    add('eventtitle', 'textinput', 'Название события', WidgetDefaults.eventtitle);
    add('eventdate', 'textinput', 'Дата события (ГГГГ-ММ-ДД)', WidgetDefaults.eventdate);
  }
  slider(id + 'x', 'По горизонтали, %', x, 0, 100);
  slider(id + 'y', 'По вертикали, %', y, 0, 100);
  slider(id + 'size', 'Размер, %', size, 40, 220);
}
add('endgroup', 'groupend', '');
add(
  'credits',
  'text',
  'Погода от [Open-Meteo](https://open-meteo.com/). В режиме «Open-Meteo» сервис получает указанные координаты. Если вы закрыли редактор, выключите и снова включите его переключатель.',
);
const project = {
  title: 'Scene Harbor',
  description:
    'Живые миры, погода, сценарии и виджеты. Настройте свой мир для каждого экрана в Scene Harbor Studio. Weather data by Open-Meteo (CC BY 4.0).',
  file: 'index.html',
  type: 'web',
  preview: 'preview.jpg',
  visibility: 'private',
  contentrating: 'Everyone',
  tags: ['Landscape', 'Relaxing'],
  general: { properties, supportsaudioprocessing: true },
};
fs.writeFileSync('project.json', JSON.stringify(project, null, 2) + '\n');

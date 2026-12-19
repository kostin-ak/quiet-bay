'use strict';
// The last four numbers are elapsed seconds, centre (world x/y) and zoom.
const labels = (s) => s.split('|');
const row = (label, ...cells) => ({
  label: labels(label),
  cells: cells.map(([file, label, ...shot]) => ({ file, label: labels(label), shot })),
});
const matrix = (id, title, columns, ...rows) => ({
  id,
  title: labels(title),
  columns: columns.map(labels),
  rows,
});
const times = ['Dawn|Рассвет', 'Day|День', 'Dusk|Сумерки', 'Night|Ночь'];
const weather = matrix(
  'weather',
  'Weather and light|Погода и свет',
  times,
  ...[
    ['clear', 'Clear sky|Ясно', 4],
    ['clouds', 'Overcast|Облачно', 8],
    ['fog', 'Fog|Туман', 10],
    ['rain', 'Rain|Дождь', 6],
    ['storm', 'Thunderstorm|Гроза', 7],
    ['snow', 'Snowfall|Снегопад', 2],
  ].map(([kind, title, month]) =>
    row(
      title,
      ...['dawn', 'day', 'dusk', 'night'].map((time, i) => [
        'weather-' + kind + '-' + time,
        labels(title)
          .map((t, j) => t + ' · ' + labels(times[i])[j])
          .join('|'),
        month,
        time,
        kind,
      ]),
    ),
  ),
);
const holidays = matrix(
  'holidays',
  'Holiday gatherings|Праздничные встречи',
  ['I', 'II', 'III', 'IV'].map((t) => t + '|' + t),
  row(
    'Winter|Зима',
    ['feast_0', 'Midnight sparklers|Полночь', 26, 1278, 935, 4],
    ['feast_19', 'Christmas supper|Рождественский ужин', 26, 1278, 943, 4],
    ['holidaylife_carols', 'Carollers|Колядки', 9, 1360, 813, 5],
    ['day_hearts', 'Valentines|Валентинки', 24, 1278, 941, 6],
  ),
  row(
    'Spring|Весна',
    ['holidaylife_flowers', 'Spring cards|Открытки к 8 Марта', 10, 1380, 815, 6],
    ['day_space', 'Space Day|День космонавтики', 25, 1278, 941, 6],
    ['holidaylife_basket', 'Easter baskets|Пасхальные корзинки', 9, 1520, 818, 6],
    ['day_labour', 'May Day|Первомай', 24, 1278, 942, 6],
  ),
  row(
    'Summer|Лето',
    ['day_kites', 'Children’s Day|День защиты детей', 25, 1278, 940, 6],
    ['day_fireworks', 'Evening parade|Парад огней', 35, 1278, 940, 6],
    ['holidaylife_album', 'Family Day|День семьи', 12, 1350, 825, 5],
    ['cat_family', 'Family portrait|Фото с котом', 6, 1475, 808, 6],
  ),
  row(
    'Autumn|Осень',
    ['holidaylife_class', 'First lesson|Первый урок', 13, 1160, 904, 6],
    ['holidaylife_choir', 'Music Day|День музыки', 11, 1524, 810, 6],
    ['candy_boo', 'Trick or treat|Сладость или гадость', 11, 1387, 794, 6],
    ['holidaylife_masks', 'Costumes|Маскарад', 9, 1500, 804, 6],
  ),
);
const stories = matrix(
  'stories',
  'Stories by the lake|Жизнь у озера',
  ['I', 'II', 'III', 'IV'].map((t) => t + '|' + t),
  row(
    'Garden|Огород',
    ['sowing', 'Sowing|Посев', 8, 1495, 889, 6],
    ['watering', 'Watering|Полив', 10, 1495, 889, 6],
    ['weeding', 'Weeding|Прополка', 8, 1495, 889, 6],
    ['picking', 'Harvest|Урожай', 8, 1495, 889, 6],
  ),
  row(
    'Neighbours|Соседи',
    ['picnic', 'Picnic|Пикник', 15, 1120, 915, 6],
    ['barbecue', 'Barbecue|Шашлыки', 17, 1370, 910, 6],
    ['volley', 'Volleyball|Волейбол', 16, 1364, 900, 5],
    ['camp', 'Campfire|У костра', 17, 1010, 942, 6],
  ),
  row(
    'Home|У дома',
    ['family_bubbles', 'Bubbles|Пузыри', 9, 1524, 802, 7],
    ['lanternpost', 'Lamplight|Фонарь', 8, 1320, 842, 8],
    ['family_shovel', 'Shovelling|Уборка снега', 11, 1320, 836, 5],
    ['snowfriend', 'Snowman|Снеговик', 33, 1260, 870, 6],
  ),
  row(
    'Free time|Досуг',
    ['visit_plein_air', 'Painting|Пленэр', 46, 1135, 941, 7],
    ['swimming', 'Swimming|Купание', 35, 560, 820, 6],
    ['skating', 'Skating|Коньки', 37, 620, 833, 6],
    ['skiing', 'Skiing|Лыжи', 12, 1305, 888, 6],
  ),
);
const wildlife = matrix(
  'wildlife',
  'Woodland comedies|Лесные истории',
  ['I', 'II', 'III', 'IV'].map((t) => t + '|' + t),
  row(
    'Snow games|Зимние игры',
    ['animalgame_pompon', 'One pompom|Один помпон', 11, 1124, 922, 8],
    ['animalgame_avalanche', 'Snowball|Снежок', 12, 1260, 913, 6],
    ['woodlandfun_slide', 'Pine cone curling|Кёрлинг шишкой', 8, 640, 770, 5],
    ['woodlandfun_sled', 'Sleigh ride|Санки', 8, 563, 922, 5],
  ),
  row(
    'Foragers|Запасы',
    ['woodlandfun_apple', 'Apple delivery|Доставка яблока', 9, 432, 933, 7],
    ['animalgame_apples', 'Apple catch|Ловля яблок', 15, 1070, 928, 7],
    ['animalgame_acorn', 'Acorn|Жёлудь', 15, 1145, 918, 6],
    ['woodlandfun_honey', 'The honeycomb|Соты', 8, 457, 920, 7],
  ),
  row(
    'Performers|Артисты',
    ['woodlandfun_juggle', 'Juggling|Жонглёры', 8, 445, 910, 7],
    ['animalgame_overture', 'Overture|Увертюра', 16, 1205, 920, 6],
    ['woodlandfun_alarm', 'Wake up!|Подъём!', 8, 425, 912, 7],
    ['woodlandfun_lights', 'Fireflies|Светлячки', 10, 472, 919, 7],
  ),
  row(
    'Surprises|Сюрпризы',
    ['animalgame_laundry', 'Laundry|Стирка', 20, 1235, 922, 7],
    ['animalgame_leaves', 'Leaf pile|Куча листьев', 14, 1170, 923, 6],
    ['animalgame_honey', 'Angry bees|Сердитые пчёлы', 16, 1300, 915, 6],
    ['woodlandfun_sneeze', 'A sneeze|Чих!', 8, 480, 927, 7],
  ),
);
const details = matrix(
  'details',
  'The house cat|Домашний кот',
  ['I', 'II', 'III', 'IV'].map((t) => t + '|' + t),
  row(
    'Around home|Дома',
    ['cat_wash', 'Morning wash|Умывание', 5, 1460, 796, 8],
    ['cat_nap', 'Sunbeam|Солнечный сон', 10, 1310, 856, 8],
    ['cat_tea', 'Tea time|Чаепитие', 8, 1506, 796, 8],
    ['cat_box', 'Cardboard box|Коробка', 10, 1310, 862, 6],
  ),
  row(
    'On the hunt|Охота',
    ['cat_ripples', 'Ripples|Рябь', 14, 774, 898, 8],
    ['cat_bubbles', 'Bubbles|Пузыри', 9, 1250, 868, 6],
    ['cat_leaves', 'Autumn leaves|Листва', 10, 1550, 821, 7],
    ['cat_snowballs', 'Snowballs|Снежки', 9, 1264, 879, 6],
  ),
  row(
    'Treasures|Находки',
    ['cat_mitten', 'Mitten|Варежка', 10, 1310, 862, 6],
    ['cat_flowers', 'Bouquet|Букет', 10, 1310, 853, 6],
    ['cat_basket', 'Easter basket|Корзина', 10, 1310, 856, 6],
    ['cat_gifts', 'Gifts|Подарки', 8, 1264, 827, 7],
  ),
  row(
    'Evenings|Вечера',
    ['cat_sketch', 'The model|Натурщик', 10, 1320, 854, 7],
    ['cat_pumpkins', 'Pumpkins|Тыквы', 6, 1570, 819, 6],
    ['cat_sparkles', 'Sparklers|Бенгальские огни', 9, 1280, 850, 7],
    ['cat_watch', 'Night watch|Дозор', 6, 966, 970, 8],
  ),
);
module.exports = [weather, holidays, stories, wildlife, details];

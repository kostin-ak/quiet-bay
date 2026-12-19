'use strict';
(() => {
  const door = [1417, 804],
    gate = [1365, 853],
    turn = [1195, 920],
    shore = [995, 980],
    pier = [777, 995];
  const cue = (cue, delaySec = 0) => ({ link: 'signal', target: 0, cue, delaySec });
  const item = (item, op) => ({ item, op });
  function track(actor, speed, points, extra) {
    return {
      actor,
      speed,
      loop: false,
      ...extra,
      points: points.map(([x, y, action = 'walk', wait = 0, facing, event]) => ({
        x,
        y,
        action,
        wait,
        ...(facing && { facing }),
        ...(event && { event }),
      })),
    };
  }
  const fromHome = (actor, points, extra) => track(actor, 49, [door, ...points], { loop: true, ...extra });
  const guest = (actor, points, extra) =>
    track(actor, 62, [[1820, 968], [1628, 896], ...points], { loop: true, ...extra });
  const hour = (s) => s.date.getHours();
  const daylight = (s) => s.night < 0.4 && hour(s) >= 7 && hour(s) < 21;
  const calm = (s) => ['clear', 'clouds', 'fog'].includes(s.kind);
  const day = (s) => daylight(s) && calm(s);
  const warm = (s) => day(s) && s.ground < 0.2 && s.climate > 5;
  const water = (s) => warm(s) && !s.frozen;
  const dusk = (s) => calm(s) && hour(s) >= 17 && hour(s) < 22;
  const snow = (s) => daylight(s) && s.ground > 0.32 && ['clear', 'clouds', 'snow'].includes(s.kind);
  function add(id, title, sample, condition, test, cast, festival) {
    Director.register(
      {
        id,
        title,
        sample,
        condition,
        ...(festival && { festival }),
        when: (s) => s.kind !== 'storm' && s.wind < 10 && (s.gust ?? s.wind) < 16 && test(s),
        delay: festival ? [9, 34] : [47, 182],
        cooldown: [230, 510],
      },
      cast,
    );
  }

  // The child joins once the last stretch is clear. The resident finishes the
  // snowman on the same track so the usual snowman persistence rules apply.
  add(
    'family_shovel',
    'Житель с лопатой',
    [1, 13, 'snow'],
    'Днём на заснеженной дорожке, пока нет снеговика.',
    (s) => snow(s) && !Props.has('snowman'),
    [
      fromHome('resident', [
        [1386, 822, 'shovel', 3],
        [1354, 845, 'shovel', 3],
        [1312, 866, 'shovel', 3],
        [1263, 893, 'shovel', 3],
        [1214, 919, 'buildSnowman', 28, 1],
        [1196, 925, 'wave', 4, 1],
      ]),
      fromHome(
        'max',
        [
          gate,
          [1298, 894, 'snowToss', 6, -1],
          [1274, 917, 'look', 7, -1],
          [1301, 905, 'snowToss', 6, -1],
          [1279, 918, 'jump', 0.7, -1],
          [1270, 922, 'wave', 5, -1],
        ],
        cue(4, 3),
      ),
    ],
  );
  add(
    'family_breakfast',
    'Хлеб к завтраку на крыльце',
    [7, 9],
    'Сухое утро до 11 часов.',
    (s) => day(s) && hour(s) < 11,
    [
      fromHome('mira', [
        [1468, 828, 'visit_baker', 9, 1],
        [1477, 831, 'tea', 8, 1],
      ]),
      fromHome('resident', [[1557, 833, 'tea', 15, -1]], { delaySec: 1 }),
      fromHome(
        'anya',
        [
          [1518, 844, 'wave', 2, -1],
          [1511, 842, 'tea', 9, 1],
        ],
        cue(1, 2),
      ),
    ],
  );
  add('family_compass', 'Лев учит Макса читать карту', [5, 11], 'Днём на сухой земле.', warm, [
    fromHome('lev', [gate, [1247, 910, 'mapRead', 7, -1], [1104, 954, 'visit_survey', 8, -1]]),
    fromHome(
      'max',
      [
        [1345, 866],
        [1196, 921, 'look', 4, 1],
        [1070, 969, 'mapRead', 5, 1],
        [1056, 976, 'wave', 3, 1],
      ],
      { speed: 56, delaySec: 1 },
    ),
  ]);
  add(
    'family_scarf',
    'Вера примеряет Ане новый шарф',
    [11, 15],
    'Прохладный день без осадков.',
    (s) => day(s) && s.climate < 8,
    [
      fromHome('vera', [
        [1490, 835, 'visit_weaver', 13, 1],
        [1490, 834, 'wave', 3, 1],
      ]),
      fromHome(
        'anya',
        [
          [1538, 836, 'visit_weaver', 8, -1],
          [1547, 841, 'jump', 0.7],
          [1536, 846, 'wave', 4, -1],
        ],
        cue(1),
      ),
    ],
  );
  add(
    'family_race',
    'Эстафета от крыльца до поворота',
    [8, 16],
    'Летом в сухую погоду.',
    (s) => warm(s) && [6, 7, 8].includes(s.month),
    [
      fromHome('timur', [gate, [1310, 882, 'whistle', 5, -1], [1305, 886, 'wave', 9, -1]]),
      fromHome(
        'anya',
        [
          [1372, 865],
          [1175, 941, 'jump', 0.7],
          [1058, 974, 'wave', 3, 1],
        ],
        { speed: 90, ...cue(2) },
      ),
      fromHome(
        'max',
        [
          [1390, 878],
          [1182, 955, 'jump', 0.7],
          [1089, 987, 'jump', 0.8],
        ],
        { speed: 98, ...cue(2, 1.4) },
      ),
    ],
  );
  add('family_portraits', 'Пока Мира рисует, дети меняются местами', [6, 14], 'Тёплый светлый день.', warm, [
    fromHome('mira', [gate, [1320, 881, 'visit_painter', 18, -1]]),
    fromHome('anya', [gate, [1209, 915, 'wave', 5, 1], [1249, 908, 'look', 6, 1]], { delaySec: 0.8 }),
    fromHome('max', [gate, [1247, 913, 'look', 4, 1], [1205, 926, 'wave', 6, 1]], { delaySec: 2 }),
  ]);
  add('family_bikes', 'Проверка колеса перед поездкой', [5, 12], 'В тёплый день без снега.', warm, [
    fromHome('timur', [
      [1510, 850, 'visit_cycle', 12, 1],
      [1510, 849, 'mapRead', 5, 1],
    ]),
    fromHome(
      'max',
      [
        [1578, 860, 'look', 7, -1],
        [1566, 857, 'mapRead', 6, -1],
      ],
      cue(1, 0.6),
    ),
  ]);
  add(
    'family_rain',
    'Встреча под дождём у калитки',
    [6, 17, 'rain'],
    'Дождливый день без грозы.',
    (s) => daylight(s) && s.kind === 'rain',
    [
      fromHome('resident', [
        [1511, 841],
        [1604, 893, 'wave', 4, 1],
      ]),
      track('mira', 52, [[1830, 961], [1650, 905, 'wave', 4, -1], [1535, 855], door]),
      track('anya', 53, [[1831, 974], [1680, 918, 'look', 4, -1], [1565, 870], door], { delaySec: 0.7 }),
    ],
  );
  add(
    'family_stars',
    'Найти Полярную звезду всей семьёй',
    [9, 21],
    'Ясно и темно с 17 до 22 часов.',
    (s) => dusk(s) && s.kind === 'clear' && s.night > 0.45,
    [
      fromHome('lev', [gate, [1260, 909, 'visit_stars', 18, -1]]),
      fromHome('mira', [gate, [1329, 887, 'mapRead', 12, -1]], { delaySec: 2 }),
      fromHome('anya', [gate, [1298, 913, 'look', 6, -1], [1228, 924, 'visit_stars', 7, 1]], { delaySec: 3 }),
    ],
  );
  add(
    'family_bubbles',
    'Два пузыря и четыре ладошки',
    [7, 15],
    'Тепло, ветер слабее 4 м/с.',
    (s) => warm(s) && s.wind < 4,
    [
      fromHome('resident', [[1495, 838, 'bubbles', 16, 1]]),
      fromHome(
        'anya',
        [
          [1560, 853, 'jump', 0.8],
          [1584, 861, 'look', 3, -1],
          [1540, 849, 'jump', 0.8],
          [1550, 852, 'bubbles', 4, -1],
        ],
        cue(1),
      ),
      fromHome(
        'max',
        [
          [1514, 860, 'look', 2, 1],
          [1578, 875, 'jump', 0.8],
          [1612, 886, 'wave', 3, -1],
        ],
        cue(1, 2),
      ),
    ],
  );
  add(
    'family_leaves',
    'Аня выбирает лист для осенней открытки',
    [10, 14],
    'В сентябре или октябре до первого снега.',
    (s) => day(s) && [9, 10].includes(s.month) && s.ground < 0.2,
    [
      fromHome('resident', [
        [1533, 858, 'rake', 7, 1],
        [1582, 878, 'rake', 7, 1],
      ]),
      fromHome(
        'anya',
        [
          [1495, 849, 'look', 3, 1],
          [1504, 853, 'paintCard', 9, 1],
        ],
        cue(1, 1),
      ),
    ],
  );
  add('family_clock', 'Дедушкины часы снова идут', [3, 12], 'Днём без осадков.', day, [
    fromHome('lev', [
      [1380, 840, 'visit_clock', 13, 1],
      [1377, 843, 'wave', 4, 1],
    ]),
    fromHome(
      'vera',
      [
        [1446, 837, 'visit_clock', 9, -1],
        [1452, 834, 'tea', 6, -1],
      ],
      { delaySec: 1.3 },
    ),
    fromHome(
      'max',
      [
        [1411, 854, 'look', 5, -1],
        [1402, 856, 'jump', 0.7],
      ],
      cue(1, 7),
    ),
  ]);

  function forest(key, title, sample, condition, test, ...cast) {
    add('forestlife_' + key, title, sample, condition, (s) => s.wildlife && test(s), cast);
  }
  forest(
    'fawn',
    'Тихая встреча с косулей и детёнышем',
    [6, 11],
    'Летний день на сухой траве.',
    (s) => warm(s) && [6, 7, 8].includes(s.month),
    fromHome('vera', [gate, [1240, 913, 'look', 12, -1]]),
    fromHome('anya', [gate, [1278, 911, 'paintCard', 10, -1]], { delaySec: 1.1 }),
    track(
      'deer',
      74,
      [
        [76, 995],
        [844, 1012, 'look', 5, 1],
        [802, 1019, 'sniff', 3],
        [80, 993],
      ],
      { antlers: 'off' },
    ),
    track(
      'deer',
      82,
      [
        [79, 1016],
        [739, 1027, 'jump', 0.7],
        [788, 1024, 'sniff', 4],
        [79, 1021],
      ],
      { behavior: 'fawn', size: 0.54, delaySec: 2 },
    ),
  );
  forest(
    'owl',
    'Лев показывает детям бесшумный полёт совы',
    [10, 20],
    'Вечером в тихую ясную погоду.',
    (s) => dusk(s) && s.kind === 'clear' && s.wind < 6,
    fromHome('lev', [gate, [1262, 900, 'lantern', 12, -1]]),
    fromHome('max', [gate, [1315, 901, 'look', 11, -1]], { delaySec: 0.8 }),
    fromHome('anya', [gate, [1222, 924, 'look', 8, -1]], { delaySec: 1.4 }),
    track(
      'owl',
      162,
      [
        [-60, 530],
        [526, 665],
        [963, 783],
        [1548, 621],
        [1970, 539],
      ],
      cue(2),
    ),
  );
  forest(
    'cone',
    'Вера и белка у кедра',
    [9, 12],
    'Тихий осенний день.',
    (s) => day(s) && [9, 10].includes(s.month),
    fromHome('vera', [
      [1511, 846],
      [1597, 895, 'visit_botany', 12, 1],
    ]),
    track(
      'squirrel',
      94,
      [
        [1738, 751],
        [1733, 896],
        [1665, 935, 'sniff', 5, -1],
        [1710, 908, 'jump', 0.7],
        [1741, 751],
      ],
      { behavior: 'cone', climb: true, ...cue(1, 1) },
    ),
  );
  forest(
    'tracks',
    'Макс находит заячьи следы',
    [1, 12],
    'Днём на заснеженной опушке.',
    snow,
    track('hare', 138, [
      [1830, 959],
      [1581, 948, 'jump', 0.6],
      [1324, 940, 'look', 1, 1],
      [742, 1015],
      [76, 985],
    ]),
    fromHome(
      'lev',
      [
        [1514, 861],
        [1565, 940, 'visit_ranger', 6, -1],
        [1398, 944, 'look', 4, -1],
      ],
      cue(1),
    ),
    fromHome(
      'max',
      [
        [1505, 864],
        [1531, 944, 'look', 5, -1],
        [1360, 952, 'jump', 0.7],
      ],
      cue(1, 1),
    ),
  );
  forest(
    'fox',
    'На плёнке остался рыжий хвост',
    [2, 14],
    'Ясный зимний день.',
    (s) => snow(s) && s.kind === 'clear',
    fromHome('vera', [gate, [1194, 932, 'visit_photo', 10, -1], [1221, 923, 'look', 2, -1]]),
    track(
      'fox',
      132,
      [
        [73, 970],
        [709, 1025, 'sniff', 3],
        [820, 1028, 'look', 1, 1],
        [75, 991],
      ],
      cue(1),
    ),
  );
  forest(
    'hedgehog',
    'Ёж пересекает дорожку перед вечерней прогулкой',
    [7, 19],
    'Тёплый вечер без снега.',
    (s) => dusk(s) && s.climate > 10 && s.ground < 0.15,
    fromHome('mira', [gate, [1311, 875, 'look', 7, -1], turn, [1120, 951, 'tea', 4, -1]], { delaySec: 7 }),
    fromHome(
      'anya',
      [
        [1349, 862],
        [1332, 889, 'look', 7, -1],
        [1162, 948, 'wave', 3, -1],
      ],
      { delaySec: 7.8 },
    ),
    track('hedgehog', 43, [
      [1817, 962],
      [1264, 906, 'sniff', 2],
      [1010, 980],
      [71, 989],
    ]),
  );
  forest(
    'drummer',
    'Лесной барабанщик и гармонист',
    [5, 16],
    'В тёплый день без сильного ветра.',
    (s) => warm(s) && s.wind < 6,
    fromHome('lev', [
      [1496, 840, 'look', 4, 1],
      [1510, 843, 'visit_accordion', 8, 1],
    ]),
    track(
      'woodpecker',
      159,
      [
        [1968, 540],
        [1738, 756, 'sniff', 6, -1],
        [1751, 707, 'look', 3],
        [1968, 642],
      ],
      { behavior: 'peck' },
    ),
  );
  forest(
    'raccoon',
    'Енот заглядывает на вечерний пикник',
    [8, 19],
    'Вечером при температуре выше 8 градусов.',
    (s) => dusk(s) && s.climate > 8,
    fromHome('vera', [
      [1530, 858, 'visit_baker', 8, 1],
      [1509, 850, 'look', 6, 1],
    ]),
    fromHome(
      'timur',
      [
        [1461, 833, 'tea', 9, 1],
        [1492, 852, 'whistle', 4, 1],
      ],
      { delaySec: 1 },
    ),
    track(
      'raccoon',
      48,
      [
        [1828, 953],
        [1644, 925, 'sniff', 4],
        [1617, 915, 'look', 2, -1],
        [1829, 962],
      ],
      cue(1),
    ),
  );
  forest(
    'stag',
    'Первая зарисовка ветвистых рогов',
    [9, 14],
    'В сентябре и октябре, без тумана.',
    (s) => day(s) && [9, 10].includes(s.month) && s.kind !== 'fog',
    fromHome('mira', [gate, [1251, 906, 'visit_painter', 17, -1]]),
    fromHome('max', [gate, [1305, 893, 'paintCard', 13, -1]], { delaySec: 2 }),
    track('stag', 79, [
      [66, 978],
      [764, 1014, 'look', 8, 1],
      [719, 1018, 'sniff', 3],
      [65, 984],
    ]),
  );
  forest(
    'badger',
    'Лев замечает барсука за обмером поляны',
    [6, 18],
    'В начале тёплого вечера.',
    (s) => dusk(s) && s.climate > 6 && hour(s) < 20,
    fromHome('lev', [gate, turn, [1062, 962, 'visit_survey', 8, -1], [1119, 947, 'look', 4, -1]]),
    track('badger', 63, [
      [66, 990],
      [761, 1010, 'sniff', 4],
      [652, 1011, 'look', 2, 1],
      [69, 981],
    ]),
  );
  forest(
    'boar',
    'Семейство кабанов пропускают к лесу',
    [9, 15],
    'Осенью на сухом берегу.',
    (s) => warm(s) && s.month >= 9,
    fromHome('timur', [gate, [1311, 881, 'look', 12, -1]]),
    fromHome('lev', [[1357, 862, 'visit_photo', 12, -1]], { delaySec: 1 }),
    track('boar', 85, [
      [74, 1007],
      [621, 1012, 'sniff', 4],
      [75, 995],
    ]),
    track(
      'boar',
      97,
      [
        [79, 1024],
        [546, 1030, 'look', 3, 1],
        [82, 1022],
      ],
      { size: 0.56, delaySec: 1.4 },
    ),
  );
  forest(
    'hare',
    'У крыльца замер белый заяц',
    [12, 13, 'snow'],
    'В снегопад при слабом ветре.',
    (s) => snow(s) && s.kind === 'snow' && s.wind < 6,
    fromHome('vera', [
      [1463, 821, 'look', 8, 1],
      [1496, 841, 'wave', 3, 1],
    ]),
    fromHome('anya', [[1431, 833, 'look', 7, 1]], { delaySec: 1.3 }),
    track('hare', 118, [
      [1828, 968],
      [1574, 872, 'sniff', 3],
      [1553, 866, 'look', 3, -1],
      [1646, 922, 'jump', 0.7],
      [1833, 957],
    ]),
  );

  function festival(key, holiday, title, sample, condition, test, ...cast) {
    add(
      'holidaylife_' + key,
      title,
      sample,
      condition,
      (s) => s.holiday === holiday && test(s),
      cast,
      holiday,
    );
  }
  festival(
    'masks',
    'pumpkins',
    'Ведьмочка и летучая мышь пугают хозяина',
    [10, 19],
    'Вечером на Хэллоуин.',
    dusk,
    guest('witchkid', [
      [1514, 842, 'wave', 2, -1],
      [1495, 835, 'jump', 0.8, -1],
      [1512, 845, 'look', 6, -1],
    ]),
    guest(
      'batkid',
      [
        [1555, 855, 'jump', 0.8, -1],
        [1542, 849, 'wave', 6, -1],
      ],
      { delaySec: 1.8 },
    ),
    fromHome(
      'resident',
      [
        [1444, 821, 'look', 2, 1],
        [1437, 823, 'jump', 0.8, 1],
        [1456, 828, 'visit_baker', 6, 1],
      ],
      cue(2),
    ),
  );
  festival(
    'carols',
    'christmas',
    'Рождественские колядки на крыльце',
    [12, 18],
    'Рождественский вечер с 17 до 22 часов.',
    (s) => hour(s) >= 17 && hour(s) < 22,
    fromHome('lev', [[1384, 838, 'visit_accordion', 17, -1]]),
    fromHome(
      'anya',
      [
        [1314, 863, 'wave', 4, 1],
        [1314, 863, 'whistle', 7, 1],
      ],
      { delaySec: 2 },
    ),
    fromHome(
      'max',
      [
        [1270, 877, 'whistle', 6, 1],
        [1271, 878, 'jump', 0.7, 1],
      ],
      { delaySec: 3 },
    ),
    fromHome('vera', [[1447, 835, 'lantern', 11, -1]], { delaySec: 4 }),
  );
  festival(
    'countdown',
    'newyear',
    'Сверяем часы перед боем курантов',
    [12, 23],
    'Новый год с 21 часа до часа ночи.',
    (s) => hour(s) >= 21 || hour(s) < 1,
    fromHome('resident', [gate, [1302, 876, 'visit_clock', 7, 1], [1296, 876, 'sparkler', 9, -1]]),
    fromHome(
      'mira',
      [
        [1369, 868, 'visit_clock', 7, -1],
        [1373, 864, 'wave', 9, -1],
      ],
      { delaySec: 1 },
    ),
    fromHome('timur', [[1456, 841, 'visit_photo', 10, -1]], cue(2, 4)),
  );
  festival(
    'basket',
    'easter',
    'Пасхальный завтрак из плетёной корзины',
    [4, 11],
    'На Пасху утром, если корзина свободна.',
    (s) => day(s) && hour(s) < 13 && !Props.has('basket'),
    fromHome(
      'vera',
      [
        [1431, 819, 'walk', 1, 1, item('basket', 'carry')],
        [1519, 850, 'look', 2, 1, item('basket', 'place')],
        [1464, 839, 'visit_baker', 12, 1],
        [1519, 850, 'walk', 1, -1, item('basket', 'carry')],
        [1431, 819, 'walk', 1, -1, item('basket', 'remove')],
        door,
      ],
      { loop: false },
    ),
    fromHome(
      'anya',
      [
        [1564, 861, 'look', 4, -1],
        [1555, 859, 'tea', 7, -1],
      ],
      cue(2),
    ),
    fromHome(
      'max',
      [
        [1598, 875, 'wave', 3, -1],
        [1592, 872, 'tea', 6, -1],
      ],
      cue(2, 1),
    ),
  );
  festival(
    'flowers',
    'flowers',
    'Весенние открытки для Веры',
    [3, 13],
    'Восьмого марта днём.',
    daylight,
    fromHome('anya', [
      [1374, 849, 'paintCard', 8, 1],
      [1391, 836, 'visit_post', 5, 1],
    ]),
    fromHome(
      'max',
      [
        [1329, 867, 'paintCard', 7, 1],
        [1346, 860, 'wave', 5, 1],
      ],
      { delaySec: 1 },
    ),
    fromHome('vera', [[1439, 832, 'visit_post', 7, -1]], cue(1, 6)),
  );
  festival(
    'class',
    'knowledge',
    'Первый урок на берегу',
    [9, 11],
    'Первого сентября при хорошей погоде.',
    day,
    fromHome('timur', [gate, turn, [1117, 956, 'visit_survey', 10, 1], [1119, 956, 'mapRead', 5, 1]]),
    fromHome('anya', [gate, [1178, 940, 'paintCard', 12, -1]], { delaySec: 2 }),
    fromHome('max', [gate, [1226, 933, 'mapRead', 10, -1]], { delaySec: 3.5 }),
  );
  festival(
    'choir',
    'music',
    'Репетиция семейного оркестра',
    [10, 15],
    'Днём в День музыки.',
    day,
    fromHome('lev', [[1507, 843, 'visit_accordion', 18, 1]]),
    guest('mira', [[1587, 857, 'visit_accordion', 12, -1]]),
    fromHome(
      'max',
      [
        [1460, 846, 'whistle', 5, 1],
        [1468, 847, 'wave', 5, 1],
      ],
      cue(1, 4),
    ),
  );
  festival(
    'album',
    'family',
    'Три поколения на одном снимке',
    [7, 17],
    'В День семьи на тёплом берегу.',
    warm,
    fromHome('timur', [[1453, 832, 'visit_photo', 19, -1]]),
    fromHome('vera', [[1311, 866, 'wave', 14, 1]], { delaySec: 1 }),
    fromHome('lev', [[1260, 873, 'look', 13, 1]], { delaySec: 1.8 }),
    fromHome('mira', [[1359, 858, 'wave', 12, 1]], { delaySec: 2.5 }),
    fromHome('anya', [[1329, 890, 'wave', 9, 1]], { delaySec: 3.4 }),
    fromHome(
      'max',
      [
        [1279, 899, 'look', 5, 1],
        [1280, 898, 'jump', 0.7, 1],
      ],
      { delaySec: 4.2 },
    ),
  );

  add(
    'taleslife_bottle',
    'Письмо из бутылки приводит к старому сундуку',
    [7, 12],
    'Открытая вода, сундук ещё не найден.',
    (s) => water(s) && !Props.has('chest'),
    [
      fromHome(
        'timur',
        [
          gate,
          turn,
          shore,
          pier,
          [776, 904, 'bottle', 7, -1],
          pier,
          [925, 998, 'mapRead', 6, 1],
          [1118, 954, 'dig', 8, 1],
          [1157, 945, 'wave', 6, 1, item('chest', 'place')],
          turn,
          gate,
          door,
        ],
        { loop: false },
      ),
      fromHome('lev', [gate, [1223, 917, 'mapRead', 6, -1], [1209, 929, 'look', 8, -1]], cue(7, 2)),
    ],
  );
  add(
    'taleslife_mitten',
    'Вера находит варежку и чинит её для Ани',
    [2, 14],
    'На снегу, если варежка ещё не лежит на земле.',
    (s) => snow(s) && !Props.has('mitten'),
    [
      fromHome(
        'anya',
        [
          gate,
          [1267, 903, 'jump', 0.8, -1, item('mitten', 'place')],
          [1131, 946, 'snowToss', 6, -1],
          [1204, 929, 'look', 8, 1],
          gate,
          door,
        ],
        { loop: false },
      ),
      fromHome(
        'vera',
        [
          gate,
          [1267, 903, 'look', 2, -1, item('mitten', 'carry')],
          [1252, 911, 'stitch', 7, -1, item('mitten', 'remove')],
          [1246, 917, 'wave', 3, -1],
        ],
        cue(2, 1),
      ),
    ],
  );
  add(
    'taleslife_pier',
    'Кто починил мостки до рассвета?',
    [7, 7],
    'Тихое утро у открытой воды до 10 часов.',
    (s) => water(s) && hour(s) < 10,
    [
      fromHome('lev', [
        gate,
        turn,
        shore,
        pier,
        [777, 941, 'visit_joiner', 13, -1],
        [777, 977, 'wave', 4, 1],
      ]),
      fromHome(
        'resident',
        [gate, turn, shore, [826, 994, 'look', 4, -1], [781, 968, 'visit_fisher', 9, -1]],
        cue(3),
      ),
    ],
  );
  add(
    'taleslife_post',
    'Запоздалое письмо находит адресата',
    [9, 17],
    'В сухую погоду после обеда.',
    (s) => day(s) && hour(s) >= 14,
    [
      guest('timur', [
        [1524, 853, 'visit_post', 8, -1],
        [1570, 871, 'wave', 3, -1],
      ]),
      fromHome(
        'mira',
        [
          [1474, 842, 'visit_post', 7, 1],
          [1387, 840, 'visit_post', 8, -1],
        ],
        cue(1),
      ),
      fromHome(
        'vera',
        [
          [1341, 856, 'visit_post', 7, 1],
          [1332, 866, 'wave', 3, 1],
        ],
        cue(2, 7),
      ),
    ],
  );
  add('taleslife_clay', 'Гончар приносит чашу к вечернему чаю', [8, 18], 'Сухой вечер до 22 часов.', dusk, [
    guest('timur', [
      [1530, 849, 'visit_potter', 9, -1],
      [1540, 854, 'tea', 8, -1],
    ]),
    fromHome(
      'vera',
      [
        [1472, 837, 'visit_potter', 8, 1],
        [1477, 837, 'tea', 9, 1],
      ],
      cue(1),
    ),
    fromHome(
      'lev',
      [
        [1422, 832, 'visit_baker', 6, 1],
        [1427, 833, 'tea', 5, 1],
      ],
      cue(2, 4),
    ),
  ]);
  add(
    'taleslife_signal',
    'Два фонаря выводят путника из тумана',
    [10, 18, 'fog'],
    'Туман до 22 часов.',
    (s) => s.kind === 'fog' && hour(s) < 22,
    [
      fromHome('resident', [gate, turn, [1091, 958, 'lantern', 12, -1]]),
      fromHome('mira', [gate, [1268, 901, 'lantern', 17, -1]], { delaySec: 2 }),
      track('lev', 69, [[72, 992], [548, 1001], [939, 999, 'wave', 2, 1], turn, gate, door]),
    ],
  );
  add(
    'taleslife_model',
    'Незнакомец на акварели оказался соседом',
    [6, 15],
    'Тёплый светлый день на берегу.',
    warm,
    [
      fromHome('mira', [gate, turn, [1103, 952, 'visit_painter', 14, -1], [1106, 951, 'wave', 5, -1]]),
      track('timur', 76, [
        [70, 982],
        [563, 1009],
        [885, 1008, 'look', 4, 1],
        [1038, 974, 'wave', 5, 1],
        turn,
        gate,
        door,
      ]),
    ],
  );
  add(
    'taleslife_lastboat',
    'Бумажный кораблик для дедушки',
    [5, 16],
    'Днём у открытой воды при слабом ветре.',
    (s) => water(s) && s.wind < 5,
    [
      fromHome('lev', [gate, turn, shore, pier, [776, 919, 'paperBoat', 10, -1], [778, 968, 'wave', 4, 1]]),
      fromHome('max', [gate, turn, shore, [853, 995, 'paintCard', 8, -1], [827, 995, 'wave', 6, -1]], {
        delaySec: 3,
      }),
      fromHome('mira', [gate, turn, shore, [899, 993, 'visit_photo', 11, -1]], { delaySec: 4 }),
    ],
  );
})();

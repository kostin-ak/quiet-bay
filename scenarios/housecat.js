'use strict';
(() => {
  const door = [1417, 804],
    bend = [1362, 850],
    bank = [1190, 922],
    pier = [777, 994];
  const signal = (cue, delaySec = 0) => ({ link: 'signal', target: 0, cue, delaySec });
  const track = (actor, speed, path, options) => ({
    actor,
    speed,
    loop: true,
    ...options,
    points: path.map(([x, y, action = 'walk', wait = 0, facing, event]) => ({
      x,
      y,
      action,
      wait,
      ...(facing && { facing }),
      ...(event && { event }),
    })),
  });
  const cat = (path, options) => track('cat', 96, [door, ...path], options);
  const owner = (path, options) => track('resident', 46, [door, ...path], options);
  const calm = (s) => ['clear', 'clouds', 'fog'].includes(s.kind);
  const hour = (s) => s.date.getHours();
  const day = (s) => calm(s) && s.night < 0.37;
  const warm = (s) => day(s) && s.climate > 5 && s.ground < 0.2;
  const dusk = (s) => calm(s) && hour(s) >= 17 && hour(s) < 23;
  const spring = (s) => warm(s) && s.month >= 3 && s.month <= 5;
  const summer = (s) => warm(s) && s.month >= 6 && s.month <= 8;
  const fall = (s) => day(s) && s.month >= 9 && s.month <= 11 && s.ground < 0.2;
  const snow = (s) => day(s) && s.ground > 0.35;
  function story(id, title, sample, condition, test, cast, festival) {
    Director.register(
      {
        id: 'cat_' + id,
        title,
        sample,
        condition,
        ...(festival && { festival }),
        delay: [41, 175],
        cooldown: [310, 620],
        when: (s) =>
          !!window.BayRigs?.models.has('cat') &&
          s.wildlife &&
          s.wind < 10 &&
          (s.gust ?? s.wind) < 16 &&
          (!festival || s.holiday === festival) &&
          test(s),
      },
      cast,
    );
  }

  story(
    'wash',
    'Утреннее умывание на крыльце',
    [5, 8],
    'Сухое утро до 10 часов.',
    (s) => day(s) && hour(s) < 10,
    [
      cat([
        [1463, 820, 'sit', 2, 1],
        [1479, 822, 'groom', 8, -1],
        [1455, 816, 'look', 2, -1],
      ]),
    ],
  );
  story(
    'breakfast',
    'Кот прибегает на завтрак',
    [7, 9],
    'С 7 до 11 часов, без осадков.',
    (s) => day(s) && hour(s) >= 7 && hour(s) < 11,
    [
      owner([
        [1499, 824, 'whistle', 4, 1],
        [1500, 825, 'feed', 8, 1],
      ]),
      track(
        'cat',
        133,
        [[1810, 953], [1667, 877, 'look', 1], [1544, 827, 'sniff', 6, -1], [1536, 831, 'groom', 3], door],
        { ...signal(1), loop: false },
      ),
    ],
  );
  story(
    'nap',
    'Сон на солнечном пригорке',
    [7, 13],
    'Ясный тёплый полдень.',
    (s) => warm(s) && s.kind === 'clear' && hour(s) >= 11 && hour(s) < 15,
    [cat([bend, [1310, 889, 'sniff', 2], [1284, 903, 'sleep', 19], [1289, 903, 'groom', 3]])],
  );
  story('tea', 'Кот греется у ног за вечерним чаем', [9, 19], 'Тихий вечер с 17 до 23 часов.', dusk, [
    owner([[1489, 822, 'tea', 17, 1]]),
    cat(
      [
        [1527, 830, 'sit', 5, -1],
        [1517, 828, 'sleep', 8],
      ],
      signal(1, 0.6),
    ),
  ]);
  story(
    'watch',
    'Ночной дозор вдоль опушки',
    [6, 23],
    'Темно и тихо, без осадков.',
    (s) => calm(s) && s.night > 0.55,
    [
      cat(
        [
          bend,
          bank,
          [966, 1002, 'look', 3, -1],
          [544, 1021, 'sit', 5, 1],
          [480, 1028, 'pounce', 1],
          [330, 999, 'sniff', 3],
          [99, 976],
        ],
        { loop: false, speed: 114 },
      ),
    ],
  );
  story(
    'rain',
    'Спрятаться от дождя и вылизать лапы',
    [8, 16, 'rain'],
    'Днём под дождём, без грозы.',
    (s) => s.kind === 'rain' && s.night < 0.45,
    [
      track(
        'cat',
        154,
        [[1810, 957], [1634, 889, 'jump', 0.65], [1492, 827], [1441, 814, 'groom', 5], door],
        { loop: false },
      ),
    ],
  );
  story(
    'fog',
    'Огонёк в тумане зовёт домой',
    [10, 8, 'fog'],
    'Туман с 6 до 22 часов.',
    (s) => s.kind === 'fog' && hour(s) >= 6 && hour(s) < 22,
    [
      owner([bend, [1295, 881, 'lantern', 6, -1], [1294, 882, 'whistle', 4, -1]]),
      track(
        'cat',
        82,
        [[88, 994], [541, 1019], [966, 999, 'look', 2, 1], bank, [1262, 891, 'sit', 2, 1], bend, door],
        { loop: false },
      ),
    ],
  );
  story(
    'ripples',
    'Кот следит за рябью у причала',
    [8, 14],
    'Тихий день у открытой воды.',
    (s) => warm(s) && !s.frozen && s.wind < 5,
    [
      cat([
        bend,
        bank,
        [991, 989],
        pier,
        [774, 927, 'sit', 6, -1],
        [774, 902, 'sniff', 3, 1],
        [774, 908, 'jump', 0.65, 1],
        [775, 933, 'look', 2, -1],
      ]),
    ],
  );

  story('buds', 'Первые весенние запахи', [5, 11], 'Весной после схода снега.', spring, [
    cat([
      [1511, 838, 'sniff', 2],
      [1612, 878, 'sniff', 3],
      [1666, 925, 'sit', 3, -1],
      [1651, 930, 'groom', 4],
    ]),
  ]);
  story(
    'boat',
    'Кот провожает бумажный кораблик',
    [5, 13],
    'Весной у открытой воды.',
    (s) => spring(s) && !s.frozen,
    [
      owner([bend, bank, [995, 989], pier, [775, 911, 'paperBoat', 9, -1]]),
      cat([bend, bank, [995, 989], pier, [779, 948, 'sit', 3, -1], [775, 925, 'look', 4, -1]], signal(3)),
    ],
  );
  story(
    'bubbles',
    'Охота за мыльными пузырями',
    [7, 16],
    'Летом в слабый ветер.',
    (s) => summer(s) && s.wind < 5,
    [
      owner([bend, [1286, 884, 'bubbles', 15, -1]]),
      cat(
        [
          bend,
          [1235, 901, 'look', 2, 1],
          [1212, 908, 'jump', 0.7],
          [1184, 921, 'pounce', 1],
          [1220, 911, 'jump', 0.7, 1],
          [1241, 902, 'sit', 4, 1],
        ],
        signal(2),
      ),
    ],
  );
  story('sketch', 'Непоседливая модель для открытки', [6, 15], 'Летний день на сухом берегу.', summer, [
    cat([bend, [1292, 877, 'sit', 7, 1], [1277, 890, 'groom', 4], [1301, 890, 'sleep', 6]]),
    owner([[1357, 859, 'paintCard', 13, -1]], signal(1)),
  ]);
  story('leaves', 'Кот разбрасывает сгребённую листву', [10, 15], 'Сухой осенний день без снега.', fall, [
    owner([
      [1510, 842, 'rake', 9, 1],
      [1549, 857, 'look', 5, 1],
    ]),
    cat(
      [
        [1506, 846],
        [1575, 861, 'pounce', 1],
        [1614, 870, 'jump', 0.6],
        [1588, 862, 'sit', 4, -1],
      ],
      signal(1, 4),
    ),
  ]);
  story('squirrel', 'Белка ускользает от кота', [9, 12], 'Осенью в сухую погоду.', fall, [
    track(
      'cat',
      121,
      [
        [1808, 1016],
        [1200, 1021],
        [820, 1022, 'sit', 2, -1],
        [487, 997, 'pounce', 1],
        [251, 969, 'look', 4, -1],
        [74, 986],
      ],
      { loop: false },
    ),
    track(
      'squirrel',
      158,
      [
        [83, 989],
        [465, 992, 'sniff', 4],
        [483, 995, 'jump', 0.5],
        [234, 947],
        [161, 863],
        [147, 754],
      ],
      { ...signal(1), loop: false, climb: true },
    ),
  ]);
  story('snowballs', 'За снежком по сугробам', [1, 13], 'Светло, на берегу лежит снег.', snow, [
    owner([bend, [1314, 883, 'snowToss', 12, -1]]),
    cat(
      [
        bend,
        [1245, 906, 'sit', 1, 1],
        [1207, 921, 'pounce', 1],
        [1189, 930, 'sniff', 2],
        [1228, 918, 'jump', 0.7, 1],
        [1245, 906, 'groom', 3],
      ],
      signal(2),
    ),
  ]);
  story(
    'flakes',
    'Поймать снежинку на нос',
    [12, 13, 'snow'],
    'В тихий дневной снегопад.',
    (s) => s.kind === 'snow' && s.wind < 5 && s.night < 0.4,
    [
      cat([
        [1391, 824, 'look', 3],
        [1373, 833, 'jump', 0.7],
        [1384, 834, 'look', 2, 1],
        [1402, 828, 'pounce', 1],
        [1405, 821, 'groom', 4],
      ]),
    ],
  );

  // Borrow only unplaced props, then take them back through the door.
  function parcel(id, title, sample, condition, test, item, actions, festival) {
    const event = (op) => ({ item, op });
    story(
      id,
      title,
      sample,
      condition,
      (s) => test(s) && !Props.snapshot()[item],
      [
        owner(
          [
            [1396, 821, 'walk', 1, -1, event('carry')],
            bend,
            [1308, 882, 'look', 2, -1, event('place')],
            [1354, 862, 'look', 11, -1],
            [1308, 882, 'walk', 1, -1, event('carry')],
            bend,
            [1396, 821, 'walk', 1, 1, event('remove')],
            door,
          ],
          { loop: false },
        ),
        cat([bend, ...actions], signal(3, 1.5)),
      ],
      festival,
    );
  }
  parcel('box', 'Любимая картонная коробка', [6, 14], 'Сухой день, ящик свободен.', day, 'box', [
    [1279, 889, 'sniff', 2, 1],
    [1290, 887, 'pounce', 1, 1],
    [1281, 889, 'sit', 5, 1],
  ]);
  parcel(
    'mitten',
    'Варежка оказалась добычей',
    [2, 12],
    'Снег на берегу, варежка свободна.',
    snow,
    'mitten',
    [
      [1265, 893, 'look', 2, 1],
      [1290, 886, 'pounce', 1, 1],
      [1287, 886, 'sniff', 4, 1],
    ],
  );
  parcel(
    'flowers',
    'Проверка весеннего букета',
    [5, 11],
    'Весной после схода снега, цветы свободны.',
    spring,
    'flowers',
    [
      [1281, 885, 'sniff', 4, 1],
      [1243, 900, 'groom', 4, -1],
    ],
  );
  parcel(
    'basket',
    'Кто спрятал пасхальную корзину?',
    [4, 13],
    'На Пасху днём, корзина свободна.',
    day,
    'basket',
    [
      [1259, 901, 'look', 2, 1],
      [1282, 886, 'sniff', 3, 1],
      [1277, 886, 'sit', 3, 1],
    ],
    'easter',
  );

  story(
    'pumpkins',
    'Кот пугает хозяина в свете фонаря',
    [10, 20],
    'Вечер Хэллоуина.',
    dusk,
    [
      owner([
        [1505, 834, 'lantern', 5, 1],
        [1507, 834, 'jump', 0.7, 1],
        [1505, 834, 'wave', 4, 1],
      ]),
      track(
        'cat',
        126,
        [[1815, 929], [1634, 879, 'sit', 2, -1], [1550, 842, 'pounce', 1, -1], [1545, 842, 'groom', 3], door],
        { ...signal(1), loop: false },
      ),
    ],
    'pumpkins',
  );
  story(
    'gifts',
    'Усатый инспектор подарков',
    [12, 11],
    'Новый год, днём у наряженной ели.',
    (s) => day(s) && s.tree,
    [
      cat([
        bend,
        [1264, 863, 'sniff', 2, -1],
        [1217, 865, 'sit', 4, 1],
        [1190, 858, 'pounce', 1],
        [1228, 865, 'groom', 4],
      ]),
    ],
    'newyear',
  );
  story(
    'sparkles',
    'Рождественские искры в кошачьих глазах',
    [12, 19],
    'Вечером на Рождество.',
    dusk,
    [
      owner([bend, [1319, 876, 'sparkler', 11, -1]]),
      cat([bend, [1240, 910, 'sit', 5, 1], [1205, 927, 'look', 4, 1]], signal(1)),
    ],
    'christmas',
  );
  story(
    'family',
    'Общее фото с котом',
    [7, 15],
    'День семьи, без осадков.',
    day,
    [
      owner([[1518, 835, 'visit_photo', 12, -1]]),
      cat(
        [
          [1460, 826, 'sit', 6, 1],
          [1448, 821, 'groom', 4, 1],
        ],
        signal(1),
      ),
      owner([[1431, 821, 'wave', 8, 1]], signal(1, 1)),
    ],
    'family',
  );
})();

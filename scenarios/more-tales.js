'use strict';
(() => {
  const calm = (s) => ['clear', 'clouds'].includes(s.kind) && s.wind < 8;
  const day = (s) => calm(s) && s.night < 0.38;
  const weather = {
    dry: [[9, 14], 'Сухой день, ветер слабее 8 м/с.', day],
    wildlife: [[5, 12], 'Тихий сухой день, животные включены.', (s) => day(s) && s.wildlife],
    snow: [[1, 13], 'Светло, без осадков, на земле лежит снег.', (s) => day(s) && s.ground > 0.33],
    water: [[7, 15], 'Тихий день, на озере нет льда.', (s) => day(s) && !s.frozen && s.wind < 6],
    summer: [
      [7, 16],
      'Сухой день теплее +15 °C, без снега.',
      (s) => day(s) && s.climate > 15 && s.ground < 0.1,
    ],
    spring: [
      [5, 12],
      'Апрель или май, сухо, снег сошёл.',
      (s) => day(s) && [4, 5].includes(s.month) && s.ground < 0.1,
    ],
    autumn: [
      [10, 14],
      'Сентябрь или октябрь, сухо, снега ещё нет.',
      (s) => day(s) && [9, 10].includes(s.month) && s.ground < 0.1,
    ],
    stars: [
      [9, 22],
      'Ясная ночь, ветер слабее 8 м/с.',
      (s) => calm(s) && s.kind === 'clear' && s.night > 0.55,
    ],
    morning: [[6, 9], 'Сухое утро до 11 часов.', (s) => day(s) && s.date.getHours() < 11],
  };
  const places = {
    porch: [
      [1452, 861],
      [1502, 854],
    ],
    glade: [
      [1351, 953],
      [1403, 946],
    ],
    shore: [
      [1148, 952],
      [1201, 947],
    ],
    field: [
      [1100, 973],
      [1278, 968],
    ],
    dock: [
      [747, 956],
      [785, 923],
    ],
    hill: [
      [1076, 986],
      [1131, 967],
    ],
  };
  const clothes = [
    ['#83653e', '#414e39', '#f9c564'],
    ['#4d6795', '#363552', '#edc599'],
    ['#b04b46', '#5b3543', '#f5e6c1'],
    ['#3e827a', '#2e4852', '#ffcb7c'],
    ['#995577', '#43344e', '#f6c6a9'],
    ['#906d4f', '#453e3a', '#b7d3bf'],
  ];
  function approach(place, guest) {
    const start = guest
      ? [
          [1888, 1006],
          [1710, 963],
        ]
      : [[1417, 804]];
    if (place === 'porch') return [...start, guest ? [1584, 899] : [1433, 830]];
    const bend = guest ? [1520, 951] : [1358, 852];
    if (place === 'dock') return [...start, bend, [1183, 970], [944, 1004], [782, 991], [773, 967]];
    return [...start, bend];
  }

  // A beat contains its length and one action per role. A shared action uses both halves
  // of the same visitor animation. Delay departure to keep the two timelines in phase.
  function pair(place, label, wardrobe, beats) {
    const arrivals = [];
    const tracks = places[place].map(([x, y], i) => {
      const speed = i ? 66 : 48;
      const path = approach(place, i);
      arrivals.push(
        path.reduce((t, [a, b], j) => {
          const [u, v] = path[j + 1] || [x, y];
          return t + Math.hypot(a - u, b - v) / speed;
        }, 0),
      );
      const points = path.map(([x, y]) => ({ x, y, action: 'walk', wait: 0 }));
      for (const [wait, host, guest = host] of beats)
        points.push({ x, y, action: i ? guest : host, wait, facing: i ? -1 : 1 });
      const track = { actor: 'resident', label: i ? label : 'Хозяин дома', speed, loop: true, points };
      if (i) {
        const [coat, hat, trim] = clothes[wardrobe];
        const shade = { coat, hat, trim, scarf: trim };
        track.outfit = { summer: { ...shade }, jacket: { ...shade }, winter: { ...shade } };
      }
      return track;
    });
    tracks.forEach((track, i) => {
      track.delaySec = Math.max(...arrivals) - arrivals[i];
    });
    return tracks;
  }
  function scene(id, title, sky, place, label, wardrobe, beats, after, animal) {
    const [sample, condition, when] = weather[sky];
    const cast = pair(place, label, wardrobe, beats);
    if (animal) {
      const [actor, name, action] = animal;
      cast.push({
        actor,
        label: name,
        speed: 106,
        loop: true,
        link: 'signal',
        target: 0,
        cue: cast[0].points.length - beats.length,
        points: [
          { x: 1888, y: 1008, action: 'walk', wait: 0 },
          { x: 1574, y: 993, action: 'walk', wait: 0 },
          { x: 1378, y: 971, action, wait: 7, facing: -1 },
          { x: 1368, y: 972, action: 'look', wait: 3, facing: 1 },
        ],
      });
    }
    Director.register(
      {
        id,
        title,
        sample,
        condition,
        when,
        after,
        delay: after ? [4, 13] : [28, 84],
        cooldown: [480, 840],
      },
      cast,
    );
  }
  function arc(prefix, guest, wardrobe, episodes) {
    let after;
    for (const [key, title, sky, place, beats, animal] of episodes) {
      const id = 'chapter_' + prefix + '_' + key;
      scene(id, title, sky, place, guest, wardrobe, beats, after, animal);
      after = id;
    }
  }
  arc('album', 'Ася · натуралистка', 0, [
    [
      'tracks',
      'Чьи следы у кромки леса?',
      'wildlife',
      'glade',
      [
        [6, 'mapRead', 'look'],
        [10, 'sniff', 'paintCard'],
        [3, 'wave', 'look'],
      ],
    ],
    [
      'bait',
      'Знакомство за горсть орехов',
      'wildlife',
      'glade',
      [
        [5, 'whistle', 'look'],
        [12, 'feed', 'paintCard'],
      ],
      ['squirrel', 'Рыжая гостья', 'sniff'],
    ],
    [
      'pose',
      'Модель с пушистым хвостом',
      'wildlife',
      'glade',
      [
        [5, 'feed', 'look'],
        [12, 'visit_photo'],
        [3, 'wave'],
      ],
      ['squirrel', 'Любопытная белка', 'look'],
    ],
    [
      'cover',
      'Белка на обложке лесного альбома',
      'dry',
      'porch',
      [
        [8, 'paintCard', 'look'],
        [8, 'look', 'paintCard'],
        [6, 'tea'],
      ],
    ],
  ]);
  arc('skywatch', 'Лев · астроном', 1, [
    [
      'site',
      'Где поставить телескоп?',
      'dry',
      'hill',
      [
        [5, 'look', 'mapRead'],
        [12, 'visit_survey'],
        [4, 'mapRead', 'wave'],
      ],
    ],
    [
      'time',
      'Сверка часов перед наблюдением',
      'dry',
      'porch',
      [
        [10, 'visit_clock'],
        [7, 'mapRead', 'look'],
      ],
    ],
    [
      'comet',
      'В поисках хвоста кометы',
      'stars',
      'hill',
      [
        [4, 'lantern', 'mapRead'],
        [18, 'visit_stars'],
        [3, 'wave'],
      ],
    ],
    [
      'chart',
      'Звёздный атлас для соседей',
      'dry',
      'shore',
      [
        [7, 'mapRead', 'paintCard'],
        [6, 'paintCard', 'mapRead'],
        [10, 'visit_post'],
      ],
    ],
  ]);
  arc('fort', 'Саша · сосед', 2, [
    [
      'depth',
      'Сугроб для снежной крепости',
      'snow',
      'shore',
      [
        [11, 'visit_ranger'],
        [5, 'look', 'mapRead'],
      ],
    ],
    [
      'walls',
      'Две лопаты для двух бастионов',
      'snow',
      'field',
      [
        [4, 'wave'],
        [9, 'shovel', 'dig'],
        [8, 'dig', 'shovel'],
      ],
    ],
    [
      'siege',
      'Осада снежного двора',
      'snow',
      'field',
      [
        [4, 'snowToss', 'look'],
        [5, 'look', 'snowToss'],
        [10, 'snowToss'],
        [3, 'wave'],
      ],
    ],
    [
      'peace',
      'Шарф и чай в знак перемирия',
      'dry',
      'porch',
      [
        [12, 'visit_weaver'],
        [8, 'tea'],
        [3, 'wave'],
      ],
    ],
  ]);
  arc('regatta', 'Марина · лодочница', 3, [
    [
      'plan',
      'Как обогнуть дальний мыс',
      'water',
      'shore',
      [
        [6, 'look', 'mapRead'],
        [9, 'mapRead', 'paintCard'],
      ],
    ],
    [
      'launch',
      'Два бумажных паруса',
      'water',
      'dock',
      [
        [5, 'paperBoat', 'look'],
        [6, 'look', 'paperBoat'],
        [6, 'wave'],
      ],
    ],
    [
      'snag',
      'На леске вместо рыбы бутылка',
      'water',
      'dock',
      [
        [13, 'visit_fisher'],
        [6, 'bottle', 'look'],
        [5, 'mapRead', 'wave'],
      ],
    ],
    [
      'reply',
      'Ответ капитанам бумажной флотилии',
      'dry',
      'porch',
      [
        [7, 'paintCard', 'mapRead'],
        [12, 'visit_post'],
        [4, 'wave'],
      ],
    ],
  ]);

  const visits = [
    [
      'herbalist',
      'Первая страница гербария',
      'spring',
      'glade',
      'Нина · травница',
      0,
      [
        [12, 'visit_botany'],
        [8, 'paintCard', 'look'],
      ],
    ],
    [
      'delivery',
      'Почта на спущенном колесе',
      'morning',
      'porch',
      'Игорь · курьер',
      1,
      [
        [12, 'visit_cycle'],
        [10, 'visit_post'],
      ],
    ],
    [
      'lunch',
      'Полевой завтрак с пасечницей',
      'summer',
      'glade',
      'Алла · пасечница',
      2,
      [
        [9, 'visit_baker'],
        [11, 'visit_beekeeper'],
        [6, 'tea'],
      ],
    ],
    [
      'harbour',
      'Замеры для новой доски причала',
      'water',
      'dock',
      'Егор · плотник',
      5,
      [
        [9, 'visit_survey'],
        [12, 'visit_joiner'],
      ],
    ],
    [
      'coach',
      'Подача через поляну',
      'summer',
      'field',
      'Никита · тренер',
      3,
      [
        [3, 'look', 'whistle'],
        [14, 'play'],
        [3, 'wave', 'jump'],
      ],
    ],
    [
      'ceramics',
      'Первая чашка из мастерской',
      'morning',
      'porch',
      'Оля · керамистка',
      4,
      [
        [11, 'visit_potter'],
        [8, 'tea'],
        [5, 'look', 'paintCard'],
      ],
    ],
    [
      'duet',
      'Аккомпанемент для свиста',
      'dry',
      'shore',
      'Юрий · гармонист',
      5,
      [
        [5, 'whistle', 'look'],
        [13, 'visit_accordion'],
        [5, 'whistle'],
      ],
    ],
    [
      'portrait',
      'Два портрета разными способами',
      'dry',
      'glade',
      'Ира · фотограф',
      4,
      [
        [10, 'visit_photo'],
        [12, 'paintCard', 'wave'],
      ],
    ],
    [
      'solstice',
      'Ночная съёмка звёздного неба',
      'stars',
      'hill',
      'Фёдор · астрофотограф',
      1,
      [
        [13, 'visit_stars'],
        [5, 'lantern', 'look'],
        [9, 'visit_photo'],
      ],
    ],
    [
      'orchard',
      'Листья с дорожки для этюда',
      'autumn',
      'glade',
      'Катя · художница',
      2,
      [
        [8, 'rake', 'look'],
        [14, 'visit_painter'],
      ],
    ],
    [
      'forecast',
      'Сводка со снежного поста',
      'snow',
      'shore',
      'Артём · метеоролог',
      1,
      [
        [11, 'visit_ranger'],
        [7, 'look', 'mapRead'],
        [8, 'visit_post'],
      ],
    ],
    [
      'seamstress',
      'Красная варежка к новому шарфу',
      'snow',
      'porch',
      'Лида · портниха',
      4,
      [
        [8, 'stitch', 'look'],
        [12, 'visit_weaver'],
        [5, 'tea'],
      ],
    ],
    [
      'pupils',
      'Урок навигации с мостков',
      'water',
      'dock',
      'Вадим · штурман',
      3,
      [
        [8, 'mapRead', 'look'],
        [6, 'look', 'mapRead'],
        [10, 'paperBoat', 'wave'],
      ],
    ],
    [
      'bubbles',
      'Поймать пузырь в объектив',
      'summer',
      'shore',
      'Света · репортёр',
      0,
      [
        [9, 'bubbles', 'look'],
        [9, 'visit_photo'],
        [6, 'wave', 'bubbles'],
      ],
    ],
  ];
  for (const [key, ...story] of visits) scene('visit_' + key, ...story);
})();

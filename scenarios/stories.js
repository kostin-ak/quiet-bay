'use strict';
(() => {
  const point = ([x, y, action = 'walk', wait = 0, event, facing]) => ({
    x,
    y,
    action,
    wait,
    ...(facing ? { facing } : {}),
    ...(event ? { event } : {}),
  });
  const item = (item, op = 'place', to = 0) => ({ item, op, to });
  const door = [1417, 804],
    path = [1362, 847],
    bend = [1210, 921],
    dock = [776, 995];
  const actor = (actor, speed, loop, points, options = {}) => ({
    actor,
    speed,
    loop,
    points: points.map(point),
    ...options,
  });
  const human = (points, options) => actor('resident', 43, true, [door, ...points], options);
  const hare = (points, options) => actor('hare', 142, false, points, options);
  const fox = (points, options) => actor('fox', 125, false, points, options);
  const light = (s) => s.date.getHours() >= 6 && s.date.getHours() < 22 && s.night < 0.42;
  const calm = (s) => s.wind < 10 && ['clear', 'clouds', 'fog'].includes(s.kind);
  const day = (s) => light(s) && calm(s);
  const garden = (s) => day(s) && s.ground < 0.15;
  const winter = (s) => light(s) && s.ground > 0.35 && s.kind !== 'storm' && s.wind < 12;
  const dusk = (s) => calm(s) && s.lit > 0.3 && s.date.getHours() >= 16 && s.date.getHours() < 23;
  const signal = (cue, delaySec = 0) => ({ link: 'signal', target: 0, cue, delaySec });
  const meet = (cue, gap = 35) => ({ link: 'meet', target: 0, cue, gap });
  const snowy = [12, 13],
    summer = [7, 13],
    evening = [12, 19];
  function add(id, title, condition, sample, when, ...cast) {
    Director.register(
      {
        id,
        title,
        condition,
        sample,
        when: (s) => when(s) && (!cast.some((a) => a.actor !== 'resident') || s.wildlife),
        delay: [18, 92],
        cooldown: [170, 340],
      },
      cast,
    );
  }
  const slope = (action, duration) =>
    human([
      [1471, 826],
      [1550, 832, action, duration, null, -1],
    ]);
  const slopeWeather = (s) => winter(s) && s.wind < 9 && s.climate >= -22 && s.climate < 3;
  add(
    'skiing',
    'Лыжня вдоль берега',
    'Днём, на снегу, от −22 до +3 °C, без сильного ветра.',
    snowy,
    slopeWeather,
    slope('ski', 34),
  );
  add(
    'downhill',
    'С горки на санках',
    'Днём, снежный склон, слабый ветер.',
    snowy,
    slopeWeather,
    slope('sledRide', 28),
  );
  add(
    'raking',
    'Уборка листьев',
    'Сухой осенний день, под деревом достаточно листьев.',
    [10, 13],
    (s) =>
      Display.prefs.orchard !== false &&
      day(s) &&
      s.month >= 9 &&
      s.month <= 11 &&
      s.ground < 0.18 &&
      Orchard.ready(s),
    human([
      [1460, 840],
      [1570, 859],
      [1650, 875],
      [1723, 865, 'rake', 12, null, -1],
    ]),
  );
  for (const [id, title, action, month] of [
    ['sowing', 'Посев на грядках', 'sow', 5],
    ['feeding', 'Подкормка грядок', 'fertilize', 6],
    ['weeding', 'Прополка сорняков', 'weed', 7],
    ['watering', 'Полив огорода', 'water', 6],
    ['picking', 'Сбор урожая', 'harvest', 8],
  ]) {
    add(
      id,
      title,
      'Огород включён, сухой день и подходящая стадия роста.',
      [month, 14],
      (s) => Display.prefs.plot !== false && garden(s) && Gardening.stage(s) === action,
      human([
        [1390, 843],
        [1400, 907],
        [1442, 931, action, 12, null, 1],
      ]),
    );
  }
  const lakeside = (action, wait) =>
    human([path, bend, [1050, 979], dock, [774, 923], [741, 924, action, wait, null, -1]], { speed: 52 });
  add(
    'swimming',
    'Заплыв у причала',
    'Лето, от 21 °C, светло, вода без льда, без дождя и сильного ветра.',
    summer,
    (s) => day(s) && [6, 7, 8].includes(s.month) && !s.frozen && s.climate >= 21 && s.wind < 6,
    lakeside('swim', 38),
  );
  add(
    'skating',
    'Коньки на озере',
    'Светло, есть лёд, от −20 до −1 °C, ветер слабее 8 м/с, без метели.',
    snowy,
    (s) => day(s) && s.frozen && s.climate <= -1 && s.climate >= -20 && s.wind < 8,
    lakeside('skate', 42),
  );
  add(
    'snowfriend',
    'Снеговик и любопытный заяц',
    'Днём на снегу, пока снеговика нет.',
    snowy,
    (s) => winter(s) && !Props.has('snowman'),
    human([path, [1274, 900, 'shovel', 4], [1201, 922, 'buildSnowman', 28, null, 1], [1298, 890, 'wave', 6]]),
    hare(
      [
        [180, 1025],
        [840, 1010, 'jump', 1],
        [1175, 950, 'sniff', 4],
        [350, 1031],
        [90, 1024],
      ],
      signal(3, 16),
    ),
  );
  add(
    'sledge',
    'Санки у склона',
    'Снежный день, пока санки дома.',
    snowy,
    (s) => winter(s) && !Props.has('sled'),
    human([
      [1585, 811, 'sniff', 1, item('sled', 'carry')],
      [1391, 857],
      bend,
      [1110, 958, 'wave', 4, item('sled')],
    ]),
    hare(
      [
        [1772, 1023],
        [1180, 996, 'jump', 1.1],
        [1057, 963, 'look', 3],
        [135, 1023],
      ],
      meet(4, -53),
    ),
  );
  add(
    'bring_sled',
    'Пора убрать санки',
    'Санки остались у склона. Сумерки или оттепель.',
    evening,
    (s) => Props.has('sled') && (dusk(s) || garden(s)),
    human(
      [
        path,
        bend,
        [1110, 958, 'sniff', 2, item('sled', 'carry')],
        bend,
        path,
        [1417, 804, 'walk', 1, item('sled', 'remove')],
      ],
      { loop: false },
    ),
  );
  add(
    'snack',
    'Морковка для зайца',
    'Спокойный день без осадков.',
    snowy,
    (s) => day(s) && !Props.has('carrot'),
    human([path, [1260, 909, 'feed', 2, item('carrot')], [1364, 859, 'look', 9]]),
    hare(
      [
        [1690, 1017],
        [1460, 972, 'jump', 1],
        [1260, 909, 'sniff', 3, item('carrot', 'remove')],
        [1200, 955, 'jump', 1],
        [130, 1032],
      ],
      signal(2, 1),
    ),
  );
  add(
    'bunnies',
    'Заячья тропа',
    'Три зайца гуськом переходят берег в тихую погоду.',
    snowy,
    calm,
    hare([
      [133, 1008],
      [695, 1001, 'jump', 1],
      [976, 1003, 'look', 2],
      [1540, 996, 'jump', 1],
      [1807, 1016],
    ]),
    hare(
      [
        [100, 1030],
        [1840, 1030],
      ],
      { link: 'follow', target: 0, delaySec: 0.85, gap: 20 },
    ),
    hare(
      [
        [110, 1040],
        [1820, 1040],
      ],
      { link: 'follow', target: 0, delaySec: 1.7, gap: 35 },
    ),
  );
  add(
    'watchfox',
    'Лисья встреча',
    'Светло, нет сильного ветра и осадков.',
    [10, 14],
    day,
    fox([
      [145, 1027],
      [750, 1011, 'sniff', 2],
      [980, 1019, 'look', 4],
      [1720, 1020],
    ]),
    fox(
      [
        [1780, 998],
        [1112, 993, 'look', 1],
        [1042, 1019, 'sniff', 3],
        [1660, 1012],
        [1810, 1020],
      ],
      meet(2, 62),
    ),
  );
  add(
    'pack',
    'Ночной дозор',
    'Сумерки, без осадков.',
    evening,
    (s) => s.night > 0.5 && calm(s),
    actor('wolf', 126, false, [
      [1800, 1003],
      [1150, 990, 'sniff', 3],
      [540, 991, 'look', 1],
      [120, 1000],
    ]),
    actor(
      'wolf',
      136,
      false,
      [
        [1800, 1035],
        [120, 1032],
      ],
      { link: 'follow', target: 0, delaySec: 1.6, gap: 26 },
    ),
  );
  add(
    'relay',
    'Эстафета у воды',
    'День без дождя. После лисы из кустов выходят два зайца.',
    summer,
    day,
    fox([
      [1760, 1007],
      [960, 1017, 'look', 2],
      [128, 1022],
    ]),
    hare(
      [
        [1768, 1019],
        [1190, 991, 'jump', 1],
        [120, 1021],
      ],
      { link: 'after', target: 0 },
    ),
    hare(
      [
        [1730, 1028],
        [120, 1033],
      ],
      { link: 'follow', target: 1, gap: 16, delaySec: 1.2 },
    ),
  );
  add(
    'lanternpost',
    'Огонёк у дома',
    'Вечером, если на дорожке ещё нет фонаря.',
    evening,
    (s) => dusk(s) && !Props.has('lantern'),
    human([
      [1395, 827, 'lantern', 2, item('lantern', 'carry')],
      [1320, 875, 'lantern', 4, item('lantern')],
      [1245, 910, 'look', 4],
    ]),
  );
  add(
    'camp',
    'Вечер у костра',
    'Сухой тихий вечер, ветер слабее 5 м/с, без снега.',
    [7, 22],
    (s) => dusk(s) && s.ground < 0.1 && s.wind < 5 && !Props.has('fire'),
    human([path, bend, [1015, 986, 'sniff', 2, item('fire')], [1072, 990, 'tea', 12, null, -1]]),
    human(
      [
        [1290, 870],
        [1156, 922],
        [959, 990, 'wave', 2],
        [954, 990, 'tea', 9, null, 1],
      ],
      meet(4, -118),
    ),
  );
  add(
    'putout',
    'Последние угли',
    'Костёр остался на берегу. Утро или начинающийся дождь.',
    [7, 8],
    (s) => Props.has('fire') && s.kind !== 'storm' && (light(s) || s.kind === 'rain'),
    human([path, bend, [1015, 986, 'sniff', 3, item('fire', 'remove')], [1051, 964, 'look', 3]]),
  );
  add(
    'garden',
    'Клумба у окна',
    'Сухой день без снега, пока под окном нет цветов.',
    summer,
    (s) => garden(s) && !Props.has('flowers'),
    human([
      [1556, 817, 'sniff', 5, item('flowers')],
      [1496, 821, 'tea', 7],
    ]),
    hare(
      [
        [1766, 1023],
        [1633, 918],
        [1588, 829, 'sniff', 3],
        [1723, 955],
        [1804, 1014],
      ],
      signal(1, 3),
    ),
  );
  add(
    'birdhome',
    'Дом для синиц',
    'Весна или лето, скворечник ещё не установлен.',
    [5, 14],
    (s) => garden(s) && s.month >= 3 && s.month < 9 && !Props.has('birdhouse'),
    human([
      [1474, 824, 'sniff', 2, item('birdhouse', 'carry')],
      [1342, 860],
      [1145, 930, 'wave', 3, item('birdhouse')],
      [1220, 911, 'feed', 7],
    ]),
  );
  add(
    'dockflag',
    'Флажок на причале',
    'День, открытая вода и лёгкий ветер.',
    summer,
    (s) => day(s) && !s.frozen && s.wind > 1 && !Props.has('flag'),
    human([path, bend, [1030, 966], dock, [751, 902, 'wave', 3, item('flag')], [789, 910, 'look', 6]]),
  );
  add(
    'picnic',
    'Пикник на двоих',
    'День без дождя и снега. Два жителя встречаются у корзины.',
    summer,
    garden,
    human(
      [
        [1390, 828, 'walk', 1, item('basket', 'carry')],
        bend,
        [1120, 950, 'sniff', 2, item('basket')],
        [1164, 944, 'tea', 11, null, -1],
        [1120, 950, 'sniff', 1, item('basket', 'carry')],
        path,
        [1417, 804, 'walk', 1, item('basket', 'remove')],
      ],
      { loop: false },
    ),
    human([path, bend, [1080, 944, 'wave', 2], [1080, 944, 'tea', 8, null, 1]], meet(4, -84)),
  );
  add(
    'parcel',
    'Передача посылки',

    'Тихий день. Один житель передаёт ящик другому у берега.',

    [9, 15],
    day,
    human([
      [1450, 821, 'sniff', 1, item('box', 'carry')],
      bend,
      [1048, 971, 'wave', 3],
      [1048, 971, 'walk', 1, item('box', 'give', 1)],
      [1048, 971, 'wave', 3],
    ]),
    actor(
      'resident',
      49,
      false,
      [
        [360, 992],
        [755, 1005],
        [1004, 971, 'wave', 6],
        [740, 998],
        [360, 993, 'walk', 1, item('box', 'remove')],
      ],

      { ...meet(3, -44), link: 'parallel' },
    ),
  );
  add(
    'drizzle',
    'Двое под дождём',
    'Дождь днём, ветер слабее 10 м/с.',
    [7, 13, 'rain'],
    (s) => light(s) && s.kind === 'rain' && s.wind < 10,
    human([path, bend, [1120, 960, 'wave', 7, null, -1]], { outfit: { rain: 'light' } }),
    human(
      [
        [1310, 852],
        [1157, 919],
        [1050, 960, 'wave', 6, null, 1],
      ],
      { ...meet(3, -70), delaySec: 1, outfit: { rain: 'both' } },
    ),
  );
  const guest = (points, options = {}) =>
    actor('resident', 51, true, [[1810, 961], [1610, 940], ...points], options);
  function host(prop, activity, duration) {
    return human(
      [
        [1388, 836, 'sniff', 1, item(prop, 'carry')],
        [1345, 914, 'sniff', 2, item(prop)],
        [1302, 918, activity, duration, null, 1],
        [1345, 914, 'sniff', 1, item(prop, 'carry')],
        path,
        [1417, 804, 'walk', 1, item(prop, 'remove')],
      ],
      { loop: false },
    );
  }
  add(
    'samovar',
    'Гости к чаю',
    'Тихий день. Хозяин ставит самовар и встречает гостя.',
    [10, 15],
    day,
    host('table', 'tea', 19),
    guest([
      [1444, 933, 'wave', 2, null, -1],

      [1390, 916, 'tea', 12, null, -1],
    ]),
  );
  add(
    'barbecue',
    'Шашлыки у бухты',
    'Тёплый сухой вечер с мая по сентябрь, слабый ветер.',
    [7, 18],
    (s) =>
      garden(s) && s.climate >= 14 && s.wind < 6 && s.month >= 5 && s.month <= 9 && s.date.getHours() >= 16,
    host('grill', 'grill', 25),
    guest([
      [1425, 922, 'wave', 2, null, -1],
      [1386, 918, 'grill', 15, null, -1],
    ]),
    actor(
      'resident',
      47,
      true,
      [
        [1810, 1001],
        [1610, 982],
        [1446, 959, 'wave', 2, null, -1],
        [1410, 957, 'tea', 13, null, -1],
      ],
      { delaySec: 3 },
    ),
  );
  add(
    'volley',
    'Мяч на поляне',
    'Тихий день без дождя и снега. Гость приходит из леса.',
    summer,
    garden,
    human([
      path,
      [1260, 927, 'wave', 4, null, 1],
      [1260, 927, 'play', 18, null, 1],
      [1260, 927, 'wave', 2, null, 1],
    ]),
    guest([
      [1490, 942, 'wave', 2, null, -1],
      [1470, 942, 'play', 17, null, -1],
      [1470, 942, 'wave', 2, null, -1],
    ]),
  );
  add(
    'thaw',
    'Весенняя уборка',
    'Снег сошёл. Житель подбирает оставшуюся морковку.',
    [4, 14],
    (s) => garden(s) && !Props.has('snowman') && Props.has('carrot'),
    human([path, [1230, 922, 'sniff', 4, item('carrot', 'remove')], [1280, 887, 'wave', 2]]),
  );
})();

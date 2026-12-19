'use strict';
(() => {
  const route = (actor, label, speed, loop, steps, extra = {}) => ({
    actor,
    label,
    speed,
    loop,
    points: steps.map(([x, y, action = 'walk', wait = 0, facing, event]) => ({
      x,
      y,
      action,
      wait,
      facing,
      event,
    })),
    ...extra,
  });
  const door = [1417, 804],
    path = [1358, 852],
    bank = [1110, 949],
    pier = [782, 990],
    woods = [1888, 1006];
  const home = (...steps) => route('resident', 'Хозяин', 51, true, [door, path, ...steps]);
  const guest = (...steps) => route('resident', 'Соседка', 68, true, [woods, [1620, 975], ...steps]);
  const prop = (item, op = 'place') => ({ item, op });
  const summer = [7, 14],
    winter = [1, 13];
  const calm = (s) => s.wind < 9 && ['clear', 'clouds'].includes(s.kind);
  const day = (s) => calm(s) && s.night < 0.4;
  const open = (s) => day(s) && !s.frozen && s.ground < 0.2;
  const snow = (s) => day(s) && s.ground > 0.33;
  function chapter(key, title, after, sample, condition, when, ...cast) {
    Director.register(
      {
        id: 'chapter_' + key,
        title,
        after: after ? 'chapter_' + after : undefined,
        sample,
        condition,
        when,
        delay: after ? [3, 10] : [25, 70],
        cooldown: [480, 840],
      },
      cast,
    );
  }
  chapter(
    'message',
    'Бутылка у причала',
    null,
    summer,
    'Тихий день, снег сошёл, вода открыта.',
    open,
    home(
      bank,
      [933, 997],
      pier,
      [763, 959, 'bottle', 7, -1],
      [768, 962, 'mapRead', 6, 1],
      [810, 929, 'look', 4, 1],
    ),
  );
  chapter(
    'map',
    'Две половинки карты',
    'message',
    summer,
    'Друзья сравнивают карты в сухую погоду.',
    day,
    home([1170, 954, 'mapRead', 11, 1], [1140, 961, 'wave', 4, 1]),
    guest([1222, 956, 'mapRead', 10, -1], [1210, 958, 'look', 5, -1]),
  );
  chapter(
    'treasure',
    'Клад под старой елью',
    'map',
    summer,
    'Когда нет снега, друзья ищут тайник у леса.',
    (s) => open(s) && !Props.has('chest'),
    home([1520, 958], [1662, 968, 'dig', 10, 1], [1692, 968, 'wave', 5, -1, prop('chest')]),
    guest([1732, 970, 'mapRead', 12, -1], [1744, 970, 'jump', 2, -1], [1738, 970, 'wave', 7, -1]),
  );
  chapter(
    'reward',
    'Что спрятано в сундуке',
    'treasure',
    [7, 21],
    'На закате или в сумерках друзья достают бенгальские огни.',
    (s) => calm(s) && (s.dusk > 0.35 || s.night > 0.25) && Props.has('chest'),
    home(
      [1648, 970, 'sniff', 3, 1],
      [1660, 970, 'sparkler', 13, 1],
      [1692, 968, 'wave', 2, 1, prop('chest', 'remove')],
    ),
    guest([1730, 969, 'wave', 8, -1], [1729, 970, 'sparkler', 15, -1]),
  );
  chapter(
    'mitten',
    'Потерянная варежка',
    null,
    winter,
    'Друзья играют в снежки. Кто-то забыл варежку.',
    (s) => snow(s) && s.wildlife && !Props.has('mitten'),
    home([1090, 960, 'snowToss', 14, 1], [1090, 960, 'wave', 4, 1]),
    guest([1270, 960, 'snowToss', 13, -1], [1280, 960, 'wave', 2, -1, prop('mitten')]),
  );
  chapter(
    'thief',
    'Белка находит пропажу',
    'mitten',
    winter,
    'Белка уносит варежку к дереву в тихую погоду.',
    (s) => day(s) && s.wildlife && Props.has('mitten'),
    route('squirrel', 'Искательница', 116, false, [
      woods,
      [1382, 957, 'look', 2, -1],
      [1280, 960, 'sniff', 2, -1, prop('mitten', 'carry')],
      [1543, 977, 'jump', 1],
      [1714, 938, 'sniff', 2, 1, prop('mitten')],
      woods,
    ]),
  );
  chapter(
    'mend',
    'Красная нитка',
    'thief',
    winter,
    'Житель подбирает и штопает найденную варежку.',
    (s) => day(s) && Props.has('mitten'),
    route('resident', 'Хозяин', 47, false, [
      door,
      path,
      [1692, 937, 'sniff', 2, 1, prop('mitten', 'remove')],
      [1694, 938, 'stitch', 10, -1],
      [1692, 938, 'wave', 2, -1, prop('mitten', 'carry')],
      path,
      [1417, 804, 'walk', 1, -1, prop('mitten', 'remove')],
    ]),
  );
  chapter(
    'return',
    'Вернуть хозяйке',
    'mend',
    winter,
    'Хозяин возвращает соседке варежку. Вместе они зовут белку.',
    day,
    route('resident', 'Хозяин', 48, false, [
      [1417, 804, 'walk', 6, -1, prop('mitten', 'carry')],
      path,
      [1318, 923, 'wave', 2, 1, { item: 'mitten', op: 'give', to: 1 }],
      [1315, 924, 'whistle', 6, 1],
      path,
      door,
    ]),
    route(
      'resident',
      'Соседка',
      88,
      false,
      [
        woods,
        [1363, 924, 'wave', 5, -1],
        [1361, 924, 'whistle', 6, 1],
        [1888, 1006, 'walk', 1, 1, prop('mitten', 'remove')],
      ],
      { outfit: { winter: { set: 1 } } },
    ),
  );
  chapter(
    'sketch',
    'Открытка с видами бухты',
    null,
    summer,
    'В сухой день житель рисует горы на открытке.',
    open,
    home(bank, [933, 997], pier, [758, 952, 'look', 4, -1], [760, 955, 'paintCard', 12, -1]),
  );
  chapter(
    'letter',
    'Послание на воде',
    'sketch',
    summer,
    'При слабом ветре открытка отправляется в плавание.',
    (s) => open(s) && s.wind < 6,
    home(bank, [933, 997], pier, [765, 953, 'paperBoat', 13, -1], [765, 959, 'wave', 4, -1]),
  );
  chapter(
    'answer',
    'Ответ с другого берега',
    'letter',
    summer,
    'Соседка приносит ответ и рисует новый пейзаж.',
    open,
    guest(bank, [916, 1005, 'paintCard', 13, 1], [914, 1005, 'wave', 3, 1]),
    home([1167, 952, 'look', 6, -1], [956, 993, 'mapRead', 10, -1]),
  );
  chapter(
    'festival',
    'Праздник мыльных пузырей',
    'answer',
    summer,
    'Друзья отмечают встречу в тёплый тихий день.',
    (s) => open(s) && s.climate > 12,
    home([1115, 975, 'bubbles', 17, 1], [1120, 975, 'jump', 1]),
    guest([1272, 973, 'wave', 3, -1], [1272, 973, 'bubbles', 15, -1]),
  );
})();

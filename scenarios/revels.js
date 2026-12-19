'use strict';
(() => {
  const p = ([x, y, action = 'walk', wait = 0, facing]) => ({ x, y, action, wait, facing });
  function group(n, act, second) {
    const tracks = Array.from({ length: n }, (_, i) => {
      const left = i % 2 === 1,
        x = 1278 + (i - (n - 1) / 2) * 48,
        y = 980 + Math.sin(i * 3) * 3;
      const entry =
        i === 0
          ? [
              [1417, 804],
              [1358, 868],
            ]
          : left
            ? [
                [0, 1014],
                [694, 1020],
                [963, 1006],
              ]
            : [
                [1920, 1014],
                [1648, 995],
              ];
      const meal = act === 'visit_baker' || second === 'visit_baker';
      const facing = meal ? (i % 2 ? -1 : 1) : i < n / 2 ? 1 : -1;
      const greet = 1.1 + ((i * 7) % 9) * .23;
      const change = 12 + ((i * 3) % 7) * .66;
      const swap = meal && i % 3 === 1;
      const activity = Array.isArray(act) ? act[i % act.length] : act;
      const steps = [
        ...entry,
        [x, y, 'wave', greet, facing],
        [x, y, swap ? second : activity, +(change - greet).toFixed(2), facing],
        [x, y, swap ? activity : second, +(26 - change).toFixed(2), facing],
        [x, y, 'wave', 2, facing],
      ];

      return {
        actor: 'resident',
        label: i ? 'Сосед ' + i : 'Хозяин',
        loop: true,
        speed: i === 0 ? 54 : 78 + i * 3,
        points: steps.map(p),
      };
    });
    const times = tracks.map((a) =>
      a.points
        .slice(1, -3)
        .reduce((sum, b, i) => sum + Math.hypot(b.x - a.points[i].x, b.y - a.points[i].y) / a.speed, 0),
    );
    tracks.forEach((a, i) => (a.delaySec = Math.max(...times) - times[i]));
    return tracks;
  }
  const feast = [
    [0, 2, 'Полночь у ёлки', 'sparkler', 'wave'],
    [2, 7, 'Ночные огоньки', 'lantern', 'tea'],
    [7, 10, 'Общий завтрак в бухте', 'visit_baker', 'tea', true],
    [10, 12, 'Праздничная почта', 'visit_post', 'paintCard'],
    [12, 15, 'Застолье у ёлки', 'tea', 'visit_baker', true],
    [15, 17, 'Хор соседей', ['visit_accordion', 'whistle', 'jump'], 'wave'],
    [17, 19, 'Шествие с фонариками', 'lantern', 'sparkler'],
    [19, 22, 'Рождественский ужин', 'visit_baker', 'tea', true],
    [22, 24, 'Гулянье под салютом', 'visit_accordion', 'sparkler'],
  ];
  for (const [a, b, title, act, second, table] of feast) {
    const id = 'feast_' + a;
    const def = {
      id,
      title,
      festival: a === 19 ? 'christmas' : 'newyear',
      banquet: !!table,
      condition: 'Новый год или Рождество, с ' + a + ' до ' + b + ' ч, без шторма.',
      sample: [12, a],
      when: (s) =>
        !!s.feast && s.kind !== 'storm' && s.wind < 14 && s.date.getHours() >= a && s.date.getHours() < b,
      delay: [3, 12],
      cooldown: [125, 225],
    };
    Invitations[id] = def;
    Director.register(def, group(8, act, second));
  }
  const days = [
    ['flowers', 3, 'Весенний букет', 'visit_botany', 'visit_photo'],
    ['space', 4, 'Первые космические карты', 'mapRead', 'visit_stars'],
    ['labour', 5, 'Майский субботник', 'visit_joiner', 'tea'],
    ['knowledge', 9, 'Первый урок на природе', 'visit_botany', 'paintCard'],
    ['music', 10, 'Концерт для соседей', 'visit_accordion', 'whistle'],
    ['family', 7, 'Семейный альбом', 'visit_photo', 'bubbles'],
    ['hearts', 2, 'Валентинки в снегу', 'paintCard', 'visit_post'],
    ['pumpkins', 10, 'Маскарад при фонарях', 'lantern', 'jump'],
    ['kites', 6, 'Детский праздник у озера', 'bubbles', 'jump'],
    ['easter', 4, 'Пасхальная выпечка', 'visit_baker', 'tea'],
    ['fireworks', 5, 'Парад вечерних огней', 'wave', 'sparkler'],
  ];
  for (const [festival, m, title, a, b] of days)
    Director.register(
      {
        id: 'day_' + festival,
        festival,
        title,
        sample: [m, ['space', 'fireworks', 'pumpkins'].includes(festival) ? 20 : 13],
        condition: 'В день праздника с 8 до 23 ч, без грозы.',
        when: (s) =>
          s.holiday === festival && s.date.getHours() >= 8 && s.date.getHours() < 23 && s.kind !== 'storm',
        delay: [3, 14],
        cooldown: [230, 380],
      },
      group(4, a, b),
    );
  const climate = [
    ['rain', 6, 'Под зонтами за письмами', 'visit_post', 'wave'],
    ['snow', 1, 'Высота свежего снега', 'visit_ranger', 'shovel'],
    ['fog', 10, 'Дозор в тумане', 'lantern', 'whistle'],
    ['clouds', 4, 'Весенняя школа садоводов', 'visit_botany', 'mapRead'],
    ['clear', 7, 'Летняя мастерская на траве', 'visit_potter', 'bubbles'],
    ['clear', 9, 'Осенний сбор гербария', 'visit_botany', 'visit_weaver'],
  ];
  for (const [kind, m, title, a, b] of climate)
    Director.register(
      {
        id: 'weather_' + kind + m,
        title,
        sample: [m, 12, kind],
        condition: 'Днём в сезон показа, погода по образцу, ветер до 9 м/с.',
        when: (s) =>
          s.kind === kind &&
          Math.floor((s.month % 12) / 3) === Math.floor((m % 12) / 3) &&
          s.wind < 9 &&
          s.night < 0.42,
        delay: [8, 22],
        cooldown: [290, 480],
      },
      group(3, a, b),
    );
})();

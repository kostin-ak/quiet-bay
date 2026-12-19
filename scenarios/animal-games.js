'use strict';
(() => {
  const { sin, cos, PI } = Math;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const mix = (x, y, f) => x + (y - x) * f;
  const cream = '#fff0cd',
    brown = '#704232',
    amber = '#ffb337',
    red = '#c8383d';
  function oval(c, col, x, y, rx, ry = rx, a = 0) {
    c.beginPath();
    c.fillStyle = col;
    c.ellipse(x, y, rx, ry, a, 0, PI * 2);
    c.fill();
  }
  function line(c, col, width, x, y, a, b) {
    c.strokeStyle = col;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  }
  function at(c, x, y, a, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    draw();
    c.restore();
  }
  function scatter(c, x, y, f, col, radius) {
    if (f <= 0 || f >= 1) return;
    for (let i = 0; i < 17; i++) {
      const u = f * ((i % 3) + 2) * 0.25;
      oval(c, col, x + 80 * u * sin(i * 4), y + 106 * u * u - u * (60 + i * 5), radius * (1 - f));
    }
  }
  const climates = {
    quiet: [[5, 13, 'clouds'], 'Сухой день.', () => true],
    snow: [[1, 12, 'clear'], 'Днём, когда на земле лежит снег.', (s) => s.ground > 0.35],
    summer: [[7, 15, 'clear'], 'Теплее +12 °C, без снега.', (s) => s.climate > 12 && s.ground < 0.1],
    autumn: [
      [9, 13, 'clouds'],
      'С сентября по ноябрь, до первого снега.',
      (s) => s.month >= 9 && s.month <= 11 && s.ground < 0.12,
    ],
  };
  // Each row is one beat with simultaneous actions. The ordinary editable tracks
  // drive the prop clock too, including after a seek or a change of walking speed.
  function game(id, title, climate, cast, beats, draw, behind) {
    const [sample, description, season] = climates[climate];
    const tracks = cast.map(([actor, label, x, y, facing, speed], i) => {
      const start = facing === 1 ? 94 : 1850;
      const points = [{ x: start, y: 1017, action: 'walk', wait: 0 }];
      if (start < 200 && x > 780) points.push({ x: 764, y: 1005, action: 'walk', wait: 0 });
      const travel = points.reduce((n, p, j) => {
        const q = points[j + 1] || { x, y };
        return n + Math.hypot(p.x - q.x, p.y - q.y) / speed;
      }, 0);
      for (const beat of beats) points.push({ x, y, action: beat[i + 1] || 'look', wait: beat[0], facing });
      return { actor, label, speed, points, loop: true, delaySec: travel };
    });
    const cue = Math.max(...tracks.map((p) => p.delaySec));
    for (const p of tracks) p.delaySec = cue - p.delaySec;
    function layer(paint) {
      return (c, s, plans, t) => {
        if (
          plans.length < cast.length ||
          plans.some((p, i) => i < cast.length && p.spec.actor !== cast[i][0])
        )
          return;
        const leader = plans[0];
        const age = t - leader.start;
        const stops = leader.gameStops;
        if (!stops.length) return;
        const first = stops[0],
          last = stops.at(-1);
        if (age < first.start || age >= last.end) return;
        const beat = stops.findIndex((st) => age < st.end);
        const st = stops[beat];
        const k = (age - st.start) / (st.end - st.start);
        const positions = [];
        for (let i = 0; i < cast.length; i++) {
          const p = plans[i],
            a = t - p.start;
          const stop = p.stages.find((q) => a >= q.start && a < q.end);
          if (!stop || stop.next) return;
          const jump = stop.point.action === 'jump' ? 22 * sin(PI * clamp((a - stop.start) / 0.83)) : 0;
          positions.push({ x: p.pose?.x ?? stop.point.x, y: (p.pose?.y ?? stop.point.y) - jump });
        }
        c.save();
        c.lineCap = c.lineJoin = 'round';
        c.globalAlpha *= clamp(Math.min(age - first.start, last.end - age) * 3);
        paint(c, positions, beat, k, age - first.start);
        c.restore();
      };
    }
    Director.register(
      {
        id: 'animalgame_' + id,
        title,
        sample,
        foreground: layer(draw),
        prepare(spec, index, plan) {
          if (index === 0) plan.gameStops = plan.stages.filter((stage) => !stage.next);
        },
        ...(behind && { backdrop: layer(behind) }),
        condition: description + ' Животные включены, светло, без осадков, ветер слабее 9 м/с.',
        when: (s) =>
          s.wildlife && s.night < 0.42 && s.wind < 9 && ['clear', 'clouds'].includes(s.kind) && season(s),
        delay: [18, 72],
        cooldown: [295, 550],
      },
      tracks,
    );
  }

  game(
    'pompon',
    'Шапка на двоих, помпон на одного',
    'snow',
    [
      ['hare', 'Ушастый модник', 1088, 950, 1, 143],
      ['squirrel', 'Охотница за помпоном', 1160, 951, -1, 119],
    ],
    [
      [2, 'sniff', 'sniff'],
      [3, 'look', 'sniff'],
      [0.83, 'jump', 'jump'],
      [1.5, 'look', 'look'],
      [2, 'sniff', 'jump'],
    ],
    (c, [a, b], i, k, t) => {
      const tug = i === 1 ? sin(t * 14) : 0;
      const f = i < 2 ? 0 : i === 2 ? k : 1;
      const x = mix((a.x + b.x) / 2 + tug * 3, a.x + 9, f);
      const y = mix(a.y - 25, a.y - 44, f) - 40 * sin(PI * f);
      at(c, x, y, f * PI * 2 + tug * 0.2, () => {
        oval(c, red, 0, -6, 14, 11);
        line(c, '#922c4b', 3, -9, -6, 9, -6);
        line(c, cream, 6, -13, 0, 13, 0);
        for (let j = -2; j <= 2; j++) line(c, amber, 1, j * 5, -2, j * 5, 2);
      });
      const p = i < 2 ? 0 : i === 2 ? k : 1;
      oval(c, cream, mix(x, b.x - 19, p), mix(y - 18, b.y - 20, p) - 61 * sin(PI * p), 6);
    },
  );

  game(
    'avalanche',
    'Снежок возвращается к волку',
    'snow',
    [
      ['wolf', 'Зачинщик', 1156, 939, 1, 156],
      ['hare', 'Ушастый вратарь', 1361, 944, -1, 131],
    ],
    [
      [2, 'sniff'],
      [1.4, 'look'],
      [0.83, 'look', 'jump'],
      [1.15, 'sniff'],
      [0.83, 'jump'],
      [2.6, 'look', 'sniff'],
    ],
    (c, [a, b], i, k) => {
      const left = a.x + 61,
        right = b.x - 25;
      if (i < 4) {
        const f = i === 0 ? 0 : i === 1 ? k : i === 2 ? 1 : 1 - k;
        const r = i === 0 ? 3 + 7 * k : i === 1 ? 10 : i === 2 ? 10 + 6 * k : 16;
        const x = mix(left, right, f);
        const y = mix(a.y - (i === 3 ? 40 : r), b.y - 12, f) - (i === 3 ? 80 : 42) * sin(PI * f);
        oval(c, '#8aaace', x, y, r);
        oval(c, '#f1fbff', x - 1, y - 2, r * 0.9);
        oval(c, '#ffffff', x - r * 0.3, y - r * 0.42, r * 0.34);
      } else {
        if (i === 4) scatter(c, left, a.y - 47, k, '#f1fbff', 4);
        for (let j = 0; j < 5; j++)
          oval(c, '#ebf7ff', a.x + 32 + 7 * j, a.y - 77 + j * 3 + (i === 5 ? k * 22 : 0), 7, 5);
      }
    },
  );

  function cone(c, x, y, tilt) {
    at(c, x, y, tilt, () => {
      oval(c, brown, 0, 0, 6, 9);
      for (let j = -1; j <= 1; j++)
        for (const side of [-1, 1]) oval(c, '#bd8148', side * 2, j * 4, 2.7, 1.6, side * 0.5);
    });
  }
  game(
    'overture',
    'Барсук, три шишки и сорванный концерт',
    'quiet',
    [
      ['badger', 'Дирижёр', 1108, 959, 1, 92],
      ['woodpecker', 'Ударник', 1238, 954, -1, 121],
      ['squirrel', 'Собирательница инструментов', 1309, 963, -1, 115],
    ],
    [
      [2, 'look', 'sniff'],
      [4, 'sniff', 'sniff'],
      [2, 'look', 'sniff', 'jump'],
      [1.3, 'look', 'jump'],
      [2, 'sniff', 'look', 'sniff'],
    ],
    (c, [a, b, d], i, k, t) => {
      const swing = sin(t * (i === 1 ? 13 : 7));
      line(c, brown, 2.5, a.x + 31, a.y - 13, a.x + 59, a.y - 29 - swing * 14);
      oval(c, cream, a.x + 59, a.y - 29 - swing * 14, 2);
      for (let j = 0; j < 3; j++) {
        const f = i < 3 ? 0 : i === 3 ? clamp(k * 1.5 - j * 0.25) : 1;
        const hop = i === 4 ? 0 : 9 * Math.max(0, sin(t * 9 - j * 2));
        cone(
          c,
          mix(b.x - 53 + 14 * j, d.x - 34 + j * 12, f),
          mix(b.y, d.y, f) - 6 - hop - 61 * sin(PI * f),
          j + f * 7,
        );
      }
      if (i < 3)
        for (let j = 0; j < 4; j++) {
          const f = (t * 0.68 + j / 4) % 1,
            x = b.x - 35 + sin(j + f * 5) * 14,
            y = b.y - 23 - f * 64;
          oval(c, '#3b4e61', x, y, 3, 2, -0.5);
          line(c, '#3b4e61', 1.5, x + 2, y, x + 2, y - 9);
        }
    },
  );

  game(
    'laundry',
    'Большая стирка и маленький енот в пене',
    'summer',
    [
      ['raccoon', 'Прачка', 1192, 951, 1, 96],
      ['hedgehog', 'Колючий помощник', 1286, 956, -1, 68],
    ],
    [
      [2, 'look', 'sniff'],
      [4, 'sniff', 'look'],
      [2, 'sniff', 'sniff'],
      [0.83, 'jump', 'jump'],
      [2, 'look', 'look'],
    ],
    (c, [a, b], i, k, t) => {
      const x = (a.x + b.x) / 2,
        y = 0.5 * (a.y + b.y) + (i === 3 ? 22 * sin(k * PI) : 0);
      line(c, '#728da2', 9, x - 14, y - 3, x + 14, y - 3);
      line(c, '#d7e3e9', 3, x - 19, y - 9, x + 19, y - 9);
      const scrub = i < 3 ? sin(t * 15) : 0;
      line(c, '#573b35', 4, a.x + 17, a.y - 8, x - 5, y - 11 + scrub * 3);
      line(c, '#eb8f4d', 6, x - 6, y - 12 + scrub * 3, x + 6, y - 10);
      for (let j = 0; j < 15; j++) {
        const f = (t * 0.55 + j * 0.62) % 1;
        const end = i < 3 ? 0 : i === 3 ? k : 1;
        const bx = mix(x + 17 * sin(j * 2 + f), a.x + 18 + 11 * sin(j), end);
        const by = mix(y - 13 - 37 * f * clamp(t / 5), a.y - 31 + 6 * cos(j * 4), end);
        oval(c, '#d3f9ffd9', bx, by, 3 + (j % 4));
        oval(c, '#ffffff', bx - 1, by - 1, 1.4);
      }
    },
  );

  function leaf(c, x, y, j, a) {
    at(c, x, y, a, () => {
      oval(c, ['#d38a22', '#b64e27', '#e6b533'][j % 3], 0, 0, 7, 3);
      line(c, brown, 0.85, -9, 0, 4, 0);
    });
  }
  game(
    'leaves',
    'Лиса чихнула, ёж стал кустом',
    'autumn',
    [
      ['fox', 'Рыжая проказница', 1098, 956, 1, 128],
      ['hedgehog', 'Живой кустик', 1258, 960, -1, 63],
    ],
    [
      [3, 'sniff', 'look'],
      [0.83, 'jump'],
      [1.3, 'sniff'],
      [1.4, 'look', 'sniff'],
      [0.83, 'look', 'jump'],
      [2, 'look', 'look'],
    ],
    (c, [a, b], i, k, t) => {
      for (let j = 0; j < 25; j++) {
        const f = i < 1 ? 0 : i === 1 ? k * 0.4 : i === 2 ? 0.4 + k * 0.6 : 1;
        const shake = i === 4 ? k : i > 4 ? 1 : 0;
        const r = 18 * sin(j * 7);
        const x = mix(a.x + 58, b.x, f) + r + (j % 4 ? shake * r * 2 : 0);
        const y =
          mix(a.y - 8, b.y - 24, f) +
          6 * cos(j * 2) -
          (50 + j * 2) * sin(f * PI) +
          (j % 4 ? shake * 20 - 30 * sin(PI * shake) : 0);
        leaf(c, x, y, j, j + 10 * f + shake * 4 + 0.14 * sin(t * 3 + j));
      }
    },
  );

  game(
    'apples',
    'Яблочный жонглёр и колючая корзина',
    'autumn',
    [
      ['squirrel', 'Жонглёр', 1012, 958, 1, 119],
      ['hedgehog', 'Ловец яблок', 1134, 958, -1, 71],
    ],
    [
      [2, 'sniff'],
      [4, 'look', 'sniff'],
      [1.25, 'jump'],
      [2, 'look', 'sniff'],
      [0.83, 'jump', 'jump'],
    ],
    (c, [a, b], i, k, t) => {
      for (let j = 0; j < 3; j++) {
        const z = (t * 0.86 + j / 3) % 1;
        const f = i < 2 ? 0 : i === 2 ? clamp(k * 1.5 - j / 4) : 1;
        const x = mix(a.x + 27 + 18 * cos(2 * PI * z), b.x - 14 + j * 14, f);
        const y =
          mix(a.y - 14 - 54 * sin(PI * z) * clamp(t / 2), b.y - 34 + (j === 1 ? -5 : 0), f) -
          38 * sin(f * PI);
        oval(c, j === 1 ? amber : red, x, y, 7, 7.5);
        oval(c, '#fffad6', x - 3, y - 2, 1.4, 2);
        line(c, brown, 1.6, x, y - 5, x + 2, y - 10);
        oval(c, '#618443', x + 5, y - 9, 4, 1.8, 0.4);
      }
    },
  );

  game(
    'honey',
    'Медвежья дегустация и сердитая свита',
    'summer',
    [
      ['bear', 'Дегустатор', 1210, 947, 1, 98],
      ['hare', 'Осторожный свидетель', 1388, 957, -1, 116],
    ],
    [
      [2, 'look', 'sniff'],
      [3, 'sniff'],
      [2, 'look', 'jump'],
      [0.83, 'jump'],
      [2.5, 'sniff', 'look'],
    ],
    (c, [a, b], i, k, t) => {
      const x = a.x + 73,
        y = a.y + (i === 3 ? 22 * sin(PI * k) : 0);
      oval(c, '#a65c33', x, y - 10, 13, 12);
      line(c, '#6b3727', 5, x - 9, y - 20, x + 9, y - 20);
      line(c, amber, 4, x - 8, y - 21, x + 8, y - 21);
      line(c, amber, 3, x + 5, y - 21, x + 5, y - 10);
      if (i > 0) oval(c, amber, a.x + 54, a.y - (i === 1 || i === 4 ? 21 : 37), 5, 3);
      const f = clamp((t - 4) / 3);
      for (let j = 0; j < 9; j++) {
        const q = j * 2.4 + t * 4;
        const bx = mix(b.x - 44 + sin(j) * 18, a.x + 12, f) + (22 + j * 2) * cos(q);
        const by = mix(b.y - 67, a.y - 79, f) + 17 * sin(q * 1.4);
        oval(c, '#edffffce', bx, by - 2, 2, 2 + sin(t * 25 + j));
        oval(c, amber, bx, by, 3.2, 1.8);
        line(c, '#36292a', 1.4, bx, by - 1.5, bx, by + 1.5);
      }
    },
  );

  game(
    'acorn',
    'Кабан сажает дуб за две секунды',
    'quiet',
    [
      ['boar', 'Копатель', 1080, 952, 1, 101],
      ['squirrel', 'Хозяйка запаса', 1216, 953, -1, 121],
    ],
    [
      [2, 'look', 'sniff'],
      [2, 'sniff', 'look'],
      [1.4, 'jump', 'jump'],
      [2, 'sniff', 'sniff'],
      [2, 'look', 'jump'],
    ],
    (c, [a, b], i, k) => {
      const x = a.x + 61,
        y = b.y;
      if (i < 3) {
        const r = i === 2 ? sin(PI * k) : 0;
        at(c, x + r * 22, y - 6 - 93 * r, i === 2 ? k * 14 : 0, () => {
          oval(c, '#c3813f', 0, 0, 6, 9);
          oval(c, brown, 0, -6, 7, 4);
          line(c, brown, 2, 0, -7, 3, -12);
        });
        if (i === 2) scatter(c, x, y, k, '#836046', 3);
      }
      if (i >= 3) {
        const h = i === 3 ? k * 33 : 33;
        line(c, '#568247', 2.5, x, y, x + 2, y - h);
        for (const side of [-1, 1])
          oval(c, '#8dad4c', x + 2 + side * h * 0.24, y - h, h * 0.32, h * 0.15, -0.5 * side);
      }
    },
    (c, [a, b], i, k) => {
      const f = i === 0 ? 0 : i === 1 ? k : 1;
      oval(c, '#523c31', a.x + 61, b.y, f * 21, f * 5);
      for (let j = 0; j < 6; j++) oval(c, '#946648', a.x + 42 + j * 7, b.y - 2, f * 4, f * (3 + (j % 3)));
    },
  );
})();

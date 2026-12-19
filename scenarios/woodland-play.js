'use strict';
(() => {
  const { sin, cos, PI } = Math;
  const clamp = (u) => Math.max(0, Math.min(1, u));
  const mix = (a, b, u) => a + (b - a) * u;
  const ink = '#473243',
    cream = '#fff3ce',
    honey = '#ffbf45',
    red = '#d94639',
    wood = '#8a5135';
  function spot(c, col, x, y, a, b = a, r = 0) {
    c.beginPath();
    c.ellipse(x, y, a, b, r, 0, PI * 2);
    c.fillStyle = col;
    c.fill();
  }
  function line(c, col, w, x, y, ...pts) {
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  function star(c, x, y, r, color = cream) {
    line(c, color, 1.4, x - r, y, x + r, y);
    line(c, color, 1.5, x, y - r * 1.2, x, y + r * 1.2);
    spot(c, color, x, y, r * 0.45);
  }
  function burst(c, x, y, t, n, color) {
    if (t < 0 || t > 1) return;
    for (let i = 0; i < n; i++) {
      const a = (2 * PI * i) / n,
        r = 7 + t * (30 + (i % 3) * 4);
      star(c, x + r * cos(a), y + r * sin(a) * 0.68 + 20 * t * t, 3 * (1 - t), color);
    }
  }
  function nut(c, x, y, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    spot(c, '#d78539', 0, 0, 5, 6.6);
    spot(c, '#ffcd72', -2, 1, 1.1, 3);
    spot(c, '#693b26', 0, -4, 6.1, 3);
    line(c, '#7e5130', 1.8, 0, -5, 2, -9);
    c.restore();
  }
  const warm = (s) => s.ground < 0.24 && s.climate > 3;
  const ice = (s) => s.frozen && s.iceCover < 0.94;
  const point = ([x, y, action = 'walk', wait = 0, facing]) => ({
    x,
    y,
    action,
    wait,
    ...(facing ? { facing } : {}),
  });
  // Time the two entrances to the first encounter. Later cues follow route arrivals, so
  // changing a track's speed in Studio also changes the timing of the prop animation.
  function role(actor, seconds, path, extra = {}) {
    const points = path.map(point);
    const [a, b] = points;
    return { actor, loop: false, points, speed: Math.hypot(a.x - b.x, a.y - b.y) / seconds, ...extra };
  }
  function show(id, title, sample, description, when, cast, paint, prepare) {
    Director.register(
      {
        id: 'woodlandfun_' + id,
        title,
        sample,
        condition: description + ' Звери включены, ясно или облачно, ветер до 9 м/с.',
        delay: [16, 73],
        cooldown: [180, 370],
        when: (s) => s.wildlife && s.wind <= 9 && ['clear', 'clouds'].includes(s.kind) && when(s),
        prepare,
        foreground(c, s, plans, t) {
          const [a, b] = plans;
          if (
            !a?.pose ||
            !b?.pose ||
            !a.arrivals[1] ||
            !b.arrivals[1] ||
            t < a.start ||
            t < b.start ||
            t >= a.start + a.duration ||
            t >= b.start + b.duration
          )
            return;
          const age = t - Math.max(a.start + a.arrivals[1], b.start + b.arrivals[1]);
          c.save();
          c.lineCap = c.lineJoin = 'round';
          paint(c, a.pose, b.pose, age, t);
          c.restore();
        },
      },
      cast,
    );
  }
  function prepareGlide(spec, i) {
    const onPose = spec.onPose;
    spec.onPose = (p) => {
      if (p.y < 840 && p.action === 'walk') p.walking *= 0.08;
      onPose(p);
    };
  }
  show(
    'apple',
    'Ёж и яблоко с доставкой',
    [9, 14, 'clear'],
    'Август–октябрь, тёплый день до снега.',
    (s) => warm(s) && s.night < 0.4 && s.month >= 8 && s.month <= 10,
    [
      role('squirrel', 5, [
        [64, 935],
        [383, 964, 'look', 1, 1],
        [383, 964, 'jump', 0.7, 1],
        [383, 964, 'look', 4, 1],
        [68, 932],
      ]),
      role('hedgehog', 5, [
        [161, 981],
        [484, 967, 'sniff', 2.1, -1],
        [484, 967, 'jump', 0.47, -1],
        [484, 967, 'look', 1, -1],
        [115, 980],
        [14, 975],
      ]),
    ],
    (c, a, b, t) => {
      const u = clamp((t - 1.17) / 1.03),
        x = mix(a.x + 16, b.x - 4, u);
      const y = mix(a.y - 13 - a.jump, b.y - 29 - b.jump, u) - 4 * u * (1 - u) * 55;
      c.save();
      c.translate(x, y);
      c.rotate(u * PI * 2 + 0.15 * sin(t * 4));
      line(c, wood, 2, 0, -6, 3, -13);
      spot(c, '#639345', 6, -11, 5, 2.4, -0.4);
      spot(c, red, -3, 0, 6.5, 8, -0.25);
      spot(c, '#eb553a', 3, 0, 6.4, 8, 0.24);
      spot(c, '#ffbf84', -4, -3, 1.9, 3, 0.5);
      c.restore();
      burst(c, b.x, b.y - 31, t - 2.2, 6, honey);
    },
  );

  show(
    'honey',
    'Медвежонок, соты и сердитые пчёлы',
    [7, 14, 'clear'],
    'Летний день, берег без снега.',
    (s) => warm(s) && s.month >= 6 && s.month <= 8 && s.night < 0.4,
    [
      role(
        'bear',
        5,
        [
          [48, 970],
          [399, 954, 'sniff', 2.5, 1],
          [399, 954, 'jump', 0.61, -1],
          [108, 965],
          [32, 967],
        ],
        { size: 0.8 },
      ),
      role('squirrel', 5, [
        [108, 938],
        [513, 960, 'look', 1.9, -1],
        [513, 960, 'jump', 0.5, -1],
        [598, 980, 'look', 1, -1],
        [138, 939],
      ]),
    ],
    (c, a, b, t) => {
      if (t < -4.8) return;
      const x = 447,
        y = 945;
      const wobble = 2 * sin(t * 17) * clamp(t) * clamp(2.5 - t);
      c.save();
      c.translate(x + wobble, y);
      for (let i = 0; i < 4; i++) spot(c, i % 2 ? '#e49731' : '#f3b649', 0, -i * 5, 12 - i * 1.7, 4.2);
      spot(c, wood, 4, -3, 3, 4);
      line(c, '#fff598', 2, -6, -13, -6, -6, -9, -5, -9, 1);
      c.restore();
      const u = clamp((t - 1.25) / 1.7);
      const shoo = Interaction.influence?.(x, y, 130) || 0;
      for (let i = 0; i < 7; i++) {
        const r = 15 + 13 * u + shoo * 26;
        const xx = mix(x, a.x + 20, u) + r * sin(i * 7 + t * 4);
        const yy = mix(y - 24, a.y - 42, u) + 0.6 * r * cos(i * 5 + t * 6);
        spot(c, '#fff8daa6', xx, yy - 3, 3.4, 1.8, sin(t * 32));
        spot(c, ink, xx, yy, 3.7, 2.3);
        line(c, honey, 1.8, xx, yy - 1.5, xx, yy + 1.5);
      }
      burst(c, a.x, a.y - 46, t - 2.45, 5, cream);
    },
  );
  show(
    'juggle',
    'Жонглёры из дубовой рощи',
    [10, 12, 'clouds'],
    'Осень, светло и ещё нет снега.',
    (s) => warm(s) && s.month >= 9 && s.month <= 11 && s.night < 0.4,
    [
      role('squirrel', 4, [
        [67, 936],
        [378, 949, 'look', 5.5, 1],
        [378, 949, 'jump', 0.62, 1],
        [71, 929],
      ]),
      role(
        'squirrel',
        4,
        [
          [120, 978],
          [509, 959, 'look', 6, -1],
          [509, 959, 'jump', 0.6, -1],
          [109, 972],
        ],
        { size: 0.93 },
      ),
    ],
    (c, a, b, t) => {
      for (let i = 0; i < 3; i++) {
        const f = clamp((t - 0.29 * i) / 5.05) * 6,
          u = (1 - cos(f * PI)) / 2;
        const x = mix(a.x + 13 * a.direction, b.x + 13 * b.direction, u);
        const lift = 51 + i * 12 + 14 * (Interaction.influence?.(x, a.y - 60, 80) || 0);
        const y = mix(a.y - a.jump, b.y - b.jump, u) - 12 - Math.abs(sin(f * PI)) * lift;
        nut(c, x + (i - 1) * 7, y - i * 3.5, f * PI + i);
      }
      burst(c, a.x, a.y - 25, t - 5.58, 7, honey);
    },
  );

  show(
    'alarm',
    'Сова проспала барабанную дробь',
    [6, 8, 'clear'],
    'Раннее утро до 10 часов.',
    (s) => s.date.getHours() >= 5 && s.date.getHours() < 10 && s.night < 0.5,
    [
      role('owl', 4, [
        [12, 641],
        [389, 951, 'sniff', 3, 1],
        [389, 951, 'jump', 0.76, 1],
        [389, 951, 'look', 1.65, 1],
        [655, 689],
        [1123, 541],
        [1910, 437],
      ]),
      role(
        'woodpecker',
        4,
        [
          [25, 821],
          [464, 959, 'look', 1, -1],
          [464, 959, 'sniff', 2.2, -1],
          [464, 959, 'jump', 0.63, -1],
          [34, 662],
        ],
        { behavior: 'peck' },
      ),
    ],
    (c, a, b, t) => {
      if (t < 0) return;
      if (t < 3) {
        for (const side of [-1, 1]) {
          const x = a.x + side * 5.9,
            y = a.y - 30.7;
          spot(c, '#edd6ad', x, y, 4.3, 4);
          line(c, ink, 1.4, x - 3, y, x, y + 1.3, x + 3, y);
        }
        for (let i = 0; i < 2; i++) {
          const u = (t * 0.8 + i * 0.5) % 1,
            x = a.x - 4 - 15 * u,
            y = a.y - 44 - 19 * u,
            r = 2 + 3 * u;
          line(c, ink, 1.65, x - r, y - r, x + r, y - r, x - r, y + r, x + r, y + r);
        }
      }
      if (t > 1 && t < 3.2) {
        const q = ((t - 1) * 3.9) % 1;
        for (let i = 0; i < 3; i++)
          line(c, honey, 1.8, b.x - 16, b.y - 20, b.x - 16 - q * (9 + 4 * i), b.y - 20 + q * (i - 1) * 10);
      }
      burst(c, a.x, a.y - 50, t - 3, 8, honey);
    },
  );

  show(
    'slide',
    'Керлинг шишкой на первом льду',
    [12, 12, 'clear'],
    'Днём, на открытом льду.',
    (s) => ice(s) && s.night < 0.4,
    [
      role(
        'squirrel',
        5,
        [
          [118, 922],
          [527, 803, 'look', 1.1, 1],
          [527, 803, 'jump', 0.5, 1],
          [630, 801, 'look', 2.6, 1],
          [106, 924],
        ],
        { canTrack: false },
      ),
      role(
        'hare',
        5,
        [
          [102, 945],
          [765, 800, 'look', 2.79, -1],
          [765, 800, 'jump', 0.65, -1],
          [871, 797, 'look', 1.5, -1],
          [112, 937],
        ],
        { canTrack: false },
      ),
    ],
    (c, a, b, t) => {
      const u = clamp((t - 1.28) / 1.68),
        hit = clamp((t - 2.96) / 1.82);
      const x = mix(a.x + 21, b.x - 21, u) + 24 * hit,
        y = mix(a.y, b.y, u) - 6;
      if (t >= 0 && t < 5) {
        line(c, '#f6fcffc9', 1.5, 545, 804, x, 800);
        spot(c, '#5a729067', x, y + 7, 12, 2);
        c.save();
        c.translate(x, y);
        c.rotate(u * 11 + hit * 4);
        spot(c, wood, 0, 0, 10, 5.7);
        for (let i = 0; i < 4; i++) spot(c, '#e0a05c', -6 + i * 4, i % 2 ? 2 : -2, 2.5, 2, -0.34);
        c.restore();
      }
      burst(c, b.x - 12, b.y - 5, t - 2.96, 8, '#f3feff');
    },
    prepareGlide,
  );

  show(
    'lights',
    'Светлячки зажигают фонарик ежа',
    [7, 22, 'clear'],
    'Тёплый летний вечер после заката.',
    (s) => warm(s) && s.month >= 6 && s.month <= 8 && s.night > 0.27,
    [
      role('hedgehog', 6, [
        [124, 960],
        [418, 959, 'look', 6.6, 1],
        [81, 954],
      ]),
      role('owl', 6, [
        [31, 518],
        [532, 950, 'look', 1.1, -1],
        [532, 950, 'jump', 0.75, -1],
        [532, 950, 'look', 4.3, -1],
        [864, 618],
        [1914, 484],
      ]),
    ],
    (c, a, b, t) => {
      const x = a.x - 5,
        y = a.y - 34,
        u = clamp((t - 1.15) / 3.5),
        lit = clamp((t - 3.8) * 1.2);
      line(c, wood, 2, x - 4, y + 13, x - 4, y - 8, x + 3, y - 8, x + 3, y - 5);
      spot(c, '#bad2cdaf', x + 3, y, 6, 7);
      line(c, ink, 2, x - 2, y - 6, x + 8, y - 6);
      line(c, ink, 2, x - 2, y + 6, x + 8, y + 6);
      spot(c, '#ffdf7640', x + 3, y, 23 * lit, 23 * lit);
      spot(c, '#fffca4', x + 3, y, 4 * lit, 5 * lit);
      for (let i = 0; i < 14; i++) {
        const q = clamp(u * 1.7 - i * 0.05),
          angle = i * 3.2 + t * 2;
        const xx = mix(b.x, x + 3, q),
          yy = mix(b.y - 44, y, q) - sin(q * PI) * 45;
        const r = (1 - q) * (29 + 20 * (Interaction.influence?.(xx, yy, 100) || 0)) + 3;
        const fx = xx + r * cos(angle),
          fy = yy + r * 0.72 * sin(angle);
        spot(c, '#def97038', fx, fy, 5);
        spot(c, '#ffffaf', fx, fy, 1.6 + 0.5 * cos(t * 5 + i));
      }
    },
  );

  show(
    'sneeze',
    'Одуванчик щекочет нос зайцу',
    [5, 12, 'clear'],
    'Май или июнь, тёплый светлый день.',
    (s) => warm(s) && [5, 6].includes(s.month) && s.night < 0.4,
    [
      role('hare', 4, [
        [104, 983],
        [425, 962, 'sniff', 2.4, 1],
        [425, 962, 'jump', 0.56, -1],
        [425, 962, 'look', 2, 1],
        [77, 976],
      ]),
      role('squirrel', 4, [
        [135, 928],
        [530, 955, 'look', 3.4, -1],
        [530, 955, 'jump', 0.61, 1],
        [720, 1011],
        [1776, 1016],
      ]),
    ],
    (c, a, b, t) => {
      const x = 455,
        y = 938;
      line(c, '#668648', 2, x - 7, y + 26, x - 2, y + 10, x, y);
      spot(c, '#699c40', x - 9, y + 17, 8, 2.3, 0.6);
      spot(c, honey, x, y, 3);
      for (let i = 0; i < 23; i++) {
        const f = i * 2.4,
          u = clamp((t - 2.39 - i * 0.009) / (2.3 + 0.42 * sin(i)));
        if (u === 1) continue;
        const xx = x + 9 * sin(f) + u * (85 + 48 * sin(i * 4));
        const yy =
          y +
          9 * cos(f) -
          u * (22 + 42 * cos(i)) +
          7 * u * sin(t * 3 + i) -
          12 * (Interaction.influence?.(xx, y, 80) || 0) * u;
        line(c, '#fff7dfb5', 0.85, xx, yy, xx - sin(f) * 7, yy - cos(f) * 7);
        spot(c, cream, xx, yy, 2.7, 1.7, f);
      }
      burst(c, a.x + 20, a.y - 31, t - 2.4, 5, cream);
    },
  );

  show(
    'sled',
    'Белка на санках за косулей',
    [1, 13, 'clouds'],
    'Днём, на берегу глубокий снег.',
    (s) => s.ground > 0.35 && s.night < 0.45,
    [
      role('deer', 4, [
        [149, 933],
        [473, 961, 'look', 2, -1],
        [1073, 963, 'look', 1.8, -1],
        [1823, 960],
      ]),
      role(
        'squirrel',
        4,
        [
          [54, 920],
          [378, 948, 'look', 1.25, 1],
          [378, 948, 'jump', 0.75, 1],
          [978, 950, 'jump', 0.68, 1],
          [978, 950, 'look', 1.12, 1],
          [1728, 947],
        ],
        { canTrack: false },
      ),
    ],
    (c, a, b, t) => {
      const x = b.x,
        y = b.y + 5;
      const slack = clamp(1 - a.walking);
      line(c, '#70412c', 1.9, x + 21, y - 3, (x + a.x) / 2, y - 7 + 8 * slack, a.x, a.y - 34);
      line(c, '#bd4236', 3, x - 25, y - 5, x + 22, y - 5);
      line(c, wood, 2, x - 15, y - 4, x - 12, y + 6, x + 12, y + 6, x + 15, y - 4);
      line(c, '#5b7588', 2.4, x - 24, y + 7, x + 21, y + 7, x + 29, y + 2, x + 28, y - 2);
      line(c, cream, 1.3, x - 23, y + 6, x + 19, y + 6);
      if (a.walking > 0.3)
        for (let i = 0; i < 8; i++) {
          const u = (t * 2.4 + i * 0.126) % 1;
          spot(c, '#f6ffffc2', x - 18 - 37 * u, y + 5 - 12 * sin(PI * u), 1.9 - u);
        }
    },
    (spec, i) => {
      if (i !== 1) return;
      const onPose = spec.onPose;
      spec.onPose = (p) => {
        p.walking = 0;
        onPose(p);
      };
    },
  );
})();

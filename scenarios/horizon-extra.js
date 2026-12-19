'use strict';
(() => {
  const { sin, cos, PI } = Math;
  const tau = 2 * PI;
  const ink = '#304858',
    cream = '#fff1d2',
    amber = '#edaf58',
    red = '#aa5345';
  const day = (s) => s.night < 0.35 && ['clouds', 'clear'].includes(s.kind);
  const shore = (s) => day(s) && !s.frozen && s.wind < 7;
  const wild = (s) => shore(s) && s.wildlife;
  const town = () => World.rules('village').enabled !== false || World.rules('sunflash').enabled !== false;
  const cabins = () => World.rules('firewatch').enabled !== false;
  function line(c, color, width, ...points) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let j = 2; j < points.length; j += 2) c.lineTo(points[j], points[j + 1]);
    c.stroke();
  }
  function oval(c, color, x, y, w, h = w, a = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, a, 0, tau);
    c.fill();
  }
  function wake(c, t, length) {
    for (const side of [-1, 1]) {
      const foam = 1.8 + 0.7 * sin(4 * t);
      line(c, '#f0f7f899', 1, -2, 0, -length * 0.5, side * foam, -length, side * foam * 1.8);
      line(c, '#405c745e', 1, -6, 1, -length * 0.8, 1 + side * foam);
    }
  }
  function ripple(c, x, y, age) {
    if (age < 0 || age > 1) return;
    c.save();
    c.globalAlpha *= 1 - age;
    c.strokeStyle = '#e4f6ff';
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(x, y, 2 + 22 * age, 1 + age * 4, 0, 0, tau);
    c.stroke();
    c.restore();
  }
  function register(key, title, sample, condition, when, duration, paint) {
    World.register({
      id: 'far_' + key,
      title,
      sample,
      condition,
      when,
      group: 'horizon',
      delay: [19, 58],
      cooldown: [260, 520],
      start() {
        return {
          duration,
          draw(c, s, t) {
            if (t >= duration || !when(s)) return false;
            c.save();
            c.lineJoin = c.lineCap = 'round';
            c.globalAlpha *= Math.min(0.92, t / 2, (duration - t) / 2);
            paint(c, s, t, t / duration);
            c.restore();
            return true;
          },
        };
      },
    });
  }

  register(
    'orbit',
    'Цепочка спутников над бухтой',
    [9, 22, 'clear'],
    'Ясная ночь.',
    (s) => s.night > 0.6 && s.kind === 'clear',
    47,
    (c, s, t, u) => {
      for (let i = 0; i < 8; i++) {
        const f = u - i * 0.012 - i * i * 0.0006;
        const x = 170 + f * 1800,
          y = 240 - 166 * sin(PI * f);
        const pulse = Math.max(0, cos(0.63 * t - i * 0.47)) ** 12;
        oval(c, '#afd9ff21', x, y, 3 + pulse * 3);
        oval(c, '#effbff', x, y, 0.93 + pulse * 0.55);
      }
    },
  );

  register(
    'jet',
    'Два следа высотного лайнера',
    [2, 12, 'clear'],
    'Ясный день с хорошей видимостью.',
    (s) => day(s) && s.kind === 'clear',
    52,
    (c, s, t, u) => {
      c.translate(2010 - 2140 * u, 92 + 96 * u);
      c.rotate(-0.045);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 42; i++) {
          const y = side * (2 + i * 0.17) + sin(i * 0.23 + t * 0.3) * i * 0.08;
          c.save();
          c.globalAlpha *= 0.65 * (1 - i / 42);
          oval(c, '#ffffff', 12 + i * 9, y, 6 + i * 0.12, 0.72 + i * 0.09);
          c.restore();
        }
        line(c, '#e2eff9', 1.9, -2, 0, 4, 6 * side);
      }
      line(c, '#92a2af', 2.5, -8, 0, 7, 0, 9, -3);
      line(c, cream, 1.3, -8, -0.7, 6, -0.7);
      oval(c, red, 8, -2, 1.3);
    },
  );

  register(
    'sonde',
    'Подъём метеозонда',
    [4, 13, 'clouds'],
    'Сухой день, ветер слабее 6 м/с.',
    (s) => day(s) && s.wind < 6,
    45,
    (c, s, t, u) => {
      c.translate(425 + 68 * u + u * s.wind * 22, 498 - u * 558);
      c.scale(1 - 0.5 * u, 1 - 0.5 * u);
      c.rotate(0.1 * sin(t * 0.67));
      oval(c, '#f0f2ed', 0, -10, 10, 12);
      oval(c, '#ffffff', -3, -14, 3, 4);
      line(c, '#728598', 0.9, 0, 1, 0, 15, -3, 21, 0, 27, 3, 21, 0, 15);
      line(c, red, 2, -3, 21, 3, 21);
      line(c, ink, 1, 0, 27, 0, 33);
      line(c, amber, 4, -1, 34, 1, 34);
    },
  );

  register(
    'silver',
    'Серебристые волны верхних облаков',
    [6, 23, 'clear'],
    'С мая по июль, после захода солнца, без облачности.',
    (s) => s.kind === 'clear' && [5, 6, 7].includes(s.month) && s.night > 0.35,
    68,
    (c, s, t, u) => {
      c.translate(280 + 94 * u, 136);
      for (let i = 0; i < 23; i++) {
        const x = (i * 103) % 618,
          y = 26 * sin(i * 2.05) - x * 0.105;
        const lift = 15 + 8 * sin(i + t * 0.15);
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(x + 84, y - lift, x + 111, y + lift, x + 252, y - 26);
        c.bezierCurveTo(x + 106, y + lift + 5, x + 90, y - lift + 4, x, y);
        c.fillStyle = i % 3 ? '#ace4ff35' : '#defaff5b';
        c.fill();
      }
    },
  );

  register(
    'formation',
    'Пилотажная тройка расходится веером',
    [8, 14, 'clear'],
    'Летний ясный день, ветер слабее 7 м/с.',
    (s) => day(s) && s.kind === 'clear' && s.wind < 7 && [6, 7, 8].includes(s.month),
    25,
    (c, s, t, u) => {
      for (const j of [-1, 0, 1]) {
        const f = u - Math.abs(j) * 0.024;
        const altitude = (v) => 202 + j * (15 + 355 * Math.max(0, v - 0.36) ** 2);
        c.save();
        c.translate(f * 2140 - 100, altitude(f));
        for (let i = 1; i < 26; i++) {
          const dy = altitude(f - i * 0.004) - altitude(f);
          c.globalAlpha *= 0.932;
          oval(c, '#fff9ec', -8 - 8.56 * i, dy, 6, 0.7 + i * 0.12);
        }
        c.restore();
        const x = f * 2140 - 100,
          y = altitude(f);
        line(c, ink, 2.7, x - 9, y - 3, x - 7, y, x + 8, y);
        line(c, red, 2, x - 3, y - 5, x + 2, y, x - 4, y + 5);
        oval(c, cream, x + 4, y - 1, 2, 1);
      }
    },
  );

  // Anchors match Horizon.farBank. These scenes require their host structures.
  register(
    'kindling',
    'Растопка печей в лесных домиках',
    [1, 10, 'clouds'],
    'У лесных домиков холоднее +5 °C, ветер слабее 9 м/с.',
    (s) => cabins() && s.climate < 5 && s.wind < 9 && s.kind !== 'storm',
    58,
    (c, s, t) => {
      for (let j = 0; j < 3; j++) {
        const x = 508 + 21 * j,
          y = 694 + (j % 2) * 4;
        if (t < 6 * j) continue;
        for (let i = 0; i < 19; i++) {
          const age = ((t - j * 6) * 0.11 + i / 19) % 1;
          if (age > (t - j * 6) * 0.11) continue;
          const dx = age * (3 * s.wind + 3 * sin(7 * age + t * 0.48));
          oval(c, '#e2e7ed29', x + dx, y - 34 * age, 1 + age * 3, 2.4);
        }
      }
    },
  );

  register(
    'sledpost',
    'Почта на санках у лесных домиков',
    [1, 13, 'clouds'],
    'Светлый день, у лесных домиков лежит снег.',
    (s) => cabins() && day(s) && s.ground > 0.4,
    28,
    (c, s, t, u) => {
      const x = 492 + 85 * u,
        y = 719 + (Math.max(0, x - 561) * 8) / 29;
      const z = 1.8 * sin(6 * t);
      line(c, ink, 1.15, x - z, y, x, y - 3, x + z, y);
      line(c, red, 2.8, x, y - 3, x + 0.7, y - 6);
      oval(c, amber, x + 1, y - 8, 1.5);
      line(c, ink, 0.8, x, y - 5, x - 7, y - 1);
      line(c, ink, 1, x - 16, y, x - 8, y, x - 6, y - 1);
      line(c, '#a77748', 3.8, x - 14, y - 2.6, x - 10, y - 2.6);
      line(c, cream, 1, x - 12, y - 4, x - 12, y - 1);
    },
  );

  register(
    'belfry',
    'Голуби взлетают с колокольни',
    [5, 12, 'clear'],
    'Светло, сухо, включены деревня и животные.',
    (s) => town() && day(s) && s.wildlife,
    24,
    (c, s, t) => {
      for (let i = 0; i < 9; i++) {
        const a = Math.max(0, t - i * 0.24);
        const x = 1111 + i + (17 + i * 1.3) * a + 13 * sin(a);
        const y = 682 - (39 + 8 * i) * Math.min(1, a / 5) - 4 * a - 7 * sin(a);
        const flap = a ? (1.8 + i * 0.2) * sin(15 * a + i) : 0;
        line(c, ink, 1.2, x - 2, y + flap, x, y, x + 2, y + flap * 0.7);
      }
    },
  );

  register(
    'quay',
    'Велосипедисты на дальней набережной',
    [5, 14, 'clear'],
    'Ясно или облачно, набережная открыта и на земле нет снега.',
    (s) => town() && day(s) && s.ground < 0.12,
    20,
    (c, s, t, u) => {
      for (let i = 0; i < 3; i++) {
        const x = 1072 + 83 * u - i * 17,
          y = 725;
        for (const dx of [-3, 3]) {
          oval(c, ink, x + dx, y - 2, 2.1);
          oval(c, s.palette[5], x + dx, y - 2, 1.25);
        }
        line(c, cream, 0.8, x - 3, y - 2, x, y - 4, x + 3, y - 2);
        line(c, ink, 1, x - 1, y - 5, x + sin(t * 6 + i), y - 2);
        line(c, [amber, red, ink][i], 2.3, x - 1, y - 5, x + 0.5, y - 7, x + 3, y - 5);
        oval(c, ink, x + 1, y - 9, 1.4);
      }
    },
  );

  register(
    'dam',
    'Бобр тащит ветку через заводь',
    [6, 10, 'clouds'],
    'Открытая вода, тихий сухой день, включены животные.',
    wild,
    32,
    (c, s, t, u) => {
      c.translate(541 + u * 192, 789 + 6 * sin(PI * u) + sin(t * 3) * 0.4);
      wake(c, t, 31);
      oval(c, '#684f3f', -4, -1, 9, 3);
      oval(c, '#806045', 4, -3, 5, 4);
      oval(c, '#523e32', 2, -7, 1.4);
      oval(c, ink, 6, -4.5, 0.85);
      line(c, '#75533a', 1.5, 4, 3, 9, -2, 19, -11);
      line(c, '#75533a', 1, 13, -6, 13, -12);
      oval(c, '#657e53', 19, -11, 3, 1.3, -0.7);
      oval(c, '#87a365', 13, -12, 2.8, 1.1, 0.9);
    },
  );

  register(
    'grebes',
    'Поганки танцуют на воде',
    [5, 11, 'clear'],
    'Апрель или май, тихий день, животные включены, вода открыта.',
    (s) => wild(s) && [4, 5].includes(s.month),
    25,
    (c, s, t, u) => {
      const dance = sin(PI * u) ** 4;
      for (const side of [-1, 1]) {
        const x = 884 + side * (41 - 32 * sin(PI * u));
        ripple(c, x, 788, (t * 0.67) % 1);
        c.save();
        c.translate(x, 788);
        c.scale(-side, 1);
        oval(c, ink, -3, -2, 7, 2.8, -0.65 * dance);
        const h = 9 + 4 * dance + 1.7 * sin(t * 5) * dance;
        line(c, cream, 2.6, 0, -2, 2, -h);
        oval(c, red, 2, -h, 3, 2.6);
        line(c, ink, 1.6, -1, -h - 3, 2, -h - 1, 4, -h - 2);
        line(c, amber, 1, 4, -h, 7, -h);
        c.restore();
      }
    },
  );

  register(
    'diver',
    'Баклан ныряет за рыбой',
    [8, 12, 'clear'],
    'Тихий сухой день, вода открыта, животные включены.',
    wild,
    20,
    (c, s, t) => {
      const x = 580 + 7 * t;
      ripple(c, 629, 811, (t - 7) / 4);
      ripple(c, 664, 811, (t - 12) / 4);
      if (t > 7 && t < 12) return;
      const above = Math.min(1, Math.max(7 - t, t - 12));
      c.translate(x, 811);
      wake(c, t, 18 * above);
      c.scale(1, above);
      oval(c, ink, -2, -2, 8, 3);
      line(c, ink, 3.4, 3, -2, 5, -10, 4, -13, 7, -14);
      line(c, amber, 1.6, 7, -14, 12, -13);
      if (t > 12 && t < 16) oval(c, '#b8d5db', 10, -12, 4, 1.4, 1.4 + sin(t * 13) * 0.2);
    },
  );

  register(
    'sup',
    'Сапбордист пересекает плёс',
    [7, 14, 'clear'],
    'Открытая вода, теплее +17 °C и ветер слабее 4 м/с.',
    (s) => shore(s) && s.climate > 17 && s.wind < 4,
    37,
    (c, s, t, u) => {
      c.translate(545 + u * 409, 780 + sin(PI * u) * 8);
      const stroke = sin(2.7 * t),
        reach = 3 + stroke * 3;
      wake(c, t, 34);
      line(c, ink, 2.4, -17, 0, 13, 0, 17, -1);
      line(c, '#e7b360', 1.8, -16, -1, 12, -1, 17, -2);
      line(c, ink, 2.3, -3, -2, 0, -10, 3, -2);
      line(c, red, 4, 0, -10, reach / 2, -16);
      oval(c, '#be8658', reach / 2, -19, 2.4);
      line(c, cream, 1.6, reach / 2 - 2, -21, reach / 2 + 4, -21);
      line(c, '#be8658', 1.8, reach / 2, -15, reach + 2, -12);
      line(c, ink, 1.2, 5, -17, 5 + stroke * 10, 3);
      oval(c, ink, 5 + stroke * 10, 3, 1.7, 3, -stroke * 0.45);
    },
  );

  register(
    'iceboat',
    'Буер на зеркальном льду',
    [1, 14, 'clouds'],
    'Светло, лёд открыт, ветер от 3 до 9 м/с.',
    (s) => day(s) && s.frozen && s.iceCover < 0.8 && s.wind >= 3 && s.wind <= 9,
    18,
    (c, s, t, u) => {
      c.translate(537 + 422 * u, 788 + 10 * sin(t * 0.3));
      oval(c, '#496f8d55', -3, 1, 20, 2.4);
      for (const x of [-11, 11]) line(c, ink, 1.4, x - 4, 0, x + 4, 0, x + 5, -1);
      line(c, red, 2.4, -11, -2, 12, -2);
      line(c, ink, 1.3, 4, -2, 4, -33);
      c.beginPath();
      c.moveTo(3, -32);
      c.quadraticCurveTo(-11 - sin(t * 3), -21, -13, -6);
      c.lineTo(3, -6);
      c.fillStyle = '#f5dfb1';
      c.fill();
      line(c, red, 2, -7, -16, 2, -19);
      line(c, ink, 3, -6, -3, -8, -7);
      oval(c, amber, -8, -9, 2.4);
    },
  );
})();

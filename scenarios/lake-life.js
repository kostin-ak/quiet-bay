'use strict';
// Small, seekable vignettes in the open channel and above the distant ridge.
(() => {
  const { sin, cos, PI } = Math;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ink = '#283e50',
    snow = '#f1eee1',
    foam = '#dcf6ff97',
    amber = '#eb9847';
  function dot(c, color, x, y, rx, ry = rx, a = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, a, 0, 2 * PI);
    c.fill();
  }
  function line(c, color, width, x, y, ...points) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.stroke();
  }
  function place(c, x, y, scale, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, Math.abs(scale));
  }
  function ring(c, x, y, u) {
    if (u < 0 || u >= 1) return;
    c.save();
    c.globalAlpha *= 1 - u;
    c.beginPath();
    c.ellipse(x, y, 2 + 22 * u, 1 + u * 4, 0, 0, 2 * PI);
    c.strokeStyle = foam;
    c.lineWidth = 1;
    c.stroke();
    c.restore();
  }
  function wake(c, t, r = 15) {
    dot(c, '#20395555', 0, 2, r, 2);
    line(c, foam, 1, r, 1, r * 0.6, 2, -r, 2, -r * 2, 4 + sin(t * 3));
    line(c, foam, 0.8, -r * 0.8, -1, -r * 1.9, -3);
  }
  const weather = { clear: 'ясно', clouds: 'облачно', rain: 'дождь', snow: 'снег' };
  const months = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  function event(id, title, sample, duration, habitat, wild, paint) {
    const [month, hour, sky] = sample;
    const air = habitat === 'air',
      ice = habitat === 'ice';
    const area = air ? 'Над горами' : ice ? 'На льду' : 'На открытой воде';
    World.register({
      id: 'lake_' + id,
      title,
      sample,
      group: air ? 'sky' : ice ? 'ice' : 'lake',
      condition:
        area +
        ', ' +
        months[month - 1] +
        ' ± 1 мес., ' +
        hour +
        ':00 ± 2 ч, ' +
        weather[sky] +
        ', ветер до 10 м/с.' +
        (wild ? ' Звери включены.' : ''),
      when(s) {
        const dm = Math.abs(s.month - month),
          dh = Math.abs(s.date.getHours() - hour);
        return (
          (dm <= 1 || dm === 11) &&
          (dh <= 2 || dh >= 22) &&
          s.kind === sky &&
          s.wind <= 10 &&
          (air || !!s.frozen === ice) &&
          (!wild || s.wildlife)
        );
      },
      delay: [20, 55],
      cooldown: [140, 320],
      start() {
        return {
          duration,
          draw(c, s, t) {
            const u = clamp(t / duration);
            c.save();
            c.lineCap = c.lineJoin = 'round';
            c.globalAlpha *= clamp(t / 1.6) * clamp((duration - t) / 1.6);
            paint(c, t, u);
            c.restore();
            return t < duration;
          },
        };
      },
    });
  }

  event('swans', 'Лебеди ведут птенца через протоку', [6, 8, 'clear'], 34, 'water', true, (c, t, u) => {
    for (let i = 0; i < 3; i++) {
      place(c, 542 + 422 * u - 45 * i, 782 + 8 * i + 2 * sin(t * 0.7 + i), i === 1 ? 0.48 : 0.85);
      wake(c, t);
      const plumage = i === 1 ? '#b6b3aa' : snow,
        bend = Math.pow(Math.max(0, sin(t * 0.7 + i * 2)), 6);
      dot(c, plumage, 0, -3, 16, 6);
      dot(c, '#cad7dc', -5, -6, 12, 4, 0.3);
      dot(c, plumage, -7, -8, 10, 2, 0.32);
      place(c, 10, -5, 1, bend * 0.92);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(10, -4, -7, -18, 5, -19);
      c.lineWidth = 4;
      c.strokeStyle = plumage;
      c.stroke();
      dot(c, plumage, 6, -19, 4, 3);
      line(c, amber, 2.4, 9, -19, 13, -17);
      dot(c, ink, 7, -20, 0.9);
      c.restore();
      c.restore();
    }
  });
  event('grebe', 'Чомга ныряет за мальком', [5, 15, 'clouds'], 19, 'water', true, (c, t, u) => {
    const x = 536 + 380 * u,
      y = 797;
    const dive = clamp((t - 6) / 1.2) - clamp((t - 11) / 1.1);
    ring(c, 676, y, (t - 6.8) / 3);
    ring(c, 760, y, (t - 11.2) / 2);
    if (dive === 1) return;
    place(c, x, y, 1);
    c.beginPath();
    c.rect(-24, -35, 55, 36);
    c.clip();
    c.translate(0, dive * 23);
    c.rotate(dive * (t < 10 ? 1 : -1));
    dot(c, '#473e3c', 0, 0, 14, 6);
    line(c, snow, 5, 8, -2, 11, -14);
    dot(c, '#9c512c', 11, -14, 6, 5);
    dot(c, ink, 11, -18, 6, 2);
    line(c, ink, 2, 8, -18, 5, -22);
    line(c, '#dfaa89', 1.8, 15, -15, 23, -14);
    dot(c, snow, 13, -16, 1);
    if (t > 11) dot(c, '#abd6d8', 20, -13, 1.6, 5, 0.3);
    c.restore();
  });
  function swimmer(c, t, beaver) {
    wake(c, t, 12);
    dot(c, beaver ? '#573935' : '#79472f', -5, -1, 12, 4);
    dot(c, '#845238', 8, -4, 7, 6);
    dot(c, '#422d2e', 5, -9, 2);
    dot(c, '#e0ac79', 13, -3, 4, 2.8);
    dot(c, ink, 16, -5, 1.5);
    dot(c, ink, 10, -6, 1.3);
    dot(c, snow, 10.4, -6.5, 0.5);
    if (beaver) {
      line(c, '#76452d', 2, 1, -10, 14, -3, 32, 0);
      line(c, '#915736', 1.4, 23, -1, 29, -7);
      dot(c, '#b4af4d', 30, -8, 4, 1.8, -0.65);
      dot(c, '#78924d', 34, -1, 4, 2, -0.34);
    } else line(c, '#efd3a7', 0.7, 12, -3, 19, -1);
  }
  event('otters', 'Выдры наперегонки', [7, 18, 'clouds'], 20, 'water', true, (c, t, u) => {
    for (let i = 0; i < 2; i++) {
      place(c, 920 - 375 * u + 32 * sin(t * 0.5 + i * PI), 786 + 16 * i + 3 * cos(t), -0.86);
      swimmer(c, t + i, false);
      c.restore();
    }
  });
  event('beaver', 'Бобр тащит ветку в заводь', [9, 18, 'clear'], 29, 'water', true, (c, t, u) => {
    place(c, 510 + 410 * u, 802 + 3 * sin(t * 0.5), 1);
    swimmer(c, t, true);
    c.restore();
  });
  event('shoal', 'Серебристый косяк расступается', [7, 12, 'clear'], 14, 'water', true, (c, t, u) => {
    const split = Math.pow(sin(u * PI), 8);
    for (let i = 0; i < 18; i++) {
      const x = 480 + 440 * u + (i % 6) * 14 + 6 * sin(i * 7),
        y = 793 + 10 * cos(i * 4) + (i % 2 ? 1 : -1) * 15 * split;
      dot(c, '#14455477', x, y, 6, 1.6, 0.2 * sin(t * 7 + i));
      dot(c, '#dbf6e799', x + 2, y - 1, 2 + sin(t * 5 + i), 0.65);
    }
    ring(c, 738, 793, (t - 6) / 3);
  });
  event('dragonflies', 'Стрекозы у самой воды', [7, 14, 'clear'], 18, 'water', true, (c, t, u) => {
    for (let i = 0; i < 3; i++) {
      const a = t * 0.86 + 2 * i;
      place(
        c,
        730 + 124 * cos(a) + 24 * sin(3 * a),
        774 + 15 * sin(a * 2),
        cos(a + 1.57) > 0 ? 1 : -1,
        0.15 * sin(a),
      );
      line(c, ink, 2, -11, 0, 5, 0);
      line(c, i ? '#3cc5bc' : '#e39a45', 1.5, -9, -1, 2, -1);
      dot(c, ink, 6, 0, 2);
      for (const k of [-1, 1]) dot(c, '#edffffb3', -1, -2, 7, 1.5, k * (0.45 + 0.5 * cos(t * 32 + i)));
      c.restore();
    }
  });
  event('mayflies', 'Золотая мошкара в вечернем свете', [8, 19, 'clear'], 22, 'water', true, (c, t) => {
    for (let i = 0; i < 28; i++) {
      const a = i * 32 + t * (1 + (i % 4) * 0.17);
      dot(
        c,
        '#fff4acb3',
        650 + 70 * sin(i * 42) + 15 * sin(a),
        774 + 21 * cos(i * 6) + 9 * cos(a * 2),
        0.9 + 0.4 * sin(a * 5),
      );
    }
  });
  event('darter', 'Зимородок ловит рыбку', [8, 10, 'clear'], 10, 'water', true, (c, t, u) => {
    const x = 450 + 540 * u,
      p = Math.exp(-((t - 5) ** 2) * 1.8);
    place(c, x, 727 + 70 * p, 1, Math.atan(-4.66 * (t - 5) * p));
    dot(c, '#147f98', 0, 0, 10, 4.6);
    dot(c, amber, 3, 2, 7, 3);
    dot(c, '#27506e', 7, -3, 5);
    dot(c, snow, 8, -4, 1);
    dot(c, '#53c2d5', -4, -2, 10, 3, 0.9 * sin(t * 21));
    line(c, ink, 1.6, 10, -3, 22, -2);
    if (t > 5) dot(c, '#aec7ba', 18, -1, 1.4, 5, 0.5);
    c.restore();
    ring(c, 720, 798, (t - 5) / 2.6);
    ring(c, 720, 798, (t - 5.2) / 1.7);
  });
  event(
    'lanterns',
    'Плавучие огоньки с бумажными лепестками',
    [8, 22, 'clear'],
    35,
    'water',
    false,
    (c, t, u) => {
      for (let i = 0; i < 6; i++) {
        place(c, 502 + 180 * u + 49 * i, 784 + 18 * sin(i * 8) + sin(t + i), 0.8 + 0.12 * cos(i));
        const r = 5 + 0.5 * sin(t * 5 + i);
        dot(c, '#ffbb571c', 0, -5, 19, 16);
        dot(c, '#ffbe594a', 0, -5, 10, 10);
        dot(c, '#bc6550', 0, 0, 8, 2.2);
        for (const k of [-1, 1]) dot(c, '#f7ac63', k * 4, -3, 5, 2, k * -0.72);
        dot(c, '#ffefad', 0, -4, 2.6, r);
        for (let j = 0; j < 4; j++)
          dot(c, '#ffbf6988', sin(t * 4 + j), 3 + j * 3, 6 - j + sin(t * 3 + j), 0.8);
        c.restore();
      }
    },
  );
  event('leaves', 'Кленовые листья на водовороте', [10, 15, 'clouds'], 23, 'water', false, (c, t, u) => {
    for (let i = 0; i < 12; i++) {
      const r = 30 + i * 8,
        a = t * 0.57 + i * 3;
      place(c, 670 + 124 * u + r * cos(a), 790 + 0.17 * r * sin(a), 0.8, a * 0.3);
      line(c, '#84432d', 1, -6, 2, 1, 0);
      for (let j = -1; j <= 1; j++) dot(c, i % 2 ? '#df793b' : '#ffc65e', j * 2, 0, 3.8, 1.6, j * 0.85);
      c.restore();
    }
  });
  event('petals', 'Розовый след цветущих яблонь', [5, 13, 'clear'], 23, 'water', false, (c, t, u) => {
    for (let i = 0; i < 28; i++) {
      const x = 475 + 244 * u + i * 8,
        fall = clamp(i * 0.44 - t);
      dot(
        c,
        i % 2 ? '#ffd5ce' : '#fff0e8',
        x + 8 * sin(t + i),
        789 + 9 * sin(i * 3) - fall * 34,
        2.7,
        1.1,
        fall * t + i,
      );
    }
  });
  event('origami', 'Гонка бумажных корабликов', [6, 16, 'clouds'], 27, 'water', false, (c, t, u) => {
    for (let i = 0; i < 3; i++) {
      place(
        c,
        515 + 370 * u + 42 * cos(i * 4 + t * 0.4),
        776 + i * 14 + sin(t * 2 + i),
        0.86,
        0.08 * cos(t + i),
      );
      wake(c, t, 9);
      const color = ['#ffc883', '#f7eadd', '#ef957c'][i];
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(-9, 0);
      c.lineTo(-15, -7);
      c.lineTo(-4, -4);
      c.lineTo(0, -12);
      c.lineTo(5, -4);
      c.lineTo(15, -7);
      c.lineTo(9, 0);
      c.fill();
      line(c, '#85655288', 1, -12, -6, 0, -3, 13, -6);
      c.restore();
    }
  });
  event('skaters', 'Водомерки на тихой глади', [6, 10, 'clouds'], 16, 'water', true, (c, t) => {
    for (let i = 0; i < 4; i++) {
      const q = t + i * 0.36,
        a = Math.floor(q) + clamp((q % 1) * 4);
      const x = 632 + i * 54 + 34 * sin(a),
        y = 790 + 14 * cos(a + i);
      place(c, x, y, 0.83, sin(a));
      dot(c, ink, 0, 0, 4, 1.2);
      for (const k of [-1, 1]) line(c, ink, 0.8, -8, k * 5, 0, 0, 5, k * 6);
      c.restore();
      ring(c, x, y, q % 1);
    }
  });
  event('downpour', 'Полоса дождя пересекает бухту', [9, 12, 'rain'], 18, 'water', false, (c, t, u) => {
    for (let i = 0; i < 24; i++) {
      const age = (t + i * 0.37) % 1;
      ring(c, 509 + (t - age) * 22 + 80 * sin(i * 3), 790 + 19 * cos(i * 4), age);
    }
  });
  event('floes', 'Последние льдинки в протоке', [4, 14, 'clouds'], 38, 'water', false, (c, t, u) => {
    for (let i = 0; i < 8; i++) {
      place(c, 472 + 204 * u + i * 35, 790 + 14 * sin(i * 7), 0.55 + 0.35 * cos(i), 0.1 * sin(t * 0.4 + i));
      dot(c, '#91c1d3', 0, 0, 23, 5);
      dot(c, '#e6f7fa', 0, -2, 22, 4.4);
      line(c, '#aacbdc', 1, -11, -5, -2, -1, 0, -3, 9, -2);
      c.restore();
    }
  });
  event('spindrift', 'Снежный вихрь скользит по льду', [1, 14, 'snow'], 15, 'ice', false, (c, t, u) => {
    for (let i = 0; i < 30; i++) {
      const h = (t * 0.4 + i * 0.317) % 1,
        a = i + 8 * t;
      dot(
        c,
        '#f8ffff90',
        502 + 417 * u + cos(a) * (12 + 32 * h),
        800 - 38 * h + 4 * sin(a),
        2 + h * 4,
        1.2 - h,
      );
    }
  });
  event('frost', 'Ледяные звёздочки под солнцем', [2, 11, 'clear'], 14, 'ice', false, (c, t, u) => {
    for (let i = 0; i < 24; i++) {
      const g = Math.max(0, cos(t * 3 + i * 6.5)) ** 8;
      if (g < 0.08) continue;
      place(c, 526 + i * 17, 791 + 19 * sin(i * 7), g, 0.25);
      line(c, '#fffef0', 1.6, -5, 0, 5, 0);
      line(c, snow, 1.3, 0, -6, 0, 6);
      c.restore();
    }
  });
  event('gliders', 'Парапланы в восходящем потоке', [7, 15, 'clear'], 36, 'air', false, (c, t, u) => {
    for (let i = 0; i < 2; i++) {
      place(
        c,
        410 + 645 * u - 90 * i,
        438 - 94 * u + 34 * sin(t * 0.29 + i * 3),
        0.81,
        0.18 * sin(t * 0.42 + i),
      );
      for (const k of [-1, 1]) line(c, '#34455699', 0.9, k * 23, -6, 0, 23, k * 11, -11);
      c.beginPath();
      c.moveTo(-28, 0);
      c.bezierCurveTo(-26, -23, 26, -23, 28, 0);
      c.quadraticCurveTo(0, -20, -28, 0);
      c.fillStyle = i ? '#dd6d4a' : '#437e97';
      c.fill();
      line(c, snow, 2, -12, -14, -10, -10);
      dot(c, ink, 0, 22, 3, 5);
      dot(c, amber, 0, 17, 2);
      line(c, ink, 2, 0, 25, 6, 26, 9, 29);
      c.restore();
    }
  });
  event('geese', 'Гусиный клин над перевалом', [10, 9, 'clouds'], 30, 'air', true, (c, t, u) => {
    for (let i = -5; i <= 5; i++) {
      const flap = 5 * sin(t * 5 + i * 0.8);
      place(c, -30 + 2210 * u - Math.abs(i) * 34, 349 + i * 14 + 16 * sin(t * 0.4 + i * 0.3), 0.86);
      line(c, ink, 2, -5, 0, 8, 0);
      line(c, ink, 1.6, -10, flap, -4, flap * 0.6, 0, 0, 5, flap * 0.65, 10, flap);
      c.restore();
    }
  });
  event('eagle', 'Беркут кружит над хребтом', [4, 11, 'clear'], 28, 'air', true, (c, t, u) => {
    const a = t * 0.39;
    place(c, 762 + 190 * cos(a), 421 + 65 * sin(a) - 73 * u, 1, Math.atan2(65 * cos(a) - 2.6, -190 * sin(a)));
    dot(c, '#423735', 0, 0, 11, 3.4);
    dot(c, '#ae8354', 9, 0, 4, 2.7);
    line(c, '#483934', 6, -9, 0, -15, 0);
    for (const k of [-1, 1]) {
      line(c, '#3a3234', 6, 1, 0, 4, 13 * k, -2, 26 * k);
      for (let i = 0; i < 4; i++) line(c, ink, 1.8, 0, k * 23, -8 + i * 3, k * (27 + i));
    }
    c.restore();
  });
})();

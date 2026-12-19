'use strict';
// Approximate northern seasonal cycles. Resolve once per outing, never per rendered frame.
window.AnimalYear = (() => {
  const clamp = (x) => Math.max(0, Math.min(1, x));
  function season(s) {
    const m = s.month || s.date?.getMonth() + 1 || 7;
    const day = s.date?.getDate() ?? 15;
    const days = new Date(s.date?.getFullYear() ?? 2026, m, 0).getDate();
    const u = m + (day - 1) / days;
    const f = clamp(Math.max((5.5 - u) / 2.45, (u - 9.4) / 2.45));
    return { u, cold: f * f * (3 - 2 * f) };
  }
  function antlers(id, u, mode) {
    if (mode === 'off') return { size: 0 };
    if (mode === 'full') return { size: 1 };
    if (mode === 'velvet') return { size: 0.64, velvet: true };
    const roe = id === 'deer';
    const elapsed = (u - (roe ? 10.75 : 3.65) + 12) % 12;
    const size = clamp((elapsed - 0.53) / (roe ? 4.2 : 4.05));
    return { size, velvet: elapsed < (roe ? 5.5 : 5) };
  }
  const styles = {
    wary: [155, 14, 1.1, 5.7, 1.3],
    calm: [73, 4, 4.8, 13, 0.55],
    curious: [126, 7, 2.5, 4.8, 0.85],
    bold: [86, 9, 6, 9, 0.65],
  };
  function traits(id, s, spec = {}) {
    const { u, cold } = season(s);
    const rut = (id === 'stag' && u >= 9 && u < 11) || (id === 'deer' && u >= 7.5 && u < 8.8);
    const mood = Object.hasOwn(styles, spec?.temper)
      ? spec.temper
      : rut
        ? 'bold'
        : cold > 0.57
          ? 'wary'
          : u >= 4 && u < 6.6
            ? 'curious'
            : ['hare', 'deer', 'stag'].includes(id)
              ? 'wary'
              : id === 'fox' || id === 'squirrel'
                ? 'curious'
                : 'calm';
    const [radius, rise, fall, period, startle] = styles[mood];
    const phase = (spec?.variant || 0) * 1.37 + id.length * 0.45;
    const rack = antlers(id, u, spec?.antlers);
    let level = 0;
    return {
      mood,
      radius,
      startle,
      cold,
      rack,
      rut,
      watch(t, dt, near, looking = false) {
        const check = Math.max(0, Math.sin((t * 2 * Math.PI) / period + phase)) ** 10;
        const aim = looking
          ? 1
          : near
            ? mood === 'bold'
              ? 0.68
              : 1
            : check * (mood === 'curious' ? 0.93 : 0.66);
        level += (aim - level) * (1 - Math.exp(-dt * (aim > level ? rise : fall)));
        return level;
      },
    };
  }
  return { season, traits, antlers };
})();
window.Fauna = (() => {
  const { sin, cos, hypot, PI } = Math;
  const cap = (v) => Math.max(0, Math.min(1, v));
  const smooth = (v) => {
    const f = cap(v);
    return f * f * (3 - 2 * f);
  };
  const names = {
    squirrel: 'Белка',
    deer: 'Косуля',
    stag: 'Благородный олень',
    hedgehog: 'Ёж',
    raccoon: 'Енот',
    owl: 'Сова',
    badger: 'Барсук',
    lynx: 'Рысь',
    woodpecker: 'Дятел',
    bear: 'Бурый медведь',
    boar: 'Кабан',
  };
  const profiles = {
    bear: {
      fur: '#865338',
      light: '#b67c4d',
      shade: '#472b25',
      belly: '#deb181',
      scale: 1.16,
      stride: 79,
      size: 3.9,
    },
    boar: {
      fur: '#845437',
      light: '#b98756',
      shade: '#483537',
      belly: '#e5bd82',
      scale: 0.93,
      stride: 44,
      size: 2.5,
    },
    squirrel: {
      fur: '#a94b2f',
      light: '#e18b4c',
      shade: '#5d3c36',
      belly: '#f1cd9d',
      scale: 0.82,
      stride: 29,
      size: 1.45,
    },
    deer: {
      fur: '#a77857',
      light: '#d7a981',
      shade: '#624b42',
      belly: '#ead6ae',
      scale: 1.07,
      stride: 73,
      size: 2.55,
    },
    hedgehog: {
      fur: '#675649',
      light: '#948272',
      shade: '#413632',
      belly: '#d4aa87',
      scale: 0.94,
      stride: 19,
      size: 1.1,
    },
    raccoon: {
      fur: '#828483',
      light: '#b0afa3',
      shade: '#46474c',
      belly: '#e7dbbe',
      scale: 0.91,
      stride: 37,
      size: 2.25,
    },
    owl: {
      fur: '#836c53',
      light: '#b09875',
      shade: '#50463c',
      belly: '#e8d9b6',
      scale: 1.04,
      stride: 36,
      size: 1.25,
    },
    badger: {
      fur: '#777c7a',
      light: '#b2b2a5',
      shade: '#474a50',
      belly: '#dad6c1',
      scale: 0.94,
      stride: 37,
      size: 2.35,
    },
    lynx: {
      fur: '#b08962',
      light: '#dcb47e',
      shade: '#5d4d47',
      belly: '#f0dcaf',
      scale: 1.06,
      stride: 59,
      size: 2.9,
    },
    woodpecker: {
      fur: '#383940',
      light: '#6a6864',
      shade: '#222631',
      belly: '#e4d9c5',
      scale: 0.77,
      stride: 31,
      size: 1.0,
    },
  };

  function shapes(data) {
    return Object.fromEntries(Object.entries(data).map(([key, d]) => [key, new Path2D(d)]));
  }
  const fur = {
    bear: shapes({
      body: 'M-37 -24 Q-40 -46 -21 -46 Q-6 -45 8 -52 Q23 -59 32 -43 L35 -23 L30 -14 Q21 -13 13 -16 Q-6 -9 -24 -15Z',
      mantle:
        'M-36 -34 Q-33 -46 -21 -46 Q-6 -45 8 -52 Q21 -58 29 -47 Q10 -47 6 -41 L3 -43 L-2 -39 Q-18 -42 -36 -34Z',
      head: 'M-13 2 Q-15 -15 2 -15 Q11 -14 13 -6 L22 -2 L21 5 Q17 11 7 10 L0 15 L-3 12 L-8 14Z',
    }),
    boar: shapes({
      body: 'M-32 -15 Q-34 -33 -18 -36 L4 -40 L3 -43 L12 -40 L11 -44 L24 -39 L33 -33 L31 -13 Q13 -7 -10 -9 Q-28 -9 -32 -15Z',
      mantle: 'M-31 -23 Q-31 -34 -15 -36 L5 -39 L19 -39 L28 -34 L18 -31 L10 -33 Q-12 -34 -31 -23Z',
      stripes:
        'M-29 -25 Q-14 -35 14 -31 L6 -29 L8 -28 Q-11 -30 -29 -25 M-26 -21 Q-9 -26 13 -25 L2 -22 L-4 -23Z M-19 -17 L9 -20 L1 -17Z',
      head: 'M-13 -4 L-6 -13 Q5 -13 12 -6 L24 3 L24 10 Q14 13 4 10 Q-4 10 -13 -4Z',
      ear: 'M-4 3 Q-9 -3 -7 -14 L4 -8 L5 1Z',
    }),
    deer: shapes({
      body: 'M-27 -25 Q-34 -32 -32 -42 Q-27 -51 -16 -47 Q1 -43 13 -48 Q26 -49 31 -39 Q33 -28 23 -25 Q9 -24 0 -28 Q-15 -24 -27 -25Z',
      back: 'M-31 -39 Q-27 -49 -17 -47 Q3 -44 13 -48 Q22 -50 28 -44 L23 -38 L17 -39 L12 -36 L3 -39 Q-14 -37 -22 -40Z',
      throat: 'M19 -37 Q28 -49 27 -60 L38 -62 Q42 -51 34 -37 Q27 -26 20 -29Z',
      head: 'M-8 3 Q-13 -6 -8 -13 Q0 -20 8 -12 Q12 -8 18 -6 L24 -4 Q27 -1 22 3 L11 5 Q5 10 -1 6Z',
      ear: 'M-5 3 Q-12 -4 -10 -16 Q-4 -15 3 -9 Q8 -1 1 4Z',
    }),
    lynx: shapes({
      body: 'M-29 -13 Q-33 -22 -27 -32 Q-21 -39 -11 -35 Q2 -31 13 -34 Q25 -39 31 -28 Q36 -17 26 -11 Q16 -8 8 -12 Q-6 -8 -14 -11 Q-25 -8 -29 -13Z',
      back: 'M-28 -28 Q-23 -36 -14 -35 Q1 -30 14 -35 Q23 -39 28 -30 L23 -24 L16 -25 L11 -22 L3 -25 Q-11 -24 -16 -27Z',
      head: 'M-12 -6 Q-11 -16 -1 -16 Q10 -17 15 -8 L18 -3 Q23 -1 18 3 L14 6 L11 10 L4 7 L1 10 L-2 6 L-9 8 L-7 4 L-13 3 L-10 0Z',
      ear: 'M-4 2 Q-11 -10 -8 -20 Q0 -19 4 -10 L7 0Z',
    }),
    badger: shapes({
      body: 'M-31 -8 Q-34 -16 -28 -24 Q-19 -32 -4 -29 Q9 -29 19 -25 Q30 -21 28 -13 Q23 -7 15 -7 Q-9 -3 -26 -5Z',
      back: 'M-30 -17 Q-27 -28 -12 -29 Q4 -30 18 -25 L23 -20 L15 -16 L8 -17 L1 -14 Q-15 -11 -25 -14Z',
      head: 'M-11 1 Q-13 -9 -6 -13 Q1 -17 9 -10 L18 -5 Q24 -3 22 1 Q19 5 12 5 L3 8 Q-7 8 -11 1Z',
      mask: 'M-8 -9 Q-1 -14 8 -8 L18 -3 L21 -1 L16 2 L9 0 L6 -2 L-1 -2 L-7 0Z',
    }),
    raccoon: shapes({
      body: 'M-26 -8 Q-31 -16 -23 -24 Q-15 -31 -5 -26 Q5 -23 17 -24 Q27 -22 28 -12 Q28 -6 17 -5 Q3 -5 -5 -7 Q-16 -3 -26 -8Z',
      back: 'M-25 -19 Q-19 -28 -10 -26 Q1 -21 14 -24 Q22 -25 25 -19 L18 -15 L11 -16 L4 -13 Q-15 -14 -22 -13Z',
      mask: 'M-12 -9 Q-5 -11 2 -8 Q12 -11 16 -5 L13 0 L7 -2 L4 -2 L0 1 L-7 0 L-11 -3Z',
      head: 'M-11 0 Q-14 -8 -7 -13 Q0 -16 9 -12 Q16 -9 17 -3 L22 0 Q24 3 20 5 L11 5 L5 8 Q-7 9 -11 0Z',
      tail: 'M0 -4 Q-12 -9 -20 -4 Q-30 4 -40 -2 Q-46 -4 -45 1 Q-44 9 -32 11 Q-22 11 -12 5 Q-7 4 0 5Z',
    }),
    squirrel: shapes({
      body: 'M-19 -5 Q-24 -10 -19 -19 Q-14 -28 -4 -25 Q3 -23 5 -17 Q15 -18 18 -9 Q21 -3 10 1 Q-6 5 -19 -5Z',
      tail: 'M-12 -5 Q-31 -3 -40 -19 Q-50 -39 -35 -51 Q-21 -61 -12 -47 Q-9 -39 -19 -33 Q-25 -27 -20 -21 Q-14 -16 -12 -5Z',
      flame: 'M-22 -15 Q-38 -21 -39 -35 Q-40 -46 -30 -49 Q-20 -52 -18 -44 Q-28 -42 -31 -32 Q-32 -23 -22 -15Z',
      head: 'M-10 -1 Q-13 -10 -6 -15 Q1 -20 9 -12 L17 -7 Q21 -5 19 -1 L11 4 Q5 8 -2 4 Q-8 4 -10 -1Z',
      ear: 'M-4 3 Q-10 -4 -7 -17 L-5 -21 L-3 -16 Q4 -13 6 -1Z',
    }),
    hedgehog: shapes({
      body: 'M-24 -4 L-27 -10 L-24 -12 L-25 -17 L-21 -19 L-21 -23 L-16 -23 L-14 -27 L-9 -26 L-5 -29 L0 -27 L4 -29 L9 -25 L14 -26 L17 -21 L22 -20 L20 -16 L25 -13 Q26 -4 20 -2 Q4 5 -15 1Z',
      cap: 'M-23 -14 L-20 -20 L-17 -19 L-14 -25 L-11 -23 L-6 -27 L-3 -24 L2 -27 L6 -24 L9 -25 L12 -22 L17 -23 L19 -19 L21 -17 Q9 -16 5 -10 Q-9 -16 -23 -14Z',
      head: 'M-9 -8 Q-5 -16 3 -13 Q10 -9 16 -7 Q22 -4 18 0 Q11 4 3 2 Q-6 2 -9 -8Z',
    }),
    owl: shapes({
      body: 'M-13 -18 Q-14 -28 0 -31 Q13 -32 15 -20 Q17 -10 10 -2 L3 4 L-3 1 L-9 4 Q-15 -5 -13 -18Z',
      face: 'M-16 -29 L-17 -40 L-8 -36 Q0 -41 7 -37 L15 -41 L16 -29 Q16 -20 1 -18 Q-15 -18 -16 -29Z',
      wing: 'M-3 4 Q-4 -8 8 -17 Q24 -29 46 -24 Q44 -19 39 -17 L48 -18 Q45 -13 34 -10 L43 -10 Q39 -5 28 -3 L36 -3 Q30 4 18 5 Q10 12 -3 4Z',
      panel: 'M-2 2 Q4 -11 19 -16 Q26 -20 39 -21 Q32 -15 20 -11 L27 -10 Q22 -5 11 0Z',
    }),
    woodpecker: shapes({
      body: 'M-11 -17 Q-9 -33 2 -33 Q12 -31 12 -23 Q13 -16 8 -10 L3 0 L-5 7 L-7 5 L-11 12 L-12 5 L-15 9 L-13 -3Z',
      face: 'M-8 -31 Q-10 -41 1 -45 Q12 -46 15 -36 Q14 -30 8 -28 L1 -28Z',
      wing: 'M-4 4 Q-6 -4 4 -13 Q18 -26 27 -23 L36 -25 L32 -20 L40 -22 L37 -17 L42 -18 L36 -11 L39 -11 Q34 -5 22 -4 L24 -1 Q17 6 6 9Z',
      panel: 'M1 1 Q7 -13 26 -18 L22 -12 L28 -12 L22 -5 L12 -4 L10 2Z',
    }),
  };

  const ink = (c, p, path) => {
    c.fillStyle = p;
    c.fill(path);
  };
  function dot(c, color, x, y, rx, ry, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, 2 * PI);
    c.fillStyle = color;
    c.fill();
  }
  function line(c, color, width, ...p) {
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function patch(c, color, ...p) {
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.fillStyle = color;
    c.fill();
  }
  function coat(s, p, id, traits) {
    const { mix } = Art;
    const ambient = s.palette?.[7] || '#20334e';
    const lit = s.night || 0;
    const color = (hex, dim = 0.12) => mix(hex, ambient, dim + lit * 0.53);
    const winter = {
      deer: ['#807466', '#b8aa96'],
      squirrel: ['#867b77', '#baa993'],
      lynx: ['#ac9e8d', '#d7ccb3'],
      bear: ['#573b33', '#946444'],
      boar: ['#524745', '#96745b'],
      raccoon: ['#686c72', '#a6a7a2'],
      badger: ['#515561', '#898f97'],
      hedgehog: ['#665044', '#a47c5f'],
    }[id];
    const fur = winter ? mix(p.fur, winter[0], traits.cold) : p.fur;
    return {
      rack: traits.rack,
      fur: color(fur),
      light: color(winter ? mix(p.light, winter[1], traits.cold) : p.light),
      dark: color(winter ? mix(p.shade, winter[0], traits.cold * 0.24) : p.shade, 0.24),
      cream: color(p.belly),
      eye: color('#160f17', 0.18),
      iris: color('#e6b357', 0.06),
      flash: color('#f9f2d6', 0.08),
      brake: color('#8f5140', 0.18),
      red: color('#c3493a'),
      ambient,
    };
  }

  function eye(c, p, x, y, r = 1.66) {
    dot(c, p.eye, x, y, r, r * 0.87, -0.1);
    dot(c, p.iris, x + r * 0.27, y, r * 0.53, r * 0.65);
    dot(c, p.eye, x + r * 0.4, y, r * 0.26, r * 0.45);
    dot(c, p.flash, x + r * 0.13, y - r * 0.26, r * 0.23, r * 0.2);
  }

  function paw(c, p, x, y, dx, lift, rear, slim, far) {
    const ankle = y * 0.29 - lift * 0.57;
    const toeX = x + dx;
    const elbowX = x + dx * 0.51 + (rear ? 4.5 : -1.6);
    const color = far ? p.dark : p.fur;
    line(c, p.dark, slim ? 5.0 : 8.1, x, y, elbowX, (y - lift) * 0.55, toeX - 1, ankle);
    line(c, color, slim ? 3.5 : 6.0, x, y, elbowX, (y - lift) * 0.55, toeX - 1, ankle);
    line(c, p.dark, slim ? 2.65 : 4.0, toeX - 1, ankle, toeX, -lift - 1);
    dot(c, p.dark, toeX + 1.3, -lift - 0.75, slim ? 2.95 : 4.12, slim ? 1.4 : 1.8);
    if (!far) line(c, p.light, 0.8, x + 0.35, y + 2, elbowX + 1, (y - lift) * 0.56);
  }

  function forestWalker(c, id, p, phase, stride, alert, sniff, t) {
    const bear = id === 'bear',
      model = fur[id];
    const rise = stride * (bear ? 2.15 : 1.45) * cos(2 * phase) + 0.45 * sin(t * 2.6);
    // The bear rolls over a planted heel. The boar trots on opposite diagonal pairs.
    function feet(far) {
      for (let i = 0; i < 2; i++) {
        const step = phase + (far ? PI : 0) + i * (bear ? 1.46 : PI - 0.25);
        const dx = (bear ? 15 : 10) * sin(step) * stride;
        const lift = (bear ? 6 : 5) * Math.max(0, cos(step)) * stride;
        const x = (i ? -1 : 1) * (bear ? 24 : 20) + (far ? 2 : -2);
        if (!bear) {
          paw(c, p, x, -18 + rise, dx, lift, !!i, true, far);
          continue;
        }
        const color = far ? p.dark : p.fur;
        const knee = x + dx * 0.42 + (i ? 3 : -2);
        const foot = x + dx;
        dot(c, color, x, -26 + rise, 11.5, 15, dx * 0.022);
        line(c, color, 13, x, -26 + rise, knee, -15 - lift * 0.6, foot, -8 - lift);
        dot(c, p.dark, foot + 2, -4 - lift, 8, 4.2, -0.05);
        if (!far) {
          line(c, p.light, 2.1, x + 5, -33 + rise, knee + 4, -20);
          for (let j = 0; j < 3; j++) line(c, p.cream, 0.8, foot + 6 + j, -4 - lift, foot + 7 + j, -2 - lift);
        }
      }
    }
    feet(true);
    c.save();
    c.translate(0, rise);
    if (bear) dot(c, p.dark, -35, -29, 5, 4);
    else {
      const flick = 3 * sin(t * 5);
      line(c, p.dark, 1.6, -29, -28, -37, -31, -40, -21 + flick);
      dot(c, p.dark, -40, -19 + flick, 2.4, 4, 0.28);
    }
    ink(c, p.fur, model.body);
    ink(c, p.light, model.mantle);
    if (bear) {
      dot(c, p.dark, 6, -23, 16, 8, -0.25);
      for (let j = 0; j < 6; j++) {
        const x = -13 + 4 * j;
        line(c, p.light, 1.2, x, -37 + sin(j * 2), x - 2, -34 + sin(j * 2));
      }
    } else ink(c, p.cream, model.stripes);
    c.restore();
    feet(false);
    c.save();
    c.translate(bear ? 32 : 27, (bear ? -34 : -21) + rise + sniff * (bear ? 15 : 4) - alert * 3);
    c.rotate((bear ? 0.64 : 0.29) * sniff - alert * 0.19 + stride * 0.05 * sin(phase));
    if (bear) dot(c, p.dark, 6, -13, 5, 5);
    else {
      c.save();
      c.translate(3, -9);
      c.rotate(0.32);
      ink(c, p.dark, model.ear);
      c.restore();
    }
    ink(c, p.fur, model.head);
    if (bear) {
      dot(c, p.light, -6, -13, 6, 6);
      dot(c, p.dark, -6, -13, 3.5, 3.5);
      dot(c, p.cream, 14, 3, 10, 6, -0.08);
      dot(c, p.eye, 21, 0, 4.4, 3.4);
      line(c, p.dark, 1, 19, 3, 18, 6, 14, 6);
      eye(c, p, 6, -5, 2);
    } else {
      c.save();
      c.translate(-6, -7);
      c.rotate(0.12 * alert + 0.08 * sin(t * 4));
      ink(c, p.light, model.ear);
      patch(c, p.brake, -3, -1, -5, -10, 2, -6);
      c.restore();
      dot(c, p.brake, 23, 6, 4.5, 6, -0.25);
      dot(c, p.eye, 24, 6, 1.3, 2);
      patch(c, p.flash, 12, 10, 17, 10, 20, 4, 16, 7);
      eye(c, p, 6, -3, 1.72);
    }
    c.restore();
  }
  function quadruped(c, id, p, phase, stride, alert, sniff, t, mode) {
    const model = fur[id];
    const isDeer = id === 'deer',
      isLynx = id === 'lynx',
      isRaccoon = id === 'raccoon';
    const rise = (isDeer ? 2.05 : 1.4) * cos(phase * 2) * stride;
    const height = isDeer ? 31 : isLynx ? 21 : 13;
    const headX = isDeer ? 32 + 10 * sniff : isLynx ? 24 : 20;
    const headY = isDeer ? -59 + sniff * 40 : isLynx ? -27 + sniff * 8 : -17 + sniff * 6;
    function legs(far) {
      for (let i = 0; i < 2; i++) {
        const p0 = phase + i * PI + (far ? 1.9 : 0);
        let swing = sin(p0) * stride;
        let lift = Math.max(0, cos(p0)) * stride * (isDeer ? 8.2 : 5.2);
        if (!far && !i && !isDeer && mode === 'dig' && sniff > 0.37) {
          swing += sin(t * 16) * sniff;
          lift += Math.max(0, cos(t * 16)) * 4.5 * sniff;
        }
        paw(c, p, i ? -22 : 20, -height + rise, swing * (isDeer ? 16 : 10), lift, !!i, isDeer, far);
      }
    }
    legs(true);
    c.save();
    c.translate(0, rise);
    if (isRaccoon) {
      c.save();
      c.translate(-22, -14);
      c.rotate(-0.05 - 0.1 * sin(t * 2.9));
      ink(c, p.fur, model.tail);
      c.save();
      c.clip(model.tail);
      for (const x of [-44, -34, -24, -14]) patch(c, p.dark, x, -8, x + 5, -7, x + 9, 12, x + 3, 13);
      c.restore();
      c.restore();
    } else {
      const x = isDeer ? -29 : -28;
      const y = isDeer ? -35 : isLynx ? -23 : -14;
      line(c, p.dark, isDeer ? 5.7 : 6.3, x, y, x - 7, y + 4, x - 11, y + 5 + sin(t * 3) * 2);
      line(c, isDeer ? p.cream : p.light, 2.8, x + 1, y - 0.7, x - 5, y + 2.5);
    }
    ink(c, p.fur, model.body);
    ink(c, p.light, model.back);
    if (isDeer) {
      dot(c, p.cream, -26, -31, 7, 5.1, -0.3);
      if (mode === 'fawn')
        for (let i = 0; i < 12; i++) {
          dot(c, p.cream, -21 + (i % 6) * 6.7, -40 + Math.floor(i / 6) * 5 + sin(i * 3.7), 1.35, 0.87);
        }
      c.beginPath();
      c.moveTo(13, -33);
      c.quadraticCurveTo(21, -43 + 7 * sniff, headX - 4, headY - 7);
      c.lineTo(headX + 5, headY + 1);
      c.quadraticCurveTo(34, -30 + 5 * sniff, 22, -26);
      c.lineTo(16, -28);
      c.fillStyle = p.fur;
      c.fill();
      patch(c, p.cream, 21, -28, 27, -34, headX + 3, headY - 3, headX + 5, headY + 1, 28, -27);
    }
    if (isLynx)
      for (let i = 0; i < 14; i++) {
        const x = -24 + (i % 7) * 7.1;
        dot(
          c,
          p.dark,
          x,
          -25 + Math.floor(i / 7) * 6 + 2.0 * sin(i * 4.3),
          1.25 + (i % 3) * 0.22,
          0.95,
          -0.28,
        );
      }
    c.restore();
    legs(false);
    c.save();
    c.translate(headX, headY + rise - alert * 2.1);
    c.rotate(0.61 * sniff - 0.1 * alert);
    if (model.ear) {
      c.save();
      c.translate(3, -11);
      c.rotate(0.35 - alert * 0.32);
      ink(c, p.dark, model.ear);
      c.restore();
    } else {
      dot(c, p.dark, -4, -12, 4.15, 4.55);
      dot(c, p.cream, -3.8, -12.5, 2.3, 2.95);
    }
    ink(c, isDeer || isLynx ? p.fur : p.cream, model.head);
    if (model.mask) ink(c, p.dark, model.mask);
    if (model.ear) {
      c.save();
      c.translate(-6, -11);
      c.rotate(-0.32 - stride * 0.16 + alert * 0.31 + sin(t * 3) * 0.06);
      if (isLynx) line(c, p.dark, 1.9, -6.6, -14.9, -9.2, -24.1);
      ink(c, p.fur, model.ear);
      dot(c, p.brake, -3.9, -8.3, 1.9, 4.3, -0.48);
      c.restore();
      patch(c, p.cream, -3, 0, 4, -1, 9, -4, 17, -3, 20, 2, 10, 5, 3, 7);
      if (isDeer && mode === 'antlers' && p.rack.size > 0.02) {
        c.save();
        c.translate(-1, -12);
        c.scale(p.rack.size, p.rack.size);
        c.translate(1, 12);
        line(c, p.dark, p.rack.velvet ? 3 : 1.8, -1, -12, -1.2, -21, -7, -27, -7.5, -33);
        line(c, p.dark, 1.45, -1.3, -20.5, 3.5, -25.5, 3.1, -29.7);
        line(c, p.cream, 0.8, -1.7, -15, -1.8, -21, -7.6, -27);
        c.restore();
      }
    } else if (isRaccoon) dot(c, p.cream, -8, -11, 3.65, 4.6, -0.38);
    eye(c, p, isDeer ? 7 : 7.5, -7.4);
    dot(c, p.eye, isDeer || !isLynx ? 21 : 17.7, -1.25, 2.26, 1.4, -0.12);
    if (isLynx || isRaccoon) {
      line(c, p.cream, 0.61, 13, 0.4, 20, 0.5, 25, 1.6);
      line(c, p.cream, 0.59, 12.7, 1.2, 20, 3.2, 23, 4.9);
    }
    c.restore();
  }

  function small(c, id, p, phase, stride, alert, sniff, t, mode) {
    const model = fur[id];
    const squirrel = id === 'squirrel';
    const pop = squirrel ? 5.2 * Math.max(0, sin(phase)) * stride : 1 - cos(phase * 2) * stride * 0.85;
    const tuck = !squirrel && alert > 0.25 ? alert * 0.34 : 0;
    c.translate(0, -pop);
    c.scale(1 - tuck * 0.53, 1 - tuck);
    if (squirrel) {
      c.save();
      c.translate(0, -9);
      c.rotate(0.13 * sin(phase) * stride + 0.085 * sin(t * 4));
      ink(c, p.dark, model.tail);
      ink(c, p.light, model.flame);
      c.restore();
    }
    for (const [i, x] of [-12, 11].entries()) {
      const dx = 6 * sin(phase + i * PI) * stride;
      paw(
        c,
        p,
        x,
        squirrel ? -9 : -5,
        dx,
        Math.max(0, cos(phase + i * PI)) * 3.6 * stride,
        !i,
        true,
        i === 0,
      );
    }
    ink(c, p.fur, model.body);
    if (squirrel) {
      dot(c, p.light, -9, -14, 9.1, 8.9, -0.47);
      dot(c, p.cream, 7.5, -11, 5.9, 8.1, -0.44);
    } else {
      ink(c, p.light, model.cap);
      for (let i = 0; i < 19; i++) {
        const x = -20 + (i % 7) * 5.5,
          y = -8 - Math.floor(i / 7) * 5.8 + sin(i * 3.4) * 2.3;
        line(c, i % 3 ? p.dark : p.cream, i % 3 ? 1.07 : 0.72, x, y, x - 2.7, y - 3.3);
      }
    }
    c.save();
    c.translate(squirrel ? 11 : 14 - tuck * 21, (squirrel ? -23 : -4) + 7 * sniff + tuck * 6);
    c.rotate(0.37 * sniff - 0.13 * alert);
    if (model.ear) {
      c.save();
      c.translate(3, -11);
      c.scale(0.75, 0.8);
      ink(c, p.dark, model.ear);
      c.restore();
    }
    ink(c, squirrel ? p.fur : p.cream, model.head);
    if (model.ear) {
      c.save();
      c.translate(-6, -12);
      c.rotate(-0.22 + 0.28 * alert);
      ink(c, p.light, model.ear);
      c.restore();
      dot(c, p.cream, 8.2, -0.2, 5.2, 3.2, -0.2);
    } else {
      dot(c, p.dark, -4.9, -11, 2.9, 3.3);
      dot(c, p.brake, -4.4, -11.4, 1.7, 2.0);
    }
    eye(c, p, 6.5, squirrel ? -7.1 : -7.9, squirrel ? 2.05 : 1.3);
    dot(c, p.eye, squirrel ? 18.2 : 17.1, squirrel ? -3.5 : -3.8, 2.02, 1.3);
    c.restore();
    if (squirrel && (mode === 'cone' || mode === 'cache') && sniff > 0.25) {
      const nutY = -8.7 + 2 * sin(t * 11) * (mode === 'cone' ? 1 : 0.3);
      dot(c, p.brake, 21.2, nutY, 3.8, 5.6, 0.5);
      for (let i = 0; i < 3; i++)
        line(c, p.dark, 0.7, 18.6 + i * 0.9, nutY - 1.9 + i * 1.8, 21.2 + i * 0.8, nutY - 0.95 + i * 1.75);
      dot(c, p.light, 17.5, nutY + 2.3, 2.25, 1.52);
    }
  }

  function bird(c, id, p, flying, t, alert, sniff, mode) {
    const owl = id === 'owl';
    const model = fur[id];
    const flutter = owl ? sin(t * 7.8) : sin(t * 16.3);
    const spread = flying * (0.83 + 0.17 * cos(t * 3.8));
    function wing(dir) {
      c.save();
      c.translate(0, -17);
      c.scale(dir * (0.24 + 0.76 * spread), 0.67 + spread * 0.33);
      c.rotate((0.72 * flutter - 0.08) * spread + (1 - spread) * 1.35);
      ink(c, dir < 0 ? p.dark : p.fur, model.wing);
      ink(c, owl ? p.light : p.cream, model.panel);
      for (let i = 0; i < 4; i++) line(c, p.dark, 0.9, 14 + 3 * i, -5 - i * 2, 32 + i * 1.5, -3 - i * 3.7);
      c.restore();
    }
    if (flying > 0.035) wing(-1);
    if (flying < 0.3) {
      line(c, p.dark, 1.06, -6, -4, -7, 1, -12, 1.7, -8, 2.9);
      line(c, p.brake, 1.05, 4, -4, 4, 1, 8, 1.7, 6, 3.1);
    }
    c.save();
    if (!owl && mode === 'peck') c.rotate(-0.16 + Math.max(0, sin(t * 24)) * 0.24 * sniff);
    ink(c, p.fur, model.body);
    if (owl) {
      dot(c, p.cream, 2, -14, 9, 11.1, -0.11);
      for (let i = 0; i < 9; i++)
        line(
          c,
          p.light,
          1.0,
          -4 + 4.1 * (i % 3),
          -19 + 4.6 * Math.floor(i / 3),
          -3.1 + 4.1 * (i % 3),
          -17.7 + 4.6 * Math.floor(i / 3),
        );
    } else {
      dot(c, p.cream, 6, -20, 5.15, 9.15, 0.21);
      patch(c, p.red, -10, -12, -1, -9, -4, -1, -10, 6, -13, 1);
    }
    wing(1);
    c.save();
    c.translate(alert * 1.2, -alert * 2);
    c.rotate(0.06 * sin(t * 2.8) * (1 - flying));
    ink(c, p.dark, model.face);
    if (owl) {
      dot(c, p.cream, -6, -29.5, 7.2, 7, -0.25);
      dot(c, p.cream, 6, -29.5, 7.2, 7, 0.25);
      eye(c, p, -5.5, -29.7, 3.13);
      eye(c, p, 5.8, -29.7, 3.13);
      patch(c, p.brake, -2.9, -26, 3.2, -26.1, 0.2, -22.0);
      line(c, p.light, 1.4, -12, -34, -7, -34.4, -3.5, -32.9);
      line(c, p.light, 1.4, 4, -33, 8, -34.4, 13, -34.3);
    } else {
      patch(c, p.red, -7, -40, -4, -43, 2, -45, 3, -39, -1, -37);
      patch(c, p.cream, -2, -37, 8, -38.7, 12.5, -34.8, 8.5, -31.7, 1.5, -33.1);
      eye(c, p, 8, -36, 1.31);
      patch(c, p.dark, 13.5, -38, 25.5, -36.5, 13, -34);
      line(c, p.light, 0.71, 14.1, -37.9, 23.2, -36.7);
    }
    c.restore();
    c.restore();
  }

  function create(id, spec, scene) {
    if (id === 'stag') return Stag.create(spec, scene);
    if (!profiles[id]) return null;
    const profile = profiles[id];
    const traits = AnimalYear.traits(id, scene, spec);
    const p = coat(scene, profile, id, traits);
    const mode =
      id === 'deer' && (['velvet', 'full'].includes(spec?.antlers) || !spec?.behavior)
        ? 'antlers'
        : spec?.behavior;
    const avian = id === 'owl' || id === 'woodpecker';
    const size =
      profile.scale * (Number.isFinite(spec?.size) ? Math.max(0.43, Math.min(1.45, spec.size)) : 1);
    const gait = profile.stride * size;
    let previous = Number.NaN;
    let alert = 0;
    let flying = 0;
    const points = Array.isArray(spec?.points) ? spec.points : [];
    const end = points[0] && (spec.loop ? points[0] : points.at(-1));
    const last = end && Number.isFinite(end.x) ? end : null;
    return {
      draw(c, s, pose, t, dt = 1 / 60, w) {
        const { x, y, action, direction = 1, walking = 0, distance = 0, angle = 0 } = pose;
        const jump = pose.jump || 0;
        const beat = pose.beat ?? smooth((pose.age || 0) * 2.6);
        const near = typeof Interaction !== 'undefined' && Interaction.near?.(x, y - 19, traits.radius);
        alert = traits.watch(t, dt, near, action === 'look');
        flying +=
          ((avian && (action === 'jump' || walking > 0.13) ? 1 : 0) - flying) * (1 - Math.exp(-dt * 7));
        const sniff = action === 'sniff' ? beat * (0.82 + 0.18 * sin(t * 7)) : 0;
        const phase = (distance * 2 * PI) / gait;
        const current = distance / gait;
        const snowy = y > 974 && s.pack > 0.22 && typeof Interaction !== 'undefined' && Interaction.surface;
        const ground = snowy ? Math.max(y - 26, Math.min(y, Interaction.surface(x) - 5)) : y;
        const climbing = spec?.climb && x < 224 ? smooth((925 - y) / 41) : 0;
        const finish =
          last && walking > 0.25 && !(end.wait > 0) ? smooth(hypot(x - end.x, y - end.y) / 21) : 1;
        const alpha = (pose.alpha ?? 1) * smooth(t / 0.56) * finish;
        if (
          alpha > 0.19 &&
          s.ground > 0.22 &&
          !pose.onDeck &&
          !avian &&
          climbing < 0.16 &&
          spec?.canTrack !== false &&
          walking > 0.28 &&
          !jump &&
          w?.track
        ) {
          const dx = cos(angle),
            dy = sin(angle);
          for (const offset of [0, 0.49]) {
            if (!Number.isFinite(previous) || Math.floor(previous + offset) === Math.floor(current + offset))
              continue;
            const across = offset ? -2.2 * size : 2.2 * size;
            w.track(x + dx * 2.3 - dy * across, ground + dy * 2.3 + dx * across, angle, profile.size * size);
          }
        }
        previous = current;
        if (alpha < 0.002) return;
        const v = c.bayView,
          radius = 110 * size;
        if (
          v &&
          (x < v.left - radius ||
            x > v.right + radius ||
            ground < v.top - radius ||
            ground - jump > v.bottom + radius)
        )
          return;
        c.save();
        c.globalAlpha *= alpha;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        if (!avian && climbing < 0.16 && spec?.canTrack !== false)
          dot(
            c,
            p.ambient + '39',
            x - direction * 2,
            ground,
            (id === 'bear' ? 36 : id === 'deer' || id === 'boar' ? 28 : 21) * size,
            3.4 * size,
          );
        c.translate(x, ground - jump + (avian ? 2.8 * flying * sin(t * 5.1) : 0));
        c.scale(direction * size, size);
        if (climbing) c.rotate(-climbing * 1.08);
        if (avian) bird(c, id, p, flying, t, alert, sniff, mode);
        else if (id === 'bear' || id === 'boar') forestWalker(c, id, p, phase, walking, alert, sniff, t);
        else if (id === 'squirrel' || id === 'hedgehog')
          small(c, id, p, phase, walking, alert, sniff, t, mode);
        else quadruped(c, id, p, phase, walking, alert, sniff, t, mode);
        c.restore();
      },
    };
  }

  return { names, create };
})();

'use strict';
(() => {
  const tau = Math.PI * 2,
    clamp = (n) => Math.max(0, Math.min(1, n));
  function line(c, col, w, ...p) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(...p[0]);
    for (const q of p.slice(1)) c.lineTo(...q);
    c.stroke();
  }
  function poly(c, col, ...p) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(...p[0]);
    for (const q of p.slice(1)) c.lineTo(...q);
    c.closePath();
    c.fill();
  }
  function dot(c, x, y, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  const day = (s) => s.night < 0.35 && ['clear', 'clouds'].includes(s.kind);
  const clear = (s) => s.kind === 'clear';
  const night = (s) => s.night > 0.65 && clear(s);
  const dusk = (s) => s.dusk > 0.3 && ['clear', 'clouds'].includes(s.kind);
  const summer = (s) => [5, 6, 7, 8].includes(s.month);
  const specs = [
    ['village', 'Огни деревни', [12, 18, 'clouds'], dusk, 0],
    ['observatory', 'Обсерватория', [1, 22, 'clear'], night, 1],
    ['cablecar', 'Канатная дорога', [7, 14, 'clear'], day, 2],
    ['glider', 'Параплан', [6, 15, 'clear'], (s) => day(s) && s.wind < 8, 3],
    ['meteors', 'Звёздный дождь', [8, 23, 'clear'], night, 4],
    ['migration', 'Перелёт журавлей', [9, 13, 'clouds'], day, 5],
    ['lighthouse', 'Маяк на мысу', [11, 20, 'clouds'], (s) => s.night > 0.45, 6],
    ['ridgehikers', 'Путники на хребте', [6, 12, 'clear'], day, 7],
    [
      'skiers',
      'Лыжники на склоне',
      [1, 12, 'clouds'],
      (s) => day(s) && s.ground > 0.15 && [12, 1, 2].includes(s.month),
      8,
    ],
    ['windsock', 'Ветроуказатель', [5, 14, 'clouds'], (s) => day(s) && s.wind > 3, 9],
    ['firewatch', 'Сигнал дозорной вышки', [10, 19, 'clear'], (s) => s.night > 0.35 && clear(s), 10],
    ['sunflash', 'Блики далёкого окна', [4, 16, 'clear'], (s) => day(s) && clear(s), 11],
    ['rainveil', 'Дождь над дальним хребтом', [8, 15, 'rain'], (s) => s.kind === 'rain', 12],
    ['auroraarc', 'Свет над перевалом', [2, 22, 'clear'], (s) => !!s.lights, 13],
    [
      'harvest',
      'Работа на дальнем поле',
      [9, 16, 'clear'],
      (s) => day(s) && s.ground < 0.3 && [8, 9, 10].includes(s.month),
      14,
    ],
    [
      'searchlight',
      'Луч на горном перевале',
      [12, 21, 'clouds'],
      (s) => s.night > 0.6 && s.kind === 'clouds',
      15,
    ],
  ];
  const hints = [
    'Сумерки, ясно или облачно.',
    'Ночь, ясное небо.',
    'Светлое время, ясно или облачно.',
    'Светло, ясно или облачно, ветер слабее 8 м/с.',
    'Ночь, ясное небо.',
    'Светлое время, ясно или облачно.',
    'Ночь или сумерки, освещённость ниже порога 45%.',
    'Светлое время, ясно или облачно.',
    'Декабрь–февраль, светло, ясно или облачно.',
    'Светло, ясно или облачно, ветер сильнее 3 м/с.',
    'Темнота или сумерки, ясное небо.',
    'Светло, ясное небо.',
    'Дождь.',
    'Во время северного сияния. Имитация действует с октября по март, прогноз NOAA круглый год.',
    'Светло, ясно или облачно, август–октябрь.',
    'Ночь, облачно.',
  ];
  // Cable anchors and tower footings are in landscape coordinates.
  const supports = [
    [323, 461, 477],
    [395, 505, 538],
    [485, 548, 591],
    [573, 595, 613],
  ];
  const sag = [3.1, 5.2, 3.8];
  function terrace(r, layer) {
    const seats = [];
    if (
      layer === 4 &&
      (World.rules('firewatch').enabled !== false || World.rules('searchlight').enabled !== false)
    )
      seats.push([989, 556, 14]);
    if (layer === 4 && World.rules('observatory').enabled !== false) seats.push([269, 442, 38]);
    if (World.rules('cablecar').enabled !== false) {
      for (const [x, , base] of supports)
        if ((x === 573 ? 5 : 4) === layer) seats.push([x, base, x === 323 || x === 573 ? 26 : 10]);
    }
    // Blend each flat seat into the same continuous ridge, preserving the random seed.
    for (const [cx, base, radius] of seats)
      for (let i = 0; i < r.length; i += 2) {
        const d = Math.abs(r[i] - cx) - radius;
        if (d > 38) continue;
        const f = clamp(1 - d / 38);
        const target = base - 1 + Math.max(0, d) * 0.63;
        r[i + 1] += f * f * (3 - 2 * f) * (Math.min(target, r[i + 1]) - r[i + 1]);
      }
  }
  function alpine(c, s, enabled) {
    const { mix } = Art,
      p = s.palette,
      snow = s.ground;
    const rock = mix(p[4], p[8], snow * 0.22),
      slate = mix(p[5], p[7], 0.23),
      light = mix(p[8], p[3], 0.24),
      steel = mix(p[5], p[8], 0.33),
      trim = mix(p[5], p[8], 0.64),
      roof = mix(slate, light, snow * 0.87);
    const box = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const fir = (x, y, h) => poly(c, mix(p[5], rock, 0.25), [x - h * 0.24, y], [x, y - h], [x + h * 0.23, y]);
    function shelf(x, y, width) {
      // Only a retaining wall. The terrain itself supports every platform.
      const w = width - 3;
      poly(
        c,
        mix(p[5], rock, 0.42),
        [x - w, y],
        [x + w, y],
        [x + w - 3, y + 5],
        [x + w - 9, y + 7],
        [x - w + 3, y + 4],
      );
      line(c, mix(rock, light, 0.24 + snow * 0.48), 1.6, [x - w - 2, y], [x + w + 1, y]);
    }
    if (enabled[1]) {
      shelf(269, 442, 32);
      c.save();
      c.translate(266, 441);
      // Terraced control room, drum and shuttered dome.
      box(-23, -8, 40, 9, steel);
      box(-23, -8, 10, 9, slate);
      box(-24, -10, 42, 2, roof);
      for (let x = -20; x < -11; x += 3) box(x, -6, 1.6, 2.4, s.night > 0.5 ? '#f4c08a' : trim);
      box(-10, -13, 21, 13, trim);
      box(-10, -13, 5, 13, steel);
      box(-11, -14, 23, 2, slate);
      box(-11, -2, 23, 2, slate);
      for (let i = 0; i < 3; i++) box(-4 + i * 4, -9, 2, 3, slate);
      const dome = c.createLinearGradient(-10, 0, 11, 0);
      dome.addColorStop(0, steel);
      dome.addColorStop(0.68, light);
      dome.addColorStop(1, trim);
      c.fillStyle = dome;
      c.beginPath();
      c.arc(0.5, -14, 10.5, Math.PI, tau);
      c.fill();
      c.strokeStyle = steel;
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(0, -24);
      c.quadraticCurveTo(-5, -20, -5, -14);
      c.stroke();
      line(c, slate, 2.7, [3, -24], [6, -19], [7, -14]);
      line(c, trim, 0.85, [4, -24], [7, -19], [8, -14]);
      line(c, slate, 1, [14, -10], [14, -18]);
      line(c, slate, 0.8, [12, -16], [16, -16]);
      c.restore();
      for (const [x, y, h] of [
        [234, 450, 11],
        [240, 447, 7],
        [287, 445, 9],
        [291, 446, 6],
      ])
        fir(x, y, h);
      if (enabled[2]) {
        const trail = mix(rock, light, 0.34);
        line(c, trail, 1.8, [281, 443], [304, 452], [288, 455], [314, 470]);
      }
    }
    if (enabled[2]) {
      for (let i = 0; i < supports.length; i++) {
        const [x, y, base] = supports[i];
        if (i === 0 || i === 3) {
          shelf(x, base, 18);
          box(x - 13, y - 3, 26, base - y + 3, steel);
          box(x - 12, y - 2, 24, 7, slate);
          for (let j = -10; j <= 9; j += 5) box(x + j, y, 3, 3, s.night > 0.5 ? '#e2b78f' : trim);
          box(x - 14, y + 6, 28, 2, slate);
          box(x - 11, y + 8, 6, base - y - 8, slate);
          poly(c, roof, [x - 17, y - 3], [x - 6, y - 9], [x + 10, y - 9], [x + 16, y - 3]);
          line(c, slate, 1.3, [x - 16, y - 3], [x + 16, y - 3]);
          for (let k = 0; k < 5; k++) fir(x + 16 + k * 3, base + 4 + k * 1.4, 6 + ((k * 11) % 8));
        } else {
          line(c, slate, 1.6, [x - 4, base], [x, y], [x + 4, base]);
          for (let j = 1; j < 4; j++) {
            const h = (base - y) / 4;
            line(c, slate, 0.85, [x - j, y + h * j], [x + j + 1, y + h * (j + 1)]);
          }
          box(x - 6, base - 1, 12, 2, steel);
          line(c, slate, 2, [x - 5, y - 2], [x + 5, y + 2]);
          for (let k = -1; k < 2; k++) fir(x + 7 * k, base + 3, 5 + (k + 2) * 2);
        }
        if (!i) continue;
        const [a, b] = supports[i - 1];
        for (const offset of [0, 3.6]) {
          c.strokeStyle = slate;
          c.lineWidth = offset ? 0.62 : 0.94;
          c.beginPath();
          c.moveTo(a, b + offset);
          c.quadraticCurveTo((a + x) / 2, (b + y) / 2 + 2 * sag[i - 1] + offset, x, y + offset);
          c.stroke();
        }
      }
    }
    if (enabled[4]) line(c, slate, 1, [304, 459], [304, 448]);
  }
  function gondola(c, s, t, reverse) {
    // Accelerate away from the terminal and brake on approach.
    let u = clamp((t - 1) / 52);
    const ramp = 0.09;
    u =
      (u < ramp ? (u * u) / (2 * ramp) : u > 1 - ramp ? 1 - ramp - (1 - u) ** 2 / (2 * ramp) : u - ramp / 2) /
      (1 - ramp);
    const x = 323 + 250 * (reverse ? 1 - u : u);
    const i = x < 395 ? 0 : x < 485 ? 1 : 2;
    const [a, b] = supports[i],
      [d, e] = supports[i + 1],
      f = (x - a) / (d - a);
    const y = b + (e - b) * f + 4 * f * (1 - f) * sag[i] + (reverse ? 3.6 : 0);
    c.save();
    c.translate(x, y);
    if (!reverse) c.scale(0.84, 0.84);
    c.rotate(0.012 * Math.sin(t * 2) + Math.max(-0.05, Math.min(0.05, (s.crosswind || 0) * 0.003)));
    line(c, '#314357', 1.1, [-2, -1], [2, 1], [0, 5]);
    poly(c, reverse ? '#bc503c' : '#bd8038', [-6, 6], [-4, 4], [4, 4], [6, 6], [5, 14], [-5, 14]);
    c.fillStyle = '#253d55';
    c.fillRect(-5, 6, 10, 5);
    c.fillStyle = '#bed9e5';
    c.fillRect(-4, 6, 3, 3);
    c.fillRect(0, 6, 4, 3);
    line(c, '#334659', 1.2, [-5, 14], [5, 14]);
    c.restore();
  }
  const lantern = [991, 695];
  function lighthouse(c, s) {
    c.save();
    c.translate(...lantern);
    c.scale(1.82, 2);
    c.globalAlpha = s.kind === 'fog' ? 0.76 : 1;
    const tint = (color) => Art.mix(color, s.palette[7], 0.06 + s.night * 0.41);
    const iron = tint('#273a4c'),
      red = tint('#b34c3d'),
      ivory = tint('#f4e8d1');
    const box = (color, x, y, w, h) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    // A stone apron follows the shoreline and anchors the tower above the water.
    poly(c, tint('#4a5262'), [-34, 94], [-19, 81], [41, 77], [65, 79], [79, 84], [22, 92]);
    poly(
      c,
      Art.mix(tint('#808077'), tint('#c9e3ef'), s.ground),
      [8, 81],
      [54, 74],
      [68, 75],
      [37, 83],
      [4, 85],
    );
    poly(c, iron, [-42, 98], [-31, 91], [-22, 79], [22, 77], [39, 85], [12, 90], [-15, 93]);
    poly(c, tint('#69768a'), [-32, 91], [-22, 78], [21, 76], [28, 81], [-5, 84], [-14, 89], [-21, 86]);
    poly(
      c,
      Art.mix(tint('#988c7c'), tint('#edf6ff'), s.ground),
      [-27, 82],
      [-20, 77],
      [19, 76],
      [30, 80],
      [7, 80],
      [-10, 83],
    );
    box(iron, -17, 75, 34, 4);
    box(iron, -7, 79, 14, 1.3);
    box(iron, -8, 80.7, 16, 1.1);
    const width = (y) => 8.5 + (y - 12) * 0.096;
    for (const [y, h, color] of [
      [12, 10, ivory],
      [22, 12, red],
      [34, 11, ivory],
      [45, 12, red],
      [57, 18, ivory],
    ]) {
      const a = width(y),
        b = width(y + h);
      poly(c, color, [-a, y], [a, y], [b, y + h], [-b, y + h]);
      poly(c, '#12284255', [a * 0.38, y], [a, y], [b, y + h], [b * 0.38, y + h]);
      poly(c, '#ffe2a628', [-a, y], [-a * 0.67, y], [-b * 0.67, y + h], [-b, y + h]);
    }
    for (const y of [17, 39]) {
      dot(c, -2, y, 2.6, iron);
      dot(c, -2, y, 1.4, s.night > 0.5 ? '#ffc67b' : '#7eabc1');
    }
    dot(c, -2, 65, 4.5, iron);
    box(iron, -6.5, 65, 9, 10);
    box(tint('#774336'), -5, 65, 6, 10);
    dot(c, -0.5, 70, 0.85, '#e9b766');
    box(iron, -14, 8, 28, 4);
    for (let x = -14; x <= 14; x += 7) box(iron, x, 2, 1, 6);
    box(iron, -14, 2, 29, 1);
    box(iron, -9, -7, 18, 15);
    box(s.night > 0.45 ? '#ffbf63' : '#94bfcc', -7, -5, 14, 10);
    poly(c, '#ffffee66', [-7, -5], [-3, -5], [-7, 2]);
    poly(c, '#ffffee44', [-1, -5], [3, -5], [-3, 4]);
    for (const x of [-4, 3]) box(iron, x, -5, 1, 10);
    poly(c, red, [-11, -7], [-5, -12], [0, -14], [5, -12], [11, -7]);
    poly(c, '#291e394c', [0, -14], [5, -12], [11, -7], [4, -7]);
    line(c, '#ffe7bf55', 0.7, [-7, -8], [-3, -12], [0, -13]);
    box(iron, -11, -8, 22, 2);
    box(iron, -0.8, -17, 1.6, 4);
    dot(c, 0, -17, 1.5, iron);
    c.restore();
  }
  function sweep(c, t) {
    // A shield on the landward side cuts the beam as it turns towards the trees.
    const angle = t * 0.52,
      reach = Math.max(0, Math.cos(angle));
    c.translate(...lantern);
    c.scale(1.72, 1.64);
    if (reach > 0) {
      c.save();
      c.globalAlpha *= Math.sqrt(reach);
      c.rotate(Math.sin(angle) * 0.15);
      c.scale(reach, 1);
      const beam = c.createLinearGradient(0, 0, -210, 0);
      beam.addColorStop(0, '#ffe6a248');
      beam.addColorStop(0.52, '#ffeab619');
      beam.addColorStop(1, '#ffeab600');
      for (const h of [14, 19, 24]) poly(c, beam, [0, -2], [-210, -h], [-210, h], [0, 2]);
      c.restore();
    }
    const halo = c.createRadialGradient(0, 0, 1, 0, 0, 19 + reach * 9);
    halo.addColorStop(0, '#fff3bddb');
    halo.addColorStop(0.36, '#ffc76d52');
    halo.addColorStop(1, '#ffbb5200');
    dot(c, 0, 0, 28, halo);
    dot(c, 0, 0, 2.5 + reach, '#fff8ce');
  }
  // Behind the railway, before its piers and the near forest occlude the gorge.
  function valley(c, s, p, key) {
    const { mix } = Art;
    const rock = mix(p[4], p[6], 0.32);
    c.save();
    c.globalAlpha = 0.68;
    if (key !== "switchback") {
    // Firs in the saddle are occluded by the railway piers.
    poly(
      c,
      rock,
      [660, 679],
      [705, 695],
      [755, 701],
      [828, 710],
      [883, 699],
      [932, 690],
      [962, 733],
      [660, 733],
    );
    for (let j = 0; j < 48; j++) {
      const x = 682 + j * 5,
        y = 699 + Math.sin(j * 8) * 2 + 15 * Math.sin((j / 48) * Math.PI);
      const h = 6 + ((j * 13) % 12);
      poly(c, rock, [x - 3, y], [x, y - h], [x + 3, y]);
    }
    }
    // The service road switchbacks from the lower lift through the pines.
    if (key !== 'valley' && World.rules('cablecar').enabled !== false) {
      const track = mix(p[5], p[8], 0.35 + 0.3 * s.ground);
      line(
        c,
        track,
        1.6,
        [571, 613],
        [546, 632],
        [497, 631],
        [532, 646],
        [450, 642],
        [501, 664],
        [542, 670],
        [489, 676],
        [471, 702],
      );
      poly(c, p[5], [413, 671], [460, 664], [494, 676], [551, 678], [560, 716], [412, 716]);
      for (let i = 0; i < 34; i++) {
        const x = 430 + ((i * 41) % 113),
          y = 678 + Math.sin(i * 19) * 3 + i * 0.26;
        poly(c, p[5], [x - 2, y], [x, y - 6 - (i % 7)], [x + 2, y]);
      }
    }
    c.restore();
  }
  function farBank(c, s, key) {
    const p = s.palette,
      { mix } = Art;
    const stone = mix(p[5], p[8], 0.43),
      dark = mix(p[6], p[7], 0.36),
      snow = mix(p[5], p[8], 0.16 + s.ground * 0.72);
    const lamp = s.night > 0.38 ? '#ffce82' : dark;
    const box = (x, y, w, h, col) => {
      c.fillStyle = col;
      c.fillRect(x, y, w, h);
    };
    c.save();
    c.globalAlpha = 0.95;
    if (key !== 'lodge' && (World.rules('village').enabled !== false || World.rules('sunflash').enabled !== false)) {
      if (key !== 'belfry') {
      poly(c, p[6], [1014, 725], [1041, 704], [1084, 692], [1157, 706], [1187, 729], [1012, 730]);
      for (let i = 0; i < 24; i++) {
        const x = 1028 + ((i * 23) % 145),
          y = 716 - Math.sin(i * 2) * 7;
        poly(c, dark, [x - 3, y], [x, y - 11 - (i % 9)], [x + 3, y]);
      }
      for (let i = 0; i < 9; i++) {
        const x = 1045 + i * 12,
          y = 704 + Math.max(0, i - 3) * 2;
        const h = 7 + ((i * 7) % 5);
        box(x, y - h, 10, h + 4, i % 2 ? stone : mix(stone, p[4], 0.5));
        box(x + 7, y - h - 4, 1.8, 5, dark);
        poly(
          c,
          i % 3 ? snow : mix('#985c4a', snow, 0.4 + s.ground * 0.55),
          [x - 2, y - h],
          [x + 4, y - h - 5],
          [x + 12, y - h],
        );
        box(x + 2, y - 4, 2, 3, i % 3 === 0 ? lamp : dark);
        box(x + 6, y - 4, 2, 3, i % 2 ? lamp : dark);
        box(x + 4, y, 2, 4, dark);
      }
      }
      if (key !== 'village') {
      // Bell tower, clock face and a row of lamps along the quay.
      box(1110, 681, 12, 33, stone);
      box(1119, 682, 3, 31, p[5]);
      box(1109, 688, 14, 1, dark);
      box(1112, 683, 3, 4, dark);
      box(1117, 683, 3, 4, dark);
      poly(c, dark, [1107, 682], [1116, 661], [1125, 682]);
      line(c, dark, 1, [1116, 657], [1116, 667]);
      dot(c, 1116, 694, 4, dark);
      dot(c, 1116, 694, 3.3, s.lit > 0.5 ? '#ffdc98' : p[8]);
      const h = s.date.getHours() + s.date.getMinutes() / 60;
      for (const [angle, r] of [
        [(h * Math.PI) / 6, 1.9],
        [h * tau, 2.8],
      ])
        line(c, dark, 0.95, [1116, 694], [1116 + Math.sin(angle) * r, 694 - Math.cos(angle) * r]);
      }
      if (key !== 'belfry') {
      line(c, stone, 1.6, [1018, 721], [1063, 713], [1144, 720], [1170, 719]);
      for (let i = 0; i < 9; i++) {
        const x = 1032 + i * 16,
          y = 715 + Math.abs(2 - i) * 0.85;
        line(c, dark, 1, [x, y], [x, y - 5]);
        dot(c, x, y - 5, 1.15, lamp);
      }
      box(1031, 725, 110, 2, stone);
      for (let i = 0; i < 12; i++) box(1034 + i * 9, 727, 2, 3, dark);
      if (!s.frozen)
        for (const [x, y] of [
          [1023, 728],
          [1139, 729],
        ]) {
          poly(c, dark, [x - 9, y - 4], [x + 10, y - 4], [x + 6, y], [x - 6, y]);
          line(c, dark, 1, [x, y - 4], [x, y - 20]);
          poly(c, mix(p[8], p[5], 0.32), [x - 1, y - 18], [x - 1, y - 6], [x - 7, y - 6]);
        }
    }
    }
    // A tiny forester's lodge on the opposite bank.
    if ((!key || key === 'lodge') && World.rules('firewatch').enabled !== false) {
      for (let i = 0; i < 3; i++) {
        const x = 496 + i * 21,
          y = 712 + (i % 2) * 4;
        box(x + 11, y - 18, 2.6, 9, dark);
        box(x, y - 11, 17, 12, p[5]);
        box(x + 3, y - 7, 4, 4, lamp);
        box(x + 10, y - 7, 4, 4, lamp);
        poly(c, snow, [x - 3, y - 10], [x + 8, y - 19], [x + 20, y - 10]);
        box(x + 10, y - 1, 4, 3, dark);
        box(x + 2, y - 1, 6, 1, stone);
        box(x + 2, y + 2, 14, 1, dark);
      }
      line(c, stone, 1, [488, 719], [561, 719], [590, 727]);
    }
    c.restore();
  }
  // The fixed installations sit on the crests or the near promontory.
  function structures(c, s, key) {
    const ids = [
      'village',
      'observatory',
      'cablecar',
      'lighthouse',
      'windsock',
      'firewatch',
      'sunflash',
      'harvest',
      'searchlight',
    ];
    const enabled = ids.map((id) => (!key || key === ({ harvest:'field', searchlight:'firewatch' }[id] || id)) && World.rules(id).enabled !== false);
    c.save();
    c.globalAlpha = 0.91 - 0.38 * s.night - (s.kind === 'fog' ? 0.32 : 0);
    const dark = '#435568',
      stone = '#718293',
      roof = '#586c80';
    if (enabled[1] || enabled[2]) alpine(c, s, enabled);
    if (enabled[3]) lighthouse(c, s);
    if (enabled[5] || enabled[8]) {
      c.save();
      c.translate(0, 64);
      line(c, stone, 1.2, [980, 493], [997, 493], [1005, 500]);
      line(c, dark, 2, [984, 495], [989, 467], [995, 496]);
      line(c, stone, 1, [986, 484], [993, 484], [987, 477], [992, 477]);
      line(c, dark, 1, [985, 491], [993, 484], [985, 484], [994, 491]);
      c.fillStyle = stone;
      c.fillRect(985, 467, 9, 5);
      c.fillStyle = s.night > 0.5 ? '#ffe09e' : dark;
      c.fillRect(986, 468, 6, 2);
      line(c, dark, 1.5, [982, 473], [996, 473]);
      poly(c, roof, [983, 467], [989, 463], [996, 467]);
      c.restore();
    }
    if (enabled[7] && s.ground < 0.3) {
      poly(c, '#897c5b', [1038, 851], [1094, 831], [1134, 836], [1070, 858]);
      for (let i = 0; i < 5; i++) line(c, '#a1936c', 1, [1044 + i * 5, 851 + i], [1100 + i * 5, 833 + i]);
    }
    c.restore();
  }
  function draw(c, s, t, k) {
    const a = clamp(t / 4) * clamp((54 - t) / 5);
    c.save();
    c.globalAlpha = a * 0.78;
    const ink = '#526777',
      warm = '#ffd58a',
      pale = '#cfdfeb';
    switch (k) {
      case 0:
        c.translate(215, 181);
        for (let i = 0; i < 9; i++) {
          const x = 830 + i * 12,
            y = 523 + Math.max(0, i - 3) * 2;
          c.fillStyle = warm;
          c.fillRect(x + 3, y - 4, 2, 4);
          if (i % 3 === 0) dot(c, x + 7, y - 2, 1.2, '#ffe6a9');
        }
        break;
      case 1: {
        const angle = 0.77 + 0.24 * Math.sin(t * 0.14);
        line(c, '#202942', 3, [272, 422], [272 + Math.cos(angle) * 11, 422 - Math.sin(angle) * 11]);
        dot(c, 280, 423, 1.2 + Math.sin(t * 2) * 0.4, warm);
        break;
      }
      case 2:
        c.globalAlpha = a;
        gondola(c, s, t, false);
        gondola(c, s, t, true);
        break;
      case 3: {
        const x = 200 + t * 13,
          y = 345 + Math.sin(t * 0.19) * 19;
        c.strokeStyle = '#e4a963';
        c.lineWidth = 5;
        c.beginPath();
        c.arc(x, y, 20, Math.PI * 1.12, Math.PI * 1.88);
        c.stroke();
        line(c, ink, 1, [x - 14, y - 7], [x, y + 17], [x + 14, y - 7]);
        dot(c, x, y + 19, 3, ink);
        break;
      }
      case 4:
        for (let i = 0; i < 7; i++) {
          const u = (t * 0.33 + i * 0.173) % 1,
            x = 230 + i * 147 + u * 82,
            y = 80 + (i % 3) * 37 + u * 45;
          c.globalAlpha = a * (1 - u) * 0.85;
          line(c, pale, 1.5, [x - 27, y - 15], [x, y]);
        }
        break;
      case 5:
        for (let i = 0; i < 13; i++) {
          const x = 160 + t * 18 - i * 12,
            y = 310 + Math.abs(i - 6) * 7 + Math.sin(t * 3 + i) * 2;
          line(c, ink, 1.7, [x - 5, y + 2], [x, y], [x + 5, y + Math.sin(t * 4 + i) * 3]);
        }
        break;
      case 6:
        sweep(c, t);
        break;
      case 7:
      case 8:
        for (let i = 0; i < 4; i++) {
          const x = 480 + t * (k === 8 ? 4 : 1.6) + i * 12,
            y = 534 - i * 2;
          dot(c, x, y - 4, 2, ink);
          line(c, ink, 2, [x, y - 2], [x - 2, y + 4], [x + 2, y + 8]);
          if (k === 8) line(c, pale, 1, [x - 6, y + 9], [x + 7, y + 8]);
        }
        break;
      case 9:
        poly(
          c,
          '#bd5c39',
          [304, 448],
          [312, 449 + Math.sin(t * 3)],
          [318, 451 + Math.sin(t * 3 - 1) * 2],
          [304, 453],
        );
        break;
      case 10:
        dot(c, 989, 529, 2 + Math.max(0, Math.sin(t * 1.4)) * 1.8, warm);
        break;
      case 11:
        dot(c, 1080, 702, 1 + 3 * Math.sin(Math.PI * clamp(t / 54)) ** 4, warm);
        break;
      case 12:
        for (let i = 0; i < 30; i++) {
          const x = 520 + i * 8 + Math.sin(t * 0.6 + i) * 6,
            y = 495 + ((t * 23 + i * 7) % 55);
          line(c, '#a8c2d077', 1, [x, y], [x - 3, y + 9]);
        }
        break;
      case 13:
        if (!s.lights) break;
        c.globalAlpha *= s.auroraStrength;
        c.strokeStyle = '#86d8bc77';
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(360, 330);
        c.bezierCurveTo(520, 280 + Math.sin(t * 0.5) * 15, 710, 350, 880, 300);
        c.stroke();
        break;
      case 14:
        {
          const x = 1050 + t * 0.95,
            y = 849 - t * 0.29;
          c.fillStyle = '#ad8652';
          c.fillRect(x, y - 5, 12, 5);
          dot(c, x + 3, y, 2, ink);
          dot(c, x + 10, y, 1.5, ink);
        }
        break;
      case 15:
        c.translate(0, 64);
        poly(
          c,
          '#d7e8ff33',
          [989, 466],
          [989 + Math.sin(t * 0.35) * 95, 334],
          [1013 + Math.sin(t * 0.35) * 95, 336],
        );
        dot(c, 989, 466, 2, warm);
        break;
    }
    c.restore();
  }
  for (const [id, title, sample, when, k] of specs)
    World.register({
      id,
      title,
      sample,
      condition: hints[k],
      group: 'horizon',
      when,
      delay: [12, 30],
      cooldown: [100, 200],
      start() {
        return {
          duration: 54,
          draw(c, s, t) {
            draw(c, s, t, k);
            return t < 54;
          },
        };
      },
    });
  let icePath, iceEdge;
  function icicles() {
    if (icePath) return;
    icePath = new Path2D();
    iceEdge = new Path2D();
    for (let i = 0; i < 48; i++) {
      const x = i < 28 ? 1486 + i * 4.6 : 1335 + (i - 28) * 4.1;
      const y = i < 28 ? 704 : 708 - (x - 1335) * 1.03;
      const h = 3 + ((i * 17.73) % 11);
      icePath.moveTo(x - 1.7, y);
      icePath.lineTo(x + 1.7, y);
      icePath.lineTo(x + Math.sin(i * 3) * 1.1, y + h);
      icePath.closePath();
      iceEdge.moveTo(x - 0.7, y + 1);
      iceEdge.lineTo(x, y + h * 0.8);
    }
  }
  function paint(c, s, t, dt, key) {
    if (c.bayView?.bottom < 650) return;
    c.save();
    const sun = s.kind === 'clear' && s.night < 0.3 && (s.solar?.altitude ?? 15) > 4;
    if ((!key || key === 'glitter') && sun && s.ground > 0.12) {
      const strength = Math.min(1, s.ground * 1.4);
      for (let i = 0; i < 48; i++) {
        const x = (i * 173.31 + 37) % 1920;
        const y = 986 + ((i * 31.71) % 87);
        const a = Math.max(0, Math.sin(t * 0.72 + i * 7.13)) ** 18 * strength * 0.72;
        if (a < 0.035) continue;
        c.globalAlpha = a;
        c.strokeStyle = '#fff8da';
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(x - 3, y);
        c.lineTo(x + 3, y);
        c.moveTo(x, y - 2);
        c.lineTo(x, y + 2);
        c.stroke();
      }
    }
    if ((!key || key === 'icicles') && s.ground > 0.12 && s.climate >= -5 && s.climate < 8 && !['storm', 'rain'].includes(s.kind)) {
      icicles();
      c.globalAlpha = Math.min(0.88, s.ground * 1.8);
      c.fillStyle = '#a9c9dc';
      c.fill(icePath);
      c.strokeStyle = '#eef7f4';
      c.lineWidth = 0.8;
      c.stroke(iceEdge);
      if (s.climate > 0) {
        c.globalAlpha = 0.65;
        c.fillStyle = '#cde5ed';
        for (let i = 0; i < 7; i++) {
          const u = (t * 0.42 + i * 0.173) % 1;
          if (u > 0.3) continue;
          const x = 1494 + i * 17.8,
            y = 712 + Math.pow(u / 0.3, 2) * 71;
          c.beginPath();
          c.ellipse(x, y, 0.9, 2.2, 0, 0, tau);
          c.fill();
        }
      }
    }
    if (
      (!key || key === "pollen") && [6, 7, 8].includes(s.month) &&
      s.climate > 17 &&
      s.night < 0.5 &&
      ['clear', 'clouds'].includes(s.kind) &&
      s.wind < 9
    ) {
      c.fillStyle = '#f6d87d';
      for (let i = 0; i < 28; i++) {
        const u = (t * 0.055 + i * 0.61803) % 1;
        const x = 1060 + u * 245 + Math.sin(i * 4 + t * 0.9) * 13;
        const y = 904 + ((i * 17.7) % 43) + Math.sin(t * 0.8 + i * 2) * 8;
        c.globalAlpha = Math.sin(u * Math.PI) * 0.42;
        c.beginPath();
        c.arc(x, y, 0.8 + (i % 3) * 0.3, 0, tau);
        c.fill();
      }
    }
    c.restore();
  }
  window.Horizon = { paint, structures, farBank, valley, terrace };
})();

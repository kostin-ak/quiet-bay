'use strict';
const Art = (() => {
  const { clamp } = Bay,
    tau = Math.PI * 2;
  let c, seed;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const mix = (a, b, t) =>
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(a.slice(i, i + 2), 16) * (1 - clamp(t)) + parseInt(b.slice(i, i + 2), 16) * clamp(t),
        )
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  function gradient(top, bottom, ...colors) {
    const g = c.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function oval(x, y, w, h, color, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, tau);
    c.fillStyle = color;
    c.fill();
  }
  function path(points, color, width = 0) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    if (width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function glow(x, y, r, color, alpha = 1) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    c.save();
    c.globalAlpha *= alpha;
    rect(x - r, y - r, 2 * r, 2 * r, g);
    c.restore();
  }
  const schemes = [
    [
      '#286ab1',
      '#71c1dc',
      '#ffedbd',
      '#779ec3',
      '#467baa',
      '#235884',
      '#153c59',
      '#0c273f',
      '#e3f6ff',
      '#4c9dba',
    ],
    [
      '#382e79',
      '#bd6188',
      '#ffb15f',
      '#b25c71',
      '#824669',
      '#4d3660',
      '#2e254c',
      '#181a38',
      '#ffd1af',
      '#9e5878',
    ],
    [
      '#080f32',
      '#222e68',
      '#756cb5',
      '#414883',
      '#28366a',
      '#192751',
      '#101b3e',
      '#090f29',
      '#8aabe0',
      '#304581',
    ],
    [
      '#263f77',
      '#768fc0',
      '#ffe2c5',
      '#737eaa',
      '#4c6091',
      '#303f75',
      '#212e56',
      '#111c3c',
      '#e1ebff',
      '#627caf',
    ],
  ];
  function palette(s) {
    const hues = [
      '#5b86d4',
      '#699ae0',
      '#599bce',
      '#4092b8',
      '#3385ad',
      '#286aac',
      '#2063a2',
      '#316ab4',
      '#547cc0',
      '#666bac',
      '#616eaa',
      '#5a80cc',
    ];
    const day = schemes[0].slice();
    day[0] = hues[s.month - 1];
    day[1] = mix(
      day[1],
      s.month >= 9 && s.month <= 10 ? '#ffb974' : '#bad6fe',
      s.month >= 5 && s.month <= 8 ? 0.04 : 0.44,
    );
    return day.map((v, i) => {
      const base = mix(mix(v, schemes[2][i], s.night), schemes[1][i], s.dusk);
      const over = mix(mix(schemes[3][i], schemes[2][i], s.night * 0.94), schemes[1][i], s.dusk * 0.36);
      return mix(
        base,
        mix(over, '#131735', s.kind === 'storm' ? 0.46 : 0),
        s.cloud * (s.kind === 'clouds' ? 0.62 : 0.96),
      );
    });
  }
  function pine(x, y, h, color, snow, amount = 0, detail = 0) {
    if (detail) return Fir.draw(c, x, y, h, color, snow, amount, random());
    // Mid-distance firs share a trunk, but individual shoots break the outline.
    const w = h * (0.135 + random() * 0.087);
    path(
      [
        x - h * 0.015,
        y,
        x - w * 0.46,
        y - h * 0.18,
        x - w * 0.12,
        y - h * 0.85,
        x,
        y - h,
        x + w * 0.17,
        y - h * 0.75,
        x + w * 0.46,
        y - h * 0.15,
        x + h * 0.015,
        y,
      ],
      color,
    );
    for (let i = 0; i < 12; i++) {
      const f = (i + 1) / 12;
      for (const d of [-1, 1]) {
        const a = w * d * (0.06 + 0.94 * f) * (0.67 + random() * 0.33),
          b = y - h + h * (0.91 * f + random() * 0.045);
        const root = b - h * (0.062 + 0.059 * f);
        path(
          [
            x,
            root - h * 0.027,
            x + a * 0.38,
            root + h * 0.044,
            x + a * 0.55,
            root + h * 0.04,
            x + a,
            b - h * 0.021,
            x + a * 0.77,
            b - h * 0.019,
            x + a * 0.89,
            b,
            x + a * 0.49,
            b - h * 0.02,
            x + a * 0.54,
            b + h * 0.004,
            x,
            b - h * 0.024,
          ],
          color,
        );
        if (random() < amount * 0.88)
          path(
            [
              x,
              root,
              x + a * 0.48,
              root + h * 0.036,
              x + a * 0.93,
              b - h * 0.023,
              x + a * 0.53,
              b - h * 0.042,
              x,
              root + h * 0.029,
            ],
            snow,
          );
      }
    }
  }
  function sky(s, p) {
    const [high, mid, low] = p;
    rect(0, 0, 1920, 1080, gradient(0, 680, high, mid, low));
    const moon = s.night > 0.56;
    const arc = Math.tanh((s.solar.azimuth - 180) / 36);
    const x = moon
      ? 495 + 110 * Math.sin(((s.date.getHours() + s.date.getMinutes() / 60) * Math.PI) / 12)
      : 960 + arc * 535;
    const y = moon
      ? 253
      : Math.max(90, Math.min(105 + 375 * arc * arc, 450 - Math.max(0, s.solar.altitude) * 5));
    s.sunX = x;
    c.save();
    c.globalAlpha = s.night * (1 - s.cloud);
    for (let i = 0; i < 370; i++) {
      const a = random() * 1920,
        b = random() * 600,
        r = 0.35 + random() ** 4 * 1.6;
      oval(a, b, r, r, '#fffaf2');
      if (r > 1.8) glow(a, b, 8, '#c3e5ff', 0.64);
    }
    if (s.lights) {
      for (let j = 0; j < 2; j++) {
        c.save();
        c.globalAlpha *= 0.36 * s.auroraStrength;
        for (let i = 0; i < 1920; i += 2) {
          const b = 170 + 55 * Math.sin(i * 0.005 + j * 0.7) + 110 * Math.sin(i * 0.0026 + 1.6 * j) + j * 59;
          const a = 0.44 + 0.23 * Math.sin(i * 0.017) + 0.08 * Math.sin(i * 0.11) + 0.035 * random();
          const g = gradient(b - 230, b + 26, '#4adbd000', '#60f9cc38', '#65ffddbb', '#72f9ff00');
          c.save();
          c.globalAlpha *= a;
          rect(i, b - 230, 2, 256, g);
          c.restore();
        }
        c.restore();
      }
    }
    c.restore();
    c.save();
    c.globalAlpha = (1 - s.cloud * 0.86) * (moon ? clamp((s.night - 0.56) * 3) : clamp(1 - s.night / 0.56));
    const bloodMoon = moon && s.holiday === 'pumpkins' && s.hallowdecor;
    const light = moon ? (bloodMoon ? '#ff793f' : '#d3edff') : '#fff5b3';
    glow(x, y, moon ? 210 : 485, light, moon ? 0.23 : 0.68);
    for (const r of [136, 103, 78]) oval(x, y, r, r, light + '13');
    if (moon) {
      oval(x, y, 51, 51, bloodMoon ? '#a94938' : '#c7ddff33');
      const pts = [],
        sign = s.moon < 0.5 ? 1 : -1;
      for (let i = 0; i <= 64; i++) {
        const a = (i * Math.PI) / 64;
        pts.push(x + sign * 51 * Math.sin(a), y - 51 * Math.cos(a));
      }
      for (let i = 64; i >= 0; i--) {
        const a = (i * Math.PI) / 64;
        pts.push(x + sign * 51 * Math.sin(a) * Math.cos(tau * s.moon), y - 51 * Math.cos(a));
      }
      path(pts, bloodMoon ? '#ffba68' : '#e1f5ff');
    } else oval(x, y, 55, 55, '#fffce5');
    c.restore();
  }
  function ridge(anchors, noise) {
    const pts = [];
    function part(x, y, u, v, n) {
      if (u - x < 6) {
        pts.push(x, y);
        return;
      }
      const m = (x + u) / 2,
        h = (y + v) / 2 + (random() - 0.5) * n;
      part(x, y, m, h, n * 0.62);
      part(m, h, u, v, n * 0.62);
    }
    for (let i = 2; i < anchors.length; i += 2) part(...anchors.slice(i - 2, i + 2), noise);
    return pts.concat(anchors.slice(-2));
  }
  function viaduct(s, p) {
    const stone = mix(p[5], p[3], 0.26);
    // Eight masonry arches crossing the saddle between the wooded slopes.
    c.fillStyle = stone;
    c.beginPath();
    c.moveTo(616, 644);
    c.lineTo(1000, 644);
    c.lineTo(1000, 666);
    for (let x = 1000; x > 616; x -= 48) {
      c.lineTo(x - 3, 666);
      c.bezierCurveTo(x - 3, 644, x - 45, 644, x - 45, 666);
      c.lineTo(x - 48, 666);
      rect(x - 3, 665, 6, 51, stone);
    }
    c.lineTo(616, 644);
    c.fill();
    rect(613, 665, 6, 51, stone);
    rect(613, 640, 390, 5, stone);
    rect(614, 640, 388, 1.5, mix(p[4], p[8], s.ground));
    // Both rails belong to the permanent bridge, including its lake reflection.
    rect(628, 635, 359, 5, mix(stone, p[4], 0.28));
    rect(628, 634.4, 359, 1, mix(stone, p[8], 0.23 + s.ground * 0.44));
    rect(628, 639.1, 359, 0.9, mix(stone, p[6], 0.45));
    for (let x = 616; x < 1001; x += 24) rect(x, 636, 1, 5, stone);
    rect(616, 636, 384, 0.9, stone);
    // Inset stones, parapet caps and recessed arches follow the railway deck.
    const shade = mix(stone, p[7], 0.33),
      rim = mix(stone, p[8], 0.22 + s.ground * 0.31);
    for (let x = 616; x <= 1000; x += 48) {
      rect(x - 3, 665, 2, 50, shade);
      rect(x - 4, 662, 8, 2, rim);
      rect(x - 4, 664, 8, 1, shade);
      rect(x - 2, 635, 4, 6, stone);
      rect(x - 2, 635, 4, 1, rim);
      for (let k = 0; k < 4; k++) rect(x - 3, 671 + k * 11, 6, 0.7, shade);
      if (x === 1000) break;
      c.strokeStyle = shade;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x + 3, 666);
      c.bezierCurveTo(x + 3, 642, x + 45, 642, x + 45, 666);
      c.stroke();
      rect(x + 22, 646, 4, 4, rim);
      for (let j = 0; j < 3; j++) rect(x + 7 + 12 * j, 642, 8, 0.7, shade);
    }
    for (const x of [615, 1000]) {
      rect(x - 13, 620, 26, 26, stone);
      const d = x < 800 ? -1 : 1;
      path(
        [
          x - d * 24,
          729,
          x - d * 14,
          646,
          x + d * 19,
          644,
          x + d * 45,
          664,
          x + d * 105,
          685,
          x + d * 127,
          729,
        ],
        stone,
      );
      path([x - d * 14, 647, x + d * 4, 645, x + d * 17, 674, x + d * 32, 705], p[4] + '7a');
      for (let j = 0; j < 24; j++) {
        const a = x + d * (15 + j * 3.1),
          b = 645 + j * 1.94,
          h = 5 + Math.sin(j * 8) * 4;
        path([a - 3, b + 6, a, b - h, a + 3, b + 6], stone);
      }
      path([x - 16, 620, x, 611, x + 16, 620], mix(p[5], p[8], s.ground * 0.41));
      oval(x, 633, 8, 9, p[6]);
      rect(x - 8, 633, 16, 9, p[6]);
      rect(x - 14, 619, 28, 2, rim);
      for (const side of [-1, 1]) {
        rect(x + side * 11 - 1, 622, 2, 21, shade);
        rect(x + side * 11 - 2, 642, 4, 5, rim);
      }
      rect(x - 4, 622, 8, 1, rim);
      if (s.lit > 0.46) {
        oval(x - 10, 628, 1.6, 1.6, '#ffdf8a');
        glow(x - 10, 628, 10, '#ffb664', 0.49);
      }
    }
  }
  function mountains(s, p) {
    seed = 823;
    Peaks.draw(c, s, p);
    for (const [j, anchors] of [
      [
        4,
        [
          0, 390, 181, 475, 267, 437, 485, 594, 601, 566, 762, 646, 991, 552, 1090, 599, 1220, 532, 1360, 578,
          1550, 446, 1670, 501, 1920, 364,
        ],
      ],
      [
        5,
        [
          0, 476, 188, 511, 366, 593, 514, 619, 705, 681, 832, 697, 1034, 645, 1146, 630, 1348, 555, 1510,
          607, 1782, 474, 1920, 444,
        ],
      ],
      [
        6,
        [
          0, 585, 168, 613, 281, 636, 397, 681, 550, 702, 688, 721, 976, 724, 1167, 693, 1365, 650, 1592, 676,
          1920, 504,
        ],
      ],
    ]) {
      if (j === 6) {
        if (s.happenings) Horizon.valley(c, s, p);
        viaduct(s, p);
      }
      const r = ridge(anchors, j === 4 ? 40 : 19);
      if (s.happenings && j < 6) Horizon.terrace(r, j);
      const color = mix(p[j], p[8], s.ground * (j === 4 ? 0.22 : 0.08));
      path([...r, 1920, 732, 0, 732], gradient(515, 730, color, mix(color, p[2], j === 6 ? 0.15 : 0.34)));
      if (j === 4) {
        // Use the existing ridge coordinates so rock faces never extend above the skyline.
        for (let i = 2; i < r.length - 4; i += 4) {
          const x = r[i],
            y = r[i + 1],
            len = 12 + 58 * Math.abs(Math.sin(x * 1.644));
          const side = r[i + 3] > y ? 1 : -1;
          path(
            [x, y + 2, x + side * len * 0.18, y + len, x - 3, y + len * 0.48],
            side === 1 ? p[3] + '23' : p[6] + '19',
          );
          if (s.ground > 0.2 && y < 600 && i % 3 === 0)
            path([x, y + 2, x + 3, y + len * 0.42, x - 2, y + 9], p[8] + '46');
        }
      }
      if (j >= 5)
        for (let i = 0; i < r.length; i += 2) {
          const x = r[i],
            y = r[i + 1],
            h = (j === 5 ? 12 : 31) * (0.2 + random()) * (0.35 + Math.abs(x - 823) / 1010);
          path([x - h * 0.24, y + 5, x, y - h, x + h * 0.21, y + 5], mix(color, p[2], 0.13));
        }
    }
    if (s.happenings) Horizon.farBank(c, s);
    if (s.kind === 'fog' || s.cloud > 0.55)
      rect(0, 450, 1920, 295, gradient(450, 745, p[8] + '00', p[8] + (s.kind === 'fog' ? 'be' : '35')));
  }
  function lake(s, p) {
    rect(0, 730, 1920, 350, gradient(730, 1000, mix(p[9], p[2], 0.54), p[9], p[6]));
    c.save();
    c.translate(0, 730);
    c.scale(1, -0.59);
    c.globalAlpha = s.frozen ? 0.36 * s.iceMirror : 0.42;
    if (!c.bayView) {
      c.drawImage(c.canvas, 0, 0, c.canvas.width, (c.canvas.height * 730) / 1080, 0, -730, 1920, 730);
    } else if (c.bayView.bottom > 730 && c.globalAlpha > 0) {
      // The reflected peaks can lie entirely outside the camera. Paint just their reflected strip.
      const v = c.bayView;
      const tile = document.createElement('canvas');
      const m = c.getTransform();
      tile.width = c.canvas.width;
      tile.height = Math.ceil((v.bottom - Math.max(v.top, 730)) * (-m.d / 0.59));
      const ink = tile.getContext('2d');
      ink.setTransform(m.a, 0, 0, m.d, m.e, Math.min(0, m.f) - m.d * 730);
      withContext(ink, () => {
        seed = 71;
        sky(s, p);
        mountains(s, p);
      });
      c.resetTransform();
      c.drawImage(tile, 0, Math.max(0, m.f));
    }
    c.restore();
    seed = 436;
    if (s.frozen) {
      c.save();
      c.globalAlpha = 0.49 + 0.51 * s.iceCover;
      rect(0, 730, 1920, 340, gradient(730, 1000, p[8] + '50', p[8] + '8c', p[5] + '8a'));
      c.globalAlpha = s.iceCover * 0.67;
      rect(0, 730, 1920, 340, gradient(730, 1040, p[8], mix(p[8], p[9], 0.36)));
      c.globalAlpha = 1 - 0.72 * s.iceCover;
      for (let i = 0; i < 155; i++) {
        const x = random() * 1920,
          y = 732 + random() ** 1.5 * 265,
          w = 12 + random() * 151;
        path(
          [x, y, x + w * 0.48, y - 1.6, x + w, y - 0.5, x + w * 0.66, y + random() * 3],
          i % 4 ? p[8] + '56' : p[5] + '38',
        );
      }
      for (const [x, y, d] of [
        [411, 858, 1],
        [962, 889, -1],
        [1010, 782, -1],
        [553, 924, 1],
      ]) {
        const pts = [x, y];
        for (let i = 0; i < 7; i++) {
          const a = pts.at(-2) + d * (7 + random() * 37),
            b = pts.at(-1) + random() * 16 - 11;
          pts.push(a, b);
          if (i === 2 || i === 4) path([a, b, a - d * 11, b - 8, a - d * 37, b - 13], p[8] + '8a', 1);
        }
        path(pts, p[8] + 'b4', 1.6);
      }
      c.restore();
      return;
    }
    for (let i = 0; i < 360; i++) {
      const x = random() * 1920,
        y = 730 + random() ** 1.5 * 310;
      rect(x, y, random() * 78 + 4, 0.5 + random() * 1.7, i % 3 ? p[8] + '38' : p[6] + '29');
    }
    for (let i = 0; i < 115; i++) {
      const y = 734 + random() * 230;
      rect(s.sunX + (random() - 0.5) * (y - 690) - 32, y, 4 + random() * 70, random() * 2.5, p[2] + '80');
    }
  }
  // Rasterise only the bounding box of each moving mass of foliage.
  const endings = new Map();
  function layer(id, x, y, w, h, pivot, flex, paint) {
    const target = c;
    const view = target.bayView;
    const before = seed;
    c = Life.surface(id, x, y, w, h, pivot, flex, (target.canvas.width * (view?.zoom || 1)) / 1920, view);
    try {
      const cached = endings.get(id);
      if (c.canvas.hidden && cached?.before === before) seed = cached.after;
      else {
        paint(c);
        endings.set(id, { before, after: seed });
      }
    } finally {
      c = target;
    }
  }
  function withContext(ctx, paint) {
    const prior = c;
    c = ctx;
    try {
      paint();
    } finally {
      c = prior;
    }
  }
  function draw(ctx, s) {
    c = ctx;
    seed = 71;
    const naturalPalette = palette(s);
    const theme = typeof Display === 'undefined' ? null : Display.prefs.theme;
    const p = theme && typeof Theme !== 'undefined' ? Theme.apply(naturalPalette, s, theme) : naturalPalette;
    s.palette = p;
    sky(s, p);
    mountains(s, p);
    lake(s, p);
    Shore.draw(ctx, s, p);
    if (s.holiday === 'pumpkins') Halloween.draw(ctx, s);
  }
  return { draw, layer, withContext, mix, gradient, path, rect, oval, glow, pine, random };
})();

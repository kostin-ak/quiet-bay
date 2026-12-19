'use strict';
window.Gardening = (() => {
  const { PI, sin, cos } = Math;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, f) => a + (b - a) * f;
  const smooth = (v) => {
    const f = clamp(v);
    return f * f * (3 - 2 * f);
  };
  const span = (t, a, b) => smooth((t - a) / (b - a));
  const runs = new WeakMap();
  const activities = new Set(['sow', 'water', 'harvest', 'rake', 'weed', 'fertilize']);
  const { stage, snapshot, restore, apply } = Soil;
  const preview = () => Display.preview;
  let paints, latestPalette;
  function palette(s) {
    if (latestPalette === s.palette && paints) return paints;
    latestPalette = s.palette;
    const { mix } = Art;
    const p = s.palette;
    const soil = (color) => mix(color, p[6], 0.16 + 0.57 * s.night);
    paints = {
      ground: soil('#583a2d'),
      row: soil('#886048'),
      damp: soil('#49362e'),
      edge: soil('#473127'),
      bark: soil('#80604f'),
      bright: soil('#b99573'),
      shadow: p[7],
      green: soil('#4d783a'),
      light: soil('#83a65a'),
      darkLeaf: soil('#365738'),
      metal: soil('#38495b'),
      water: soil('#599ec0'),
      stone: soil('#a69882'),
      gold: soil('#ffc434'),
      lime: soil('#bdd77a'),
      sage: soil('#70ad72'),
      tomato: soil('#ec4736'),
      peach: soil('#ffb269'),
      carrot: soil('#d88038'),
      carrotLit: soil('#efb05c'),
      snow: p[8],
      shade: mix(p[5], p[8], 0.56),
    };
    return paints;
  }

  // Draw a small terraced kitchen garden at double resolution. The background
  // stays cached between growth stages and the two moving flower heads are cheap.
  const beds = document.createElement('canvas');
  beds.width = 398;
  beds.height = 238;
  const pen = beds.getContext('2d');
  let key = '';
  function paint(c, s, t) {
    const { sownAt, progress, weeds, fedAt, moisture } = Soil.current;
    const growth = sownAt ? 0.16 + 0.84 * progress ** 0.7 : 0;
    const wet = moisture > 0.45 || s.kind === 'rain' || s.kind === 'storm';
    const snow = Math.round(clamp(s.ground) * 10) / 10;
    const cfg = Display.prefs;
    const v = c.bayView;
    if (v && (v.left > 1605 || v.right < 1398 || v.top > 940 || v.bottom < 810)) return;
    const detail = v?.detail || 2;
    const next = [
      detail,
      s.palette[6],
      s.palette[8],
      s.month,
      snow,
      Math.round(growth * 36),
      !!wet,
      Math.round(weeds * 15),
      fedAt,
      cfg.gardenStyle,
      cfg.sunflowers,
      cfg.barrel,
    ].join('/');
    const p = palette(s);
    if (key !== next) {
      key = next;
      if (beds.width !== 199 * detail) {
        beds.width = 199 * detail;
        beds.height = 119 * detail;
      }
      pen.setTransform(detail, 0, 0, detail, -1402 * detail, -818 * detail);
      pen.clearRect(1402, 818, 199, 119);
      drawBeds(pen, p, s, growth, snow, wet, cfg);
    }
    c.drawImage(beds, 1402, 818, 199, 119);
    if (cfg.sunflowers !== false && s.month >= 6 && s.month <= 9 && snow < 0.2) {
      for (const [x, y, h] of [
        [1556, 880, 44],
        [1568, 884, 33],
      ]) {
        const drift = Math.sin(t * 1.6 + x) * 1.1 + Math.max(-5, Math.min(5, s.crosswind * 0.48));
        const top = x + drift;
        Resident.line(c, p.darkLeaf, 2, x, y, x + drift * 0.24, y - h * 0.47, top, y - h);
        Resident.oval(c, p.green, x - 4, y - h * 0.39, 6, 2.55, 0.47);
        Resident.oval(c, p.light, x + 5, y - h * 0.56, 6, 2.65, -0.62);
        for (let i = 0; i < 10; i++) {
          const a = (i * PI) / 5;
          Resident.oval(c, i % 2 ? p.carrotLit : p.gold, top + cos(a) * 5, y - h + sin(a) * 5, 3, 1.8, a);
        }
        Resident.oval(c, p.edge, top, y - h, 4.5, 4.1);
        Resident.oval(c, p.bark, top - 1, y - h - 1, 2.6, 2.2);
      }
    }
  }
  function drawBeds(c, p, s, growth, snow, wet, cfg) {
    const o = (color, ...args) => Resident.oval(c, color, ...args);
    const l = (color, ...args) => Resident.line(c, color, ...args);
    const poly = (color, ...args) => Resident.polygon(c, color, ...args);
    const lush = s.month >= 5 && s.month <= 9 && snow < 0.2;
    const mode = cfg.gardenStyle || 'mixed';
    const wood = p.bark,
      shade = p.shadow + '62';
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // Stone approach between the timber beds.
    o(p.shadow + '32', 1502, 909, 84, 18, -0.05);
    for (let i = 0; i < 5; i++) {
      const x = 1499 - i * 2,
        y = 886 + i * 9;
      o(shade, x, y + 1, 7, 3);
      o(i % 2 ? p.stone : p.shade, x, y - 1, 6, 2.4, sin(i) * 0.16);
    }
    // Woven hazel fence and a little rain barrel.
    for (let j = 0; j < 2; j++) l(wood, 2, 1435, 881 - j * 7, 1501, 878 - j * 7, 1557, 875 - j * 7);
    for (let i = 0; i < 9; i++) {
      const x = 1436 + 15 * i,
        y = 890 - i * 0.8;
      l(p.edge, 4, x, y, x + sin(i), y - 17);
      l(p.bright, 1.3, x - 1, y - 4, x - 1 + sin(i), y - 17);
      if (snow) o(p.snow, x + sin(i), y - 18, 3.3, 2 * snow);
    }
    if (cfg.barrel !== false) {
      o(shade, 1576, 908, 16, 4);
      poly(p.edge, 1563, 882, 1586, 882, 1584, 905, 1577, 908, 1566, 906);
      for (let i = 0; i < 5; i++) l(i < 2 ? p.bright : p.bark, 3.1, 1566 + i * 4.4, 883, 1568 + i * 3.4, 905);
      for (const y of [888, 900]) l(p.metal, 2, 1565, y, 1575, y + 2, 1584, y);
      o(p.bright, 1575, 882, 12, 4.2);
      o(snow ? p.snow : p.edge, 1575, 882, 10, 3.3);
      if (!snow) {
        o(p.water, 1575, 883, 8, 2);
        l(p.shade, 1, 1570, 882, 1576, 883);
      }
    }
    function leaf(x, y, a, r, tint) {
      const dx = cos(a) * r,
        dy = sin(a) * r;
      o(tint, x + dx * 0.48, y + dy * 0.48, r * 0.58, r * 0.255, a);
      l(p.light, 0.63, x, y, x + dx * 0.78, y + dy * 0.78);
    }
    function cabbage(x, y, n, g) {
      o(shade, x + 2, y + 1, 8 * g, 3 * g);
      for (let k = 0; k < 7; k++)
        leaf(x, y, PI + k * 0.49 + n * 0.06, (8 + sin(k + n)) * g, k % 2 ? p.green : p.darkLeaf);
      o(p.sage, x, y - 4 * g, 5 * g, 4.5 * g);
      o(p.lime, x - 1, y - 5.4 * g, 3.3 * g, 2.6 * g);
      o(p.green, x + 1, y - 2 * g, 4 * g, 1.7 * g, -0.32);
    }
    function vine(x, y, n, g) {
      l(wood, 1.6, x, y, x + sin(n) * 3, y - 32);
      if (g <= 0) return;
      const h = 30 * g;
      l(p.darkLeaf, 2, x, y, x - 2, y - h * 0.62, x + 1, y - h);
      for (let k = 0; k < 7; k++) {
        const a = (k % 2 ? -2.7 : -0.6) + sin(n + k) * 0.3;
        leaf(x - 1, y - h * (0.25 + k * 0.12), a, (6 + cos(k + n)) * g, k % 2 ? p.green : p.light);
      }
      if (g > 0.54)
        for (let k = 0; k < 4; k++) {
          const a = x + sin(n + k * 2) * 4,
            b = y - h * (0.2 + k * 0.16);
          o(p.edge, a, b + 0.5, 3.4 * g, 3 * g);
          o(g > 0.82 ? p.tomato : p.gold, a, b, 3.2 * g, 2.9 * g);
          o(p.peach, a - 1, b - 1.2, 1, 0.8);
        }
    }
    function bed(x, y, width, lean, right) {
      c.save();
      c.translate(x, y);
      c.transform(1, -0.05, lean, 1, 0, 0);
      const end = width;
      poly(shade, -3, 2, end + 5, 2, end + 8, 34, 0, 36);
      poly(wood, 0, -4, end, -4, end, 33, 0, 33);
      poly(wet ? p.damp : p.ground, 1, -2, end - 1, -2, end - 1, 25, 1, 25);
      for (let i = 0; i < 3; i++) {
        l(wet ? p.ground : p.row, 5, 4, 2 + 9 * i, end - 5, 2 + 9 * i);
        for (let j = 0; j < 13; j++)
          o(p.bright + '75', 5 + j * 3.9, 1 + 9 * i + sin(j * 3 + i) * 1.6, 0.95, 0.54);
      }
      poly(p.edge, 0, 25, end, 25, end, 33, 0, 33);
      l(p.bark, 4, 2, 29, end - 2, 29);
      l(p.bright, 1.6, 1, 25, end, 25);
      for (const u of [1, end - 1]) {
        l(p.edge, 4.8, u, -4, u, 32);
        l(p.bright, 1.5, u - 1, -3, u - 1, 24);
        for (const v of [-4, 25]) {
          l(wood, 5.7, u, v + 6, u, v - 3);
          o(p.bright, u, v - 3, 3.1, 1.8);
          o(p.shadow, u, v, 1, 0.8);
        }
      }
      if (snow > 0.05) {
        c.save();
        c.globalAlpha = Math.min(1, snow * 1.6);
        poly(p.shade, 0, -5, end, -6, end + 1, 25, end * 0.65, 28, 1, 25);
        for (let k = 0; k < 6; k++) {
          const a = 7 + (k * (end - 14)) / 5;
          o(p.snow, a, 7 + sin(k), 10, 14 + cos(k) * 2);
          o(p.snow, a, 18, 10, 7 + cos(k * 5));
        }
        c.restore();
      }
      if (snow < 0.3) {
        const g = growth > 0 ? growth : 0;
        if (right && mode !== 'roots') {
          for (let i = 0; i < 4; i++) vine(8 + i * 12, 4, i * 5, Math.max(g, lush ? 0.47 : 0));
          if (g) for (let i = 0; i < 4; i++) cabbage(9 + i * 12, 19, i, g);
        } else {
          for (let j = 0; j < 2; j++)
            for (let i = 0; i < 5; i++) {
              const u = 8 + i * 10.4,
                v = 5 + j * 14 + sin(i);
              if (mode === 'greens' || (!j && mode === 'mixed'))
                cabbage(u, v, i, Math.max(g, lush ? 0.58 : 0));
              else if (g) {
                if (g > 0.68) o(p.carrot, u, v, 3.7, 2.85);
                for (let k = 0; k < 5; k++)
                  leaf(u, v - 1, -2.55 + k * 0.5, (9 + sin(i * k) * 2) * g, k % 2 ? p.green : p.light);
              }
            }
        }
      }
      c.restore();
    }
    bed(1438, 894, 56, -0.28, false);
    bed(1506, 891, 55, 0.08, true);
    if (snow < 0.2) {
      for (let i = 0; i < Math.round(Soil.current.weeds * 15); i++) {
        const x = 1434 + ((i * 23) % 122),
          y = 901 + ((i * 17) % 25);
        for (let k = 0; k < 4; k++)
          leaf(x, y, -2.4 + k * 0.56, 11 + cos(k * 4 + i) * 4, k % 2 ? p.darkLeaf : p.green);
        l(p.darkLeaf, 1, x, y, x + 1, y - 16);
        o(p.peach, x + 1, y - 16, 1.7, 2.1);
      }
      if (Soil.current.fedAt)
        for (let i = 0; i < 17; i++) o(p.bright, 1439 + ((i * 31) % 114), 898 + ((i * 9) % 22), 0.91, 0.6);
    }
    if (lush)
      for (let i = 0; i < 28; i++) {
        const x = i < 12 ? 1427 + sin(i * 8) * 6 : 1559 + sin(i * 5) * 9;
        const y = i < 12 ? 895 + i * 2 : 916 + sin(i * 4) * 6;
        leaf(x, y, -1.6 + sin(i) * 0.78, 6 + cos(i) * 3, i % 2 ? p.green : p.light);
        if (i % 3 === 0) o(i % 2 ? p.gold : p.peach, x, y - 7, 2, 1.8);
      }
    c.restore();
  }

  function bunch(c, p, x, y, size = 1) {
    const { polygon, line } = Resident;
    for (const [dx, dy] of [
      [-2, -0.5],
      [1, 0.6],
      [3, 0],
    ]) {
      const a = x + dx * size,
        b = y + dy * size;
      polygon(c, p.carrot, a - 1.6 * size, b, a + 1.55 * size, b - 0.7 * size, a + 2 * size, b + 6.2 * size);
      line(c, p.carrotLit, 0.65 * size, a, b + 0.25 * size, a + 1.3 * size, b + 0.55 * size);
      line(c, p.light, 0.83 * size, a, b, a - 0.75 * size, b - 2.8 * size, a - 2.8 * size, b - 4.5 * size);
    }
  }
  function basket(c, p, x, y, full) {
    const { oval, polygon, line } = Resident;
    oval(c, p.shadow + '47', x, y + 1, 10.0, 2.1);
    oval(c, p.edge, x, y - 6, 8.25, 3.2);
    if (full) bunch(c, p, x + 0.5, y - 9.6, 1.48);
    polygon(
      c,
      p.bark,
      x - 8.3,
      y - 6.1,
      x - 4.8,
      y + 0.4,
      x + 4.9,
      y + 0.4,
      x + 8.2,
      y - 6.1,
      x + 3,
      y - 4.2,
      x - 2.8,
      y - 4.2,
    );
    line(c, p.bright, 0.95, x - 7.3, y - 4.5, x - 2.5, y - 2.6, x + 3.2, y - 2.6, x + 7.4, y - 4.4);
    if (full) return;
    c.beginPath();
    c.moveTo(x - 3.4, y - 6.5);
    c.quadraticCurveTo(x - 1.8, y - 17.1, x + 4.2, y - 7.1);
    c.strokeStyle = p.bright;
    c.lineWidth = 1.4;
    c.stroke();
  }

  function sow(c, pose, f, p) {
    const { oval, polygon, line } = Resident;
    const beat = Math.min(2.999, f * 3) % 1;
    const cast = span(beat, 0.22, 0.51) * (1 - span(beat, 0.62, 0.92));
    pose.bend = 0.15 + 0.25 * cast;
    pose.hand = [8.6 + 15.5 * cast, -19.5 - 3.7 * cast];
    pose.prop = (cx, cloth, x, y) => {
      polygon(
        cx,
        cloth.wood,
        x - 3.8,
        y,
        x - 2.5,
        y - 2.0,
        x + 2.1,
        y - 2.0,
        x + 3,
        y + 2.2,
        x + 1.5,
        y + 6.3,
        x - 3.5,
        y + 5.4,
      );
      line(cx, cloth.trim, 1, x - 2, y + 1, x + 2.5, y + 0.5);
    };
    for (let i = 0; i < 7; i++) {
      const pulse = (beat - 0.5 - i * 0.017) * 2.85;
      if (pulse < 0 || pulse >= 1) continue;
      oval(
        c,
        i % 3 ? p.carrotLit : p.bright,
        pose.x + pose.direction * (22 + pulse * (12 + i * 3.1)),
        pose.y - 23 - sin(pulse * PI) * 6.6 + 10 * pulse * pulse,
        0.9,
        0.62,
      );
    }
  }

  function water(c, pose, f, p) {
    const { oval, polygon, line } = Resident;
    const pour = span(f, 0.21, 0.4) * (1 - span(f, 0.68, 0.88));

    const tip = pose.direction * pour * 2.0;
    pose.bend = 0.16 + 0.25 * pour;
    pose.hand = [9.8 + 7 * pour, -26.2 + pour * 1.6];
    pose.prop = (cx, cloth, x, y) => {
      cx.save();
      cx.translate(x + 2.6, y + 4.2);
      cx.rotate(pour * 0.55);
      oval(cx, cloth.dark, -1, -3.4, 5.3, 4.65);
      oval(cx, cloth.trim, -1.1, -3.4, 3.65, 3.1);
      oval(cx, cloth.hat, -1.1, -3.4, 2.45, 2);
      polygon(cx, cloth.hat, -6.8, -1, 4.9, -1.4, 6.1, 6, -6.0, 6.2);
      polygon(cx, cloth.hat, 4.3, 2.3, 9.4, 0.72, 12.8, -2.2, 14.5, -0.95, 9.6, 2.9, 5.1, 4.0);
      line(cx, cloth.trim, 1.21, 13.7, -2.8, 15.0, -0.5);
      line(cx, cloth.knit, 0.95, -5.6, 0.5, -4.6, 4.4, 2.7, 5);
      cx.restore();
    };
    if (pour < 0.08) return;
    c.save();
    c.globalAlpha *= pour;
    for (let i = 0; i < 10; i++) {
      const a = (f * 17.6 + i * 0.15) % 1;
      const x = pose.x + pose.direction * (29 + a * (7 + 1.1 * i)) + tip;
      const y = pose.y - 18.2 + a * 1.2 + a * a * (5.5 + i * 0.25);
      line(c, i % 3 ? p.snow : p.shade, 0.8, x, y, x + pose.direction * (0.8 + a), y + 0.8 + a);
    }

    c.restore();
  }

  function harvest(c, pose, f, p) {
    const bow = span(f, 0.18, 0.41) * (1 - span(f, 0.57, 0.78));
    pose.bend = bow * 0.64;
    pose.hand = [11.2 + 9 * bow, -25.0 + 10.4 * bow];
    if (f > 0.49 && f < 0.8) pose.prop = (cx, _, x, y) => bunch(cx, p, x + 3.5, y + 3.1);
    basket(c, p, pose.x - pose.direction * 13, pose.y - 2, f >= 0.76);
  }

  function rake(c, pose, f, p) {
    const { line, oval } = Resident;
    const progress = span(f, 0.21, 0.84);
    const pull = sin(progress * 6 * PI - PI * 0.5) * 0.5 + 0.5;
    const work = span(f, 0.09, 0.24) * (1 - span(f, 0.82, 0.96));
    pose.bend = (0.16 + pull * 0.28) * work;
    pose.hand = [9.4 + work * (13.2 - 7.7 * pull), -21.7 + work * (4.1 + 2.4 * pull)];
    pose.prop = (cx, cloth, x, y) => {
      const head = x + 20.5 - pull * work * 9;
      line(cx, cloth.dark, 2.65, x - 10.0, y - 12.8, head, -2);
      line(cx, cloth.wood, 1.55, x - 10.0, y - 12.8, head, -2);
      line(cx, cloth.steel, 2.0, head - 5.2, -0.9, head + 4.8, -4.5);
      for (let i = 0; i < 5; i++)
        line(
          cx,
          cloth.shine,
          0.7,
          head - 4.9 + i * 2.25,
          -0.9 - i * 0.87,
          head - 5.6 + i * 2.25,
          0.8 - i * 0.87,
        );
    };
    if (work > 0.1 && pull < 0.85)
      for (let i = 0; i < 4; i++) {
        const x = pose.x + pose.direction * (18 + i * 4.0 + (1 - pull) * 11);
        const y = pose.y - Math.max(0, sin(pull * PI)) * (1.4 + i * 0.9);
        oval(c, i % 2 ? p.carrotLit : p.bark, x, y, 1.5, 0.78, pull * (i - 2));
      }
    return progress;
  }

  function tend(c, pose, f, p, weed) {
    const pulse = (f * 3) % 1;
    const lift = sin(PI * pulse);
    pose.bend = 0.2 + lift * 0.46;
    pose.hand = [11 + lift * 9, -29 + lift * 15];
    pose.prop = (cx, cloth, x, y) => {
      if (weed) {
        Resident.line(cx, cloth.wood, 1.8, x - 4, y - 5, x + 9, y + 7);
        Resident.line(cx, cloth.steel, 2.5, x + 7, y + 7, x + 12, y + 5);
        if (pulse > 0.53)
          for (let i = -1; i <= 1; i++) Resident.line(cx, p.green, 1.7, x + 10, y + 5, x + 10 + i * 4, y - 4);
      } else {
        Resident.polygon(cx, p.bright, x - 5, y - 6, x + 4, y - 5, x + 7, y + 4, x - 4, y + 5);
        Resident.oval(cx, p.green, x + 1, y, 2.1, 3, 0.48);
        for (let i = 0; i < 5; i++) {
          const u = (f * 10 + i * 0.2) % 1;
          Resident.oval(cx, p.peach, x + 6 + 8 * u, y + 1 + 10 * u * u, 1, 0.68);
        }
      }
    };
    basket(c, p, pose.x - pose.direction * 13, pose.y - 2, false);
  }
  function draw(c, s, pose, t, person, dt, w) {
    const action = pose.action;
    if (!activities.has(action)) return person.draw(c, pose, t, dt, w);
    const age = Number.isFinite(pose.age) ? Math.max(0, pose.age) : 0;
    const wait = Number.isFinite(pose.wait) && pose.wait > 0 ? pose.wait : 12;
    const f = clamp(age / wait);
    const started = Number.isFinite(t) ? t - age : 0;
    const now = Date.now();
    let current = runs.get(person);
    if (
      !current ||
      current.action !== action ||
      current.x !== pose.x ||
      current.y !== pose.y ||
      Math.abs(current.started - started) > 0.075 ||
      (preview() && age + 0.1 < current.age)
    ) {
      current = { action, started, x: pose.x, y: pose.y, age, done: false, raked: -1 };
      runs.set(person, current);
      if (preview()) Soil.preview(action);
    }
    current.age = age;

    const actor = { ...pose, canNotice: f < 0.16 || f > 0.92, walking: 0 };
    const p = palette(s);
    if (action === 'sow') sow(c, actor, f, p);
    else if (action === 'water') water(c, actor, f, p);
    else if (action === 'weed' || action === 'fertilize') tend(c, actor, f, p, action === 'weed');
    else if (action === 'harvest') harvest(c, actor, f, p);
    else {
      const progress = rake(c, actor, f, p);
      if ((progress === 1 && current.raked < 1) || progress - current.raked >= 0.018) {
        current.raked = progress;
        if (typeof Orchard !== 'undefined') Orchard.rake(progress);
      }
    }
    if (action !== 'rake' && f >= 0.52 && !current.done) {
      apply(action, s, now);
      current.done = true;
    }
    return person.draw(c, actor, t, dt, w);
  }

  return { paint, draw, stage, snapshot, restore };
})();

'use strict';
(() => {
  const x = 1645,
    y = 853;
  const rakePoint = { x: 1692, y: 860 };
  let seed = 9173;
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const branches = [],
    tips = [],
    leaves = [];
  function branch(ax, ay, angle, len, width, depth) {
    const bend = (rand() - 0.5) * 0.23;
    const bx = ax + Math.sin(angle + bend) * len,
      by = ay - Math.cos(angle + bend) * len;
    branches.push({ ax, ay, bx, by, width, bend });
    if (depth === 0) {
      tips.push({ x: bx, y: by });
      return;
    }
    branch(bx, by, angle + (rand() - 0.5) * 0.24, len * (0.65 + rand() * 0.1), width * 0.67, depth - 1);
    for (const d of [-1, 1]) {
      const f = 0.54 + rand() * 0.31;
      branch(
        ax + (bx - ax) * f,
        ay + (by - ay) * f,
        angle + d * (0.45 + rand() * 0.46),
        len * (0.58 + rand() * 0.14),
        width * 0.51,
        depth - 1,
      );
    }
  }
  branch(0, 0, -0.055, 83, 15, 4);
  branch(-3, -48, -0.63, 67, 9, 3);
  branch(-1, -63, 0.67, 65, 8, 3);
  for (const tip of tips) {
    for (let i = 0; i < 18; i++) {
      const a = rand() * Math.PI * 2,
        r = Math.sqrt(rand());
      leaves.push({
        x: tip.x + Math.cos(a) * r * 18,
        y: tip.y + Math.sin(a) * r * 13,
        rank: rand(),
        color: Math.floor(rand() * 6),
        size: 2 + rand() * 3.2,
        angle: rand() * 3,
      });
    }
  }
  const palettes = {
    spring: ['#629653', '#80a65b', '#9db868', '#acc47b', '#739e55', '#c3cf88'],
    summer: ['#356b42', '#487a43', '#56894a', '#6b9853', '#80a35a', '#93af67'],
    autumn: ['#a54c24', '#bf6226', '#d5812f', '#e3a33d', '#cf7330', '#edb452'],
    winter: ['#aa773d', '#bc8a48', '#8f6132', '#ba8546', '#9a6934', '#c49351'],
  };
  function prefs() {
    return typeof Display !== 'undefined' ? Display.prefs || {} : {};
  }
  function rate() {
    const n = Number(prefs().leafRate ?? 100);
    return Number.isFinite(n) ? Math.max(0, Math.min(250, n)) / 100 : 1;
  }
  function threshold() {
    const n = Number(prefs().rakeAt ?? 55);
    return Number.isFinite(n) ? Math.max(5, Math.min(100, n)) / 100 : 0.55;
  }
  function dirty() {
    if (typeof Journal !== 'undefined') Journal.dirty();
  }
  function autumnPalette() {
    const color = prefs().autumnColor;
    if (typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color)) return palettes.autumn;
    const n = parseInt(color.slice(1), 16),
      rgb = [n >> 16, (n >> 8) & 255, n & 255];
    return [0.67, 0.81, 0.94, 1.08, 1.19, 1.3].map(
      (f) =>
        '#' +
        rgb
          .map((v) =>
            Math.round(Math.max(0, Math.min(255, v * f)))
              .toString(16)
              .padStart(2, '0'),
          )
          .join(''),
    );
  }
  function shadedColors(colors, night) {
    const f = Math.round(Math.max(0, Math.min(1, night || 0)) * 4) / 4;
    if (!f) return colors;
    return colors.map((color) => {
      const n = parseInt(color.slice(1), 16);
      const rgb = [n >> 16, (n >> 8) & 255, n & 255].map((v, i) =>
        Math.round(v * (1 - 0.57 * f) + [24, 38, 68][i] * 0.57 * f),
      );
      return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
    });
  }
  function phase(s) {
    const d = s.date instanceof Date ? s.date : new Date(s.date || Date.now());
    const month = s.month || d.getMonth() + 1;
    const day = d.getDate();
    const autumn =
      month === 9 ? Math.min(0.38, day / 80) : month === 10 ? 0.38 + (day / 31) * 0.62 : month === 11 ? 1 : 0;
    const season = [12, 1, 2].includes(month)
      ? 'winter'
      : [3, 4, 5].includes(month)
        ? 'spring'
        : [9, 10, 11].includes(month)
          ? 'autumn'
          : 'summer';
    return {
      season,
      loss: season === 'winter' ? 1 : autumn,
      growth: season === 'spring' ? Math.min(1, (month - 3 + day / 31) / 2.3) : 1,
      year: month >= 9 ? d.getFullYear() : d.getFullYear() - 1,
    };
  }
  function leaf(c, a, color) {
    c.save();
    c.translate(a.x, a.y);
    c.rotate(a.angle);
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(0, 0, a.size, a.size * 0.48, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  const cache = new Map();
  let pileKey = '',
    pileLayer;
  function pile(remaining, colors) {
    const n = Math.round(remaining * 100);
    const key = n + ':' + colors[0];
    if (pileLayer && key === pileKey) return pileLayer;
    pileKey = key;
    pileLayer = document.createElement('canvas');
    pileLayer.width = 90;
    pileLayer.height = 32;
    const c = pileLayer.getContext('2d');
    c.translate(45, 20);
    const amount = n / 100;
    for (let i = 0; i < n; i++) {
      const a = leaves[i * 7];
      const spread = Math.sin(i * 8.73) * 30 * Math.sqrt(amount);
      leaf(
        c,
        {
          x: spread,
          y: Math.cos(i * 4.21) * 5 - (1 - Math.abs(spread) / 35) * amount * 5,
          size: a.size,
          angle: a.angle,
        },
        colors[a.color],
      );
    }
    return pileLayer;
  }
  function layer(season, loss, growth, night, snow, detail) {
    const l = Math.round(loss * 24),
      g = Math.round(growth * 8);
    const shade = Math.round(Math.max(0, Math.min(1, night || 0)) * 4);
    const colors = season === 'autumn' ? autumnPalette() : palettes[season];
    const key = season + ':' + l + ':' + g + ':' + colors[0] + ':' + shade + ':' + snow + ':' + detail;
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 360 * detail;
    canvas.height = 310 * detail;
    const c = canvas.getContext('2d');
    c.scale(detail, detail);
    c.translate(180, 295);
    c.fillStyle = 'rgba(27,35,25,.25)';
    c.beginPath();
    c.ellipse(-5, 0, 40, 7, 0, 0, Math.PI * 2);
    c.fill();
    c.lineCap = 'round';
    for (const b of branches) {
      c.strokeStyle = b.width > 5 ? '#654630' : '#725039';
      c.lineWidth = b.width;
      c.beginPath();
      c.moveTo(b.ax, b.ay);
      c.quadraticCurveTo((b.ax + b.bx) / 2 + b.bend * 13, (b.ay + b.by) / 2, b.bx, b.by);
      c.stroke();
      if (snow > 0.1 && b.width > 0.95 && Math.abs(b.ax - b.bx) > Math.abs(b.ay - b.by) * 0.52) {
        const offset = b.width * 0.39 + snow;
        c.lineWidth = snow * Math.min(4, b.width * 0.63 + 1.15);
        c.strokeStyle = '#e4effc';
        c.beginPath();
        c.moveTo(b.ax, b.ay - offset);
        c.quadraticCurveTo(
          (b.ax + b.bx) / 2 + b.bend * 13,
          (b.ay + b.by) / 2 - offset - 1.3,
          b.bx,
          b.by - offset * 0.6,
        );
        c.stroke();
      }
      if (b.width > 3) {
        c.strokeStyle = 'rgba(186,139,89,.48)';
        c.lineWidth = b.width * 0.22;
        c.beginPath();
        c.moveTo(b.ax - b.width * 0.23, b.ay);
        c.lineTo(b.bx - b.width * 0.2, b.by);
        c.stroke();
      }
    }
    for (const d of [-1, 1]) {
      c.strokeStyle = '#654630';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(0, -15);
      c.quadraticCurveTo(d * 9, -2, d * 24, 1);
      c.stroke();
    }
    const palette = colors;
    for (const a of leaves) {
      if (a.rank < l / 24 || a.rank > g / 8) continue;
      leaf(c, a, palette[a.color]);
      if (season === 'spring' && a.color === 2 && a.rank > 0.35) {
        c.fillStyle = '#f0d2bb';
        c.beginPath();
        c.arc(a.x, a.y - 2, 2.5, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (shade) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = 'rgba(24,38,68,' + shade * 0.165 + ')';
      c.fillRect(0, 0, canvas.width, canvas.height);
    }
    cache.set(key, canvas);
    while (cache.size > (detail > 1 ? 2 : 5)) cache.delete(cache.keys().next().value);
    return canvas;
  }
  let record = { year: null, fallen: 0, removed: 0 };
  let rakeBase = null,
    lastProgress = 0;
  function update(s) {
    const p = phase(s);
    if (record.year !== p.year) {
      record = { year: p.year, fallen: 0, removed: 0 };
      rakeBase = null;
      lastProgress = 0;
      dirty();
    }
    if (p.season === 'winter' && (record.fallen || record.removed)) {
      record.fallen = 0;
      record.removed = 0;
      rakeBase = null;
      lastProgress = 0;
      dirty();
    }
    if (p.season === 'autumn') {
      const fallen = Math.max(record.fallen, Math.round(p.loss * rate() * 100) / 100);
      if (fallen !== record.fallen) {
        record.fallen = fallen;
        dirty();
      }
    }
    return p;
  }
  function paint(c, s, t, dt) {
    const p = update(s);
    const v = c.bayView;
    if (!v || (x + 180 > v.left && x - 180 < v.right && y + 15 > v.top && y - 295 < v.bottom))
      c.drawImage(
        layer(p.season, p.loss, p.growth, s.night, Math.round(s.ground * 8) / 8, v?.detail || 1),
        x - 180,
        y - 295,
        360,
        310,
      );
    const remaining = Math.min(1, Math.max(0, record.fallen - record.removed));
    if (remaining > 0 && p.season === 'autumn' && !(s.ground > 0.25)) {
      c.drawImage(
        pile(remaining, shadedColors(autumnPalette(), s.night)),
        rakePoint.x - 45,
        rakePoint.y - 20,
      );
    }
    if (p.season !== 'autumn' || p.loss <= 0 || p.loss >= 1) return;
    const colors = autumnPalette();
    c.save();
    c.globalAlpha *= 1 - 0.58 * (s.night || 0);
    for (let i = 0; i < Math.min(60, Math.round(24 * rate())); i++) {
      const a = leaves[(i * 83 + 17) % leaves.length];
      if (a.rank > p.loss + 0.14) continue;
      const u = (t * 0.09 + i * 0.61803) % 1;
      const xx =
        x +
        a.x * (1 - u * u) +
        u * u * (rakePoint.x - x) +
        Math.sin(u * Math.PI) * Math.min(42, Math.max(-42, (s.crosswind || 0) * 5)) +
        Math.sin(u * 9 + i) * u * 17;
      const yy = y + a.y + (rakePoint.y - y - a.y) * u * u;
      leaf(c, { x: xx, y: yy, size: a.size, angle: a.angle + t * 2 + i }, colors[a.color]);
    }
    c.restore();
  }
  function ready(s) {
    const p = update(s);
    return p.season === 'autumn' && !(s.ground > 0.25) && record.fallen - record.removed >= threshold();
  }
  function rake(progress) {
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    if (rakeBase === null || p < lastProgress) rakeBase = Math.max(0, record.fallen - record.removed);
    const removed = Math.min(record.fallen, record.fallen - rakeBase + rakeBase * p);
    if (removed !== record.removed) {
      record.removed = removed;
      dirty();
    }
    lastProgress = p;
    if (p >= 1) {
      rakeBase = null;
      lastProgress = 0;
    }
  }
  function snapshot() {
    return { ...record };
  }
  function restore(r) {
    record =
      r && Number.isFinite(r.year)
        ? {
            year: r.year,
            fallen: Math.max(0, Math.min(2.5, Number(r.fallen) || 0)),
            removed: Math.max(0, Math.min(Number(r.fallen) || 0, Number(r.removed) || 0)),
          }
        : { year: null, fallen: 0, removed: 0 };
    rakeBase = null;
    lastProgress = 0;
  }
  window.Orchard = { paint, ready, rake, rakePoint, snapshot, restore };
})();

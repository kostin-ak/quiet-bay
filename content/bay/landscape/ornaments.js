'use strict';
(() => {
  const defaults = {
    mode: 'auto',
    lights: ['#ffd278', '#ff6861', '#79dfff', '#ac9bff'],
    balls: ['#d94742', '#e6af46', '#408db5', '#b65a92'],
    top: 'star',
    gifts: 3,
    glow: 'wave',
    brightness: 100,
    count: 20,
  };
  const hex = (x) => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x);
  const choice = (v, list, fallback) => (list.includes(v) ? v : fallback);
  const range = (v, lo, hi, fallback) =>
    Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : fallback;
  function normalize(raw) {
    raw = raw || {};
    const palette = (k) => defaults[k].map((d, i) => (hex(raw[k]?.[i]) ? raw[k][i] : d));
    return {
      mode: choice(raw.mode, ['auto', 'always', 'off'], 'auto'),
      lights: palette('lights'),
      balls: palette('balls'),
      top: choice(raw.top, ['star', 'snowflake', 'bow', 'none'], 'star'),
      gifts: range(raw.gifts, 0, 6, 3),
      glow: choice(raw.glow, ['steady', 'wave', 'twinkle', 'off'], 'wave'),
      brightness: range(raw.brightness, 0, 150, 100),
      count: range(raw.count, 0, 30, 20),
    };
  }
  function oval(c, x, y, a, b, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    c.fill();
  }
  function polygon(c, points, color) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(...points[0]);
    for (const p of points.slice(1)) c.lineTo(...p);
    c.closePath();
    c.fill();
  }
  function tint(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const ch = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * amount));
    return 'rgb(' + ch.join(',') + ')';
  }
  function rgba(hex, alpha) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }
  function topper(c, type, color) {
    c.save();
    c.translate(1217, 556);
    if (type === 'star') {
      const p = [];
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2,
          r = i % 2 ? 7 : 17;
        p.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      polygon(c, p, color);
      polygon(
        c,
        [
          [0, -17],
          [0, 0],
          [7, 6],
          [0, 3],
          [-8, 14],
        ],
        tint(color, 0.52),
      );
    } else if (type === 'snowflake') {
      c.strokeStyle = color;
      c.lineWidth = 2.5;
      c.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        c.save();
        c.rotate((i * Math.PI) / 3);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, -16);
        c.moveTo(-5, -12);
        c.lineTo(0, -7);
        c.lineTo(5, -12);
        c.stroke();
        c.restore();
      }
    } else if (type === 'bow') {
      polygon(
        c,
        [
          [-3, 0],
          [-12, 17],
          [-4, 13],
          [0, 17],
          [4, 0],
        ],
        color,
      );
      polygon(
        c,
        [
          [0, 0],
          [9, 17],
          [13, 12],
          [17, 15],
          [5, -3],
        ],
        color,
      );
      oval(c, -9, -4, 10, 7, color);
      oval(c, 9, -4, 10, 7, color);
      oval(c, 0, -3, 5, 5, tint(color, 0.4));
    }
    c.restore();
  }
  let key = '',
    layer,
    lamps = [],
    sprites = [];
  function build(config, detail) {
    layer = document.createElement('canvas');
    layer.width = 260 * detail;
    layer.height = 350 * detail;
    const c = layer.getContext('2d');
    c.scale(detail, detail);
    c.translate(-1087, -510);
    lamps = [];
    sprites = config.lights.map((color) => {
      const a = document.createElement('canvas');
      a.width = a.height = 64;
      const g = a.getContext('2d'),
        r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, tint(color, 0.65));
      r.addColorStop(0.1, color);
      r.addColorStop(0.26, rgba(color, 0.62));
      r.addColorStop(0.57, rgba(color, 0.17));
      r.addColorStop(1, rgba(color, 0));
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
      return a;
    });
    // Five draped strands follow the spread of the branches.
    for (let row = 0; row < 5; row++) {
      const radius = 15 + row * 11,
        y = 628 + row * 38;
      c.strokeStyle = 'rgba(164,129,73,.76)';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(1217 - radius, y);
      c.quadraticCurveTo(1217, y + radius * 0.56, 1217 + radius, y);
      c.stroke();
      const n = 4 + row * 2;
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n;
        const x = 1217 - radius + 2 * radius * f;
        const yy = y + 2 * f * (1 - f) * radius * 0.56;
        lamps.push({ x, y: yy, color: (row + i) % 4, phase: row * 1.8 + i * 0.73 });
        oval(c, x, yy, 2.4, 2.7, config.lights[(row + i) % 4]);
      }
    }
    for (let i = 0; i < config.count; i++) {
      const f = (i + 0.7) / config.count;
      const y = 616 + f * 167;
      const spread = 5 + f * 65;
      const x = 1217 + Math.sin(i * 2.39996) * spread * 0.82;
      const col = config.balls[i % 4],
        r = 4.4 + f * 2.7;
      c.strokeStyle = '#b4a479';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, y - 7);
      c.lineTo(x, y + 1);
      c.stroke();
      c.fillStyle = '#c4aa6a';
      c.fillRect(x - 2, y, 4, 3);
      const g = c.createRadialGradient(x - r * 0.36, y + 3 + r * 0.3, 0, x, y + 3 + r, r * 1.3);
      g.addColorStop(0, tint(col, 0.72));
      g.addColorStop(0.37, col);
      g.addColorStop(1, '#342c39');
      oval(c, x, y + 3 + r, r, r, g);
      oval(c, x - r * 0.4, y + 3 + r * 0.46, r * 0.2, r * 0.3, '#ffffffaa');
    }
    topper(c, config.top, config.lights[0]);
    for (let i = 0; i < config.gifts; i++) {
      const x = 1217 - Math.min(config.gifts, 3) * 12 + (i % 3) * 24 + (i >= 3 ? 11 : 0),
        y = 828 - (i % 2) * 3 + (i >= 3 ? 9 : 0),
        w = 19 + (i % 3) * 3,
        h = 17 + (i % 3) * 5;
      const color = config.balls[i % 4];
      oval(c, x + w / 2, y, w * 0.78, 2.8, '#14203b55');
      c.fillStyle = color;
      c.fillRect(x, y - h, w, h);
      c.fillStyle = '#321e3955';
      c.fillRect(x + w * 0.72, y - h, w * 0.28, h);
      c.fillStyle = tint(color, 0.2);
      c.fillRect(x - 2, y - h - 3, w + 4, 5);
      c.fillStyle = '#f4d48c';
      c.fillRect(x + w * 0.43, y - h - 3, 3, h + 3);
      oval(c, x + w * 0.38, y - h - 4, 4, 2, '#f4d48c');
      oval(c, x + w * 0.62, y - h - 4, 4, 2, '#f4d48c');
    }
  }
  function paint(c, s, t) {
    const v = c.bayView;
    if (v && (v.left > 1400 || v.right < 1030 || v.top > 920 || v.bottom < 450)) return;
    const detail = v?.detail || 1;
    const raw = Display.prefs.ornaments;
    // The settings object is replaced when preferences change.
    if (raw !== lastRaw || layer?.width !== 260 * detail) {
      const config = normalize(raw);
      const signature = JSON.stringify(config) + detail;
      if (signature !== key || !layer) {
        build(config, detail);
        key = signature;
      }
      current = config;
      lastRaw = raw;
    }
    c.save();
    c.globalAlpha = 1;
    c.drawImage(layer, 1087, 510, 260, 350);
    const cfg = current;
    if (cfg.glow !== 'off' && cfg.brightness > 0) {
      const strength = Math.min(1, cfg.brightness / 100) * (0.35 + 0.65 * (s.night || 0));
      for (const lamp of lamps) {
        const pulse =
          cfg.glow === 'steady'
            ? 1
            : cfg.glow === 'wave'
              ? 0.64 + 0.36 * Math.sin(t * 2.2 - lamp.phase * 0.8)
              : 0.35 +
                0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * (2.5 + lamp.color * 0.37) + lamp.phase * 5.2), 2);
        c.globalAlpha = Math.min(1, strength * pulse);
        const size = 22 + cfg.brightness * 0.08;
        c.drawImage(sprites[lamp.color], lamp.x - size / 2, lamp.y - size / 2, size, size);
      }
      c.globalAlpha = 1;
      if (cfg.top !== 'none') {
        c.globalAlpha = Math.min(1, strength * 0.9);
        c.drawImage(sprites[0], 1193, 532, 48, 48);
      }
    }
    c.restore();
  }
  let lastRaw,
    current = defaults;
  window.Ornaments = { defaults, paint };
})();

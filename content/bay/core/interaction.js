'use strict';
// Fixed-size buffers keep the cost independent of the number of pointer events.
const Interaction = (() => {
  const N = 240,
    drifts = new Float32Array(N + 1),
    crest = new Float32Array(N + 1);
  const rings = Array.from({ length: 8 }, () => ({ life: 0 }));
  let wave = 0,
    px = -200,
    py = -200,
    stamp = 0,
    scene,
    base = 0,
    enabled = false,
    snowHeight = 0,
    blade = null,
    previewPlow = false;
  const { clamp } = Bay;
  const tau = 2 * Math.PI;
  const profile = Float32Array.from(
    crest,
    (_, i) => 102 + 14 * Math.sin(i * 0.121) + 6 * Math.sin(i * 0.37) + 2 * Math.sin(i * 1.7),
  );
  function surface(x) {
    if (!enabled) return 1080;
    return crest[clamp(Math.round(x / 8), 0, N)] || 1080;
  }
  function deposit(x, radius) {
    if (!enabled) return;
    const i = clamp(Math.round(x / 8), 0, N);
    const amount = 0.42 + radius * 0.42;
    for (let j = Math.max(0, i - 2); j <= Math.min(N, i + 2); j++)
      if (drifts[j] < 16) drifts[j] = Math.min(16, drifts[j] + amount * (1 - 0.29 * Math.abs(i - j)));
  }
  // Store signed changes to the local snow surface. The seasonal baseline remains weather-driven.
  function snapshot() {
    return enabled ? Array.from(drifts, (n) => Math.round(n * 10) / 10) : undefined;
  }
  function restore(data, demo) {
    previewPlow = demo === 'snowplow';
    blade = null;
    snowHeight = base = 0;
    drifts.fill(0);
    if (Array.isArray(data) && data.length === N + 1 && data.every(Number.isFinite))
      for (let i = 0; i <= N; i++) drifts[i] = clamp(data[i], -130, 46);
  }
  function plow(x, direction = 1) {
    if (!enabled || !Number.isFinite(x)) return;
    const dir = direction < 0 ? -1 : 1;
    const tip = clamp(Math.round(x / 8), -20, N + 20);
    if (blade?.dir === dir && blade.tip === tip) return;
    if (previewPlow && (!blade || (tip - blade.tip) * dir < 0)) {
      // Studio can jump directly to a later frame or scrub back across the same pass.
      drifts.fill(0);
      for (let i = 0; i <= N; i++) crest[i] = 1080 - base * profile[i];
      blade = { tip: dir === 1 ? -1 : N + 1, dir };
    }
    const first = blade?.dir === dir && (tip - blade.tip) * dir > 0 ? blade.tip + dir : tip - dir * 16;
    blade = { tip, dir };
    // Sweep every crossed cell, including low frame rates. Leave a small uneven berm.
    for (let i = first; (tip - i) * dir >= 0; i += dir) {
      if (i < 0 || i > N) continue;
      const level = 25 + 4 * Math.sin(i * 0.23) + 2 * Math.cos(i * 0.59);
      drifts[i] = Math.min(drifts[i], level - base * profile[i]);
      crest[i] = 1080 - Math.max(0, base * profile[i] + drifts[i]);
    }
    for (let k = 1; k <= 14; k++) {
      const i = tip + k * dir;
      if (i < 0 || i > N) continue;
      // Ease from the cleared track to the rounded snow wave ahead of the blade.
      const roof = base * profile[i];
      const ridge = 26 * Math.max(0, 1 - ((k - 7) / 7) ** 2) * Math.min(1, base * 2);
      const u = Math.min(1, k / 7);
      const ramp = u * u * (3 - 2 * u);
      const swept = 25 + (roof + ridge - 25) * ramp;
      drifts[i] = k < 7 ? swept - roof : Math.max(drifts[i], ridge);
      crest[i] = 1080 - base * profile[i] - drifts[i];
    }
    Journal.dirty();
  }
  let impulse = 0,
    velocity = 0,
    active = false;
  function near(x, y, r) {
    return (
      scene?.interactive && !document.body.classList.contains('edit') && (px - x) ** 2 + (py - y) ** 2 < r * r
    );
  }
  window.addEventListener('pointerout', (e) => {
    if (!e.relatedTarget) px = py = -200;
  });
  function influence(x, y, rx, ry = rx) {
    if (!active) return 0;
    const dx = (px - x) / rx,
      dy = (py - y) / ry;
    return impulse * Math.max(0, 1 - dx * dx - dy * dy) ** 2;
  }
  function push(x, y, rx, ry = rx) {
    return velocity * influence(x, y, rx, ry);
  }
  function begin(s, dt) {
    impulse *= Math.exp(-dt * 2.95);
    active = s.interactive && impulse > 0.009 && !document.body.classList.contains('edit');
    if (!active) impulse = 0;
    scene = s;
    const pack = previewPlow ? 0.82 : s.snow >= 0 ? s.snow / 100 : Math.max(s.pack, (s.ground || 0) * 0.56);
    const falling = s.kind === 'snow' && !s.stale && s.snow !== 0;
    const visible = falling || pack > 0;
    if (enabled && !visible) {
      drifts.fill(0);
      blade = null;
      Journal.dirty();
    }
    enabled = visible;
    if (!enabled) {
      snowHeight = base = 0;
      return;
    }
    const target = pack ** 0.63;
    base += (target - base) * (base === 0 ? 1 : Math.min(1, dt * 3));
    const settle = Math.max(0, 1 - dt * (falling ? 0.008 : 0.0004 + Math.max(0, s.climate || 0) / 350));
    let sum = 0;
    for (let i = 0; i <= N; i++) {
      const level = base * profile[i];
      drifts[i] = Math.max(-level, drifts[i] * settle);
      const height = level + drifts[i];
      crest[i] = 1080 - height;
      sum += height;
    }
    snowHeight = sum / (N + 1);
  }
  function pointer(e) {
    if (!scene?.interactive || document.body.classList.contains('edit') || document.hidden) return;
    const view = document.getElementById('motion').getContext('2d').bayView;
    const x =
        (view?.left || 0) +
        ((Display.mirrored ? 1 - e.clientX / innerWidth : e.clientX / innerWidth) * 1920) / (view?.zoom || 1),
      y = (view?.top || 0) + ((e.clientY / innerHeight) * 1080) / (view?.zoom || 1),
      now = performance.now();
    if (now - stamp < 32 || Math.abs(x - px) + Math.abs(y - py) < 6) return;
    const age = now - stamp;
    if (age > 600) {
      velocity = 0;
      impulse = 0;
    } else {
      const speed = clamp((Math.hypot(x - px, y - py) / Math.max(16, age)) * 0.86);
      const dx = clamp((x - px) / Math.max(16, age), -1, 1);
      velocity = velocity * 0.34 + dx * 0.66;
      impulse = Math.min(1, impulse * 0.65 + speed);
    }
    px = x;
    py = y;
    stamp = now;
    const water = y > 755 && y < 866 && x > 523 && x < 967 && (x < 780 || x > 882 || y < 802);
    if (water && !scene.frozen) {
      if (rings[(wave + 7) % 8].life < 0.82) {
        const r = rings[wave++ % 8];
        r.x = x;
        r.y = y;
        r.life = 1;
      }
      return;
    }
    const brushing = enabled && base > 0.06 && Math.abs(y - surface(x)) < 13;
    if (brushing) {
      const i = Math.round(x / 8);
      for (let j = Math.max(0, i - 6); j <= Math.min(N, i + 6); j++)
        drifts[j] = Math.max(-base * profile[j], drifts[j] - (1 - Math.abs(j - i) / 7) * 8);
      Journal.dirty();
    }
  }
  window.addEventListener('pointermove', pointer, { passive: true });
  function draw(c, s, dt, key) {
    c.save();
    if (enabled && key !== 'ripples') {
      c.beginPath();
      c.moveTo(0, 1080);
      for (let i = 0; i <= N; i++) c.lineTo(i * 8, crest[i]);
      c.lineTo(1920, 1080);
      c.closePath();
      c.fillStyle = s.palette[8];
      c.fill();
      c.strokeStyle = s.night > 0.6 ? '#cce1ff' : '#ffffff';
      c.lineWidth = 2;
      c.stroke();
      if (base > 0.01) {
        c.beginPath();
        c.moveTo(0, 1080);
        for (let i = 0; i <= N; i++) c.lineTo(i * 8, crest[i] + base * (10 + 6 * Math.cos(i * 0.155)));
        c.lineTo(1920, 1080);
        c.fillStyle = s.palette[5] + '48';
        c.fill();
      }
    }
    if (s.interactive && key !== 'drifts') {
      for (const r of rings) {
        if (r.life <= 0) continue;
        r.life -= dt * 1.1;
        if (s.frozen) continue;
        c.strokeStyle = s.palette[8];
        c.lineWidth = 1.7;
        c.globalAlpha = clamp(r.life * 0.52);
        c.beginPath();
        c.ellipse(r.x, r.y, 2 + (1 - r.life) * 56, 1 + (1 - r.life) * 12, 0, 0, tau);
        c.stroke();
      }
    }
    c.restore();
  }
  return {
    begin,
    surface,
    deposit,
    draw,
    influence,
    push,
    near,
    plow,
    snapshot,
    restore,
    get snowHeight() {
      return snowHeight;
    },
  };
})();

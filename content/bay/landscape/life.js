'use strict';
const Life = (() => {
  const layers = new Map(),
    { clamp } = Bay;
  const tau = 2 * Math.PI;
  let drift = Display.variant * 277,
    flow = 0,
    wind = 0;
  function surface(id, x, y, w, h, pivot, flex, scale, view) {
    let layer = layers.get(id);
    if (!layer) {
      const canvas = document.createElement('canvas');
      // Front branches occlude animals naturally on both sides of the bank.
      const landscape = document.getElementById('landscape');
      if (id === 'btrue' || id === 'bfalse') landscape.appendChild(canvas);
      else landscape.insertBefore(canvas, document.getElementById('motion'));
      canvas.style.willChange = 'transform';
      const hitbox = {
        f0: [240, 676, 232, 360],
        f1: [71, 567, 172, 442],
        f2: [1734, 702, 130, 255],
        f3: [1859, 574, 166, 414],
        bfalse: [198, 985, 360, 169],
        btrue: [1722, 985, 360, 169],
      }[id];
      layer = { canvas, flex, hitbox, offset: 0, speed: 0, phase: x * 0.008 + layers.size * 0.42 };
      layers.set(id, layer);
    }
    const a = layer.canvas;
    // Crop around the visible branches, leaving room for the full wind excursion.
    const z = view?.zoom || 1;
    if (view) {
      const margin = 3 + 0.125 * Math.max(Math.abs(pivot - y), Math.abs(pivot - y - h));
      const right = Math.min(x + w, view.right + margin),
        bottom = Math.min(y + h, view.bottom + 2);
      x = Math.max(x, view.left - margin);
      y = Math.max(y, view.top - 2);
      w = right - x;
      h = bottom - y;
    }
    a.hidden = w <= 0 || h <= 0;
    if (a.hidden) {
      // Preserve the procedural random sequence on the first draw of a new season.
      x = y = 0;
      w = h = scale = 1;
    } else {
      a.style.left = ((x - (view?.left || 0)) * z) / 19.2 + '%';
      a.style.top = ((y - (view?.top || 0)) * z) / 10.8 + '%';
      a.style.width = (w * z) / 19.2 + '%';
      a.style.height = (h * z) / 10.8 + '%';
      a.style.transformOrigin = '50% ' + ((pivot - y) * 100) / h + '%';
    }
    const width = Math.ceil(w * scale),
      height = Math.ceil(h * scale);
    if (a.width !== width || a.height !== height) {
      a.width = width;
      a.height = height;
    }
    const c = a.getContext('2d');
    c.setTransform(width / w, 0, 0, height / h, (-x * width) / w, (-y * height) / h);
    c.clearRect(x, y, w, h);
    return c;
  }
  // Re-use the same radial texture for smoke, lanterns and cursor sparks.
  function sprite(rgb) {
    const a = document.createElement('canvas');
    a.width = a.height = 96;
    const c = a.getContext('2d'),
      g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [pos, alpha] of [
      [0, 1],
      [0.24, 0.72],
      [0.62, 0.2],
      [1, 0],
    ])
      g.addColorStop(pos, 'rgba(' + rgb + ',' + alpha + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
    return a;
  }
  const gold = sprite('255,169,63'),
    mist = sprite('242,245,255'),
    blue = sprite('158,207,255');
  function spot(c, img, x, y, w, h, alpha) {
    if (alpha < 0.004) return;
    const v = c.bayView;
    if (v && (x + w < v.left || x - w > v.right || y + h < v.top || y - h > v.bottom)) return;
    c.globalAlpha = Math.min(alpha, 1);
    c.drawImage(img, x - w, y - h, 2 * w, 2 * h);
  }
  const clouds = [
    new Path2D(
      'M0 76 Q26 70 65 67 Q92 52 116 56 Q151 26 187 38 Q223 -8 270 30 Q304 22 335 52 Q370 49 391 62 L495 75 Q310 85 0 76',
    ),
    new Path2D(
      'M0 73 L74 65 Q108 42 148 49 Q174 18 213 33 Q246 14 288 49 Q313 37 346 58 L457 73 Q188 79 0 73',
    ),
    new Path2D('M0 73 L93 67 Q129 60 170 61 Q214 41 246 55 Q274 49 310 62 L458 74 Q210 78 0 73'),
  ];
  // Cache both vector silhouettes separately so their overlap retains the
  // original alpha at every position, even as the clouds fade at the edges.
  let tiles = [],
    tileKey = '';
  function cloudTiles(s) {
    const top = s.kind === 'storm' ? s.palette[7] : s.palette[8];
    const key = top + s.palette[2];
    if (key === tileKey) return;
    tileKey = key;
    tiles = [...clouds, clouds[2]].map((shape, i) => {
      const tile = document.createElement('canvas');
      tile.width = 1000;
      tile.height = 180;
      const c = tile.getContext('2d');
      c.scale(2, 2);
      c.fillStyle = i === 3 ? s.palette[2] : top;
      c.fill(shape);
      return tile;
    });
  }
  function skies(c, s, speed = 1) {
    const v = c.bayView;
    if (v && (v.top > 452 || v.bottom < 42)) return;
    cloudTiles(s);
    const count = 5 + Math.round(s.cloud * 9);
    for (let i = 0; i < count; i++) {
      const stratum = i % 3;
      const x = ((((i * 673 + drift * speed * (0.49 + 0.21 * stratum)) % 2500) + 2500) % 2500) - 300;
      const alpha = clamp((x - 150) / 250) * clamp((1770 - x) / 260);
      if (!alpha) continue;
      const y = 42 + ((i * 127) % 281);
      const sx = 0.65 + 0.27 * Math.sin(i * 7) + s.cloud * 0.35;
      const sy = 0.47 + 0.23 * stratum + s.cloud * 0.41;
      if (v && (x + 290 * sx < v.left || x - 230 * sx > v.right || y + 96 * sy < v.top || y > v.bottom))
        continue;
      c.save();
      c.globalAlpha = alpha * (0.08 + 0.16 * s.cloud) * (1 - 0.62 * s.night);
      c.translate(x, y);
      c.scale(sx, sy);
      c.translate(-230, 0);
      c.drawImage(tiles[stratum], 0, 0, 500, 90);
      c.translate(20, 6);
      c.globalAlpha *= 0.48;
      c.drawImage(tiles[3], 0, 0, 500, 90);
      c.restore();
    }
  }
  function breeze(s, t, dt) {
    const surge = (0.5 + 0.5 * Math.sin(t * 0.73 + 0.8 * Math.sin(t * 0.43))) ** 3;
    const gust = s.wind + Math.min(12, s.gust - s.wind) * surge;
    const signed = s.wind ? s.crosswind / s.wind : 0;
    wind += (signed * gust - wind) * (1 - Math.exp(-dt * 1.7));
    drift += wind * dt * 2.5;
    flow += dt * (0.7 + Math.abs(wind) * 0.18);
    for (const l of layers.values()) {
      if (l.canvas.hidden) continue;
      const a = Math.sin(1.55 * t + l.phase + 0.53 * Math.sin(0.62 * t)) + 0.32 * Math.sin(3.2 * t + l.phase);
      const bend = (wind * 0.44 + gust * (0.66 + 0.88 * Math.abs(signed)) * a) * l.flex;
      const [x, y, rx, ry] = l.hitbox;
      const target = Interaction.push(x, y, rx, ry) * l.flex * Math.min(2.2, 0.48 + s.wind * 0.33);
      // Damped return keeps the foliage from snapping back on pointer exit.
      const step = Math.min(dt, 0.05);
      l.speed += (target - l.offset) * 110 * step;
      l.speed *= Math.exp(-8 * step);
      l.offset += l.speed * step;
      const skew = clamp(-bend - l.offset, -0.12, 0.12).toFixed(4);
      if (l.last !== skew) {
        l.canvas.style.transform = 'skewX(' + skew + 'rad)';
        l.last = skew;
      }
    }
  }
  function water(c, s, t, speed = 1) {
    if (s.frozen) return;
    const v = c.bayView;
    if (v && (v.right < 485 || v.left > 1095 || v.bottom < 728 || v.top > 887)) return;
    const force = clamp(s.wind / 9);
    if (s.wind === 0 && s.kind !== 'rain' && s.kind !== 'storm') return;
    c.lineWidth = 1.25;
    for (let j = 0; j < 5; j++) {
      c.strokeStyle = j % 2 ? s.palette[6] : s.palette[8];
      c.globalAlpha = (0.12 + force * 0.14) * (0.75 + 0.25 * Math.sin((flow * speed) + j));
      c.beginPath();
      for (let i = j; i < 128; i += 5) {
        const z = ((i * 71) % 131) / 131,
          x = 505 + ((i * 397) % 511) + Math.sin((flow * speed) * 0.66 + i) * 16;
        const phase = i * 2.17 - (flow * speed),
          y = 737 + z * 140 + Math.sin(phase) * z * (1 + force * 3);
        if (v && (x + 59 < v.left || x - 2 > v.right || y + 6 < v.top || y - 6 > v.bottom)) continue;
        const w = (0.45 + 0.55 * z) * (13 + (12 + Math.sin(i + (flow * speed)) * 10) * (1 + force)),
          a = (0.25 + force * 1.5) * Math.sin(phase);
        c.moveTo(x, y);
        c.bezierCurveTo(x + 0.43 * w, y + a, x + 0.69 * w, y - a * 2, x + w, y);
      }
      c.stroke();
    }
  }
  function lights(c, s, t, key) {
    const k = s.lit * (0.95 + 0.04 * Math.sin(t * 2.8) + 0.01 * Math.cos(t * 7));
    if (k > 0 && key !== 'smoke') {
      if (key !== 'pier-glow') {
      const power = 1 - (s.houseDim || 0);
      let room = 0;
      for (const x of [1373, 1461, 1523, 1580]) {
        const a = power * s.rooms[room++] * (0.91 + 0.09 * Math.sin(t * 0.8 + x));
        spot(c, gold, x, 741, 69, 67, a * 0.53);
        spot(c, gold, x - 24, 807, 78, 22, a * 0.48);
      }
      spot(c, gold, 1417, 681, 52, 49, power * s.rooms[4] * 0.42);
      spot(c, gold, 1417, 790, 115, 55, power * s.rooms[0] * 0.62);
      }
      if (key !== "house-lights") {
      spot(c, gold, 828, 835, 64, 60, k * 0.85);
      spot(c, gold, 818, 881, 57, 14, k * 0.66);
      spot(c, gold, 855, 915, 21, 55, k * (s.frozen ? 0.21 * s.iceMirror : 0.34));
      if (!s.frozen) {
        c.fillStyle = '#ffd582';
        for (let i = 0; i < 23; i++) {
          const a = i * 0.81 + flow * 1.7;
          c.globalAlpha = k * (0.26 + 0.22 * Math.cos(a));
          c.fillRect(837 + i * 1.22 + Math.sin(a) * 5, 885 + i * 2.9, 4 + 9 * Math.cos(a * 0.45) ** 2, 1.65);
        }
      }
      }
      if (key !== "pier-glow") for (const [x, y, j] of s.bulbs) {
        const pulse = 0.64 + 0.36 * Math.sin(t * 1.85 + j * 0.94);
        c.globalAlpha = (0.62 + 0.38 * pulse) * k;
        c.drawImage(bulbs[j % 4], x - 18, y - 18, 36, 36);
      }
    }
    if ((key && key !== 'smoke') || (!s.smoke && !World.heat)) return;
    const start = 589 - s.ground * 3;
    for (let i = 0; i < 24; i++) {
      const age = (t * 0.094 + i / 24) % 1;
      const w = 9 + age * 38;
      const x = 1554 + clamp(wind, -12, 12) * age ** 1.37 * 15 + Math.sin(age * 9 - t * 0.87) * age * 21;
      const y = start - age * (176 - clamp(s.wind, 0, 15) * 5) + Math.sin(age * 6 + t) * age * 9;
      spot(
        c,
        mist,
        x + Interaction.push(x, y, 152) * 6 * Math.min(1, age * 6),
        y,
        w * 1.22,
        w * 1.38,
        (s.smoke + World.heat * 0.26) * (0.49 - 0.14 * s.night) * (1 - age) ** 1.18,
      );
    }
  }
  const bulbs = ['#fff3b1', '#ff8550', '#ffec90', '#8dfff7'].map((color, i) => {
    const a = document.createElement('canvas');
    a.width = a.height = 72;
    const c = a.getContext('2d');
    c.globalAlpha = 0.67;
    c.drawImage(i === 3 ? blue : gold, 0, 0, 72, 72);
    c.globalAlpha = 1;
    c.fillStyle = color;
    c.beginPath();
    c.arc(36, 36, 6.4, 0, tau);
    c.fill();
    return a;
  });
  const flight = new Float32Array(36);
  function birds(c, s, t, dt) {
    if (!s.birds) return;
    c.strokeStyle = s.palette[6];
    c.lineCap = 'round';
    for (let group = 0; group < 3; group++) {
      const phase = (t + Display.variant * 17 + [15, 44, 6][group]) / [74, 96, 52][group];
      const dir = (Math.floor(phase) + group) % 2 === 0 ? 1 : -1;
      const u = (phase % 1) * 1.36;
      if (u > 1.29) continue;
      const count = group === 0 ? (s.dusk > 0.5 ? 12 : 8) : group === 1 ? 4 : 3;
      const size = [0.82, 0.49, 0.67][group];
      c.lineWidth = 2.4 * size;
      c.globalAlpha = 0.74 * (1 - s.night);
      c.beginPath();
      for (let i = 0; i < count; i++) {
        const f = i % 2 ? -1 : 1;
        const x = 960 + dir * ((u - 0.52) * 2140 - Math.ceil(i / 2) * 42 * size) + Math.sin(t * 0.8 + i) * 12;
        let y =
          [368, 188, 487][group] +
          Math.sin(u * 7 + group * 3) * 43 +
          Math.sin(t * 0.56 + i * 1.8) * 9 +
          (group === 0 ? Math.ceil(i / 2) * 19 * f : Math.sin(i * 5) * 38) +
          Math.sin(t * 0.37 + group) * i * 2;
        const idx = group * 12 + i;
        const avoidance = Interaction.influence(x, y, 206) * 82;
        flight[idx] += (avoidance - flight[idx]) * (1 - Math.exp(-dt * (avoidance > flight[idx] ? 9 : 1.8)));
        // Bend the entire route around the clock. Never fade an individual bird on avoidance.
        const route = clamp((455 - Math.abs(x - 960)) / 205);
        const blend = route * route * (3 - 2 * route);
        y += (group === 1 ? Math.min(0, 108 - y * 0.86) : group === 0 ? 112 : 24) * blend;
        y -= flight[idx] * (group === 1 ? 1 : 1 - blend * 1.65);
        y = Math.max(26, y);

        const a = Math.sin(t * 5.8 + i * 1.24) * clamp(1.35 + Math.sin(t * 1.44 + i * 0.49) * 1.6) * 7 * size;
        if (x < -16 || x > 1936) continue;
        c.moveTo(x - 11 * size, y - a);
        c.quadraticCurveTo(x - 5 * size, y - 5 * size - a * 0.65, x, y);
        c.quadraticCurveTo(x + 6 * size, y - 5 * size - a * 0.65, x + 11 * size, y - a);
      }
      c.stroke();
    }
  }
  let journey = 0,
    orbit = 0;
  function visitor(c, s, t, dt) {
    if (!s.birds || s.wind > 7) {
      journey = orbit = 0;
      return;
    }
    const close = Interaction.near(720, 842, 115);
    if (orbit > 0 || (close && journey >= 3.6)) {
      orbit += dt * 0.91;
      if (orbit >= tau) orbit = 0;
    } else if (close || journey > 0) journey += dt;
    if (journey >= 7.2) journey = 0;
    const u = journey / 7.2;
    const airborne = journey > 0,
      arch = Math.sin(Math.PI * u);
    const x = 720 - 256 * arch + 46 * Math.sin(tau * u) - 95 * Math.sin(orbit);
    const y = 842 - 196 * arch ** 0.74 - 12 * Math.sin(tau * 2 * u) - 31 * (1 - Math.cos(orbit));
    const flap = Math.sin(t * 17);
    c.save();
    c.translate(x, y);
    const side = orbit
      ? Math.cos(orbit) > 0
        ? -1
        : 1
      : airborne
        ? u < 0.55
          ? -1
          : 1
        : Math.sin(t * 0.74) > 0.28
          ? 1
          : -1;
    c.scale(side * (1 - 0.46 * arch), 1 - 0.46 * arch);
    c.globalAlpha = 0.98;
    const ink = s.palette[7];
    function ellipse(a, b, w, h, col, angle = 0) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(a, b, w, h, angle, 0, tau);
      c.fill();
    }
    c.fillStyle = ink;
    if (!airborne) {
      c.fillRect(-2, 1, 1.4, 5);
      c.fillRect(2, 1, 1.4, 5);
    }
    c.beginPath();
    c.moveTo(-4, 0);
    c.lineTo(-16, -4 + 2 * Math.sin(t * 3));
    c.lineTo(-14, 0);
    c.lineTo(-4, 2);
    c.fill();
    ellipse(0, -2, 8, airborne ? 4 : 6, ink, -0.2);
    ellipse(3, -1, 5, 4, '#e58442');
    const head = airborne ? -5 : -7 + Math.sin(t * 3) * 0.7;
    ellipse(5, head, 5, 4.7, ink);
    ellipse(7, head - 1, 0.94, 0.94, '#f8f5d6');
    c.fillStyle = '#e5a353';
    c.beginPath();
    c.moveTo(9, head);
    c.lineTo(14, head + 1);
    c.lineTo(9, head + 2);
    c.fill();
    if (airborne) {
      const wing = flap * 15;
      c.fillStyle = ink;
      c.beginPath();
      c.moveTo(4, -2);
      c.quadraticCurveTo(-4, wing, -13, wing - 4);
      c.lineTo(-5, 0);
      c.fill();
    } else ellipse(-3, -3, 6, 3, s.palette[5], -0.24);
    c.restore();
  }
  function draw(c, s, t, dt) {
    breeze(s, t, dt);
    skies(c, s);
    water(c, s, t);
    lights(c, s, t);
    c.globalAlpha = 1;
    if (s.tree) Ornaments.paint(c, s, t);
    birds(c, s, t, dt);
    visitor(c, s, t, dt);
  }
  function resetSurfaces() {
    for (const { canvas } of layers.values()) canvas.hidden = true;
  }
  function flex(t, x, y, slope, strength) {
    const sway = Math.sin(t * 1.55 + x * .008) + .32 * Math.sin(t * 3.2 + x * .005);
    return clamp(-slope * strength * (wind * (.44 + 1.45 * sway) + Interaction.push(x,y,180,210) * 1.8), -.12, .12);
  }
  return { draw, surface, resetSurfaces, flex, breeze, skies, water, lights, birds, visitor };
})();

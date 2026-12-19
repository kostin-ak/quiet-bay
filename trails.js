'use strict';
// Heat is sampled on a 4-unit grid. Only the changed surface is rasterized.
const Trails = (() => {
  const width = 480,
    height = 85;
  const field = new Float32Array(width * height);
  const mask = document.createElement('canvas');
  mask.width = width;
  mask.height = height;
  const pen = mask.getContext('2d'),
    pixels = pen.createImageData(width, height);
  const grass = new Map(),
    edges = [];
  const kernel = [];
  for (let y = -3; y <= 3; y++)
    for (let x = -4; x <= 4; x++) {
      const a = Math.exp(-0.5 * ((x / 2.1) ** 2 + (y / 1.6) ** 2));
      if (a > 0.06) kernel.push([x, y, a]);
    }
  let cachedDay = 0,
    dense = 0;
  const now = () => Math.floor(Date.now() / 60000);
  function grassStep(x, y) {
    if (x < 0 || x >= 1920 || y < 742 || y >= 1080) return;
    const k = Math.floor((y - 740) / 8) * 240 + Math.floor(x / 8);
    const old = grass.get(k);
    grass.set(k, [Math.min(16, 1 + (old ? strength(old) : 0)), now()]);
  }
  function strength([n, time]) {
    return n * Math.max(0, 1 - Math.max(0, now() - time) / (1440 * (Display.prefs.regrow ?? 3)));
  }
  function add(x, y, amount) {
    const i = Math.floor(x / 4),
      j = Math.floor((y - 740) / 4);
    for (const [dx, dy, w] of kernel) {
      const u = i + dx,
        v = j + dy;
      if (u >= 0 && u < width && v >= 0 && v < height) field[u + v * width] += amount * w;
    }
  }
  const threshold = () => 1.55 * (Display.prefs.passes ?? 4);
  function density(x, y) {
    if (x >= 1920 || y >= 1080) return 0;
    return Math.min(
      1,
      Math.max(0, (field[Math.floor(x / 4) + Math.floor((y - 740) / 4) * width] / threshold() - 0.55) * 1.65),
    );
  }
  function rebuild(ink, marks, snow, winter, color, bounds) {
    field.fill(0);
    dense = 0;
    cachedDay = now();
    if (winter) {
      for (const m of marks.values()) {
        const freshness = Math.max(0, 1 - snow + m[4]);
        if (freshness) add(m[0], m[1], freshness * (m[6] || 1));
      }
    } else {
      for (const [k, m] of grass) {
        const n = strength(m);
        if (n < 0.05) {
          grass.delete(k);
          continue;
        }
        add((k % 240) * 8 + 4, Math.floor(k / 240) * 8 + 744, n);
      }
    }
    const wet = winter ? 0 : wetness();
    const data = pixels.data;
    let x0 = width,
      x1 = 0,
      y0 = height,
      y1 = 0;
    const limit = threshold();
    const rgb = parseInt(color.slice(1), 16);
    for (let i = 0; i < field.length; i++) {
      const heat = field[i] / limit;
      const opacity = Math.min(1, Math.max(0, (heat - (winter ? 0.5 : 0.19)) * (winter ? 1.27 : 1.08)));
      const j = i * 4;
      data[j + 3] = 0;
      if (!opacity) continue;
      const x = i % width,
        y = Math.floor(i / width);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      if (heat >= 1) dense++;
      const grain = (((i * 97) ^ ((i >>> 2) * 61)) & 15) - 7;
      data[j] = (rgb >> 16) + grain;
      data[j + 1] = ((rgb >> 8) & 255) + grain;
      data[j + 2] = (rgb & 255) + grain;
      data[j + 3] = (winter ? 64 : 137 + wet * 78) * opacity;
    }
    if (x0 <= x1) {
      pen.putImageData(pixels, 0, 0);
      ink.globalAlpha = 1;
      ink.drawImage(mask, 0, 0, 1920, 340);
      bounds(4 * x0 - 4, 740 + y0 * 4 - 4, 4 * x1 + 8, 740 + 4 * y1 + 8);
    }
  }
  // Snow grooves share the snowfall clock but survive loss of lake ice.
  const grooves = new Map();
  function runner(pose, leg, x, y, snow) {
    if (!pose.runners || !Number.isFinite(x) || !Number.isFinite(y) || y < 742 || y > 1080) return false;
    const p = pose.runners[leg];
    if (p && Math.hypot(x - p.x, y - p.y) < 5) return false;
    pose.runners[leg] = { x, y };
    if (!p || Math.hypot(x - p.x, y - p.y) > 42) return false;
    const key = Math.round(x / 4) + 500 * Math.round(y / 4);
    grooves.delete(key);
    grooves.set(
      key,
      [p.x, p.y, x, y, snow, pose.action === 'ski' ? 1 : 0].map((v) => Math.round(v * 100) / 100),
    );
    if (grooves.size > 850) grooves.delete(grooves.keys().next().value);
    return true;
  }
  function groovesInk(ink, snow, bounds) {
    const strength = (Display.prefs.grooveStrength ?? 75) / 100;
    if (!strength) return;
    const bins = new Map();
    for (const [x, y, u, v, stamp, ski] of grooves.values()) {
      const a = Math.round(10 * Math.min(1, 1 - snow + stamp));
      if (a <= 0) continue;
      const key = a + ski * 11;
      if (!bins.has(key)) bins.set(key, new Path2D());
      const path = bins.get(key);
      path.moveTo(x, y - 740);
      path.lineTo(u, v - 740);
      bounds(Math.min(x, u) - 4, Math.min(y, v) - 4, Math.max(x, u) + 4, Math.max(y, v) + 4);
    }
    ink.save();
    ink.lineCap = 'round';
    for (const [key, path] of bins) {
      const ski = key > 10;
      ink.lineWidth = ski ? 3.3 : 2;
      ink.strokeStyle = '#344f75';
      ink.globalAlpha = strength * (key % 11) * 0.044;
      ink.stroke(path);
      ink.translate(0, 1.7);
      ink.lineWidth = 1.2;
      ink.strokeStyle = '#f7fcff';
      ink.stroke(path);
      ink.translate(0, -1.7);
    }
    ink.restore();
  }
  const lifetime = () => 1000 * (Display.prefs.skateSeconds ?? 180);
  const limit = () => Display.prefs.skateLength ?? 360;
  let nextIcePaint = 0;
  function blade(pose, leg, x, y, snow) {
    if (!lifetime()) return false;
    const prev = pose.blades[leg];
    if (prev) {
      const d = Math.hypot(x - prev.x, y - prev.y);
      if (d < 4) return false;
      if (d < 40) {
        edges.push([...[prev.x, prev.y, x, y, snow].map((n) => Math.round(n * 100) / 100), Date.now()]);
        if (edges.length > limit()) edges.splice(0, edges.length - limit());
      }
    }
    pose.blades[leg] = { x, y };
    return true;
  }
  function ice(ink, snow, bounds, at = Date.now()) {
    const duration = lifetime(),
      max = limit();
    if (!duration) return;
    nextIcePaint = at + Math.min(5000, duration / 60);
    const bins = Array.from({ length: 32 }, () => []);
    for (const [i, e] of edges.entries()) {
      const age = Math.max(0, at - e[5]) / duration;
      const order = (edges.length - i - 1) / max;
      const cover = Math.max(0, (snow - e[4]) / 0.46);
      const opacity = Math.max(0, 1 - age * age) * Math.max(0, 1 - order ** 2) * Math.max(0, 1 - cover);
      const bucket = Math.round(31 * opacity);
      if (bucket) bins[bucket].push(e);
    }
    ink.save();
    ink.lineCap = 'round';
    for (const [i, segments] of bins.entries()) {
      if (!segments.length) continue;
      const path = new Path2D();
      for (const [x, y, u, v] of segments) {
        bounds(Math.min(x, u) - 3, Math.min(y, v) - 3, Math.max(x, u) + 3, Math.max(y, v) + 3);
        path.moveTo(x, y - 740);
        path.lineTo(u, v - 740);
      }
      ink.globalAlpha = (0.27 * i) / 31;
      ink.lineWidth = 1.9;
      ink.strokeStyle = '#386488';
      ink.stroke(path);
      ink.translate(0, -1);
      ink.globalAlpha = (0.6 * i) / 31;
      ink.lineWidth = 1;
      ink.strokeStyle = '#f4ffff';
      ink.stroke(path);
      ink.translate(0, 1);
    }
    ink.restore();
  }
  let rainTime = 0;
  function wetness(at = Date.now()) {
    const minutes = Display.prefs.dryMinutes ?? 60;
    if (!rainTime || minutes <= 0) return 0;
    return Math.max(0, Math.min(1, 1 - (at - rainTime) / (minutes * 60000)));
  }
  function mud(ink, s, wet, bounds) {
    ink.save();
    ink.translate(0, -740);
    bounds(1138, 800, 1550, 930);
    ink.clip(Shore.pathHome);
    ink.globalAlpha = wet * 0.53;
    ink.fillStyle = Art.mix('#54392c', s.palette[6], 0.32 + s.night * 0.43);
    ink.fillRect(1138, 800, 412, 130);
    for (let i = 0; i < 34; i++) {
      const x = 1195 + ((i * 71) % 305),
        y = 812 + ((i * 37) % 106);
      ink.globalAlpha = wet * 0.48;
      ink.beginPath();
      ink.ellipse(x, y, 7 + ((i * 11) % 24), 1 + (i % 4), -0.045, 0, Math.PI * 2);
      ink.fill();
      ink.globalAlpha = wet * wet * 0.35;
      ink.fillStyle = s.palette[8];
      ink.fillRect(x - 8, y, 10 + (i % 9), 1);
      ink.fillStyle = s.palette[6];
    }
    ink.restore();
  }
  function weather(s, snow, at = Date.now()) {
    const rain =
      !s.stale &&
      s.ground < 0.08 &&
      ['storm', 'rain'].includes(s.kind) &&
      (!rainTime || at - rainTime >= 10000);
    if (rain) rainTime = at;
    const n = edges.length,
      old = grooves.size;
    for (const [key, g] of grooves) {
      if (snow - g[4] < 1) break;
      grooves.delete(key);
    }
    if (!n) return rain || old !== grooves.size;
    const duration = lifetime(),
      max = limit();
    if (!s.frozen || !duration) edges.length = 0;
    else {
      let expired = Math.max(0, n - max);
      while (expired < n && (at - edges[expired][5] >= duration || snow - edges[expired][4] >= 0.46))
        expired++;
      if (expired) edges.splice(0, expired);
    }
    return rain || edges.length !== n || old !== grooves.size;
  }
  function restore(record = {}) {
    grass.clear();
    grooves.clear();
    rainTime = Number(record.rainTime) || 0;
    for (const [key, g] of record.grooves || [])
      if (Number.isInteger(key) && g?.length === 6 && g.every(Number.isFinite)) grooves.set(key, g);
    edges.length = 0;
    dense = 0;
    for (const [k, v] of record.grass || [])
      if (Number.isInteger(k) && Array.isArray(v) && v.every(Number.isFinite)) grass.set(k, v);
    for (const e of record.edges || [])
      if (Array.isArray(e) && (e.length === 5 || e.length === 6) && e.every(Number.isFinite))
        edges.push(e.length === 6 ? e : [...e, record.saved || Date.now()]);
  }
  return {
    wetness,
    mud,
    grassStep,
    restore,
    rebuild,
    blade,
    ice,
    density,
    weather,
    runner,
    groovesInk,
    get grooves() {
      return grooves.size;
    },
    snapshot: () => ({ rainTime, grass: [...grass], edges, grooves: [...grooves] }),
    get dense() {
      return dense;
    },
    get fading() {
      return edges.length && Date.now() >= nextIcePaint;
    },
    get blades() {
      return edges.length;
    },
    get green() {
      return grass.size;
    },
    get aged() {
      return grass.size && now() - cachedDay >= 10;
    },
  };
})();

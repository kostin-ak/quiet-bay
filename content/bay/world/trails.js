'use strict';
// Heat is sampled on a 4-unit grid. Only the changed surface is rasterized.
const Trails = (() => {
  const width = 480;
  let height = 85, top = 740, field = new Float32Array(width * height);
  const mask = document.createElement('canvas');
  mask.width = width;
  mask.height = height;
  const pen = mask.getContext('2d');
  let pixels = pen.createImageData(width, height);
  const grass = new Map(),
    edges = [];
  let kernel = [], kernelWidth;
  let cachedDay = 0,
    dense = 0;
  const now = () => Math.floor(Date.now() / 60000);
  function settings() {
    const data = Imprints.current();
    if (top !== data.areaTop) {
      top = data.areaTop;
      height = (1080 - top) / 4;
      field = new Float32Array(width * height);
      mask.height = height;
      pixels = pen.createImageData(width, height);
    }
    if (kernelWidth !== data.trailWidth) {
      kernelWidth = data.trailWidth;
      kernel = [];
      const rx = Math.ceil(4 * kernelWidth), ry = Math.ceil(3 * kernelWidth);
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
        const a = Math.exp(-0.5 * ((x / (2.1 * kernelWidth)) ** 2 + (y / (1.6 * kernelWidth)) ** 2));
        if (a > .06) kernel.push([x, y, a]);
      }
    }
    return data;
  }
  function inside(x, y) {
    const minY = Imprints.current().areaTop ? 742 : 0;
    return Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x < 1920 && y >= minY && y < 1080;
  }
  function grassStep(x, y) {
    if (!inside(x, y)) return false;
    const k = Math.floor((y - 740) / 8) * 240 + Math.floor(x / 8);
    const old = grass.get(k);
    if (old) grass.delete(k);
    else if (grass.size >= 6400) grass.delete(grass.keys().next().value);
    grass.set(k, [Math.min(16, 1 + (old ? strength(old) : 0)), now()]);
    return true;
  }
  function strength([n, time]) {
    return n * Math.max(0, 1 - Math.max(0, now() - time) / (1440 * Imprints.current().regrowDays));
  }
  function add(x, y, amount) {
    const i = Math.floor(x / 4),
      j = Math.floor((y - top) / 4);
    for (const [dx, dy, w] of kernel) {
      const u = i + dx,
        v = j + dy;
      if (u >= 0 && u < width && v >= 0 && v < height) field[u + v * width] += amount * w;
    }
  }
  const threshold = () => 1.55 * Imprints.current().pathPasses;
  function density(x, y) {
    if (x < 0 || x >= 1920 || y < top || y >= 1080 || !Imprints.current().trailDepth) return 0;
    return Math.min(
      1,
      Math.max(0, (field[Math.floor(x / 4) + Math.floor((y - top) / 4) * width] / threshold() - 0.55) * 1.65),
    );
  }
  function rebuild(ink, marks, winter, color, bounds, freshness) {
    const opts = settings();
    field.fill(0);
    dense = 0;
    cachedDay = now();
    if (!opts.trailDepth) return;
    if (winter) {
      for (const m of marks.values()) {
        const alpha = freshness(m);
        if (alpha > 0) add(m[0], m[1], alpha * (m[6] || 1));
      }
    } else {
      for (const [k, m] of grass) {
        const n = strength(m);
        if (n < 0.05) {
          grass.delete(k);
          continue;
        }
        const row = Math.floor(k / 240);
        add((k - row * 240) * 8 + 4, row * 8 + 744, n);
      }
    }
    const wet = winter ? 0 : wetness();
    const data = pixels.data;
    let x0 = width,
      x1 = 0,
      y0 = height,
      y1 = 0;
    const limit = threshold();
    const rgb = parseInt(color.slice(1, 7), 16);
    const colorAlpha = color.length === 9 ? parseInt(color.slice(7), 16) / 255 : 1;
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
      data[j + 3] = (winter ? 64 : 137 + wet * 78) * opacity * opts.trailDepth * colorAlpha;
    }
    if (x0 <= x1) {
      pen.putImageData(pixels, 0, 0);
      ink.globalAlpha = 1;
      ink.drawImage(mask, 0, 0, 1920, 1080 - top);
      bounds(4 * x0 - 4, top + y0 * 4 - 4, 4 * x1 + 8, top + 4 * y1 + 8);
    }
  }
  // Snow grooves share the snowfall clock but survive loss of lake ice.
  const grooves = new Map();
  function segment(kind, x, y, u, v, snow, wash, at = Date.now()) {
    const def = Imprints.preset(kind);
    const distance = Math.hypot(u - x, v - y);
    if (!def || def.mode !== 'segment' || !inside(u, v) || !distance || distance > 768) return false;
    const positions = [x, y, u, v, snow].map((value) => Math.round(value * 100) / 100);
    if (def.surface === 'ice') {
      if (!lifetime()) return false;
      edges.push([...positions, at, wash, kind]);
      if (edges.length > limit()) edges.splice(0, edges.length - limit());
    } else {
      const key = Math.round(u / 4) + 500 * Math.round(v / 4);
      grooves.delete(key);
      grooves.set(key, [...positions, kind === 'ski' ? 1 : 0, wash, kind]);
      const max = Imprints.current().areaTop ? 850 : 1800;
      if (grooves.size > max) grooves.delete(grooves.keys().next().value);
    }
    return true;
  }

  function contact(pose, leg, x, y, snow, wash, blade, env) {
    const contacts = blade ? pose?.blades : pose?.runners;
    if (!contacts || !inside(x, y) || (blade && !lifetime())) return false;
    const name = blade ? 'skate' : pose.action === 'ski' ? 'ski' : 'sled';
    const previous = contacts[leg];
    if (!previous) { contacts[leg] = { x, y }; return blade; }
    const distance = Math.hypot(x - previous.x, y - previous.y);
    const def = Imprints.preset(name);
    if (!def) return false;
    const local = env ?? Object.create(null);
    Imprints.pointEnv(local, x, y, Math.atan2(y - previous.y, x - previous.x), distance);
    const step = def.step(local);
    if (distance < (step < 0 ? Imprints.current()[`${name}Step`] : step)) return false;
    contacts[leg] = { x, y };
    if (distance >= (blade ? 40 : 42)) return blade;
    return segment(name, previous.x, previous.y, x, y, snow, wash);
  }

  const lifetime = () => 1000 * Imprints.current().edgeSeconds;
  const limit = () => Imprints.current().edgeLimit;
  let nextIcePaint = 0;
  function inkSegments(ink, state, env, snow, wash, wet, bounds, at = Date.now()) {
    const batch = Imprints.collection(ink, env, bounds);
    for (const g of grooves.values()) {
      const def = Imprints.preset(g[7] ?? (g[5] ? 'ski' : 'sled'));
      if (!def || def.mode !== 'segment' || !Imprints.onSurface(def, state, wet)) continue;
      const length = Math.hypot(g[2] - g[0], g[3] - g[1]), angle = Math.atan2(g[3] - g[1], g[2] - g[0]);
      if (def.fixedWeather === undefined) Imprints.pointEnv(env, g[0], g[1], angle, length);
      const alpha = weatherAlpha(def, env, snow, wash, g[4], g[6]);
      if (alpha > 0) batch.add(def, g[0], g[1], g[2], g[3], Math.round(alpha * 10) / 10, length, angle);
    }
    const duration = lifetime(), max = limit();
    if (edges.length && duration) {
      nextIcePaint = at + Math.min(5000, duration / 60);
      for (const [i, e] of edges.entries()) {
        const def = Imprints.preset(e[7] ?? 'skate');
        if (!def || def.mode !== 'segment' || !Imprints.onSurface(def, state, wet)) continue;
        const length = Math.hypot(e[2] - e[0], e[3] - e[1]), angle = Math.atan2(e[3] - e[1], e[2] - e[0]);
        if (def.fixedWeather === undefined) Imprints.pointEnv(env, e[0], e[1], angle, length);
        const age = Math.max(0, at - e[5]) / duration;
        const order = (edges.length - i - 1) / max;
        const alpha = weatherAlpha(def, env, snow, wash, e[4], e[6], env.skateCover);
        const opacity = Math.max(0, 1 - age * age) * Math.max(0, 1 - order ** 2) * alpha;
        if (opacity > 0) batch.add(def, e[0], e[1], e[2], e[3], Math.round(31 * opacity) / 31, length, angle);
      }
    }
    batch.draw();
  }

  function weatherAlpha(def, env, snow, wash, oldSnow, oldWash, cover = 1) {
    const resistance = def.fixedWeather ?? def.weather(env);
    return Math.max(0, 1 - Math.max(0, snow - oldSnow) / (env.snowResistance * cover * resistance) -
      Math.max(0, wash - (oldWash ?? 0)) / (env.rainResistance * resistance));
  }
  let rainTime = 0;
  function wetness(at = Date.now()) {
    const minutes = Imprints.current().mudDryMinutes;
    if (!rainTime || minutes <= 0) return 0;
    return Math.max(0, Math.min(1, 1 - (at - rainTime) / (minutes * 60000)));
  }
  function mud(ink, s, env, wet, bounds) {
    if (!env.autoMud || env.areaTop !== 740 || !env.mudDepth) return;
    ink.save();
    ink.translate(0, -env.areaTop);
    bounds(1138, 800, 1550, 930);
    ink.clip(Shore.pathHome);
    ink.globalAlpha = Math.min(1, wet * .53 * env.mudDepth);
    ink.fillStyle = env.mudTone;
    ink.fillRect(1138, 800, 412, 130);
    for (let i = 0; i < 34; i++) {
      const x = 1195 + ((i * 71) % 305),
        y = 812 + ((i * 37) % 106);
      ink.globalAlpha = Math.min(1, wet * .48 * env.mudDepth);
      ink.beginPath();
      ink.ellipse(x, y, 7 + ((i * 11) % 24), 1 + (i % 4), -0.045, 0, Math.PI * 2);
      ink.fill();
      ink.globalAlpha = Math.min(1, wet * wet * .35 * env.mudDepth);
      ink.fillStyle = s.palette[8];
      ink.fillRect(x - 8, y, 10 + (i % 9), 1);
      ink.fillStyle = s.palette[6];
    }
    ink.restore();
  }
  let previousSnow, previousWash, nextPrune = 0;
  function weather(s, snow, wash, at = Date.now()) {
    const rain =
      !s.stale &&
      s.ground < 0.08 &&
      ['storm', 'rain'].includes(s.kind) &&
      (!rainTime || at - rainTime >= 10000);
    if (rain) rainTime = at;
    const n = edges.length, old = grooves.size;
    const config = Imprints.current();
    const snowLimit = config.snowResistance;
    const rainLimit = config.rainResistance;
    // A fast preview or a large time step can bury a groove before the
    // wall-clock throttle expires. Sweep on substantial accumulation too.
    const accumulated = Math.abs(snow - previousSnow) >= snowLimit / 16 ||
      Math.abs(wash - previousWash) >= rainLimit / 16;
    if ((snow !== previousSnow || wash !== previousWash) && (accumulated || at >= nextPrune)) {
      previousSnow = snow;
      previousWash = wash;
      nextPrune = at + 1000;
      for (const [key, g] of grooves) {
        const scale = Imprints.preset(g[7] ?? (g[5] ? 'ski' : 'sled'))?.weatherMax ?? 1;
        if (snow - g[4] >= snowLimit * scale || wash - (g[6] ?? 0) >= rainLimit * scale) grooves.delete(key);
      }
    }
    if (!n) return rain || old !== grooves.size;
    const duration = lifetime(),
      max = limit();
    if (!s.frozen || !duration) edges.length = 0;
    else {
      let expired = Math.max(0, n - max);
      while (expired < n) {
        const entry = edges[expired];
        const scale = Imprints.preset(entry[7] ?? 'skate')?.weatherMax ?? 1;
        if (at - entry[5] < duration && snow - entry[4] < snowLimit * scale * config.skateCover &&
            wash - (entry[6] ?? 0) < rainLimit * scale) break;
        expired++;
      }
      if (expired) edges.splice(0, expired);
    }
    return rain || edges.length !== n || old !== grooves.size;
  }
  function restore(record = {}) {
    grass.clear();
    grooves.clear();
    rainTime = Number(record.rainTime) || 0;
    for (const entry of Array.isArray(record.grooves) ? record.grooves.slice(-1800) : []) {
      if (!Array.isArray(entry)) continue;
      const [key, g] = entry;
      if (Number.isInteger(key) && Array.isArray(g) && g.length >= 6 && g.length <= 8 &&
          g.slice(0, 7).every(Number.isFinite) && (g[7] === undefined || Imprints.allowed(g[7]))) grooves.set(key, g);
    }
    edges.length = 0;
    dense = 0;
    for (const entry of Array.isArray(record.grass) ? record.grass.slice(-6400) : []) {
      if (!Array.isArray(entry)) continue;
      const [k, v] = entry;
      if (Number.isInteger(k) && Array.isArray(v) && v.length === 2 && v.every(Number.isFinite)) grass.set(k, v);
    }
    for (const e of Array.isArray(record.edges) ? record.edges.slice(-1200) : [])
      if (Array.isArray(e) && e.length >= 5 && e.length <= 8 && e.slice(0, 7).every(Number.isFinite) &&
          (e[7] === undefined || Imprints.allowed(e[7])))
        edges.push(e.length === 5 ? [...e, record.saved || Date.now()] : e);
    nextPrune = nextIcePaint = 0;
    previousSnow = previousWash = undefined;
  }
  return {
    wetness,
    mud,
    inside,
    grassStep,
    restore,
    rebuild,
    contact,
    segment,
    inkSegments,
    weatherAlpha,
    density,
    weather,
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

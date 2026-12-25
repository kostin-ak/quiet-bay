'use strict';

const Skylight = (() => {
  const W = 1920;
  const H = 1080;
  const TAU = Math.PI * 2;
  const restrict = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const n = (value, fallback, min, max) => Number.isFinite(value) ? restrict(value, min, max) : fallback;
  const color = (value, fallback) => typeof value === 'string' && /^#[a-f\d]{6}$/i.test(value) ? value : fallback;
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => {
    const from = parseInt(a.slice(i, i + 2), 16);
    const to = parseInt(b.slice(i, i + 2), 16);
    return Math.round(from + (to - from) * t).toString(16).padStart(2, '0');
  }).join('');
  const period = (day, dawn, dusk, night, overcast) => ({ day, dawn, dusk, night, overcast });
  const palettes = {
    manual: period(['#286ab1', '#71c1dc', '#ffedbd'], ['#334c85', '#bc7993', '#fad1a4'], ['#382e79', '#bd6188', '#ffb15f'], ['#080f32', '#222e68', '#756cb5'], ['#263f77', '#768fc0', '#ffe2c5']),
    glacier: period(['#21587d', '#87c6d6', '#e3ede2'], ['#3b5f87', '#96bbcf', '#f9c9b0'], ['#2b517b', '#93aec6', '#d2c4cd'], ['#101b38', '#244762', '#599591'], ['#354b62', '#899eae', '#c4dadc']),
    copper: period(['#5f6575', '#c5a18e', '#f5cb91'], ['#494363', '#bf7d83', '#ffc28d'], ['#442756', '#b56878', '#ffb373'], ['#201936', '#543b57', '#947273'], ['#485363', '#907d91', '#d6aa9a']),
    violet: period(['#514e8d', '#ac9ac3', '#f8d7ba'], ['#494069', '#b67db1', '#ffd6bd'], ['#2d2857', '#806ea8', '#ebb8bd'], ['#161331', '#473864', '#7a658f'], ['#4b4d70', '#9d8eaf', '#d4a9b5']),
    deep: period(['#0b4673', '#559fc0', '#cedadd'], ['#17345d', '#5585ab', '#e7bac7'], ['#162445', '#4b6495', '#ad839e'], ['#060c22', '#162d5b', '#416c87'], ['#1d334f', '#4b6385', '#8e9eb6']),
  };

  function seeded(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function fill(c, x, y, width, height, paint) {
    c.fillStyle = paint;
    c.fillRect(x, y, width, height);
  }

  function disk(c, x, y, radius, paint) {
    c.fillStyle = paint;
    c.beginPath();
    c.ellipse(x, y, radius, radius, 0, 0, TAU);
    c.fill();
  }

  function glow(c, x, y, radius, paint, alpha) {
    if (alpha <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, paint);
    g.addColorStop(1, paint + '00');
    c.save();
    c.globalAlpha *= alpha;
    fill(c, x - radius, y - radius, 2 * radius, 2 * radius, g);
    c.restore();
  }

  function skyColors(s, v, neutral) {
    const usual = s.palette.slice(0, 3);
    const cloudy = n(v.skyWeather, 1, 0, 1);
    const mode = v.skyPalette;
    if (typeof mode !== 'string' || !Object.hasOwn(palettes, mode)) {
      if (v.customSky) return [color(v.high, usual[0]), color(v.mid, usual[1]), color(v.low, usual[2])];
      if (cloudy === 1 || !s.cloud || !neutral) return usual;
      return neutral(Object.assign(Object.create(s), { cloud: s.cloud * cloudy })).slice(0, 3);
    }
    const paint = palettes[mode];
    const read = key => mode === 'manual' ? ['Top', 'Mid', 'Low'].map((stop, i) => color(v[key + stop], paint[key][i])) : paint[key];
    const morning = (s.solar?.azimuth ?? (s.date?.getHours() < 12 ? 90 : 270)) < 180;
    const day = read('day'), night = read('night'), twi = read(morning ? 'dawn' : 'dusk'), over = read('overcast');
    const coverage = restrict(s.cloud * cloudy * (s.kind === 'clouds' ? 0.62 : 0.96));
    const strength = n(v.skyMix, 1, 0, 1);
    const exposure = n(v.exposure, 0, -1, 1), tintMix = n(v.tintMix, 0, 0, 1);
    return day.map((stop, i) => {
      const base = mix(mix(stop, night[i], restrict(s.night)), twi[i], restrict(s.dusk));
      const cloudySky = mix(mix(over[i], night[i], restrict(s.night * 0.94)), twi[i], restrict(s.dusk * 0.36));
      const weather = s.kind === 'storm' ? mix(cloudySky, '#131735', 0.46) : cloudySky;
      let result = mix(base, weather, coverage);
      if (tintMix) result = mix(result, color(v.tint, result), tintMix);
      if (exposure) result = mix(result, exposure > 0 ? '#ffffff' : '#020416', Math.abs(exposure));
      return mix(usual[i], result, strength);
    });
  }

  function sky(c, s, v, neutral) {
    const colors = skyColors(s, v, neutral);
    const middle = n(v.skyMidpoint, 0.5, 0.05, 0.95);
    const curve = n(v.skyCurve, 1, 0.35, 3);
    const height = n(v.skyHeight, 680, 200, 1250);
    const radians = n(v.skyAngle, 0, -180, 180) * Math.PI / 180;
    const dx = Math.sin(radians) * height, dy = Math.cos(radians) * height;
    const g = c.createLinearGradient(W / 2, 0, W / 2 + dx, dy);
    if (curve === 1) colors.forEach((value, i) => g.addColorStop([0, middle, 1][i], value));
    else {
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        g.addColorStop(t * middle, mix(colors[0], colors[1], t ** curve));
        if (i) g.addColorStop(middle + t * (1 - middle), mix(colors[1], colors[2], 1 - (1 - t) ** curve));
      }
    }
    fill(c, 0, 0, W, H, g);
    const alpha = n(v.skyHalo, 0, 0, 1) * (1 - s.cloud * 0.48) * (1 - s.night * 0.84);
    if (alpha > 0 && s.skySunEnabled !== false) {
      const orbit = position(s, { body: 'sun' });
      const [x, y] = s.skySun || [orbit.x, orbit.y];
      glow(c, x, y, n(v.skyHaloSize, 710, 120, 1600), color(v.skyHaloColor, '#ffe1b9'), alpha);
    }
  }

  function position(s, v = {}) {
    const moon = v.body === 'moon' || (v.body !== 'sun' && s.night > 0.56);
    if (v.lightPosition === 'manual') return moon ?
      { x: W * n(v.moonX, 26, 0, 100) / 100, y: H * n(v.moonY, 23, 0, 100) / 100, moon } :
      { x: W * n(v.sunX, 50, 0, 100) / 100, y: H * n(v.sunY, 23, 0, 100) / 100, moon };
    const arc = Math.tanh(((s.solar?.azimuth ?? 180) - 180) / 36);
    const clock = s.date ? s.date.getHours() + s.date.getMinutes() / 60 : 12;
    const x = moon ? 495 + 110 * Math.sin(clock * Math.PI / 12) : 960 + arc * 535 * n(v.orbitWidth, 1, 0.2, 1.8);
    const y = moon ? 253 : Math.max(90, Math.min(105 + 375 * arc * arc, 450 - Math.max(0, s.solar?.altitude ?? 0) * 5));
    return { x, y: y + n(v.orbitHeight, 0, -320, 320), moon };
  }

  function body(c, s, v, choice, automatic) {
    const { x, y, moon } = position(s, { ...v, body: choice });
    const phase = !automatic ? 1 : moon ? restrict((s.night - 0.56) * 3) : restrict(1 - s.night / 0.56);
    const strength = restrict((1 - s.cloud * n(v.cloudShade, 0.86, 0, 1)) * phase * n(v.strength, 1, 0, 2));
    if (!strength) return;
    c.save();
    c.globalAlpha *= strength;
    const holiday = moon && v.holidayMoon !== false && s.holiday === 'pumpkins' && s.hallowdecor;
    const light = moon ? (holiday ? '#ff793f' : color(v.moonGlow, '#d3edff')) : color(v.sunGlow, '#fff5b3');
    const scale = moon ? n(v.moonSize, 1, 0.15, 3) : n(v.sunSize, 1, 0.15, 3);
    const baseHalo = moon ? 0.23 : 0.68;
    const halo = n(moon ? v.moonHalo : v.sunHalo, baseHalo, 0, 1);
    const haloSize = moon ? n(v.moonHaloSize, 210, 30, 750) : n(v.sunHaloSize, 485, 40, 1000);
    glow(c, x, y, haloSize, light, halo);
    if (halo) {
      c.save();
      c.globalAlpha *= restrict(halo / baseHalo);
      for (const r of [136, 103, 78]) disk(c, x, y, r * scale, light + '13');
      c.restore();
    }
    if (moon) {
      const radius = 51 * scale;
      const lean = n(v.moonLean, 0, -180, 180) * Math.PI / 180;
      const lunar = v.moonPhase === 'manual' ? n(v.moonPhaseValue, 0.5, 0, 1) : n(s.moon, 0.5, 0, 1);
      const sign = lunar < 0.5 ? 1 : -1;
      disk(c, x, y, radius, holiday ? '#a94938' : color(v.moonShade, '#c7ddff') + '33');
      if (lean) { c.translate(x, y); c.rotate(lean); c.translate(-x, -y); }
      const limb = Math.cos(TAU * lunar);
      c.beginPath();
      c.moveTo(x, y - radius);
      for (let i = 1; i <= 64; i++) {
        const a = i * Math.PI / 64;
        c.lineTo(x + sign * radius * Math.sin(a), y - radius * Math.cos(a));
      }
      for (let i = 64; i >= 0; i--) {
        const a = i * Math.PI / 64;
        c.lineTo(x + sign * radius * Math.sin(a) * limb, y - radius * Math.cos(a));
      }
      c.fillStyle = holiday ? '#ffba68' : color(v.moonDisk, '#e1f5ff');
      c.fill();
    } else disk(c, x, y, 55 * scale, color(v.sunDisk, '#fffce5'));
    c.restore();
  }

  function celestial(c, s, v) {
    if (v.body === 'none') return;
    if (v.body === 'both') { body(c, s, v, 'sun', false); body(c, s, v, 'moon', false); return; }
    body(c, s, v, v.body, v.body !== 'sun' && v.body !== 'moon');
  }

  function stars(c, s, v) {
    const night = n(v.starDay, 0, 0, 1);
    const shaded = 1 - s.cloud * n(v.starCloud, 1, 0, 1);
    c.globalAlpha *= restrict(n(v.strength, 1, 0, 2) * (night + (1 - night) * s.night) * shaded);
    if (!c.globalAlpha) return;
    const count = n(v.count, 370, 0, 900), random = seeded(Math.round(n(v.starSeed, 71, 0, 99999)));
    const height = n(v.starHeight, 600, 100, 1050), bias = n(v.starBias, 1, 0.35, 3), scale = n(v.starSize, 1, 0.2, 3);
    const light = color(v.starTint, '#fffaf2'), halo = color(v.starGlow, '#c3e5ff'), alpha = n(v.starHalo, 0.64, 0, 1);
    for (let i = 0; i < count; i++) {
      const x = random() * W, y = random() ** bias * height, r = 0.35 + random() ** 4 * 1.6;
      disk(c, x, y, r * scale, light);
      if (r > 1.8) glow(c, x, y, 8 * scale, halo, alpha);
    }
  }

  function aurora(c, s, v) {
    if (!(s.lights || v.always)) return;
    const night = n(v.auroraDay, 0, 0, 1);
    c.globalAlpha *= restrict(n(v.strength, 1, 0, 2) * (night + (1 - night) * s.night) * (1 - s.cloud * n(v.auroraCloud, 1, 0, 1)));
    if (!c.globalAlpha) return;
    const random = seeded(124), ribbons = Math.round(n(v.auroraRibbons, 2, 1, 5));
    const origin = n(v.auroraOffset, 0, -220, 320), depth = n(v.auroraDepth, 1, 0.2, 2), wave = n(v.auroraWave, 1, 0, 2.5);
    const mist = color(v.auroraMist, '#60f9cc'), highlight = color(v.auroraCore, '#65ffdd'), edge = color(v.auroraEdge, '#72f9ff');
    const clear = mist === '#60f9cc' ? '#4adbd0' : mist;
    for (let j = 0; j < ribbons; j++) {
      c.save();
      c.globalAlpha *= 0.36 * (v.always ? 1 : s.auroraStrength);
      for (let x = 0; x < W; x += 2) {
        const y = 170 + origin + wave * (55 * Math.sin(x * 0.005 + j * 0.7) + 110 * Math.sin(x * 0.0026 + 1.6 * j)) + j * 59;
        const a = 0.44 + 0.23 * Math.sin(x * 0.017) + 0.08 * Math.sin(x * 0.11) + 0.035 * random();
        const top = y - 230 * depth, bottom = y + 26 * depth;
        const g = c.createLinearGradient(0, top, 0, bottom);
        [clear + '00', mist + '38', highlight + 'bb', edge + '00'].forEach((stop, i) => g.addColorStop(i / 3, stop));
        c.save();
        c.globalAlpha *= a;
        fill(c, x, top, 2, bottom - top, g);
        c.restore();
      }
      c.restore();
    }
  }

  function haze(c, s, v) {
    const fog = s.kind === 'fog';
    const visible = v.hazeMode === 'fog' ? fog : v.hazeMode === 'fixed' || v.always || fog || s.cloud > 0.55;
    if (!visible) return;
    const top = n(v.hazeTop, 450, 0, 1000), depth = n(v.hazeDepth, 295, 15, 1050);
    const density = n(v.hazeDensity, 1, 0, 3), curve = n(v.hazeSoftness, 1, 0.35, 3);
    if (!density) return;
    const paint = v.hazeTint ? color(v.hazeColor, '#e4eefb') : s.palette[8];
    const alpha = fog ? 0xbe : 0x35;
    const g = c.createLinearGradient(0, top, 0, top + depth);
    const stops = curve === 1 ? 1 : 12;
    for (let i = 0; i <= stops; i++) {
      const t = i / stops;
      g.addColorStop(t, paint + Math.round(Math.min(255, alpha * density * t ** curve)).toString(16).padStart(2, '0'));
    }
    c.globalAlpha *= n(v.strength, 1, 0, 1);
    fill(c, 0, top, W, depth, g);
  }

  function clouds(c, s, v, draw) {
    const width = n(v.cloudWidth, 1, 0.3, 2.1), height = n(v.cloudHeight, 1, 0.25, 2.1), offset = n(v.cloudOffset, 0, -250, 430);
    let style = s;
    if (v.cloudMode === 'manual' || v.cloudTint) {
      style = Object.create(s);
      if (v.cloudMode === 'manual') style.cloud = n(v.cloudCover, 0.55, 0, 1);
      if (v.cloudTint) {
        style.palette = s.palette.slice();
        style.palette[s.kind === 'storm' ? 7 : 8] = color(v.cloudBody, '#eaf3fa');
        style.palette[2] = color(v.cloudEdge, '#ffe4c5');
      }
    }
    if (width === 1 && height === 1 && offset === 0) return draw(c, style, v.speed);
    const view = c.bayView, x = W * (1 - width) / 2;
    c.save();
    c.translate(x, offset);
    c.scale(width, height);
    if (view) c.bayView = { ...view, left: (view.left - x) / width, right: (view.right - x) / width,
      top: (view.top - offset) / height, bottom: (view.bottom - offset) / height };
    try { draw(c, style, v.speed); }
    finally { c.bayView = view; c.restore(); }
  }

  return { sky, position, celestial, stars, aurora, haze, clouds };
})();

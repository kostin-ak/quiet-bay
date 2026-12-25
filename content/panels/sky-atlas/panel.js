'use strict';

(() => {
  const api = SceneHarbor;
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const canvas = $('#panorama');
  const viewport = $('#viewport');
  const ctx = canvas.getContext('2d');
  const handles = new Map(all('[data-body-handle]').map(node => [node.dataset.bodyHandle, node]));
  const W = 450, H = 255, shore = 179, tau = Math.PI * 2;
  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const finite = (x, fallback) => Number.isFinite(x) ? x : fallback;
  const color = (x, fallback) => /^#[0-9a-f]{6}$/i.test(x ?? '') ? x : fallback;
  const paletteLabels = { natural: 'Местная палитра', glacier: 'Ледниковый воздух', copper: 'Медный свет', violet: 'Сиреневые сумерки', deep: 'Глубокая синь', manual: 'Свои цвета' };
  const weatherLabels = { clear: 'Ясно', clouds: 'Облачно', fog: 'Туман', rain: 'Дождь', storm: 'Гроза', snow: 'Снег' };
  const coverPresets = { clear: 0.06, clouds: 0.72, fog: 0.8, rain: 0.88, storm: 0.96, snow: 0.9 };
  const audition = {
    dawn: { hours: 5.75, skyNight: 0.29, skyDusk: 0.91, label: 'Рассвет' },
    day: { hours: 12, skyNight: 0, skyDusk: 0, label: 'День' },
    dusk: { hours: 19, skyNight: 0.29, skyDusk: 0.91, label: 'Закат' },
    night: { hours: 23, skyNight: 1, skyDusk: 0, label: 'Ночь' },
  };

  const set = (day, dawn, dusk, night, overcast) => ({ day, dawn, dusk, night, overcast });
  const palettes = {
    natural: set(['#286ab1','#71c1dc','#ffedbd'],['#334c85','#bc7993','#fad1a4'],['#382e79','#bd6188','#ffb15f'],['#080f32','#222e68','#756cb5'],['#263f77','#768fc0','#ffe2c5']),
    glacier: set(['#21587d','#87c6d6','#e3ede2'],['#3b5f87','#96bbcf','#f9c9b0'],['#2b517b','#93aec6','#d2c4cd'],['#101b38','#244762','#599591'],['#354b62','#899eae','#c4dadc']),
    copper: set(['#5f6575','#c5a18e','#f5cb91'],['#494363','#bf7d83','#ffc28d'],['#442756','#b56878','#ffb373'],['#201936','#543b57','#947273'],['#485363','#907d91','#d6aa9a']),
    violet: set(['#514e8d','#ac9ac3','#f8d7ba'],['#494069','#b67db1','#ffd6bd'],['#2d2857','#806ea8','#ebb8bd'],['#161331','#473864','#7a658f'],['#4b4d70','#9d8eaf','#d4a9b5']),
    deep: set(['#0b4673','#559fc0','#cedadd'],['#17345d','#5585ab','#e7bac7'],['#162445','#4b6495','#ad839e'],['#060c22','#162d5b','#416c87'],['#1d334f','#4b6385','#8e9eb6']),
  };

  const back = new Path2D('M0 128 L20 121 32 126 58 110 72 97 82 100 96 76 113 65 126 79 142 86 165 114 185 106 207 113 221 116 245 103 262 73 278 60 290 76 311 81 324 94 339 101 364 123 387 104 407 105 424 99 450 111 V190 H0 Z');
  const facets = new Path2D('M54 112 L72 97 82 100 96 76 113 65 126 79 142 86 165 114 122 90 114 74 105 96 97 92 86 106 Z M233 110 L245 103 262 73 278 60 290 76 311 81 324 94 339 101 364 123 315 98 291 86 280 69 268 88 261 88 251 108 Z M387 104 L407 105 424 99 450 111 425 105 411 112 396 109 Z');
  const summitLedges = new Path2D('M105 73 L94 117 111 92 96 125 125 91 142 110 M108 72 L101 85 105 82 89 112 M121 84 L117 107 123 103 126 115 M271 69 L255 130 271 112 267 137 277 105 284 96 288 121 M280 69 L286 83 293 89 291 110 299 106 307 122 M297 84 L310 109 316 115');
  const middle = new Path2D('M0 135 L16 132 34 145 57 143 84 152 108 144 128 147 150 140 174 145 199 151 217 146 236 148 252 137 278 125 298 130 313 139 331 142 352 131 385 131 404 119 431 122 450 115 V190 H0 Z');
  const near = new Path2D('M0 158 Q28 144 64 155 Q92 157 120 165 Q135 170 170 175 Q205 177 226 179 H450 V192 H0 Z M315 182 Q335 174 361 169 Q395 153 420 150 Q437 145 450 148 V193 Z');
  const bank = new Path2D('M0 182 Q67 179 110 196 L142 206 108 224 66 242 0 249 Z M450 184 Q404 185 373 202 Q347 219 313 238 L355 246 450 255 Z');
  const fir = new Path2D('M0 0 L-4 9 H-2.6 L-6 15 H-4 L-8 21 L-2 20 V24 H1.1 V20 L8 21 L4 15 H6 L2.6 9 H4 Z');
  const cloudShape = new Path2D('M-54 4 Q-34 0 -19 0 Q-7 -8 3 -6 Q14 -11 24 -5 Q35 -5 43 0 L69 3 Q25 8 -8 6 Q-25 7 -54 4 Z');

  let state = {}, environment = {}, optimistic = {}, drag, frame = 0;
  const submitted = new Map();
  const effective = () => ({ ...state, ...optimistic, ...(drag?.patch || {}) });
  const periodSelect = $('#preview-period');

  function previewEnvironment() {
    const time = periodSelect.value;
    if (time === 'scene') return environment;
    return { ...environment, ...audition[time], time, sunPercentX: undefined, sunPercentY: undefined,
      moonPercentX: undefined, moonPercentY: undefined };
  }

  function mix(a, b, weight) {
    return '#' + [1, 3, 5].map(i => {
      const start = parseInt(a.slice(i, i + 2), 16);
      const end = parseInt(b.slice(i, i + 2), 16);
      return Math.round(start + (end - start) * clamp(weight)).toString(16).padStart(2, '0');
    }).join('');
  }

  function fill(shape, paint) { ctx.fillStyle = paint; ctx.fill(shape); }

  function vertical(top, bottom, ...colors) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    colors.forEach((value, i) => g.addColorStop(i / (colors.length - 1), value));
    return g;
  }

  function glow(x, y, radius, value, alpha) {
    if (alpha <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, value);
    g.addColorStop(1, value + '00');
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  function circle(x, y, radius, value) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.fillStyle = value;
    ctx.fill();
  }

  function moonShape(x, y, radius, phase, lean, paint) {
    const sign = phase < 0.5 ? 1 : -1;
    const width = Math.cos(tau * phase);
    ctx.save(); ctx.translate(x, y); ctx.rotate(lean * Math.PI / 180);
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    for (let i = 1; i <= 30; i++) {
      const a = i * Math.PI / 30;
      ctx.lineTo(sign * radius * Math.sin(a), -radius * Math.cos(a));
    }
    for (let i = 30; i >= 0; i--) {
      const a = i * Math.PI / 30;
      ctx.lineTo(sign * radius * Math.sin(a) * width, -radius * Math.cos(a));
    }
    ctx.closePath();
    ctx.fillStyle = paint;
    ctx.fill(); ctx.restore();
  }

  function placed(v, body) {
    if (v.lightPosition === 'manual') return [finite(v[body + 'X'], body === 'sun' ? 50 : 26), finite(v[body + 'Y'], 23)];
    const preview = previewEnvironment(), hour = finite(preview.hours, 12);
    if (body === 'moon') return [finite(preview.moonPercentX, (495 + 110 * Math.sin(hour * Math.PI / 12)) / 19.2), finite(preview.moonPercentY, 253 / 10.8)];
    const arc = Math.tanh((hour - 12) / 3.8);
    return [finite(preview.sunPercentX, 50 + arc * 27.9), finite(preview.sunPercentY, 12 + arc * arc * 28)];
  }

  function visibleBodies(v) {
    const body = v.body || 'auto';
    if (body === 'none') return [];
    if (body === 'both') return ['sun', 'moon'];
    if (body === 'auto') return [theNight() > 0.56 ? 'moon' : 'sun'];
    return [body];
  }

  function theNight() {
    const env = previewEnvironment();
    return finite(env.skyNight, env.time === 'night' ? 1 : ['dusk', 'dawn'].includes(env.time) ? 0.38 : 0);
  }

  function coverage(v) {
    return v.cloudMode === 'manual' ? finite(v.cloudCover, 0.55) : finite(environment.skyCloud, coverPresets[environment.weather] ?? 0.06);
  }

  function colors(v) {
    const env = previewEnvironment();
    const name = v.skyPalette || 'natural';
    const preset = palettes[name] || palettes.natural;
    const patch = key => name === 'manual' ? ['Top','Mid','Low'].map((stop,i) => color(v[key + stop], preset[key][i])) : preset[key];
    const dusk = finite(env.skyDusk, ['dawn','dusk'].includes(env.time) ? 0.82 : 0);
    const night = theNight();
    const period = env.time === 'dawn' || finite(env.hours, 12) < 12 ? 'dawn' : 'dusk';
    const cloud = coverage(v) * finite(v.skyWeather, 1) * 0.86;
    const blend = finite(v.skyMix, 1);
    const timeBlend = (p, i) => mix(mix(p.day[i], p.night[i], night), p[period][i], dusk);
    const actual = { day: patch('day'), night: patch('night'), [period]: patch(period) };
    const overcast = patch('overcast');
    return preset.day.map((_, i) => {
      const weather = mix(mix(overcast[i], actual.night[i], night * 0.9), actual[period][i], dusk * 0.36);
      return mix(timeBlend(palettes.natural, i), mix(timeBlend(actual, i), weather, cloud), blend);
    });
  }

  function sky(v, colors) {
    const bottom = finite(v.skyHeight, 680) * H / 1080;
    const angle = finite(v.skyAngle, 0) * Math.PI / 180;
    const curve = finite(v.skyCurve, 1), mid = finite(v.skyMidpoint, 0.5);
    const g = ctx.createLinearGradient(W / 2, 0, W / 2 + Math.sin(angle) * bottom, Math.cos(angle) * bottom);
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      g.addColorStop(t * mid, mix(colors[0], colors[1], t ** curve));
      if (i) g.addColorStop(mid + t * (1 - mid), mix(colors[1], colors[2], 1 - (1 - t) ** curve));
    }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function starMap(v, night, cloud) {
    if (night < 0.06) return;
    const count = Math.round(finite(v.starCount, 370) * 0.24);
    const paint = color(v.starTint, '#fffaf2');
    ctx.save(); ctx.globalAlpha = Math.min(1, night * (1 - cloud * 0.75));
    for (let i = 0; i < count; i++) {
      const x = (143.61 * i + 56) % W, y = 124 * (((i * 149.7 + 37) % 191) / 191) ** 1.18;
      circle(x, y, i % 23 === 0 ? 1.05 : 0.37 + i % 4 * 0.12, paint + (i % 5 ? '87' : 'd0'));
      if (i % 23 === 0) glow(x, y, 4.7, '#c2e0fa', 0.5);
    }
    ctx.restore();
  }

  function aurora(v, night, cloud) {
    if (!v.auroraAlways || night < 0.1) return;
    const colorBand = color(v.auroraCore, '#65ffdd');
    ctx.save(); ctx.globalAlpha = night * (1 - cloud * 0.7);
    for (let band = 0; band < 2; band++) {
      for (let x = 0; x < W; x += 2) {
        const bottom = 54 + band * 12 + Math.sin(x * 0.022 + band) * 13 + Math.cos(x * 0.009) * 10;
        const top = bottom - 36 - Math.sin(x * 0.32 + band) * 4;
        const g = vertical(top, bottom, colorBand + '00', colorBand + '2a', colorBand + '50', colorBand + '00');
        ctx.fillStyle = g; ctx.fillRect(x, top, 2, bottom - top);
      }
    }
    ctx.restore();
  }

  function celestial(v, bodies, night) {
    for (const body of bodies) {
      const point = placed(v, body);
      const x = point[0] * W / 100, y = point[1] * H / 100;
      const sun = body === 'sun';
      const paint = color(v[body + 'Disk'], sun ? '#fffce5' : '#e1f5ff');
      const halo = color(v[body + 'Glow'], sun ? '#fff5b3' : '#d3edff');
      const scale = finite(v[body + 'Size'], 1);
      const radius = (sun ? 11.8 : 10.8) * scale;
      if (sun) glow(x, y, finite(v.skyHaloSize, 710) * W / 1920, color(v.skyHaloColor, '#ffe1b9'), finite(v.skyHalo, 0) * (1 - night * 0.84));
      glow(x, y, (sun ? 85 : 46) * scale, halo, sun ? 0.63 : 0.44);
      circle(x, y, radius * 1.4, halo + '17');
      if (sun) circle(x, y, radius, paint);
      else {
        circle(x, y, radius, halo + '34');
        const phase = v.moonPhase === 'manual' ? finite(v.moonPhaseValue, 0.5) : finite(environment.lunarPhase, 0.33);
        moonShape(x, y, radius, phase, finite(v.moonLean, 0), paint);
      }
    }
  }

  function clouds(weather, colors, night) {
    ctx.save(); ctx.globalAlpha = (0.32 + weather * 0.5) * (1 - night * 0.48);
    const count = Math.ceil(3 + 9 * weather);
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.translate((i * 119 + 47) % (W + 80) - 25, 30 + (i * 76) % 104);
      ctx.scale(0.65 + (i % 4) * 0.23 + weather * 0.4, 0.56 + weather * 0.8);
      fill(cloudShape, mix(colors[0], colors[2], 0.65) + '88');
      ctx.translate(4, -1.5);
      fill(cloudShape, mix(colors[1], '#edcfab', 0.29) + '66');
      ctx.restore();
    }
    ctx.restore();
  }

  function treeline(x0, x1, count, groundAt, palette, size) {
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const x = x0 + (x1 - x0) * t + Math.sin(i * 6.43) * 2.8;
      const h = size * (0.34 + 0.63 * (0.5 + 0.5 * Math.sin(i * 5.19))) * (0.67 + 0.33 * Math.abs(2 * t - 1));
      ctx.save(); ctx.translate(x, groundAt(t) - h); ctx.scale(h / 27, h / 24);
      fill(fir, i % 5 === 0 ? palette[1] : palette[0]);
      ctx.restore();
    }
  }

  function hut(night, winter) {
    ctx.save(); ctx.translate(359, 207);
    ctx.fillStyle = '#17243777'; ctx.beginPath(); ctx.ellipse(20, 20, 31, 5, 0, 0, tau); ctx.fill();
    fill(new Path2D('M0 3 L15 -11 41 2 V20 H0 Z'), night ? '#422f41' : '#916955');
    fill(new Path2D('M-7 4 L14 -17 32 -17 46 1 43 5 31 4 14 -11 -4 7 Z'), winter ? '#c1cdd8' : '#38445a');
    fill(new Path2D('M29 -13 V-18 H32 V-9 Z'), '#534956');
    ctx.fillStyle = '#524653'; ctx.fillRect(15, 10, 7, 10);
    for (const [x, y] of [[5, 8], [25, 8], [34, 8], [13, -2]]) {
      if (night > 0.2) glow(x + 2, y + 2, 9.5, '#ffc588', night * 0.53);
      ctx.fillStyle = night > 0.2 ? '#f5bc82' : '#48616f'; ctx.fillRect(x, y, 5, 6);
      ctx.fillStyle = '#665869'; ctx.fillRect(x + 2.3, y, 0.65, 6);
      ctx.fillRect(x, y + 2.4, 5, 0.65);
    }
    ctx.restore();
  }

  function terrain(colors, night, v, bodies, weather) {
    const winter = environment.season === 'winter' || environment.weather === 'snow';
    fill(back, vertical(66, 183, mix('#a29aa9', colors[2], 0.23), mix('#597b8d', colors[0], 0.59)));
    fill(facets, mix(mix('#e5dfd9', colors[2], 0.28), colors[1], night * 0.58));
    ctx.strokeStyle = mix('#eae6d9', colors[1], night * 0.65) + '6f'; ctx.lineWidth = 0.77; ctx.stroke(summitLedges);
    fill(middle, vertical(113, 185, mix('#547287', colors[1], 0.32), mix('#3b6170', colors[0], 0.52)));
    fill(near, mix('#334f63', colors[0], 0.53));
    treeline(0, 173, 28, t => 157 + 20 * t, [mix('#405f66', colors[0], 0.29), '#526c75'], 10.8);
    treeline(309, 450, 26, t => 179 - 31 * t, [mix('#365763', colors[0], 0.34), '#536c75'], 11);
    const naturalHaze = environment.weather === 'fog' || (weather > 0.58 && v.hazeMode !== 'fog');
    const haze = v.hazeMode === 'fixed' ? finite(v.hazeDensity, 1) : naturalHaze ? 0.8 : 0.1;
    ctx.fillStyle = vertical(131, 182, '#dae0d900', color(v.hazeTint ? v.hazeColor : colors[2], '#c5c6cf') + Math.round(120 * clamp(haze / 3)).toString(16).padStart(2, '0'));
    ctx.fillRect(0, 131, W, 51);

    ctx.save();
    ctx.beginPath(); ctx.rect(0, shore, W, H - shore); ctx.clip();
    ctx.translate(0, shore * 2); ctx.scale(1, -1);
    ctx.drawImage(canvas, 0, 0, W, H);
    ctx.restore();
    ctx.fillStyle = vertical(shore, H, mix('#476d7c', colors[1], 0.45) + '66', mix('#385769', colors[0], 0.51) + 'bb');
    ctx.fillRect(0, shore, W, H - shore);
    const sun = bodies.includes('sun') ? placed(v, 'sun')[0] / 100 * W : null;
    for (let i = 0; i < 53; i++) {
      const x = (i * 119.47 + 13.3) % W;
      const y = shore + (i * 13.53 + 1) % (H - shore);
      const glowing = sun != null && Math.abs(x - sun) < (y - shore) * 0.5 + 7;
      ctx.fillStyle = glowing ? '#ffddb374' : mix('#aac7ca', colors[2], 0.51) + (i % 4 ? '45' : '78');
      ctx.fillRect(x, y, 5 + i * 17.12 % 35, i % 5 === 0 ? 0.8 : 0.45);
    }
    const forest = mix(winter ? '#315061' : '#263f46', colors[0], night * 0.44);
    fill(bank, vertical(shore, H, mix('#626759', colors[1], 0.2), mix('#3e4850', colors[0], night * 0.5), forest));
    treeline(0, 147, 21, t => 220 + 1 * t + 14 * Math.sin(t * 3.1), [forest, mix(forest, '#8a9e85', 0.31)], 31);
    treeline(322, 450, 19, t => 233 - 28 * t, [forest, mix(forest, '#849a8d', 0.23)], 35);
    hut(night, winter);
    ctx.strokeStyle = night > 0.5 ? '#7b6f749e' : '#c7ae918f'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(372, 227); ctx.bezierCurveTo(365, 232, 382, 233, 365, 239); ctx.quadraticCurveTo(355, 245, 338, 254); ctx.stroke();
  }

  function draw() {
    frame = 0;
    const v = effective();
    const width = Math.max(1, Math.round(viewport.clientWidth * Math.min(devicePixelRatio, 2)));
    const height = Math.max(1, Math.round(viewport.clientHeight * Math.min(devicePixelRatio, 2)));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    ctx.setTransform(width / W, 0, 0, height / H, 0, 0);
    const rgb = colors(v), night = theNight(), weather = coverage(v), bodies = visibleBodies(v);
    sky(v, rgb); starMap(v, night, weather); aurora(v, night, weather); celestial(v, bodies, night);
    clouds(weather, rgb, night); terrain(rgb, night, v, bodies, weather);
    for (const [body, button] of handles) {
      const [x, y] = placed(v, body);
      button.hidden = !bodies.includes(body);
      button.disabled = !api.has(body + 'X') || !api.has(body + 'Y') || !api.has('lightPosition');
      button.style.left = `${clamp(x, 2, 98)}%`; button.style.top = `${clamp(y, 4, 96)}%`;
    }
    const primary = drag?.body || bodies[0];
    const readout = $('#coordinates');
    readout.textContent = primary ? placed(v, primary).map(x => Math.round(x) + '%').join(' · ') : '';
    readout.hidden = !primary;
  }

  function animate() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function patch(changes) {
    const next = Object.fromEntries(Object.entries(changes).filter(([key, value]) => api.has(key) && value !== effective()[key]));
    if (!Object.keys(next).length) return;
    optimistic = { ...optimistic, ...next };
    for (const [key, value] of Object.entries(next)) submitted.set(key, { value, at: performance.now() });
    api.patch(next);
    syncControls();
  }

  function hoursLabel(value) {
    if (!Number.isFinite(value)) return '';
    const minutes = Math.round(value * 60) % 1440;
    return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
  }

  function syncControls() {
    const v = effective();
    const env = previewEnvironment();
    $('#conditions').textContent = [hoursLabel(environment.hours), weatherLabels[environment.weather]].filter(Boolean).join(' · ') || 'Местное время сцены';
    $('#panorama-label').textContent = env.label ? `Эскиз · ${env.label.toLocaleLowerCase('ru')}` : 'Эскиз сцены';
    $('#palette-name').textContent = paletteLabels[v.skyPalette] || paletteLabels.natural;
    $('#manual-palette').hidden = v.skyPalette !== 'manual' || !api.has('skyPalette');
    $('#phases').hidden = !visibleBodies(v).includes('moon') || !api.has('moonPhase');
    for (const button of all('[data-palette], [data-light]')) {
      const isPalette = !!button.dataset.palette;
      const key = isPalette ? 'skyPalette' : 'body';
      button.disabled = !api.has(key);
      button.setAttribute('aria-pressed', String(v[key] === (button.dataset.palette || button.dataset.light)));
    }
    for (const button of all('[data-phase]')) {
      const option = button.dataset.phase;
      button.disabled = !api.has('moonPhase') || !api.has('moonPhaseValue');
      button.setAttribute('aria-pressed', String(option === 'calendar' ? v.moonPhase !== 'manual' : v.moonPhase === 'manual' && Number(option) === v.moonPhaseValue));
    }
    for (const input of all('[data-setting]')) {
      const key = input.dataset.setting, mode = input.dataset.companion;
      input.disabled = !api.has(key) || !!mode && !api.has(mode);
      if (input.type === 'checkbox') input.checked = !!v[key];
      else if (Number.isFinite(v[key])) {
        const cloudAuto = key === 'cloudCover' && v.cloudMode !== 'manual';
        const hazeAuto = key === 'hazeDensity' && v.hazeMode !== 'fixed';
        const value = cloudAuto ? coverage(v) : v[key];
        input.value = value;
        const read = $(`[data-value-for="${key}"]`);
        if (read) {
          const unit = key === 'skyAngle' ? `${value}°` : ['cloudCover','skyHalo','moonPhaseValue'].includes(key) ? `${Math.round(value * 100)}%` : String(value);
          read.textContent = cloudAuto ? `Авто · ${unit}` : hazeAuto ? 'Авто' : unit;
        }
      }
    }
    for (const pick of all('[data-stop]')) {
      const period = $('#color-period').value;
      const key = period + pick.dataset.stop;
      pick.disabled = !api.has(key);
      pick.value = color(v[key], palettes.natural[period][['Top','Mid','Low'].indexOf(pick.dataset.stop)]);
    }
    $('#orbit').disabled = !api.has('lightPosition') || v.lightPosition !== 'manual';
    $('#weather').disabled = !(api.has('cloudMode') || api.has('hazeMode')) || v.cloudMode !== 'manual' && v.hazeMode !== 'fixed';
    const missing = [['skyPalette', 'небосвод'], ['body','светила'], ['cloudCover','облака']].filter(([key]) => !api.has(key)).map(([,label]) => label);
    const status = $('#availability');
    status.hidden = !missing.length;
    status.textContent = missing.length ? `Недоступные слои: ${missing.join(', ')}. Добавьте или разблокируйте их в сцене.` : '';
    $('#gesture').textContent = api.has('lightPosition') ? 'Перетащите светило или переместите его клавишами со стрелками.' : 'Координаты станут доступны после добавления или разблокировки слоя светил.';
    animate();
  }

  function manualPosition(body, x, y) {
    const snap = value => Math.round(clamp(value, 0, 100) * 4) / 4;
    return { lightPosition: 'manual', [body + 'X']: snap(x), [body + 'Y']: snap(y) };
  }

  for (const [body, handle] of handles) {
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0 || handle.disabled) return;
      event.preventDefault();
      handle.focus();
      const [x, y] = placed(effective(), body);
      drag = { startX: event.clientX, startY: event.clientY, x, y, body, id: event.pointerId };
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const x = drag.x + (event.clientX - drag.startX) / viewport.clientWidth * 100;
      const y = drag.y + (event.clientY - drag.startY) / viewport.clientHeight * 100;
      drag.patch = manualPosition(body, x, y);
      animate();
    });
    handle.addEventListener('pointerup', event => {
      if (drag?.id !== event.pointerId) return;
      const changes = drag.patch;
      drag = null;
      if (changes) patch(changes);
      animate();
    });
    handle.addEventListener('pointercancel', () => { drag = null; animate(); });
    handle.addEventListener('keydown', event => {
      const shift = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }[event.key];
      if (!shift || handle.disabled) return;
      event.preventDefault();
      const [x,y] = placed(effective(), body), step = event.shiftKey ? 5 : 1;
      patch(manualPosition(body, x + shift[0] * step, y + shift[1] * step));
    });
  }

  for (const button of all('[data-palette]')) button.addEventListener('click', () => patch({ skyPalette: button.dataset.palette }));
  for (const button of all('[data-light]')) button.addEventListener('click', () => patch({ body: button.dataset.light }));
  for (const button of all('[data-phase]')) button.addEventListener('click', () => {
    const value = button.dataset.phase;
    patch(value === 'calendar' ? { moonPhase: 'calendar' } : { moonPhase: 'manual', moonPhaseValue: Number(value) });
  });
  const manual = { cloudMode: 'manual', hazeMode: 'fixed', moonPhase: 'manual' };
  for (const input of all('[data-setting]')) input.addEventListener('input', () => {
    const companion = input.dataset.companion;
    const next = { [input.dataset.setting]: input.type === 'checkbox' ? input.checked : input.valueAsNumber };
    if (companion) next[companion] = manual[companion];
    patch(next);
  });
  $('#orbit').addEventListener('click', () => patch({ lightPosition: 'orbit' }));
  $('#weather').addEventListener('click', () => patch({ cloudMode: 'weather', hazeMode: 'weather' }));
  $('#color-period').addEventListener('change', syncControls);
  periodSelect.addEventListener('change', syncControls);
  for (const pick of all('[data-stop]')) pick.addEventListener('input', () => patch({ [$('#color-period').value + pick.dataset.stop]: pick.value }));

  api.onChange((values, env) => {
    state = values;
    environment = env;
    for (const [key, change] of submitted) {
      if (values[key] === change.value || !api.has(key) || performance.now() - change.at > 1200) {
        submitted.delete(key); delete optimistic[key];
      }
    }
    syncControls();
  });
  new ResizeObserver(animate).observe(viewport);
})();

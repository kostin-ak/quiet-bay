'use strict';
const Bay = (() => {
  const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
  const defaults = {
    latitude: 54.99,
    longitude: 73.37,
    forecast: 'auto',
    season: 0,
    hour: -1,
    festival: 'auto',
    quality: 1,
    fps: 24,
    ...WidgetDefaults,
    lightning: true,
    wildlife: true,
    aurora: true,
    costume: 'auto',
    hallowdecor: true,
    haunting: true,
    pumpkincount: 20,
    auroramode: 'sim',
    auroranights: 3,
    snow: -1,
    interactive: true,
    happenings: true,
    frequency: 100,
    lake: 'auto',
    view: 'auto',
    breeze: -1,
  };
  const all =
    (...conditions) =>
    (s) =>
      conditions.every((fn) => fn(s));
  const any =
    (...conditions) =>
    (s) =>
      conditions.some((fn) => fn(s));
  const is =
    (key, ...values) =>
    (s) =>
      values.includes(s[key]);
  const rules = [];
  function register(name, when, apply) {
    rules.push({ name, when, apply });
  }
  register(
    'garlands',
    (s) => {
      const mode = (typeof Display !== 'undefined' && Display.prefs.ornaments?.mode) || 'auto';
      return mode === 'always' || (mode !== 'off' && s.holiday === 'winter');
    },
    (s) => (s.tree = true),
  );
  register('eggs', is('holiday', 'easter'), (s) => (s.eggs = true));
  register(
    'salute',
    all(
      (s) => s.night > 0.55,
      any(is('holiday', 'fireworks'), (s) => ['newyear', 'christmas'].includes(s.feast)),
    ),
    (s) => (s.fireworks = true),
  );
  // One evening per calendar block. All screens reproduce the same schedule after restart.
  function auroraStrength(now, opts) {
    if (opts.previewAurora) return 1;
    const count = clamp(Math.round(opts.auroranights ?? 3), 0, 8);
    if (!count) return 0;
    const evening = new Date(now);
    let minutes = evening.getHours() * 60 + evening.getMinutes();
    if (minutes < 120) {
      minutes += 1440;
      evening.setDate(evening.getDate() - 1);
    }
    if (minutes < 1260) return 0;
    const year = evening.getFullYear(),
      month = evening.getMonth();
    const days = new Date(year, month + 1, 0).getDate();
    const day = evening.getDate() - 1;
    const block = Math.floor((day * count) / days);
    const first = Math.ceil((block * days) / count);
    const end = Math.ceil(((block + 1) * days) / count);
    let seed = (year * 12 + month) * 8 + block + 1;
    function roll() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    roll();
    if (day !== first + 1 + Math.floor(roll() * (end - first - 2))) return 0;
    const elapsed = minutes - (1260 + Math.floor(roll() * 180));
    const duration = 65 + Math.floor(roll() * 46);
    const fade = clamp(Math.min(elapsed, duration - elapsed) / 15);
    return fade * fade * (3 - 2 * fade);
  }
  register(
    'aurora',
    all(
      (s) => s.aurora && s.night > 0.75 && s.cloud < 0.55 && s.auroraStrength > 0,
      is('kind', 'clear', 'clouds'),
      any(is('auroramode', 'real'), is('month', 1, 2, 3, 10, 11, 12)),
    ),
    (s) => (s.lights = true),
  );
  register(
    'birds',
    all((s) => s.wildlife && s.night < 0.4 && s.wind < 11 && s.gust < 17, is('kind', 'clear', 'clouds')),
    (s) => (s.birds = true),
  );
  register(
    'fireflies',
    all(
      (s) => s.wildlife && s.wind < 5 && s.night > 0.3,
      is('month', 6, 7, 8),
      is('kind', 'clear', 'clouds'),
    ),
    (s) => (s.flies = true),
  );
  register(
    'leaves',
    all(is('month', 4, 5, 9, 10), is('kind', 'clear', 'clouds', 'fog')),
    (s) => (s.leaves = true),
  );
  // A bounded estimate of accumulated freezing and thawing, in degree-hours.
  const iceMemory = new Map();
  const iceStorage = 'quiet-bay-thermal-v1';
  let iceLoaded = false;
  function loadIce() {
    if (iceLoaded) return;
    iceLoaded = true;
    try {
      const data = JSON.parse(localStorage.getItem(iceStorage) || '{}');
      for (const [key, r] of Object.entries(data).slice(-8))
        if (
          /^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/.test(key) &&
          r &&
          Number.isFinite(r.index) &&
          r.index >= 0 &&
          r.index <= 1 &&
          Number.isFinite(r.time) &&
          typeof r.frozen === 'boolean'
        )
          iceMemory.set(key, r);
    } catch {}
  }
  function thermalIce(opts, live, now, climate) {
    // Simulated dates, weather and manual lake settings never modify observations.
    if (
      (typeof Display !== 'undefined' && Display.preview) ||
      opts.forecast !== 'auto' ||
      opts.season ||
      opts.hour >= 0 ||
      opts.lake !== 'auto' ||
      !Number.isFinite(live?.temp)
    )
      return climate <= -3;
    loadIce();
    const key = Number(opts.latitude).toFixed(4) + ',' + Number(opts.longitude).toFixed(4);
    const time = +new Date(now);
    let r = iceMemory.get(key);
    if (live.stale) return r && time >= r.time && time - r.time < 48 * 3600000 ? r.frozen : live.temp <= -3;
    if (!r || time < r.time || time - r.time > 48 * 3600000) {
      r = { index: live.temp <= -3 ? 0.8 : live.temp >= 2 ? 0.1 : 0.4, frozen: live.temp <= -3, time };
    } else {
      const hours = (time - r.time) / 3600000;
      if (hours < 0.25) return r.frozen;
      const elapsed = Math.min(hours, 6);
      const index = clamp(
        r.index + elapsed * (Math.max(0, -live.temp - 0.5) / 90 - Math.max(0, live.temp - 0.5) / 55),
      );
      r = { index, frozen: r.frozen ? index > 0.25 : index >= 0.65, time };
    }
    iceMemory.delete(key);
    iceMemory.set(key, r);
    while (iceMemory.size > 8) iceMemory.delete(iceMemory.keys().next().value);
    try {
      localStorage.setItem(iceStorage, JSON.stringify(Object.fromEntries(iceMemory)));
    } catch {}
    return r.frozen;
  }
  register(
    'ice',
    (s) => s.lake === 'ice' || (s.lake === 'auto' && s.thermalFrozen),
    (s) => (s.frozen = true),
  );
  register(
    'hearth',
    (s) => s.climate < 12 || (s.climate < 18 && (s.night > 0.2 || s.kind === 'rain')),
    (s) => {
      const hour = s.date.getHours();
      const tending = (hour >= 6 && hour < 10) || (hour >= 17 && hour < 23);
      s.smoke = clamp((17 - s.climate) / 28, 0.22, 1) * (tending ? 1 : hour < 6 ? 0.46 : 0.78);
    },
  );
  const cover = [0.93, 0.98, 0.67, 0.14, 0, 0, 0, 0, 0, 0.06, 0.47, 0.86];
  function resolve(now, opts, report, pack, magnetic = null) {
    const date = new Date(now);
    if (+opts.season) {
      date.setDate(1);
      date.setMonth(opts.season - 1);
      date.setDate(15);
    }
    if (opts.hour >= 0) {
      const seconds = Math.round(opts.hour * 3600);
      date.setHours(Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60, 0);
    }
    const month = date.getMonth() + 1;
    const solar = Almanac.sun(date, opts.latitude, opts.longitude);
    const live = opts.forecast === 'auto' ? report : null;
    const kind = opts.forecast === 'auto' ? live?.kind || 'clear' : opts.forecast;
    const cloud =
      live?.cloud ?? { clear: 0, clouds: 0.68, rain: 0.89, storm: 1, fog: 0.76, snow: 0.82 }[kind];
    const feast =
      opts.festival === 'auto'
        ? Almanac.feast(date)
        : ['newyear', 'christmas'].includes(opts.festival)
          ? opts.festival
          : null;
    const holiday =
      opts.festival === 'auto'
        ? Almanac.holiday(date)
        : ['newyear', 'christmas'].includes(opts.festival)
          ? 'winter'
          : opts.festival;
    const night = clamp((2 - solar.altitude) / 12);
    const dusk = clamp(1 - Math.abs(solar.altitude - 1) / 13);
    const base = live?.depth != null && !+opts.season ? clamp(live.depth / 12) : cover[month - 1];
    const wind =
      opts.breeze >= 0 ? opts.breeze : (live?.wind ?? { storm: 11, rain: 6, snow: 4, fog: 0.6 }[kind] ?? 3);
    const gust = opts.breeze >= 0 ? wind * 1.45 : (live?.gust ?? wind * 1.55);
    const direction = live?.direction ?? 255;
    const climate =
      (!opts.season ? live?.temp : null) ?? [-14, -12, -4, 6, 14, 20, 23, 19, 11, 4, -6, -12][month - 1];
    const hour = date.getHours() + date.getMinutes() / 60;
    const storm = kind === 'storm' ? clamp(0.62 + (live?.intensity ?? 0.74) * 0.5) : 0;
    const overcast = cloud * (kind === 'rain' || kind === 'snow' ? 4 : 2);
    const lit = Math.max(storm, clamp((3 + overcast - solar.altitude) / 8));
    const awake = clamp(Math.min((hour - 5.5) * 1.5, (23.65 - hour) * 2));
    // Rooms switch in sequence. A dim hall remains lit during the night.
    const rooms = [0.05, 0.19, 0.34, 0.45, 0.61].map(
      (threshold, i) => clamp((lit - threshold) * 3.2) * (i === 0 ? 0.26 + 0.74 * awake : awake),
    );
    const s = {
      ...opts,
      magnetic,
      auroraStrength:
        opts.auroramode === 'real' && !opts.previewAurora
          ? clamp(magnetic?.strength ?? 0)
          : auroraStrength(now, opts),
      date,
      month,
      night,
      dusk,
      kind,
      cloud,
      holiday,
      feast,
      solar,
      moon: Almanac.moon(date),
      temp: live?.temp,
      stale: live?.stale,
      wind,
      gust,
      direction,
      climate,
      // Meteorological azimuth is the direction FROM which air arrives.
      crosswind: -Math.sin((direction * Math.PI) / 180) * wind,
      lit,
      rooms,
      awake,
      smoke: 0,
      frozen: false,
      thermalFrozen: thermalIce(opts, live, now, climate),
      intensity: live?.intensity ?? 0.74,
      ground: opts.snow >= 0 ? opts.snow / 100 : clamp(base + (1 - base) * pack),
      pack,
      active: [],
    };
    for (const rule of rules)
      if (rule.when(s)) {
        rule.apply(s);
        s.active.push(rule.name);
      }
    s.iceCover = clamp(s.ground * 0.64 + pack * 0.86);
    s.iceMirror = (1 - s.iceCover) ** 1.35;
    return s;
  }
  function accumulate(pack, s, elapsed) {
    const rate =
      s.kind === 'snow'
        ? (0.35 + s.intensity) / 380
        : -(s.temp == null ? 0.00045 : clamp((s.temp + 1) / 24000, 0, 0.002));
    return clamp(pack + rate * elapsed);
  }
  return { resolve, accumulate, clamp, defaults, register, all, any, is };
})();

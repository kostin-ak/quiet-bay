'use strict';
// Persist accumulated growth instead of restarting a timer when watered.
window.Soil = (() => {
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const period = () => Math.max(5, Display.prefs.cropMinutes ?? 90) * 60000;
  const defaults = () => ({
    sownAt: 0,
    wateredAt: 0,
    harvestedAt: 0,
    fedAt: 0,
    progress: 0,
    moisture: 0,
    weeds: 0,
    updated: Date.now(),
  });
  let data = defaults();
  function restore(record) {
    data = defaults();
    if (!record) return;
    for (const k of Object.keys(data)) if (Number.isFinite(record[k])) data[k] = Math.max(0, record[k]);
    if (record.progress == null && data.wateredAt) {
      data.progress = clamp((Date.now() - data.wateredAt) / period());
      data.moisture = 0.75;
    }
    for (const k of ['progress', 'moisture', 'weeds']) data[k] = clamp(data[k]);
  }
  const active = (s) =>
    s.month >= 4 && s.month <= 10 && s.climate >= 5 && s.ground < 0.18 && s.kind !== 'snow';
  function tick(s, now = Date.now()) {
    if (now < data.updated) {
      data.updated = now;
      return;
    }
    if (now - data.updated < 10000) return;
    const elapsed = Math.min(86400000, now - data.updated);
    data.updated = now;
    if (!active(s)) {
      if ((s.month === 12 || s.month <= 2) && data.sownAt) {
        restore();
        Journal.dirty();
      }
      return;
    }
    const rain = ['rain', 'storm'].includes(s.kind) && !s.stale;
    if (!data.sownAt && !rain && !data.moisture) return;
    const hours = elapsed / 3600000;
    const heat = clamp((s.climate - 4) / 15) * clamp((43 - s.climate) / 14);
    const drying = (0.45 + 0.03 * s.climate + 0.025 * s.wind) * (1 - 0.55 * s.night);
    const old = data.moisture;
    data.moisture = clamp(
      old +
        (rain ? hours * (6 + 12 * s.intensity) : (-hours * drying * 60) / (Display.prefs.soilMinutes ?? 120)),
    );
    if (rain && data.sownAt) data.wateredAt = now;
    if (data.sownAt) {
      const speed = heat * (1 - 0.65 * s.night) * (data.fedAt ? 1.22 : 1) * (1 - 0.56 * data.weeds);
      const hydration = rain ? 1 : Math.min(1, (old + data.moisture) / 0.86);
      const growth = Math.min(
        elapsed / period(),
        rain ? 1 : (old * (Display.prefs.soilMinutes ?? 120) * 60000) / (drying * period()),
      );
      data.progress = clamp(data.progress + growth * hydration * speed);
      data.weeds = clamp(
        data.weeds +
          ((elapsed / period()) *
            (rain ? 1.6 : 0.92) *
            heat *
            (0.25 + 0.75 * data.moisture) *
            (Display.prefs.weedRate ?? 100)) /
            100,
      );
    }
    Journal.dirty();
  }
  function stage(s) {
    if (!active(s)) return 'sleep';
    if (s.night > 0.66 || s.kind === 'rain' || s.kind === 'storm') return 'sleep';
    if (!data.sownAt) return data.harvestedAt && Date.now() - data.harvestedAt < 360000 ? 'sleep' : 'sow';
    if (data.progress >= 1) return 'harvest';
    if (data.moisture < 0.26) return 'water';
    if (data.weeds >= 0.43) return 'weed';
    if (!data.fedAt && data.progress >= 0.16 && Display.prefs.fertilizer !== false) return 'fertilize';
    return 'growing';
  }
  function preview(action) {
    if (!Display.preview || !['sow', 'water', 'weed', 'fertilize', 'harvest'].includes(action)) return;
    const now = Date.now();
    restore({
      sownAt: action === 'sow' ? 0 : now,
      wateredAt: ['sow', 'water'].includes(action) ? 0 : now,
      moisture: ['sow', 'water'].includes(action) ? 0.1 : 0.8,
      progress: { sow: 0, water: 0.12, weed: 0.6, fertilize: 0.3, harvest: 1 }[action],
      weeds: action === 'weed' ? 0.95 : 0,
    });
  }
  function apply(action, s, now) {
    if (!Display.preview && stage(s) !== action) return;
    if (action === 'sow') {
      const moisture = data.moisture;
      restore({ sownAt: now, moisture });
    } else if (action === 'water') {
      data.wateredAt = now;
      data.moisture = 1;
    } else if (action === 'fertilize') data.fedAt = now;
    else if (action === 'weed') data.weeds = 0;
    else if (action === 'harvest') restore({ harvestedAt: now, moisture: data.moisture * 0.6 });
    data.updated = now;
    Journal.dirty();
  }
  return {
    stage,
    tick,
    restore,
    apply,
    preview,
    snapshot: () => ({ ...data }),
    get current() {
      return data;
    },
  };
})();

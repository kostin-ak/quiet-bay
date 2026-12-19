'use strict';
// Store world history in Chromium's persistent profile, not in the installation.
// One mark per small patch of ground keeps repeated journeys bounded.
const Journal = (() => {
  const marks = new Map(),
    stamp = document.createElement('canvas');
  stamp.width = 1920;
  stamp.height = 340;
  const ink = stamp.getContext('2d');
  let current = null,
    savedAt = 0,
    changed = false,
    snow = 0,
    lastErase = 0,
    repaint = true,
    lastPaint = 0,
    color = '';
  let snapshot = () => ({});
  function key(s) {
    return Display.preview ||
      s.forecast !== 'auto' ||
      s.season ||
      s.hour >= 0 ||
      s.snow >= 0 ||
      s.festival !== 'auto'
      ? 'sandbox'
      : 'quiet-bay-world-v1:' + Display.id + ':' + s.latitude + ',' + s.longitude;
  }
  function flush() {
    if (!current || current === 'sandbox' || !changed) return;
    try {
      localStorage.setItem(
        current,
        JSON.stringify({
          ...snapshot(),
          ...Trails.snapshot(),
          marks: [...marks.values()],
          snow,
          lastErase,
          saved: Date.now(),
        }),
      );
      changed = false;
    } catch (err) {
      console.warn('World save failed', err);
    }
  }
  function open(s, makeSnapshot) {
    const next = key(s);
    if (next === current) return null;
    flush();
    current = next;
    snapshot = makeSnapshot;
    marks.clear();
    Trails.restore();
    snow = lastErase = 0;
    repaint = true;
    changed = false;
    if (current === 'sandbox') return {};
    let record;
    try {
      record = JSON.parse(localStorage.getItem(current));
    } catch {}
    if (!record || !Array.isArray(record.marks)) return {};
    Trails.restore(record);
    lastErase = Number(record.lastErase) || 0;
    snow = Number(record.snow) || 0;
    for (const m of record.marks) {
      if (Array.isArray(m) && m.length >= 5 && m.length <= 7 && m.every(Number.isFinite))
        marks.set(cell(m[0], m[1]), m);
    }
    return record;
  }
  function cell(x, y) {
    return Math.floor(y / 4) * 400 + Math.floor(x / 5);
  }
  function track(x, y, angle, size, boot = false) {
    if (x < 0 || x > 1920 || y < 742 || y > 1080) return;
    const previous = marks.get(cell(x, y));
    const visits = previous ? Math.min(16, 1 + (previous[6] || 1) * Math.max(0, 1 - snow + previous[4])) : 1;
    marks.set(cell(x, y), [
      Math.round(x),
      Math.round(y),
      Math.round(angle * 100) / 100,
      Math.round(size * 10) / 10,
      snow,
      boot ? 1 : 0,
      Math.round(visits * 10) / 10,
    ]);
    changed = repaint = true;
  }
  function erase(s, token) {
    if (!Number.isFinite(token) || token <= lastErase || Display.preview) return;
    marks.clear();
    Trails.restore();
    snow = 0;
    lastErase = token;
    repaint = changed = true;
    if (current === 'sandbox') {
      const live = 'quiet-bay-world-v1:' + Display.id + ':' + s.latitude + ',' + s.longitude;
      try {
        const old = JSON.parse(localStorage.getItem(live));
        if (old && token > (old.lastErase || 0))
          localStorage.setItem(
            live,
            JSON.stringify({
              ...old,
              marks: [],
              grass: [],
              grooves: [],
              edges: [],
              lastErase: token,
              snow: 0,
            }),
          );
      } catch {}
    }
    flush();
  }
  function tick(s, dt, t) {
    erase(s, Display.prefs.clearTracks);
    if (Trails.weather(s, snow)) {
      changed = repaint = true;
      if (!s.frozen) color = '';
    }
    if ((marks.size || Trails.blades || Trails.grooves) && s.kind === 'snow' && !s.stale) {
      snow += (dt * (s.intensity + 0.27)) / 47;
      changed = true;
      if (t - lastPaint > 0.8) repaint = true;
    }
    if (t - savedAt > 4) {
      savedAt = t;
      flush();
    }
  }
  let left, top, right, bottom;
  function paint(c, s, t) {
    const winter = s.ground >= 0.08;
    const wet = winter ? 0 : Math.round(Trails.wetness() * 40) / 40;
    if (!(winter ? marks.size || Trails.grooves : Trails.green) && !Trails.blades && !wet) return;
    const next = [
      s.palette[6],
      wet,
      winter,
      Display.prefs.passes,
      Display.prefs.regrow,
      Display.prefs.grooveStrength,
      Display.prefs.skateSeconds,
      Display.prefs.skateLength,
    ].join('/');
    if (color !== next || Trails.fading || (!winter && Trails.aged) || (repaint && t - lastPaint > 0.18)) {
      lastPaint = t;
      repaint = false;
      color = next;
      ink.clearRect(0, 0, 1920, 340);
      ink.fillStyle = s.palette[6];
      left = 1920;
      top = 1080;
      right = bottom = 0;
      const bounds = (x, y, u, v) => {
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, u);
        bottom = Math.max(bottom, v);
      };
      if (wet) Trails.mud(ink, s, wet, bounds);
      if (winter ? marks.size : Trails.green)
        Trails.rebuild(
          ink,
          marks,
          snow,
          winter,
          winter
            ? s.palette[6]
            : Art.mix(Art.mix('#c69969', '#503426', wet), s.palette[6], 0.33 + 0.38 * s.night),
          bounds,
        );
      if (winter && Trails.grooves) Trails.groovesInk(ink, snow, bounds);
      if (Trails.blades) Trails.ice(ink, snow, bounds);
      if (winter)
        for (const [k, m] of marks) {
          let a = 1 - (snow - m[4]);
          if (a <= 0) {
            marks.delete(k);
            changed = true;
            continue;
          }
          a *= 1 - 0.97 * Trails.density(m[0], m[1]);
          if (a < 0.045) continue;
          const r = Math.ceil(m[3]) + 2;
          left = Math.min(left, m[0] - r);
          right = Math.max(right, m[0] + r);
          top = Math.min(top, m[1] - r);
          bottom = Math.max(bottom, m[1] + r);
          if (m[5] === 1) {
            const dx = Math.cos(m[2]),
              dy = Math.sin(m[2]);
            ink.globalAlpha = 0.64 * a;
            ink.beginPath();
            ink.ellipse(m[0] + dx * 1.45, m[1] - 740 + dy * 1.45, 2.45, 1.86, m[2], 0, 6.29);
            ink.fill();
            ink.beginPath();
            ink.ellipse(m[0] - dx * 2.75, m[1] - 740 - dy * 2.75, 1.15, 1.48, m[2], 0, 6.29);
            ink.fill();
            continue;
          }
          ink.globalAlpha = 0.58 * a;
          ink.beginPath();
          ink.ellipse(m[0], m[1] - 740, m[3], m[3] * 0.54, m[2], 0, 6.29);
          ink.fill();
        }
    }
    c.globalAlpha =
      ((winter && !Trails.blades ? Math.min(1, s.ground * 2) : 1) * (Display.prefs.traceStrength ?? 100)) /
      100;
    if (right > left)
      c.drawImage(stamp, left, top - 740, right - left, bottom - top, left, top, right - left, bottom - top);
  }
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush();
  });
  return {
    open,
    resetPreview() {
      if (Display.preview) {
        marks.clear();
        Trails.restore();
        snow = 0;
        repaint = true;
        color = '';
      }
    },
    grass(x, y) {
      Trails.grassStep(x, y);
      changed = repaint = true;
    },
    runner(pose, leg, x, y) {
      if (Trails.runner(pose, leg, x, y, snow)) changed = repaint = true;
    },
    blade(pose, leg, x, y) {
      if (Trails.blade(pose, leg, x, y, snow)) changed = repaint = true;
    },
    track,
    tick,
    paint,
    flush,
    dirty() {
      changed = true;
    },
    get count() {
      return marks.size;
    },
  };
})();

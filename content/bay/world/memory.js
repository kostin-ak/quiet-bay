'use strict';
// Store world history in Chromium's persistent profile, not in the installation.
const Journal = (() => {
  const marks = new Map(), recent = new Map(), recentCells = new Map(), stamp = document.createElement('canvas');
  stamp.width = 1920;
  stamp.height = 340;
  const ink = stamp.getContext('2d');
  const markLimit = 4800;
  let current = null, savedAt = 0, changed = false, snow = 0, wash = 0, lastErase = 0;
  let repaint = true, lastPaint = -Infinity, color = '', areaTop = 740, stage, clock = 0, frameDt = 0, emissionScope;
  let left = 1920, top = 1080, right = 0, bottom = 0;
  let snapshot = () => ({});

  function projectSuffix(s) {
    const id = s?.project?.id ?? Display.prefs.project?.id ?? Display.prefs.template;
    return typeof id === 'string' && id !== 'bay' && /^[a-z][a-z0-9_-]{0,63}$/.test(id) ? `:project:${id}` : '';
  }

  function persistentKey(s) {
    return `quiet-bay-world-v1:${Display.id}:${s.latitude},${s.longitude}${projectSuffix(s)}`;
  }

  function sandbox(key) {
    return key === 'sandbox' || key.startsWith('sandbox:project:');
  }

  function key(s) {
    return Display.preview || s.forecast !== 'auto' || s.season || s.hour >= 0 || s.snow >= 0 || s.festival !== 'auto'
      ? 'sandbox' + projectSuffix(s)
      : persistentKey(s);
  }

  function flush() {
    if (!current || sandbox(current) || !changed) return;
    try {
      localStorage.setItem(current, JSON.stringify({
        ...snapshot(), ...Trails.snapshot(), marks: [...marks.values()], snow, wash, lastErase, saved: Date.now(),
      }));
      changed = false;
    } catch (error) {
      console.warn('World save failed', error);
    }
  }

  function clear() {
    marks.clear();
    recent.clear();
    recentCells.clear();
    Trails.restore();
    snow = wash = 0;
    repaint = true;
    color = '';
  }

  function open(s, makeSnapshot) {
    const next = key(s);
    if (next === current) return null;
    flush();
    current = next;
    snapshot = makeSnapshot;
    clear();
    lastErase = savedAt = 0;
    changed = false;
    stage = s;
    emissionScope = undefined;
    if (sandbox(current)) return {};
    let record;
    try { record = JSON.parse(localStorage.getItem(current)); } catch {}
    if (!record || !Array.isArray(record.marks)) return {};
    Trails.restore(record);
    lastErase = Number(record.lastErase) || 0;
    snow = Number(record.snow) || 0;
    wash = Number(record.wash) || 0;
    for (const mark of record.marks.slice(-markLimit)) {
      if (!Array.isArray(mark) || mark.length < 5 || mark.length > 8 || !mark.slice(0, 5).every(Number.isFinite) ||
          (mark[5] !== undefined && !Number.isFinite(mark[5]) && !Imprints.allowed(mark[5])) ||
          mark.slice(6).some((value) => !Number.isFinite(value)) ||
          mark[0] < 0 || mark[0] >= 1920 || mark[1] < 0 || mark[1] >= 1080 || mark[3] <= 0) continue;
      marks.set(cell(mark[0], mark[1]), mark);
    }
    return record;
  }

  function configure(values, manifest, enabled = true) {
    if (Imprints.configure(values, manifest, enabled)) {
      repaint = true;
      emissionScope = undefined;
    }
    const y = Imprints.current().areaTop;
    if (y !== areaTop) {
      areaTop = y;
      stamp.height = 1080 - areaTop;
      color = '';
    }
  }

  function cell(x, y) {
    return Math.floor(y / 4) * 400 + Math.floor(x / 5);
  }

  function kindOf(mark) {
    return typeof mark[5] === 'string' ? mark[5] : mark[5] === 1 ? 'boot' : 'paw';
  }

  function styleScope() {
    return emissionScope ??= Imprints.context(stage, clock, frameDt);
  }

  function nearPrevious(kind, x, y, step, source) {
    if (typeof source === 'string' && source.length && source.length <= 96) {
      const id = `${kind}:${source}`;
      const previous = recent.get(id);
      if (previous && clock - previous[2] < 3 && Math.hypot(previous[0] - x, previous[1] - y) < step) return true;
      recent.delete(id);
      recent.set(id, [x, y, clock]);
      if (recent.size > 128) recent.delete(recent.keys().next().value);
      return false;
    }
    const margin = Math.min(step, 48);
    for (let j = Math.floor((y - margin) / 4); j <= Math.floor((y + margin) / 4); j++) {
      for (let i = Math.floor((x - margin) / 5); i <= Math.floor((x + margin) / 5); i++) {
        const old = recentCells.get(j * 400 + i);
        if (old && old[2] === kind && clock - old[3] < 3 && Math.hypot(old[0] - x, old[1] - y) < step) return true;
      }
    }
    const key = cell(x, y);
    recentCells.delete(key);
    recentCells.set(key, [x, y, kind, clock]);
    if (recentCells.size > 256) recentCells.delete(recentCells.keys().next().value);
    return false;
  }

  function grass(x, y) {
    if (!Imprints.enabled || !Trails.grassStep(x, y)) return false;
    changed = repaint = true;
    return true;
  }

  function emit(kind, x, y, angle = 0, size = 1, pose) {
    if (!Imprints.enabled || !Trails.inside(x, y) || !Number.isFinite(angle) || !Number.isFinite(size) || size <= 0) return false;
    if (kind === 'grass') return grass(x, y);
    const definition = Imprints.preset(kind);
    if (!definition) return false;
    const env = styleScope();
    const scope = Imprints.current();
    Imprints.pointEnv(env, x, y, angle, size);
    const step = definition.step(env);
    const spacing = step < 0 ? (definition.mode === 'stamp' ? scope.footStep : 0) : step;
    if (definition.mode === 'segment') {
      const hasStart = Number.isFinite(pose?.fromX) && Number.isFinite(pose?.fromY);
      const startX = hasStart ? pose.fromX : x;
      const startY = hasStart ? pose.fromY : y;
      const distance = Math.min(size, 768);
      const endX = hasStart ? x : x + Math.cos(angle) * distance;
      const endY = hasStart ? y : y + Math.sin(angle) * distance;
      if (spacing && Math.hypot(endX - startX, endY - startY) < spacing) return false;
      if (!Trails.segment(kind, startX, startY, endX, endY, snow, wash)) return false;
    } else {
      if (spacing && nearPrevious(kind, x, y, spacing, pose?.source)) return false;
      const px = Math.min(1919, Math.round(x)), py = Math.min(1079, Math.round(y));
      const key = cell(px, py);
      const previous = marks.get(key);
      let visits = 1;
      if (previous && kindOf(previous) === kind) {
        visits += (previous[6] || 1) * Trails.weatherAlpha(definition, env, snow, wash, previous[4], previous[7]);
        marks.delete(key);
      }
      if (marks.size >= markLimit) marks.delete(marks.keys().next().value);
      marks.set(key, [px, py, Math.round((angle % (Math.PI * 2)) * 100) / 100, Math.max(.1, Math.min(128, Math.round(size * 10) / 10)),
        snow, kind === 'boot' ? 1 : kind === 'paw' ? 0 : kind, Math.round(Math.min(16, visits) * 10) / 10, wash]);
    }
    changed = repaint = true;
    return true;
  }

  function track(x, y, angle, size, boot = false, source) {
    return emit(boot ? 'boot' : 'paw', x, y, angle, size, { source });
  }

  function foot(x, y, angle, size, boot, ground, source) {
    if (!Imprints.enabled) return false;
    if (ground >= .08) return track(x, y, angle, size, boot, source);
    const grassMark = grass(x, y);
    const def = Imprints.preset(boot ? 'boot' : 'paw');
    if (!def || !Imprints.onSurface(def, { ground, frozen: stage?.frozen }, Trails.wetness())) return grassMark;
    return track(x, y, angle, size, boot, source) || grassMark;
  }

  function contact(pose, leg, x, y, blade) {
    if (!Imprints.enabled) return false;
    if (!Trails.contact(pose, leg, x, y, snow, wash, blade, styleScope())) return false;
    changed = repaint = true;
    return true;
  }

  function erase(s, token) {
    if (!Number.isFinite(token) || token <= lastErase || Display.preview) return;
    clear();
    lastErase = token;
    changed = true;
    if (current && sandbox(current)) {
      const live = persistentKey(s);
      try {
        const old = JSON.parse(localStorage.getItem(live));
        if (old && token > (old.lastErase || 0)) {
          localStorage.setItem(live, JSON.stringify({ ...old, marks: [], grass: [], grooves: [], edges: [], snow: 0, wash: 0, lastErase: token }));
        }
      } catch {}
    }
    flush();
  }

  function tick(s, dt, t) {
    stage = s;
    frameDt = dt;
    clock = t;
    emissionScope = undefined;
    erase(s, Display.prefs.clearTracks);
    if (Imprints.enabled) {
      if ((marks.size || Trails.blades || Trails.grooves) && !s.stale) {
        const intensity = Number.isFinite(s.intensity) ? s.intensity : .74;
        if (s.kind === 'snow') {
          snow += (dt * (intensity + .27)) / 47;
          changed = true;
          if (t - lastPaint > .8) repaint = true;
        } else if (s.kind === 'rain' || s.kind === 'storm') {
          wash += (dt * (intensity + .27)) / 87;
          changed = true;
          if (t - lastPaint > .8) repaint = true;
        }
      }
      if (Trails.weather(s, snow, wash)) changed = repaint = true;
    }
    if (t - savedAt > 4) {
      savedAt = t;
      flush();
    }
  }

  function bounds(x, y, u, v) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, u);
    bottom = Math.max(bottom, v);
  }

  function freshness(mark, env, def = Imprints.preset(kindOf(mark))) {
    if (!def || def.mode !== 'stamp') return 0;
    if (def.fixedWeather === undefined) Imprints.pointEnv(env, mark[0], mark[1], mark[2], mark[3], 1, mark[6] || 1);
    return Trails.weatherAlpha(def, env, snow, wash, mark[4], mark[7]);
  }

  function rebuild(s, t, winter, wet) {
    lastPaint = t;
    repaint = false;
    const env = Imprints.context(s, t, frameDt);
    ink.clearRect(0, 0, 1920, 1080 - areaTop);
    left = 1920;
    top = 1080;
    right = bottom = 0;
    ink.save();
    try {
      if (wet) Trails.mud(ink, s, env, wet, bounds);
      if (winter ? marks.size : Trails.green) {
        const tone = winter ? env.snowTone : env.customTrackColors ? env.pathColor :
          Art.mix(Art.mix('#c69969', '#503426', wet), env.snowTone, .33 + .38 * s.night);
        Trails.rebuild(ink, marks, winter, tone, bounds, (mark) => {
          const def = Imprints.preset(kindOf(mark));
          return def && (def.surface === 'snow' || def.surface === 'any') ? freshness(mark, env, def) : 0;
        });
      }
      if (Trails.grooves || Trails.blades) Trails.inkSegments(ink, s, env, snow, wash, wet, bounds);
      for (const [key, mark] of marks) {
        const def = Imprints.preset(kindOf(mark));
        if (!def || def.mode !== 'stamp') continue;
        const live = freshness(mark, env, def);
        if (live <= 0) {
          marks.delete(key);
          changed = true;
          continue;
        }
        if (!Imprints.onSurface(def, s, wet) || mark[1] < areaTop) continue;
        const alpha = winter ? live * (1 - .97 * Trails.density(mark[0], mark[1])) : live;
        if (alpha >= .045) Imprints.drawStamp(ink, def, mark[0], mark[1], mark[2], mark[3], alpha, mark[6] || 1, env, bounds);
      }
    } finally { ink.restore(); }
    left = Math.max(0, Math.floor(left));
    top = Math.max(areaTop, Math.floor(top));
    right = Math.min(1920, Math.ceil(right));
    bottom = Math.min(1080, Math.ceil(bottom));
  }

  function paint(c, s, t) {
    if (!Imprints.enabled) return;
    const winter = s.ground >= .08;
    const wet = winter ? 0 : Math.round(Trails.wetness() * 40) / 40;
    if (!marks.size && !Trails.green && !Trails.grooves && !Trails.blades && !wet) return;
    const style = Imprints.current();
    const next = `${s.palette?.[6]}/${wet}/${winter}/${!!s.frozen}`;
    if (next !== color || Trails.fading || (!winter && Trails.aged) ||
        ((repaint || Imprints.animated) && t - lastPaint > .18)) {
      color = next;
      rebuild(s, t, winter, wet);
    }
    if (right <= left || bottom <= top) return;
    const opacity = Math.min(1, (winter && !Trails.blades ? s.ground * 2 : 1) * style.traceDepth);
    if (!opacity) return;
    c.save();
    c.globalAlpha *= opacity;
    c.drawImage(stamp, left, top - areaTop, right - left, bottom - top, left, top, right - left, bottom - top);
    c.restore();
  }

  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  return {
    open, configure, emit, foot, track, grass, tick, paint, flush,
    resetPreview() { if (Display.preview) clear(); },
    runner(pose, leg, x, y) { return contact(pose, leg, x, y, false); },
    blade(pose, leg, x, y) { return contact(pose, leg, x, y, true); },
    dirty() { changed = true; },
    get count() { return marks.size; },
  };
})();

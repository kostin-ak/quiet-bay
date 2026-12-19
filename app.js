'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const land = $('land').getContext('2d', { alpha: false }),
    ctx = $('motion').getContext('2d');
  const base = { ...Bay.defaults },
    opts = { ...Bay.defaults },
    precip = Precip.create();
  let state,
    report,
    stop,
    pack = 0,
    previous = 0,
    lastDraw = 0,
    elapsed = 0,
    limit = 60,
    paused = false,
    raf = 0,
    dirty = true,
    stamp = '',
    lastTick = Date.now();
  let paper;
  function grain() {
    const a = document.createElement('canvas');
    a.width = a.height = 160;
    const g = a.getContext('2d'),
      d = g.createImageData(160, 160);
    for (let i = 0; i < d.data.length; i += 4) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    paper = land.createPattern(a, 'repeat');
  }
  let zoom = 1,
    shiftX = 0,
    shiftY = 0,
    mirror,
    pending = 0;
  function camera(level, x, y) {
    if (!Number.isFinite(level + x + y)) return;
    zoom = Bay.clamp(level, 1, 8);
    const edge = (zoom - 1) / 2;
    shiftX = Bay.clamp(x, -edge, edge);
    shiftY = Bay.clamp(y, -edge, edge);
    if (!pending)
      pending = requestAnimationFrame(() => {
        pending = 0;
        const needsUpdate = dirty;
        resize();
        // Camera changes must also work on a frozen Studio frame.
        if (!state || document.hidden) return;
        dirty = needsUpdate;
        landscape();
        motion(0, 0);
      });
  }
  function resize() {
    mirror = Display.mirrored;
    const left = (1920 * ((zoom - 1) / 2 - (mirror ? -shiftX : shiftX))) / zoom;
    const top = (1080 * ((zoom - 1) / 2 - shiftY)) / zoom;
    document.body.classList.toggle('inspecting', zoom > 1);
    const view =
      zoom === 1 ? null : { zoom, left, top, right: left + 1920 / zoom, bottom: top + 1080 / zoom };
    if (view && !land.bayView && state) {
      const thumb = document.createElement('canvas');
      thumb.width = 80;
      thumb.height = 45;
      thumb.getContext('2d').drawImage(land.canvas, 0, 0, 80, 45);
      land.canvas.overview = thumb;
    } else if (!view) land.canvas.overview = null;

    for (const layer of [land, ctx]) {
      const scale = Math.min(
        devicePixelRatio * (view ? 1.25 : 1),
        (view
          ? layer === land
            ? 3840
            : opts.quality === 0.5
              ? 1600
              : 2880
          : layer === land
            ? 3200
            : opts.quality === 0.5
              ? 960
              : opts.quality === 1
                ? 1600
                : 2400) / innerWidth,
      );
      const width = Math.max(1, Math.round(innerWidth * scale));
      const height = Math.max(1, Math.round(innerHeight * scale));
      if (layer.canvas.width !== width) layer.canvas.width = width;
      if (layer.canvas.height !== height) layer.canvas.height = height;
      if (view && layer === ctx) view.detail = Math.min(6, Math.max(2, Math.ceil((width * zoom) / 1920)));
      layer.bayView = view;
      const a = (width * zoom) / 1920,
        d = (height * zoom) / 1080;
      layer.setTransform(a, 0, 0, d, -left * a, -top * d);
    }
    dirty = true;
  }
  const snowKey = 'quiet-bay-snow-v2-' + Display.id + '-' + innerWidth + 'x' + innerHeight;
  function snowpack(save) {
    if (Display.preview || opts.forecast !== 'auto' || opts.season || opts.snow >= 0) return 0;
    const place = opts.latitude + ',' + opts.longitude;
    try {
      if (save) {
        localStorage.setItem(snowKey, JSON.stringify({ place, pack, time: Date.now() }));
      } else {
        const entry = JSON.parse(localStorage.getItem(snowKey));
        if (entry?.place === place && Number.isFinite(entry.pack) && Date.now() - entry.time < 21600000)
          return Bay.clamp(entry.pack);
      }
    } catch {}
    return 0;
  }
  function tick() {
    if (paused || document.hidden) return;
    const now = new Date();
    const real = opts.aurora && opts.auroramode === 'real';
    Geomagnetic.poll(real, () => {
      dirty = true;
      tick();
    });
    if (state && opts.snow < 0)
      pack = Bay.accumulate(pack, state, Bay.clamp((+now - lastTick) / 1000, 0, 60));
    lastTick = +now;
    const key = Math.floor(+now / 60000) + '/' + Math.floor(pack * 48);
    if (dirty || stamp !== key) {
      state = Bay.resolve(now, opts, report, pack, real ? Geomagnetic.current(opts, now) : null);
      if (Display.mirrored) state.crosswind *= -1;
      landscape();
      if (stamp !== key && (pack > 0 || stamp.split('/')[1] > 0)) snowpack(true);
      dirty = false;
      stamp = key;
      if (location.search) window.previewState = state;
    }
    Widgets.update(state, now, opts);
  }
  function landscape() {
    Art.draw(land, state);
    if (state.happenings) Horizon.structures(land, state);
    Props.scenery(land, state);
    land.save();
    land.globalCompositeOperation = 'overlay';
    land.globalAlpha = 0.047;
    paper.setTransform(new DOMMatrix().scale(1 / zoom));
    land.fillStyle = paper;
    land.fillRect(0, 0, 1920, 1080);
    land.restore();
  }
  function animate(c, s, t, dt) {
    if (s.houseDim && s.unlitHouse) {
      c.save();
      c.globalAlpha = s.houseDim;
      c.drawImage(s.unlitHouse, 1300, 615, 356, 246);
      c.restore();
    }
    if (s.holiday === 'pumpkins') {
      Halloween.flicker(c, s, t);
      if (s.hallowdecor) Halloween.visitors(c, t, dt);
      if (s.haunting) Haunted.animate(c, s, t);
    }
    c.save();
    Life.draw(c, s, t, dt);
    if (s.night > 0.75 && s.cloud < 0.45) {
      const phase = (t + 31) % 47;
      if (phase < 1.25) {
        const x = 1400 - phase * 240,
          y = 56 + phase * 149;
        c.globalAlpha = 0.78 * Math.sin((phase * Math.PI) / 1.25);
        c.strokeStyle = '#d0f2ff';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 65, y - 40);
        c.stroke();
      }
    }
    if ((s.leaves && s.month < 7) || s.flies)
      for (let i = 0; i < 36; i++) {
        const v = (i * 0.379 + t * 0.054) % 1;
        const x = ((i * 411) % 1920) + Math.sin(t * 0.68 + i) * 33 + (s.flies ? 0 : v * s.crosswind * 42);
        const y = s.flies ? 875 + 97 * Math.cos(i * 33) + 26 * Math.sin(i + t) : 450 + v * 660;
        const view = c.bayView;
        if (view && (x < view.left - 7 || x > view.right + 7 || y < view.top - 7 || y > view.bottom + 7))
          continue;
        c.fillStyle = s.flies ? '#ffed81' : s.month < 7 ? '#ffe1e4' : '#ff963e';
        c.globalAlpha = s.flies ? 0.52 + 0.45 * Math.sin(i + t * 1.4) : 0.85 * Math.sin(v * Math.PI);
        c.beginPath();
        c.ellipse(x, y, s.flies ? 2.4 : 6, 2.4, t + i, 0, 6.29);
        c.fill();
      }
    if (s.fireworks)
      for (let j = 0; j < 3; j++) {
        const v = ((t + j * 3) % 9) / 2.6;
        if (v > 1) continue;
        const x = [340, 1465, 1650][j],
          y = [250, 268, 179][j];
        c.fillStyle = ['#ffcb6f', '#ff94ae', '#a5f5ff'][j];
        for (let i = 0; i < 90; i++) {
          const r = (1 - (1 - v) ** 3) * (67 + 74 * Math.sin(i * 49) ** 2);
          c.globalAlpha = (1 - v) * (0.78 + 0.22 * Math.cos(i * 5 + t * 15));
          c.fillRect(x + r * Math.cos(i * 2.4), y + r * Math.sin(i * 2.4) + v * v * 93, 3, 3);
        }
      }
    c.restore();
  }
  function frame(ms) {
    raf = requestAnimationFrame(frame);
    const interval = 1000 / Math.min(limit, opts.fps);
    if (ms - previous < interval - 0.3 || !state) return;
    const dt = Math.min(0.12, (ms - lastDraw) / 1000);
    lastDraw = ms;
    previous += Math.max(1, Math.floor((ms - previous + 0.3) / interval)) * interval;
    const pace = Display.preview ? playback : 1;
    elapsed += dt * pace;
    Widgets.spectrum(ms, dt);
    motion(dt, pace);
  }
  function motion(dt, pace) {
    ctx.clearRect(0, 0, 1920, 1080);
    state.pack = pack;
    if (dt > 0) World.update(state, dt * pace, dt);
    animate(ctx, state, elapsed, dt);
    World.paint(ctx, state, dt * pace);
    precip.draw(ctx, state, elapsed, dt);
    if (state.kind === 'storm') Lightning.light(ctx, state);
    Interaction.draw(ctx, state, dt);
  }
  function resume() {
    cancelAnimationFrame(raf);
    if (!paused && !document.hidden) {
      tick();
      lastDraw = previous = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  function connect() {
    stop?.();
    report = null;
    if (opts.forecast === 'auto')
      stop = Weather.start(opts.latitude, opts.longitude, (value) => {
        report = value;
        dirty = true;
        tick();
      });
  }
  function apply(values, initial = false) {
    World.configure();
    const old = { ...opts };
    for (const [key, v] of Object.entries(values)) {
      if (!Object.prototype.hasOwnProperty.call(Bay.defaults, key)) continue;
      const raw = v?.value ?? v;
      if (typeof opts[key] === 'number') {
        const n = Number(String(raw).replace(',', '.'));
        if (!Number.isFinite(n) || String(raw).trim() === '') continue;
        if ((key === 'latitude' && Math.abs(n) > 90) || (key === 'longitude' && Math.abs(n) > 180)) continue;
        base[key] = n;
      } else base[key] = typeof opts[key] === 'boolean' ? String(raw) === 'true' : raw;
    }
    Object.assign(opts, Display.compose(base));
    if (
      !initial &&
      state &&
      Object.keys(values).length &&
      Object.keys(values).every((k) => Object.hasOwn(WidgetDefaults, k))
    ) {
      state = { ...state };
      Widgets.update(state, new Date(), opts);
      return;
    }
    if (initial || mirror !== Display.mirrored || opts.quality !== old.quality) resize();
    if (initial || ['forecast', 'latitude', 'longitude'].some((k) => opts[k] !== old[k])) {
      pack = snowpack(false);
      state = null;
      connect();
    }
    if (old.season !== opts.season || old.snow !== opts.snow) {
      state = null;
      pack = snowpack(false);
    }
    dirty = true;
    tick();
  }
  window.wallpaperPropertyListener = {
    applyUserProperties: (values) => {
      Widgets.nativeChange(values);
      apply(values);
    },
    applyGeneralProperties(v) {
      limit = Math.max(1, Number(v.fps) || 60);
    },
    setPaused(v) {
      if (v) Journal.flush();
      paused = v;
      resume();
    },
  };
  let playback = 1;
  if (Display.preview)
    window.BayEditor = {
      camera,
      set(prefs, scene, speed = 1) {
        Display.previewSettings(prefs);
        playback = speed;
        apply({});
        if (scene !== undefined) World.preview(scene);
      },
      check(id) {
        return World.diagnose(id, state);
      },
      rate(speed) {
        playback = speed;
      },
      get templates() {
        return window.RouteActors?.templates || {};
      },
      get mirror() {
        return Display.mirrored;
      },
    };
  if (!Display.preview)
    BayLens.listen((x, y) => {
      if (paused || document.hidden || document.body.classList.contains('edit')) return;
      const level = zoom === 1 ? 3.5 : 1;
      camera(level, (0.5 - x) * level, (0.5 - y) * level);
    });
  grain();
  Display.watch(() => apply({}));
  apply(Object.fromEntries(new URLSearchParams(location.search)), true);
  window.addEventListener('resize', () => {
    camera(zoom, shiftX, shiftY);
  });
  document.addEventListener('visibilitychange', resume);
  function second() {
    tick();
    setTimeout(second, 1010 - (Date.now() % 1000));
  }
  second();
  resume();
})();

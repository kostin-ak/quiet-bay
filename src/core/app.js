'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const land = $('land').getContext('2d', { alpha: false }),
    ctx = $('motion').getContext('2d');
  const engine=BayEngine, env=engine.environment;
  const base = {...env.defaults}, opts = {...env.defaults};
  if (window.BayStandalone) Object.assign(base,env.offline), Object.assign(opts,env.offline);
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
    repaint = false,
    dirty = true,
    stamp = '',
    lastTick = Date.now();
  let zoom = 1,
    shiftX = 0,
    shiftY = 0,
    mirror,
    pending = 0;
  function camera(level, x, y) {
    if (!Number.isFinite(level + x + y)) return;
    zoom = engine.clamp(level, 1, 8);
    const edge = (zoom - 1) / 2;
    shiftX = engine.clamp(x, -edge, edge);
    shiftY = engine.clamp(y, -edge, edge);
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
  function tick() {
    if ((paused && !Display.preview) || document.hidden) return;
    const now = new Date();
    const cycle = env.sample(now,opts,report,pack,state,lastTick,()=>{dirty=true;tick();});
    pack=cycle.pack;
    lastTick = +now;
    const key = cycle.stamp;
    if (dirty || stamp !== key) {
      state = cycle.state();
      if (Display.mirrored) state.crosswind *= -1;
      landscape();
      if (stamp !== key && cycle.persist(stamp)) env.persist(opts,true,pack);
      dirty = false;
      stamp = key;
      if (location.search) window.previewState = state;
    }
    engine.dispatch('second',state,now,BayComposer.widgets(opts));
  }
  function wake() {
    if (!raf && !paused && !document.hidden && state && (repaint || BayComposer.continuous(opts))) {
      lastDraw = previous = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  function landscape() {
    BayComposer.prepare(land,state,elapsed);
    // Paint once after removing the last moving layer, then a static project
    // needs only clock/weather updates until it acquires a live layer.
    repaint = true;
    wake();
  }
  function frame(ms) {
    if (!repaint && !BayComposer.continuous(opts)) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    const interval = 1000 / Math.min(limit, opts.fps);
    if (ms - previous < interval - 0.3 || !state) return;
    const dt = Math.min(0.12, (ms - lastDraw) / 1000);
    lastDraw = ms;
    previous += Math.max(1, Math.floor((ms - previous + 0.3) / interval)) * interval;
    const pace = Display.preview ? playback : 1;
    elapsed += dt * pace;
    engine.dispatch('audio',ms,dt);
    motion(dt, pace);
  }
  function motion(dt, pace) {
    repaint = false;
    ctx.clearRect(0, 0, 1920, 1080);
    state.pack = pack;
    BayComposer.motion(ctx,state,elapsed,dt*pace);
  }
  function resume() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (!paused && !document.hidden) {
      tick();
      wake();
    }
  }
  function connect() {
    stop?.();
    report = null;
    stop = env.connect(opts,(value) => {
        report = value;
        dirty = true;
        tick();
      });
  }
  function apply(values, initial = false) {
    engine.dispatch('configure');
    const old = { ...opts };
    for (const [key, v] of Object.entries(values)) {
      if (!Object.prototype.hasOwnProperty.call(env.defaults, key)) continue;
      const raw = v?.value ?? v;
      if (typeof opts[key] === 'number') {
        const n = Number(String(raw).replace(',', '.'));
        if (!Number.isFinite(n) || String(raw).trim() === '') continue;
        if (env.accept?.(key,n)===false) continue;
        base[key] = n;
      } else base[key] = typeof opts[key] === 'boolean' ? String(raw) === 'true' : raw;
    }
    Object.assign(opts, Display.compose(base));
    if (
      !initial &&
      state &&
      Object.keys(values).length &&
      env.quick?.(Object.keys(values))
    ) {
      engine.dispatch('second',state,new Date(),BayComposer.widgets(opts),true);
      wake();
      return;
    }
    if (initial || mirror !== Display.mirrored || opts.quality !== old.quality) resize();
    if (initial || env.reconnect.some((k) => opts[k] !== old[k])) {
      pack = env.persist(opts,false,pack);
      state = null;
      connect();
    }
    if (env.reset.some((k) => opts[k] !== old[k])) {
      state = null;
      pack = env.persist(opts,false,pack);
    }
    dirty = true;
    tick();
  }
  window.wallpaperPropertyListener = {
    applyUserProperties: (values) => {
      engine.dispatch('nativeChange',values);
      apply(values);
    },
    applyGeneralProperties(v) {
      limit = Math.max(1, Number(v.fps) || 60);
    },
    setPaused(v) {
      if (v) engine.dispatch('flush');
      paused = v;
      resume();
    },
  };
  let playback = 1;
  if (Display.preview)
    window.BayEditor = {
      camera,
      time(seconds) {
        if (!state || !Number.isFinite(seconds)) return;
        elapsed += Math.max(0, seconds) - BayComposer.time;
        motion(0,0);
      },
      cue(id,age){
        if(!state)return;
        BayComposer.scrub(id,age);
        motion(0,0);
      },
      set(prefs, scene, speed = 1) {
        Display.previewSettings(prefs);
        playback = speed;
        apply({});
        if (scene !== undefined) engine.dispatch('preview',scene);
        if (state && !document.hidden) motion(0,0);
      },
      check(id) {
        return engine.transform('diagnose','',id,state);
      },
      rate(speed) {
        playback = speed;
      },
      get templates() {
        return engine.transform('templates',{});
      },
      get mirror() {
        return Display.mirrored;
      },
    };
  if (!Display.preview && !window.BayStandalone)
    BayLens.listen((x, y) => {
      if (paused || document.hidden || document.body.classList.contains('edit')) return;
      const level = zoom === 1 ? 3.5 : 1;
      camera(level, (0.5 - x) * level, (0.5 - y) * level);
    });
  BayComposer.onRedraw(() => {
    dirty = true;
    tick();
    if (state && !document.hidden) motion(0, 0);
  });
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

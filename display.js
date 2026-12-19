'use strict';
const Display = (() => {
  const query = new URLSearchParams(location.search);
  const preview = location.search.length > 0;
  const root = document.getElementById('landscape');
  let data = {},
    prefs = {},
    last = '',
    apply,
    mirror = false,
    id = '0,0',
    variant = 0;
  const keys = [
    'view',
    'season',
    'hour',
    'festival',
    'costume',
    'hallowdecor',
    'haunting',
    'pumpkincount',
    'forecast',
    'frequency',
    'happenings',
    'interactive',
    'breeze',
    'lake',
    'snow',
    'wildlife',
    'aurora',
    'auroramode',
    'auroranights',
    'lightning',
  ];
  function identify() {
    const x = screen.availLeft ?? window.screenX ?? 0,
      y = screen.availTop ?? window.screenY ?? 0;
    const list = Array.isArray(data.__monitors)
      ? [...data.__monitors].sort((a, b) => Number(b.id === '0,0') - Number(a.id === '0,0'))
      : [];
    const w = Math.round(innerWidth * devicePixelRatio),
      h = Math.round(innerHeight * devicePixelRatio);
    const matches = list.filter((m) => m.width === w && m.height === h);
    const origin = x + ',' + y;
    id = matches.length === 1 ? matches[0].id : (list.find((m) => m.id === origin)?.id ?? origin);
    const index = list.findIndex((m) => m.id === id);
    variant = preview
      ? 0
      : index >= 0
        ? index
        : x === 0 && y === 0
          ? 0
          : 1 + 2 * (Math.abs(x * 5 + y * 3) % 5);
    prefs = preview ? {} : { ...data['*'], ...data[id] };
    const fingerprint = JSON.stringify([id, variant, prefs]);
    if (fingerprint !== last) {
      last = fingerprint;
      apply?.();
    }
  }
  window.BaySettings = (value) => {
    if (
      !preview &&
      window.BayRigs &&
      value?.__rigs &&
      value.__rigs !== data.__rigs &&
      value.__rigs !== window.BayRigs.revision
    ) {
      const bundle = document.createElement('script');
      bundle.src = 'characters.js?revision=' + encodeURIComponent(value.__rigs);
      bundle.onload = () => {
        bundle.remove();
        data = value;
        last = '';
        identify();
      };
      bundle.onerror = () => bundle.remove();
      document.head.appendChild(bundle);
      return;
    }
    data = value || {};
    identify();
  };
  function refresh() {
    if (preview || document.hidden) return;
    const script = document.createElement('script');
    script.src = 'settings.local.js?revision=' + Date.now();
    script.onload = script.onerror = () => script.remove();
    document.head.appendChild(script);
  }
  function compose(base) {
    const result = { ...base };
    result.previewAurora =
      preview &&
      (prefs.previewAurora === true || query.get('showAurora') === '1' || query.get('scene') === 'auroraarc');
    for (const key of keys) if (Object.hasOwn(prefs, key)) result[key] = prefs[key];
    for (const [key, limit] of [
      ['latitude', 90],
      ['longitude', 180],
    ]) {
      if (Number.isFinite(prefs[key]) && Math.abs(prefs[key]) <= limit) result[key] = prefs[key];
    }
    for (const [k, v] of Object.entries(prefs.widgets || {}))
      if (k !== 'edit' && Object.hasOwn(WidgetDefaults, k)) result[k] = v;
    mirror = result.view === 'mirror' || (result.view === 'auto' && variant % 2 === 1);
    root.style.transform = mirror ? 'scaleX(-1)' : 'none';
    return result;
  }
  function watch(fn) {
    apply = fn;
    identify();
    if (!preview) {
      window.addEventListener('resize', identify);
      document.addEventListener('visibilitychange', refresh);
      setInterval(refresh, 5000);
    }
  }
  identify();
  return {
    previewSettings(value) {
      if (preview) prefs = value;
    },
    watch,
    compose,
    get mirrored() {
      return mirror;
    },
    get id() {
      return id;
    },
    get variant() {
      return variant;
    },
    get prefs() {
      return prefs;
    },
    get preview() {
      return preview;
    },
  };
})();

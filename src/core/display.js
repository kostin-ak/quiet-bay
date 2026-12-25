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
    const template = preview && query.get('template');
    const raw = preview ? (template ? {template} : {}) : { ...data['*'], ...data[id] };
    const next = window.BayBlocks ? BayBlocks.appearance(raw) : raw;
    const fingerprint = JSON.stringify([id, variant, next]);
    if (fingerprint !== last) {
      // Polling the same settings file must not create another scene identity.
      // A minute tick, resize or weather change should keep the running timeline.
      prefs = next;
      last = fingerprint;
      apply?.();
    }
  }
  let requestedBlocks;
  window.BaySettings = (value) => {
    if (!preview && window.BayBlocks && value?.__blocks && value.__blocks !== BayBlocks.revision &&
        value.__blocks !== requestedBlocks) {
      requestedBlocks = value.__blocks;
      const script = document.createElement('script');
      script.src = 'blocks.js?revision=' + encodeURIComponent(value.__blocks);
      script.onload = () => {
        script.remove();
        if (value.__blocks === requestedBlocks) {
          last = '';
          window.BaySettings(value);
        }
      };
      script.onerror = () => { script.remove(); requestedBlocks = null; };
      document.head.appendChild(script);
      return;
    }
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
    BayEngine.dispatch("preferences",result,prefs,preview,query);
    mirror = result.view === 'mirror' || (result.view === 'auto' && !prefs.project && variant % 2 === 1);
    root.style.transform = mirror ? 'scaleX(-1)' : 'none';
    return result;
  }
  function watch(fn) {
    apply = fn;
    identify();
    if (!preview && !window.BayStandalone) {
      window.addEventListener('resize', identify);
      document.addEventListener('visibilitychange', refresh);
      setInterval(refresh, 5000);
    }
  }
  identify();
  return {
    previewSettings(value) {
      if (preview) prefs = BayBlocks.appearance(value);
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

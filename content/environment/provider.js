'use strict';
// A separate environment package supplies local time, seasons and weather.
(() => {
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
  const snowKey = 'quiet-bay-snow-v2-' + Display.id + '-' + innerWidth + 'x' + innerHeight;
  function snowpack(opts,save,pack) {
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

  BayEngine.connect({
    defaultScene:'bay', defaults: Bay.defaults, offline:{forecast:'clear'},
    reconnect:['forecast','latitude','longitude'], reset:['season','snow'],
    connect(opts, changed) {
      if (opts.forecast==='auto') return Weather.start(opts.latitude,opts.longitude,changed);
    },
    persist:snowpack,
    quick: names=>names.every(key=>Object.hasOwn(WidgetDefaults,key)),
    accept:(key,n)=>!(key==='latitude' && Math.abs(n)>90 || key==='longitude' && Math.abs(n)>180),
    sample(now,opts,report,pack,state,lastTick,refresh) {
      const real=opts.aurora && opts.auroramode==='real';
      Geomagnetic.poll(real,refresh);
      if (state && opts.snow<0) pack=Bay.accumulate(pack,state,Bay.clamp((+now-lastTick)/1000,0,60));
      return { pack, stamp: Math.floor(+now/60000)+'/'+Math.floor(pack*48),
        persist:stamp=>pack>0 || stamp.split('/')[1]>0,
        state:()=>Bay.resolve(now,opts,report,pack,real ? Geomagnetic.current(opts,now) : null)};
    },
  });
  BayEngine.use({
    preferences(result,prefs,preview,query) {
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

    },
  });
})();

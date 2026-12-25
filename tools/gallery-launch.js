'use strict';
(() => {
  const worlds = /* WORLD_CATALOG */ {};
  const params = new URLSearchParams(location.search);
  const world = Object.hasOwn(worlds, params.get('world')) ? params.get('world') : 'reef';
  const ru = params.get('lang') === 'ru';
  const choice = (key, values) => values.includes(params.get(key)) ? params.get(key) : values[0];
  const forecast = choice('weather', ['clear', 'rain', 'storm', 'clouds', 'fog', 'snow']);
  const light = choice('light', ['day', 'dawn', 'night', 'dusk']);
  const seasons = {spring:4,summer:7,autumn:10,winter:1};
  const seasonKey = choice('season', ['auto', ...Object.keys(seasons)]);
  const shows = window.harborEpisodes[world] || {};
  const episode = choice('episode', ['', ...Object.keys(shows)]);
  const preset = shows[episode];
  let focused = !!preset?.focus;
  // The preview takes no coordinates, API credentials or profile from the visitor.
  const query = new URLSearchParams({ world, lang: ru ? 'ru' : 'en', light, weather: forecast });
  if (seasonKey !== 'auto') query.set('season', seasonKey);
  if (episode) query.set('episode', episode);
  if (!location.search) {
    location.replace('?' + query);
    return;
  }
  try { history.replaceState(null, '', '?' + query); } catch {}
  document.documentElement.lang = ru ? 'ru' : 'en';
  const status = document.createElement('div');
  status.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;background:#101d2f;color:#c1e3e3;font-size:15px';
  status.setAttribute('role','status');
  status.textContent = ru ? 'Готовим сцену…' : 'Loading the scene…';
  document.body.append(status);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && parent !== window) parent.postMessage('scene-harbor:close','*');
  });
  function fail() {
    status.textContent = ru ? 'Не удалось открыть сцену. Попробуйте ещё раз.' : 'The scene could not load. Please try again.';
  }
  window.addEventListener('error', fail, { once:true });
  // Pick a synthetic meridian for a fixed solar day, including time zones
  // whose local noon is far from noon in the author's reference scene.
  function options() {
    const season = preset?.month && preset.season === seasonKey ? preset.month :
      seasons[seasonKey] || (forecast === 'snow' ? 1 : forecast === 'rain' ? 9 : 7);
    const date = new Date();
    date.setMonth(season - 1, 15);
    date.setHours(12, 0, 0, 0);
    const latitude = 49;
    const longitude = ((540 - date.getTimezoneOffset() / 4) % 360) - 180;
    let hour = light === 'night' ? 1 : 13;
    if (light === 'dawn' || light === 'dusk') {
      const start = light === 'dawn' ? 0 : 12;
      const elevation = light === 'dawn' ? 2 : -4.25;
      let minimum = Infinity;
      for (let i=0; i<720; i+=2) {
        date.setHours(start,i);
        const distance = Math.abs(Almanac.sun(date,latitude,longitude).altitude - elevation);
        if (distance < minimum) {
          minimum = distance;
          hour = start + i/60;
        }
      }
    }
    return {project:BayBlocks.templates.get(world),season,forecast,latitude,longitude,hour,
      interactive:true,previewAurora:!!preset?.aurora,view:'normal',festival:preset?.festival||'none',happenings:world==='bay'||world==='lakestation',
      widgets:{time:false,date:false,weather:false,spectrum:false,quotes:false}};
  }
  window.BayStandalone = true;
  window.addEventListener('load', () => {
    if (!window.BayEditor) return fail();
    const settings = options();
    BayEditor.set(settings,preset?.story ? episode : undefined);
    if (Number.isFinite(preset?.at)) BayEditor.time(preset.at);
    if (preset?.event || Number.isFinite(preset?.at)) {
      if (!BayComposer.plan.signals.some(signal=>signal.event.id===episode)) {
        if(parent!==window)parent.postMessage('scene-harbor:unavailable','*');
      } else if (preset?.event) BayComposer.play(episode);
    }
    function focus() {
      const [x,y,z] = focused && preset?.focus || [960,540,1];
      BayEditor.camera(z, (.5 - x/1920)*z, (.5 - y/1080)*z);
    }
    if(focused)focus();
    window.addEventListener('message', e=>{
      if (e.source!==parent || parent===window || (e.origin!==location.origin &&
          !(location.protocol==='file:' && e.origin==='null'))) return;
      if(e.data==='scene-harbor:pause')wallpaperPropertyListener.setPaused(true);
      if(e.data==='scene-harbor:resume')wallpaperPropertyListener.setPaused(false);
      if(e.data==='scene-harbor:focus' && preset?.focus) {focused=!focused;focus();}
    });
    document.documentElement.dataset.episode=episode;
    if (!settings.project || BayComposer.diagnostics.issues.length) return fail();
    requestAnimationFrame(() => { status.remove(); document.documentElement.dataset.world = world; });
  },{once:true});
  for (const path of worlds[world]) {
    const tag = document.createElement('script');
    tag.async = false;
    tag.src = path;
    tag.onerror = fail;
    document.head.append(tag);
  }
})();

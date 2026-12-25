'use strict';
// Archive data, conditions and transforms are shared by the renderer and Studio.
// No manifest can introduce a renderer function or load a script.
((root) => {
  const identity = Object.freeze([1, 0, 0, 1, 0, 0]);
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const number = (v, d = 0, lo = -1e5, hi = 1e5) =>
    Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
  const blends = ['source-over', 'multiply', 'screen', 'overlay', 'lighten', 'darken', 'soft-light', 'lighter', 'difference'];
  const records = new Map(), templates = new Map();
  let revision = '', refreshed;
  function load(data, tag = '') {
    records.clear();
    templates.clear();
    for (const block of data.blocks || []) records.set(block.id, block);
    for (const project of data.templates || []) templates.set(project.id || project.title, project);
    revision = tag;
    refreshed?.();
  }
  function blank(title = 'Новая сцена') {
    return { version: 1, title, background: '#142039', layers: [], events: [] };
  }
  // A project may carry visual overrides validated by its content package.
  // Local profile fields outside this tree remain private to that display.
  function combine(current,patch) {
    const next={...current};
    for (const [key,value] of Object.entries(patch)) {
      if(['__proto__','constructor','prototype'].includes(key)) continue;
      next[key]=value && typeof value==='object' && !Array.isArray(value)
        ? combine(current?.[key],value) : value;
    }
    return next;
  }
  const appearance=prefs=>prefs?.project?.appearance ? combine(prefs,prefs.project.appearance) : prefs;
  function climate(s) {
    const hour = s.date.getHours() + s.date.getMinutes() / 60;
    const time = s.night > .75 ? 'night' : s.dusk > .21 || s.night > .07
      ? (s.solar?.azimuth ?? (hour < 12 ? 90 : 270)) < 180 ? 'dawn' : 'dusk' : 'day';
    return {
      season: ['winter', 'spring', 'summer', 'autumn'][Math.floor((s.month % 12) / 3)],
      time, weather: s.kind, month: s.month, hours: hour, temp: s.temp ?? s.climate, wind: s.wind,
      holiday: s.holiday || 'none', feast: s.feast || 'none', weekday: s.date.getDay(),
      ground: s.ground, frozen: !!s.frozen,
    };
  }
  function matches(when, env) {
    if (!when) return true;
    for (const axis of Object.keys(when)) {
      const values = when[axis];
      if (!Array.isArray(values) || !values.length) continue;
      const x = env[axis];
      if (axis === 'hours' || axis === 'temp' || axis === 'wind' || axis === 'ground') {
        const [min,max] = values;
        if (x == null || (axis === 'hours' && min > max ? x < min && x >= max :
            x < min || (axis === 'hours' ? x >= max : x > max))) return false;
      } else if (!values.includes(x) && !(axis === 'holiday' && env.feast !== 'none' && values.includes(env.feast))) return false;
    }
    return true;
  }
  function overrides(out, list, env) {
    if (Array.isArray(list)) for (const rule of list)
      if (rule?.enabled !== false && matches(rule.when, env)) Object.assign(out, rule.set);
  }
  function resolve(block, item, env) {
    const out = Object.assign(Object.create(null), {
      x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1,
      visible: true, blend: 'source-over',
    }, block.defaults);
    if (item.params?.useVariants !== false) overrides(out, block.variants, env);
    Object.assign(out, item.params);
    for (const k of ['x','y','scaleX','scaleY','rotation','opacity','blend','visible'])
      if (has(item, k)) out[k] = item[k];
    overrides(out, item.variants, env);
    return out;
  }
  function mul(a, b) {
    if (a === identity) return b;
    if (b === identity) return a;
    return [
      a[0]*b[0]+a[2]*b[1], a[1]*b[0]+a[3]*b[1], a[0]*b[2]+a[2]*b[3], a[1]*b[2]+a[3]*b[3],
      a[0]*b[4]+a[2]*b[5]+a[4], a[1]*b[4]+a[3]*b[5]+a[5],
    ];
  }
  function matrix([x,y,w,h], v) {
    const sx = number(v.scaleX, 1, -32, 32), sy = number(v.scaleY, 1, -32, 32);
    const dx = number(v.x), dy = number(v.y), r = number(v.rotation) * Math.PI / 180;
    if (sx === 1 && sy === 1 && !r && !dx && !dy) return identity;
    const cx = x + w / 2, cy = y + h / 2;
    const a = Math.cos(r)*sx, b = Math.sin(r)*sx, c = -Math.sin(r)*sy, d = Math.cos(r)*sy;
    return [a,b,c,d,dx + cx - cx*a - cy*c, dy + cy - cx*b - cy*d];
  }
  function inverse([a,b,c,d,e,f]) {
    const det = a*d-b*c;
    if (Math.abs(det) < 1e-10) return null;
    return [d/det,-b/det,-c/det,a/det,(c*f-d*e)/det,(b*e-a*f)/det];
  }
  function point(m, x, y) {
    return [m[0]*x + m[2]*y + m[4], m[1]*x + m[3]*y + m[5]];
  }
  function corners(m, [x,y,w,h]) {
    return [point(m,x,y), point(m,x+w,y), point(m,x+w,y+h), point(m,x,y+h)];
  }
  function box(m, bounds) {
    const [x,y,w,h]=bounds;
    if (m === identity) return [x,y,x+w,y+h];
    // Project the two edge vectors. A mirrored axis contributes to the minimum.
    const left=m[0]*x+m[2]*y+m[4], top=m[1]*x+m[3]*y+m[5];
    const ax=m[0]*w, bx=m[2]*h, ay=m[1]*w, by=m[3]*h;
    return [
      left+Math.min(0,ax)+Math.min(0,bx), top+Math.min(0,ay)+Math.min(0,by),
      left+Math.max(0,ax)+Math.max(0,bx), top+Math.max(0,ay)+Math.max(0,by)
    ];
  }
  function mix(a,b,u) {
    if (typeof a === 'number' && typeof b === 'number') return a+(b-a)*u;
    if (typeof a === 'string' && typeof b === 'string' && /^#[\da-f]{6}$/i.test(a) && /^#[\da-f]{6}$/i.test(b))
      return '#' + [1,3,5].map(i => Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),u)).toString(16).padStart(2,'0')).join('');
    // Boolean and enum tracks need a useful interval even if no frame
    // lands exactly on the peak of a pulse. A step curve still supplies 0/1.
    return u < .5 ? a : b;
  }
  function tween(out, track, t, errors, item) {
    if (t < track.start || t > track.end) return;
    let u = track.end <= track.start ? 1 : (t-track.start)/(track.end-track.start);
    if (track.ease === 'smooth') u = u*u*(3-2*u);
    if (track.ease === 'in') u *= u;
    if (track.ease === 'out') u = 1-(1-u)*(1-u);
    if (track.ease === 'step') u = u < 1 ? 0 : 1;
    if (track.ease === 'pulse') u = .5 - .5*Math.cos(Math.PI*2*u);
    for (const k of track.keys) {
      const from = track.from[k] ?? out[k] ?? track.to[k];
      out[k] = mix(from, track.to[k] ?? from, u);
    }
    if (track.script) {
      out.progress = u;
      out.age = t;
      try { root.BlockVector.run(track.script,out); }
      catch (err) { errors(item,err.message); }
    }
  }
  function eventTracks(events, env, issues, signals,commands) {
    const byId = new Map();
    for (const event of events || []) {
      if (!event || event.enabled === false || !matches(event.when, env)) continue;
      const duration = number(event.duration, 10, .01, 86400);
      const interval = number(event.interval, 60, 0, 86400);
      const offset = number(event.offset, 0);
      const signal = { event, duration,interval,offset, type: event.trigger || 'timer', start: 0, active: true };
      if (event.condition) {
        try { signal.test = root.BlockExpressions.compile(event.condition); }
        catch (err) { issues.push(event.title + ' · ' + err.message); continue; }
      }
      signals.push(signal);
      for (const [index,action] of (event.actions || []).entries()) {
        const start = number(action.start, 0, 0, duration), end = number(action.end, duration, start, duration);
        const from = action.from || {}, to = action.to || {};
        const keys = [...new Set([...Object.keys(from), ...Object.keys(to)])];
        const track={start,end,duration,interval,offset,from,to,keys,ease:action.ease,signal,script:action.script};
        if(action.command){
          commands.push({action,track,index});
        }
        if(!keys.length&&!action.script) {
          if(!action.command) issues.push('Пустое действие «' + event.title + '»');
          continue;
        }
        if (!byId.has(action.target)) byId.set(action.target, []);
        byId.get(action.target).push(track);
      }
    }
    return byId;
  }
  function values(entry, t, scope, errors) {
    const { block, item, base, tracks } = entry;
    if (!tracks && !entry.script && block.renderer !== 'vector' && !entry.adapter?.animated) return base;
    const v = Object.assign(Object.create(null), scope, base);
    if (tracks) for (const track of tracks) {
      if (!track.signal.active) continue;
      const age = track.signal.age;
      if (age >= 0 && age <= track.duration) tween(v, track, age, errors, item);
    }
    if (entry.script) {
      for (const script of [block.script, item.script]) if (script) {
        try { root.BlockVector.run(script, v); } catch (e) { errors(item, e.message); }
      }
    }
    return v;
  }
  function build(project, state) {
    const env = climate(state), issues = [], items = new Map(), entries = [], ordered = [];
    const signals = [],commands=[];
    const combined = [];
    for (const layer of project.layers || []) {
      if (!layer || layer.params?.useEvents === false) continue;
      for (const event of records.get(layer.block)?.events || []) {
        combined.push({...event, id:layer.id+'/'+event.id,
          source:event.source === 'self' ? layer.id : event.source,
          actions:(event.actions || []).map(action=>({...action,target:layer.id}))});
      }
    }
    const tracks = eventTracks(combined.concat(project.events || []), env, issues, signals,commands);
    for (const item of project.layers || []) {
      if (!item || items.has(item.id)) { issues.push('Повтор идентификатора слоя'); continue; }
      const block = records.get(item.block);
      if (!block) { issues.push('Нет блока «' + item.block + '»'); continue; }
      const base = resolve(block,item,env);
      const phase = item.phase || block.phase || 'land';
      const entry = { item, block, base, phase, tracks: tracks.get(item.id), parent: null,
        script: !!(block.script || item.script), status: 0 };
      items.set(item.id, entry);
      entries.push(entry);
    }
    for(const cue of commands) {
      cue.entry=items.get(cue.action.target);
      if(!cue.entry)issues.push('Нет цели «'+cue.action.target+'»');
    }
    for (const target of tracks.keys()) if (!items.has(target)) issues.push('Нет цели «' + target + '»');
    function sort(entry) {
      if (entry.status) return;
      entry.status = 1;
      const id = entry.item.parent;
      if (id) {
        const parent = items.get(id);
        if (!parent || parent.status === 1) issues.push('Неверная привязка слоя «'+entry.item.id+'»');
        else { sort(parent); entry.parent = parent; }
      }
      entry.changes = !!(entry.tracks || entry.script || entry.parent?.changes);
      entry.dynamic = entry.changes || entry.phase === 'motion';
      entry.status = 2;
      ordered.push(entry);
    }
    entries.forEach(sort);
    return { project, entries, ordered, items, issues, env, signals, commands };
  }
  // The controller owns trigger timestamps across minute, weather and zoom rebuilds.
  function trigger(plan, t, scope, history, input, errors) {
    for (const signal of plan.signals) {
      const { event, type } = signal;
      let saved = history.get(event.id);
      if (!saved) {
        saved = { start: type === 'load' || type === 'timer' ? 0 : -Infinity,
                  weather: input.previous?.weather ?? plan.env.weather, hour: input.previous?.hour ?? scope.hour,
                  click: input.click, serial:0, memo:new Map() };
        history.set(event.id,saved);
      }
      const source = plan.items.get(event.source);
      let fire = false;
      if (type === 'hour') fire = saved.hour !== scope.hour;
      if (type === 'weather') fire = saved.weather !== plan.env.weather;
      if (type === 'scenario') {
        const playing = input.active?.includes(event.source);
        fire = playing && !saved.playing;
        saved.playing = playing;
      }
      if (type === 'click' || type === 'enter') {
        const inside = !!input.inside?.(source,type);
        fire = inside && (type === 'click' ? input.click > saved.click : !saved.inside);
        saved.inside = inside;
        saved.click = input.click;
      }
      const manual=input.play===event.id;
      if (fire || manual) {
        saved.start = t;
        saved.manual = manual;
        saved.serial++;
      }
      saved.weather = plan.env.weather;
      saved.hour = scope.hour;
      signal.start = saved.start;
      signal.saved = saved;
      let age = t - saved.start - (saved.manual?0:signal.offset);
      const repeats = type==='timer' && signal.interval>0 && age>=0;
      signal.turn=repeats?Math.floor(age/signal.interval):0;
      if(repeats) age%=signal.interval;
      const preview = input.preview?.id===event.id;
      signal.age = preview ? number(input.preview.age,0,0,signal.duration) : age;
      try { signal.active = preview || (Number.isFinite(saved.start) && (!signal.test || !!signal.test(scope))); }
      catch (err) { signal.active = false; errors(event,err.message); }
    }
  }
  // Imperative side effects are keyed to a firing, not a frame. Rebuilding the
  // same scene after resize or a clock tick must not repeat a placement.
  function perform(plan,handlers,context,errors) {
    for(const {entry,action,track,index} of plan.commands){
      const {signal,start,end}=track;
      const {saved,age,turn}=signal;
      if(!entry?.visible||!signal.active||!saved||age<start||!Number.isFinite(age))continue;
      const cmd=handlers.get(action.command);
      if(!cmd){errors(signal.event,'Неизвестная команда «'+action.command+'»');continue;}
      let memo=saved.memo.get(index);
      if(!memo||memo.serial!==saved.serial||memo.turn!==turn){
        memo={serial:saved.serial,turn};
        saved.memo.set(index,memo);
      }
      if(memo.done||age>end+context.delta)continue;
      if(cmd.continuous && age>end)continue;
      try{
        const progress=end>start ? number((age-start)/(end-start),0,0,1):1;
        cmd({...context,entry,action,memo,age,progress,event:signal.event});
        if(!cmd.continuous)memo.done=true;
      }catch(err){
        memo.done=true;errors(signal.event,err.message);
      }
    }
  }
  function update(plan, t, scope, errors, initial = false) {
    for (const e of (!initial && plan.ticking) || plan.ordered) {
      if (!initial && !plan.ticking && !e.changes && !((e.block.renderer === 'vector'|| e.adapter?.animated) && e.dynamic)) continue;
      const v = e.values = values(e,t,scope,errors);
      if (!initial && !e.changes) continue;
      const local = matrix(e.block.bounds,v);
      const m = e.matrix = e.parent ? mul(e.parent.matrix,local) : local;
      e.inverse = m === identity ? identity : inverse(m);
      e.alpha = number(v.opacity,1,0,1) * (e.parent?.alpha ?? 1);
      e.visible = e.item.visible !== false && !!v.visible && !!e.inverse && e.alpha > 0 &&
                  (e.parent ? e.parent.visible : true) && m.every(n => Number.isFinite(n) && Math.abs(n)<1e7);
      e.blend = blends.includes(v.blend) ? v.blend : 'source-over';
    }
  }
  const api = {
    load, records, templates, blank, matches, resolve, climate, matrix, appearance, mul, identity, point, inverse, corners,
    box, number, blends, build, trigger, update, perform, mix, onLoad(fn) { refreshed = fn; },
    get revision() { return revision; },
  };
  root.BayBlocks = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);

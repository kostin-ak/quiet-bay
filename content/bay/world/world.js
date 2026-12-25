'use strict';
// Scenario time advances only on rendered frames. Definitions are immutable;
// each wallpaper instance owns its own scheduler, tracks, snow and fire.
const World = (() => {
  const { clamp } = Bay,
    registry = new Map(),
    local = new Set(),
    followers = new Map(),
    running = new Map();
  let demo = new URLSearchParams(location.search).get('scene');
  const descriptions = {
    fox: ['Лиса на берегу', 'Звери включены, без грозы, сильного ливня и шквалов.'],
    hare: ['Заяц на опушке', 'Звери включены, без грозы и сильных осадков.'],
    chase: ['Волк и заяц', 'Спокойная погода, звери включены.'],
    shovel: ['Уборка дорожки', 'С 06 до 23 часов, снег на дорожке от 42%, без грозы.'],
    firewood: ['За дровами', 'С 16 до 23 часов, ниже 14 °C, свободная дорожка, без грозы.'],
    ducks: ['Утка с выводком', 'Лето, открытая вода, светло, ветер до 8 м/с, без осадков.'],
    fish: ['Рыбки у причала', 'Летний день, открытая вода, без осадков и сильного ветра.'],
    train: ['Горная железная дорога', 'Видимость достаточна, без тумана.'],
    kite: ['Воздушный змей', 'День защиты детей, светло, нет дождя, ветер меньше 11 м/с.'],
    balloon: ['Воздушный шар', 'Апрель–сентябрь, ясный или облачный день, ветер меньше 5 м/с, без змея.'],
  };
  const catalog = () =>
    Array.from(registry.values(), ({ def: d }) => ({
      id: d.id,
      group: d.group,
      story: !!d.story,
      trip: !!d.trip,
      theme: d.theme,
      chance: d.chance,
      sample: d.sample,
      festival: d.festival,
      after: d.after,
      title: d.title ?? descriptions[d.id]?.[0] ?? d.id,
      condition: d.condition ?? descriptions[d.id]?.[1] ?? 'Условия модуля',
    }));
  const activeRules=()=>Display.prefs.project?.rules??Display.prefs.rules??{};
  function rules(id) {
    return activeRules()[id] ?? {};
  }
  let signature = '';
  let pending = new Map();
  const predecessor = (d) => rules(d.id).afterScene ?? d.after;
  const ready = (d) => !predecessor(d) || pending.get(d.id) === predecessor(d);
  function complete(d) {
    pending.delete(d.id);
    for (const id of followers.get(d.id) || []) pending.set(id, d.id);
  }
  function configure() {
    const settings = activeRules();
    const next = JSON.stringify(settings);
    if (next === signature) return;
    signature = next;
    for (const [id, slot] of registry) {
      if (slot.actor && slot.rule !== JSON.stringify(settings[id])) {
        slot.actor.finish?.();
        running.delete(slot.def.group);
        slot.actor = null;
      }
      if (slot.def.custom) {
        if (slot.rule === JSON.stringify(settings[id])) continue;
        if (slot.actor) {
          slot.actor.finish?.();
          running.delete(slot.def.group);
        }
        local.delete(slot);
        registry.delete(id);
        continue;
      }
      if (slot.rule !== JSON.stringify(settings[id])) {
        slot.due = null;
        slot.available = 0;
        slot.tripDue = null;
        slot.rule = JSON.stringify(settings[id]);
      }
    }
    for (const [id, r] of Object.entries(settings)) {
      if (registry.has(id) || !/^user_[a-z0-9_]+$/i.test(id) || !r?.route?.points?.length) continue;
      register({
        id,
        custom: true,
        title: r.title || id,
        group: People.is(r.route.actor) ? 'resident' : 'meadow',
        condition: 'Пользовательский маршрут',
        start: () => null,
      });
      registry.get(id).rule = JSON.stringify(r);
    }
    for (const [id, slot] of registry) {
      slot.baseGroup ??= slot.def.group;
      const spec = settings[id]?.route;
      slot.def.group =
        spec && (slot.def.custom || slot.def.story || RouteActors.templates[id])
          ? People.is(spec.actor)
            ? 'resident'
            : 'meadow'
          : slot.baseGroup;
    }
    followers.clear();
    for (const { def } of registry.values()) {
      indexStory(def);
      if (!def.trip) def.locks = Director.resources(def.id, rules(def.id), def.group);
    }
    checkAt = 0;
  }
  function preview(id) {
    if (!Display.preview) return;
    running.clear();
    Props.restore(null);
    Journal.resetPreview();
    Orchard.restore();
    Gardening.restore();
    Soil.preview(
      { picking: 'harvest', watering: 'water', feeding: 'fertilize', weeding: 'weed', sowing: 'sow' }[id],
    );
    demo = id;
    requested.clear();
    checkAt = launchAt = 0;
    breaks.clear();
    for (const slot of registry.values()) {
      slot.actor = null;
      slot.available = 0;
      slot.due = null;
    }
    Interaction.restore(null, id);
    depth.fill(id === 'shovel' || id === 'family_shovel' ? 0.93 : 0);
    heaps.fill(0);
  }
  function diagnose(id, s) {
    const d = registry.get(id)?.def;
    if (!d) return 'Нет сценария';
    if (!s.happenings) return 'События выключены';
    if (rules(id).enabled === false) return 'Сценарий отключён';
    if (!ready(d))
      return (
        'Ожидается «' +
        (rules(predecessor(d)).title ||
          catalog().find((v) => v.id === predecessor(d))?.title ||
          predecessor(d)) +
        '»'
      );
    if (!rules(id).replace && !d.when(s, world)) return 'Не выполнены исходные условия';
    if (!allowed(id, s)) return 'Не выполнены ваши условия';
    if (rules(id).chance === 0) return 'Вероятность равна нулю';
    return 'Условия выполнены';
  }
  function allowed(id, s) {
    const r = rules(id);
    return matches(r, s);
  }
  function matches(r, s) {
    if (r.enabled === false) return false;
    if (!Array.isArray(r.when) || !r.when.length) return true;
    return r.when[r.mode === 'any' ? 'some' : 'every'](({ key, op, value }) => {
      const x =
        key === 'holiday' && ['newyear', 'christmas'].includes(value)
          ? s.feast
          : ['moisture', 'progress', 'weeds'].includes(key)
            ? Soil.current[key]
            : key === 'plotStage'
              ? Gardening.stage(s)
              : key === 'rakeReady'
                ? Orchard.ready(s)
                : key === 'hour'
                  ? s.date.getHours()
                  : key.startsWith('has_')
                    ? Props.has(key.slice(4))
                    : s[key];
      if (x === undefined) return false;
      switch (op) {
        case 'eq':
          return x === value;
        case 'ne':
          return x !== value;
        case 'gt':
          return x > value;
        case 'lt':
          return x < value;
        case 'gte':
          return x >= value;
        case 'lte':
          return x <= value;
        default:
          return false;
      }
    });
  }
  const depth = new Float32Array(31),
    heaps = new Float32Array(31);
  let clock = 0,
    checkAt = 0,
    heat = 0,
    launchAt = 0,
    season = 0,
    weather,
    ground = 0;
  const route = [
    [1417, 804],
    [1372, 815],
    [1350, 821],
    [1365, 827],
    [1411, 835],
    [1432, 844],
    [1421, 852],
    [1372, 866],
    [1290, 880],
  ];
  const distances = [0];
  for (let i = 1; i < route.length; i++)
    distances.push(
      distances[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]),
    );
  function path(u) {
    const d = clamp(u) * distances.at(-1);
    let i = 1;
    while (i < distances.length - 1 && d > distances[i]) i++;
    const f = (d - distances[i - 1]) / (distances[i] - distances[i - 1]);
    return { x: route[i - 1][0] * (1 - f) + route[i][0] * f, y: route[i - 1][1] * (1 - f) + route[i][1] * f };
  }
  const stations = Array.from(depth, (_, i) => path(i / (depth.length - 1)));
  let trackingSpace;
  function mapFoot(x,y) {
    return trackingSpace?BayBlocks.point(trackingSpace,x,y):[x,y];
  }
  const world = {
    path,
    clearNear(x, y) {
      let best = 42,
        target = -1;
      for (let i = 0; i < stations.length; i++) {
        const d = Math.hypot(x - stations[i].x, y - stations[i].y);
        if (d < best) {
          best = d;
          target = i;
        }
      }
      if (target >= 0)
        for (let i = Math.max(0, target - 3); i <= Math.min(depth.length - 1, target + 3); i++) {
          heaps[i] = clamp(heaps[i] + depth[i] * 1.25);
          depth[i] = 0;
          Journal.dirty();
        }
    },
    clear(u) {
      const end = Math.round(clamp(u) * (depth.length - 1));
      for (let i = 0; i <= end; i++) {
        Journal.dirty();
        heaps[i] = clamp(heaps[i] + depth[i] * 1.25);
        depth[i] = 0;
      }
    },
    runner(pose,leg,x,y){Journal.runner(pose,leg,...mapFoot(x,y));},
    blade(pose,leg,x,y){Journal.blade(pose,leg,...mapFoot(x,y));},
    track(x, y, angle = 0, size = 2, boot = false) {
      if(trackingSpace){
        const [a,b,c,d]=trackingSpace,cs=Math.cos(angle),sn=Math.sin(angle);
        angle=Math.atan2(b*cs+d*sn,a*cs+c*sn);
        [x,y]=mapFoot(x,y);
        size*=Math.sqrt(Math.abs(a*d-b*c));
      }
      Journal.foot(x,y,angle,size,boot,ground);
    },
    stoke() {
      heat = 1;
      Journal.dirty();
    },
    get heat() {
      return heat;
    },
    get time() {
      return clock;
    },
  };
  const between = ([a, b]) => a + Math.random() * (b - a);
  function indexStory(def) {
    const src = predecessor(def);
    if (src && rules(def.id).enabled !== false) {
      if (!followers.has(src)) followers.set(src, []);
      followers.get(src).push(def.id);
    }
  }
  function register(def) {
    if (!def.id || registry.has(def.id) || typeof def.start !== 'function')
      throw Error('Invalid or duplicate scenario ' + def.id);
    registry.set(def.id, {
      def: { group: def.id, when: () => true, delay: [6, 24], cooldown: [70, 140], ...def },
      due: null,
      available: 0,
    });
    indexStory(def);
    if (!def.trip) local.add(registry.get(def.id));
  }
  const breaks = new Map();
  function stop(slot, s) {
    const { def } = slot;
    slot.actor?.finish?.();
    if (running.get(def.group) === slot) running.delete(def.group);
    if (!demo && (def.locks || [def.group]).includes('resident'))
      breaks.set('resident', clock + (between([23, 39]) * 100) / s.frequency);
    if (!demo)
      for (const [group, gap] of [
        ['meadow', [14, 32]],
        ['horizon', [32, 76]],
      ])
        if ((def.locks || [def.group]).includes(group))
          breaks.set(group, clock + (between(gap) * 100) / s.frequency);
    slot.available =
      clock + (demo ? 2 : Number(rules(def.id).cooldown) || (between(def.cooldown) * 100) / s.frequency);
    Journal.dirty();
    slot.due = null;
    slot.actor = null;
  }
  function fail(slot, err, s) {
    stop(slot, s);
    slot.available = Infinity;
    console.error('Scenario disabled: ' + slot.def.id, err);
  }
  const requested=new Map();
  function request(id) {
    const slot=registry.get(id);
    if(!slot || slot.def.trip)throw Error('Не найдена местная история «'+String(id)+'»');
    if(slot.actor||rules(id).enabled===false)return;
    requested.set(id,clock+30);
    checkAt=0;
  }
  function schedule(s) {
    for(const [id,until] of requested)if(until<clock)requested.delete(id);
    if (clock < checkAt) return;
    checkAt = clock + 0.4;
    if (demo && running.size) return;
    // Evaluate locks before conditions. Most scenes share only a few resources.
    const occupied = new Set();
    for (const slot of running.values()) for (const k of slot.def.locks || [slot.def.group]) occupied.add(k);
    if (running.size >= 3 || clock < launchAt) return;
    if (Crossing.busy) {
      occupied.add('resident');
      occupied.add('meadow');
    }
    let candidate,
      priority = Infinity;
    for (const slot of demo ? [registry.get(demo)].filter(Boolean) : local) {
      const d = slot.def;
      if (window.BayComposer?.canPlay(d) === false) continue;
      const locks = d.locks ?? [d.group];
      if (!demo && d.id !== 'shovel' && clock < (breaks.get(d.group) || 0)) continue;
      if (!demo && locks.length > 1 && d.id !== 'shovel' && locks.some((k) => clock < (breaks.get(k) || 0)))
        continue;
      if (occupied.size && locks.some((k) => occupied.has(k))) continue;
      if ((demo && demo !== d.id) || slot.actor || clock < slot.available) continue;
      try {
        if (!demo && (!ready(d) || !allowed(d.id, s) || (!rules(d.id).replace && !d.when(s, world)))) {
          slot.due = null;

          continue;
        }

        const r = rules(d.id);
        if (slot.due == null)
          slot.due = clock + (demo ? 0 : ((r.delay ?? between(d.delay)) * 100) / s.frequency);

        const urgent=requested.has(d.id);
        if (!urgent && clock < slot.due) continue;
        const rank = urgent ? -5 :
          d.id === 'shovel' || d.id === 'snowplow' ? -4 : d.festival ? -3 : predecessor(d) ? -2 : slot.due;
        if (rank < priority) {
          candidate = slot;
          priority = rank;
        }
      } catch (e) {
        fail(slot, e, s);
      }
    }
    if (candidate) {
      const slot = candidate,
        d = slot.def,
        r = rules(d.id);
      requested.delete(d.id);
      try {
        if (!demo && Math.random() * 100 >= (r.chance ?? d.chance ?? 100)) {
          slot.due = clock + Math.max(5, r.cooldown || 30);
          return;
        }
        const leg = Display.preview && demo && d.trip && Display.prefs.tripLeg;
        if (demo === 'snowplow') Interaction.restore(null, demo);
        slot.actor = leg
          ? Crossing.rehearsal(d, r, s, world, leg)
          : Director.create(d, r, s, world, registry.get(r.source)?.def || d);
        slot.age = 0;
        if (!slot.actor || typeof slot.actor.draw !== 'function')
          throw Error('Expected an actor with draw()');
        running.set(d.group, slot);
        launchAt = clock + 2.4;
      } catch (e) {
        fail(slot, e, s);
      }
    }
  }
  function snapshot() {
    const waits = {};
    for (const { def, available } of registry.values())
      if (available > clock && Number.isFinite(available)) waits[def.id] = available - clock;
    const props = Props.snapshot();

    for (const { actor } of running.values()) actor.writeProps?.(props);

    return {
      orchard: Orchard.snapshot(),
      plot: Gardening.snapshot(),
      depth: [...depth],
      heaps: [...heaps],
      drifts: Interaction.snapshot(),
      heat,
      waits,
      pending: Object.fromEntries(pending),
      props,
      clearProps,
    };
  }
  let clearProps = 0;
  let strike = 0,
    lastBolt = -Infinity;
  function update(s, dt, frameDt = dt) {
    clock += dt;
    if (Lightning.strikeId !== strike) {
      strike = Lightning.strikeId;
      lastBolt = clock;
    }
    s.afterBolt = clock - lastBolt;
    s.houseDim = 0;
    const record = Journal.open(s, snapshot);

    if (record) {
      requested.clear();
      running.clear();
      pending = new Map(
        Object.entries(record.pending || {}).filter(
          ([id, source]) => registry.has(id) && registry.has(source),
        ),
      );
      Props.restore(record.props);
      Orchard.restore(record.orchard);
      Gardening.restore(record.plot);
      clearProps = record.clearProps || 0;
      breaks.clear();
      launchAt = checkAt = 0;

      const gap = Math.max(0, (Date.now() - (record.saved || Date.now())) / 1000);
      for (const slot of registry.values()) {
        slot.actor = null;
        slot.due = null;
        slot.available = clock + Math.max(0, (record.waits?.[slot.def.id] || 0) - gap);
      }
      depth.fill(demo === 'shovel' ? 0.93 : s.kind === 'snow' ? 0.19 : 0);
      heaps.fill(0);

      if (record.depth?.length === depth.length) depth.set(record.depth);
      if (record.heaps?.length === heaps.length) heaps.set(record.heaps);
      Interaction.restore(record.drifts, demo);
      heat = clamp((record.heat || 0) - gap / 63);
    }
    Interaction.begin(s, frameDt);
    if (!Display.preview && Display.prefs.clearProps > clearProps) {
      clearProps = Display.prefs.clearProps;
      Props.restore(null);
      Journal.dirty();
    }
    if (Display.prefs.plot !== false) Soil.tick(s);
    Props.age(s);
    Journal.tick(s, dt, clock);
    if (weather !== s.kind) {
      weather = s.kind;
      checkAt = clock;
    }
    if (!Display.preview && (!window.BayComposer || BayComposer.present('visits'))) {
      let occupied = false;
      for (const { def } of running.values())
        if ((def.locks || [def.group]).includes('resident')) {
          occupied = true;
          break;
        }
      Crossing.update(s, world, occupied);
    }
    if (!s.happenings) {
      for (const slot of running.values()) stop(slot, s);
      return;
    }
    heat = Math.max(0, heat - dt / 63);
    ground = s.ground;
    const snowfall = s.kind === 'snow' && !s.stale && s.snow !== 0 ? (0.35 + s.intensity) / 68 : 0;
    const melt = s.climate > 0 ? s.climate / 1200 : 0;
    let sum = 0;
    for (let i = 0; i < depth.length; i++) {
      depth[i] = clamp(depth[i] + dt * (snowfall - melt));
      heaps[i] = Math.max(0, heaps[i] - dt * (melt + 0.00015));
      sum += depth[i];
    }
    s.pathSnow = sum / depth.length;
    if (snowfall || (sum > 0 && melt) || heaps.some((n) => n > 0) || heat > 0) Journal.dirty();
    if (!window.BayComposer || BayComposer.present('stories')) schedule(s);
    else for (const slot of running.values()) stop(slot,s);
    for (const slot of running.values()) slot.actor?.lighting?.(s, slot.age);
  }
  // One pile per shovel throw. Its footprint stays off the path as the height settles.
  function banks(c, s) {
    for (let end = 5; end < stations.length; end += 5) {
      let volume = 0;
      for (let i = end === 5 ? 0 : end - 4; i <= end; i++) volume += heaps[i];
      if (volume < 0.02) continue;
      const { x, y } = stations[end];
      const side = stations[end - 1].x > x ? -1 : 1;
      const amount = Math.min(1, volume / (end === 5 ? 6 : 5));
      const h = (21 + 3 * Math.sin(end)) * Math.sqrt(amount);
      const r = 13 + 16 * amount;
      c.save();
      c.translate(x + side * 54, y + 13);
      c.scale(side, 1);
      c.fillStyle = s.palette[5];
      c.globalAlpha = Math.min(0.48, amount * 2);
      c.beginPath();
      c.ellipse(3, 1, r + 5, 2 + h * 0.29, 0, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = Math.min(1, amount * 5);
      c.fillStyle = s.palette[8];
      c.beginPath();
      c.moveTo(-r, 0);
      c.quadraticCurveTo(-r * 0.8, -h * 0.55, -r * 0.56, -h * 0.5);
      c.bezierCurveTo(-r * 0.36, -h * 1.1, r * 0.18, -h * 1.24, r * 0.48, -h * 0.54);
      c.quadraticCurveTo(r * 0.89, -h * 0.46, r, 0);
      c.quadraticCurveTo(0, h * 0.38, -r, 0);
      c.fill();
      c.globalAlpha *= 0.32;
      c.fillStyle = s.palette[5];
      c.beginPath();
      c.moveTo(-r, 0);
      c.quadraticCurveTo(-r * 0.51, -h * 0.08, -1, -h * 0.36);
      c.quadraticCurveTo(r * 0.43, -h * 0.14, r, 0);
      c.quadraticCurveTo(0, h * 0.38, -r, 0);
      c.fill();
      c.restore();
    }
  }
  function traces(c, s) {
    banks(c, s);
    c.fillStyle = s.palette[8];
    for (let i = 0; i < depth.length; i++) {
      const { x, y } = stations[i];
      if (depth[i] > 0.005) {
        c.globalAlpha = Math.min(0.83, depth[i] * 1.42);
        c.beginPath();
        c.ellipse(x, y - 1, 10 + i * 0.42, 1 + (4 + i * 0.15) * depth[i], -0.08, 0, 6.29);
        c.fill();
      }
    }
  }
  function paint(c, s, dt) {
    if (!s.happenings) return Props.scenery(c, s, clock, true);
    c.save();
    traces(c, s);
    Journal.paint(c, s, clock);
    c.globalAlpha = 1;
    Horizon.paint(c, s, clock, dt);
    if (Display.prefs.orchard !== false) Orchard.paint(c, s, clock, dt);
    if (Display.prefs.plot !== false) Gardening.paint(c, s, clock, dt);
    Props.paint(c, s, clock);
    c.restore();
    Crossing.draw(c, s, dt);
    actors(c,s,dt);
  }
  function actors(c,s,dt) {
    for (const slot of running.values()) {
      c.save();
      try {
        const { def, actor } = slot;
        const anchor = window.BayComposer?.anchor(def);
        if (anchor && anchor.visible) c.transform(...anchor.matrix);
        if (anchor && !anchor.visible) { stop(slot,s); continue; }
        if(window.BayComposer){
          const {identity,mul}=BayBlocks;
          const relative=mul(BayComposer.first('tracks')?.inverse||identity,BayComposer.first('stories')?.matrix||identity);
          const m=mul(relative,anchor?.matrix||identity);
          trackingSpace=m===identity?null:m;
        }
        if (
          (!demo && (rules(def.id).enabled === false || (def.group === 'lake' && s.frozen))) ||
          def.cancel?.(s, world) ||
          slot.age > (rules(def.id).route ? 3600 : 240)
        )
          stop(slot, s);
        else if (actor.draw(c, s, slot.age, dt * (rules(def.id).rate || 1), world) === false) {
          if (!demo) complete(def);
          stop(slot, s);
        } else slot.age += dt * (rules(def.id).rate || 1);
      } catch (e) {
        fail(slot, e, s);
      } finally {
        trackingSpace=null;
        c.restore();
      }
    }
  }
  return {
    request,
    progress() {
      const slot = registry.get(demo);
      if (!slot?.actor) return null;
      return { time: slot.age, total: slot.actor.duration || 0 };
    },
    seek(time) {
      const slot = registry.get(demo);
      if (Display.preview && slot?.actor?.duration)
        slot.age = Bay.clamp(time, 0, Math.max(0, slot.actor.duration - 0.001));
    },
    visitAllowed(id, s) {
      const slot = registry.get(id);
      if (!slot || !ready(slot.def) || clock < slot.available || !allowed(id, s)) return false;
      const r = rules(id);
      if (!r.replace && !slot.def.when(s, world)) {
        slot.tripDue = null;
        return false;
      }
      slot.tripDue ??= clock + (r.delay || 0);
      return clock >= slot.tripDue && Math.random() * 100 < (r.chance ?? 100);
    },
    visited(id) {
      const slot = registry.get(id);
      if (!slot) return;
      complete(slot.def);
      slot.tripDue = null;
      slot.available = clock + (rules(id).cooldown || 0);
      Journal.dirty();
    },
    rules,
    matches,
    configure,
    preview,
    diagnose,
    register,
    update,
    paint, traces, actors,
    get clock() { return clock; },
    catalog,
    allowed,
    get heat() {
      return heat;
    },
    get active() {
      return Array.from(running.values(), (v) => v.def.id);
    },
    get ids() {
      return [...registry.keys()];
    },
  };
})();
window.World = World;

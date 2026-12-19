'use strict';
// Compile dependencies once at launch. A track may reference an earlier track only.
window.Director = (() => {
  const stories = {};
  const chaseHare = {
    actor: 'hare',
    speed: 227,
    loop: false,
    points: [
      [140, 1026],
      [610, 1025],
      [1120, 1028],
      [1740, 1020],
    ].map(([x, y]) => ({ x, y, action: 'walk', wait: 0 })),
  };
  function defaults(id) {
    if (stories[id]) return stories[id];
    const main = window.RouteActors?.templates[id];
    return !main ? [] : id === 'chase' ? [main, chaseHare] : [main];
  }
  function tracks(id, r = {}) {
    const base = defaults(r.source || id);
    if (!r.route) return base;
    return [r.route, ...(r.cast ?? base.slice(1))];
  }
  function nativeCount(id, r = {}) {
    const key = r.source || id;
    if (
      r.free ||
      !window.RouteActors.templates[key] ||
      tracks(id, r)
        .slice(0, defaults(key).length)
        .some((t) => t.rig)
    )
      return 0;
    const base = defaults(key),
      all = tracks(id, r);
    return base.every((b, i) => b.actor === all[i]?.actor) ? base.length : 0;
  }
  function resources(id, r, base) {
    const all = tracks(id, r);
    return [
      ...new Set([
        base,
        ...(all.some((a) => a.points.some((p) => p.action === 'buildSnowman')) ? ['prop.snowman'] : []),
        ...(all.some((a) => a.points.some((p) => p.action === 'swim' || p.action === 'skate'))
          ? ['lake']
          : []),
        ...all.map((s) => (People.is(s.actor) ? 'resident' : 'meadow')),
        ...all.flatMap((s) => s.points.filter((p) => p.event).map((p) => 'prop.' + p.event.item)),
      ]),
    ];
  }
  function register(d, cast) {
    stories[d.id] = cast;
    World.register({
      ...d,
      story: true,
      group: cast.some((t) => People.is(t.actor)) ? 'resident' : 'meadow',
      start() {
        throw Error('Missing cast');
      },
    });
  }
  function at(plan, t) {
    const step = plan.stages.find((st) => t < st.end) || plan.stages.at(-1);
    if (!step) return plan.spec.points[0];
    const { point: p, next: q } = step;
    if (!q) return p;
    const u = Bay.clamp((t - step.start) / (step.end - step.start));
    return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u };
  }
  function volley(c, a, b, t) {
    const u = (t % 2.8) / 1.4;
    const f = u <= 1 ? u : 2 - u;
    const near = Math.sign(b.x - a.x);
    const x = (a.x + near * 18) * (1 - f) + (b.x - near * 18) * f;
    const y = a.y * (1 - f) + b.y * f;
    const arc = 4 * f * (1 - f);
    Resident.oval(c, '#101a3055', x, y, 8 - arc * 3, 2);
    c.save();
    c.translate(x, y - 36 - arc * Math.min(84, Math.abs(b.x - a.x) * 0.42));
    c.rotate(t * 5);
    Resident.oval(c, '#863734', 0, 0, 8, 8);
    Resident.oval(c, '#f3793c', 0, 0, 7, 7);
    Resident.line(c, '#ffedc7', 2, -6, -2, 0, 0, 6, -2);
    Resident.oval(c, '#fff4dc', -3, -3, 1.7, 1.4);
    c.restore();
  }
  function banquet(c, plans, t) {
    const people = plans.filter(
      (p) => p.pose && People.is(p.spec.actor) && t >= p.start && t < p.start + p.duration && !p.pose.walking,
    );
    if (people.length < Math.max(2, plans.length - 1)) return;
    const x = people.reduce((sum, p) => sum + p.pose.x, 0) / people.length;
    const y = Math.max(...people.map((p) => p.pose.y)) + 13;
    const { oval, line, polygon } = Resident;
    const w = Math.min(plans.length, 8) * 25;
    c.save();
    c.translate(x, y);
    oval(c, '#14213040', 0, 0, w + 8, 6);
    for (const a of [18 - w, w - 18]) line(c, '#482e2b', 6, a, -24, a, 0);
    polygon(c, '#8d2534', -w, -26, w, -26, w, -9, -w, -9);
    polygon(c, '#ffe8ce', -w + 6, -32, w - 6, -32, w, -23, -w, -23);
    line(c, '#ffbb6f', 2, -w, -13, w, -13);
    for (let i = -w + 12; i < w; i += 25) {
      oval(c, '#f7d295', i, -18, 2, 2);
      if (Math.abs(i) < 17) continue;
      oval(c, '#fbfaf8', i, -27, 10, 3);
      oval(c, '#bd6036', i, -29, 7, 3);
      oval(c, '#f9c66e', i - 2, -31, 4, 2);
      if (i % 2) {
        line(c, '#fff3ca', 3, i + 10, -27, i + 10, -39);
        oval(c, '#ffaf4f', i + 10, -42, 2, 3 + Math.sin(t * 6 + i));
      }
    }
    oval(c, '#a06834', 0, -37, 11, 11);
    oval(c, '#ecb755', -3, -39, 6, 7);
    line(c, '#583931', 3, -9, -49, 9, -49);
    line(c, '#b0713b', 3, 8, -35, 16, -37);
    c.restore();
  }
  function create(def, r, s, w, original) {
    const id = def.id;
    const rawTracks = tracks(id, r);
    const all = def.arrange ? def.arrange(structuredClone(rawTracks), s) : rawTracks;
    if (!all.length || (!r.route && !def.story)) return def.start(s, w);
    const native = nativeCount(id, r);
    const plans = [],
      events = [];
    for (const [i, raw] of all.entries()) {
      const spec = structuredClone(raw);
      spec.variant = i;
      if (i && spec.actor === 'resident' && !spec.persona && !spec.rig) spec.persona = People.guest(id, i);
      if (spec.actor === 'cat' && !r.route)
        spec.speed *= Math.min(1.5, Math.max(0.5, Number(Display.prefs.cat?.activity) || 1));
      const leader = plans[spec.target ?? 0];
      let start = spec.delaySec || 0;
      if (leader && i >= native) {
        const target = leader.spec.points;
        const cue = Math.min(target.length - 1, Math.max(0, spec.cue || 0));
        if (spec.link === 'after') start += leader.start + leader.duration;
        if (spec.link === 'signal') start += leader.start + leader.arrivals[cue];
        if (spec.link === 'follow') {
          start += leader.start;
          const dy = spec.gap ?? 18;
          spec.points = target.map((p) => ({
            x: p.x,
            y: Bay.clamp(p.y + dy, 0, 1080),
            wait: p.wait,
            action: 'walk',
          }));
          spec.loop = leader.spec.loop;
          spec.speed = leader.spec.speed;
        }
        if (spec.link === 'meet') {
          const end = spec.points.at(-1);
          end.x = Bay.clamp(target[cue].x + (spec.gap ?? 30), 0, 1920);
          end.y = target[cue].y;
          const arrival = RouteActors.itinerary(spec, s).arrivals.at(-1);
          start += Math.max(0, leader.start + leader.arrivals[cue] - arrival);
        }
      }
      const plan = { spec, start, ...RouteActors.itinerary(spec, s) };
      if (i < native && spec.actor === 'resident') plan.start += Resident.startDoor;
      plans.push(plan);
      if (i >= native)
        for (const stage of plan.stages) {
          if (stage.next || stage.point.action !== 'buildSnowman' || !People.is(spec.actor)) continue;
          events.push({
            op: 'place',
            item: 'snowman',
            at: plan.start + stage.start + 0.957 * (stage.end - stage.start),
            x: stage.point.x + 29 * (stage.point.facing || stage.direction),
            y: stage.point.y,
            i,
          });
          spec.timelineSnowman = true;
        }
      spec.onPose = (pose) => {
        plan.pose = pose;
      };
      def.prepare?.(spec, i, plan, s);
      for (const [j, p] of spec.points.entries()) {
        if (
          !p.event ||
          !Props.items[p.event.item] ||
          (p.condition && !World.matches({ when: [p.condition] }, s))
        )
          continue;
        if (p.event.item === 'lantern' && p.event.op === 'carry')
          spec.holdsLantern = () => held.get('lantern') === i;
        const settingDown = p.event.item === 'lantern' && p.event.op === 'place' && p.action === 'lantern';
        const facing = p.facing || plan.stages.find((st) => st.start === plan.arrivals[j])?.direction || 1;
        events.push({
          ...p.event,
          x: p.x + (settingDown ? facing * 20 : 0),
          y: p.y,
          at:
            start +
            plan.arrivals[j] +
            Math.min(0.5, p.wait * 0.45) +
            (i < native && spec.actor === 'resident' ? Resident.startDoor : 0),
          i,
        });
      }
      if (i >= native) plan.actor = RouteActors.create(spec, s, w);
    }
    const shape = ({ actor, speed, loop, points }) => JSON.stringify([actor, speed, loop, points]);
    const changed = native && defaults(r.source || id).some((spec, i) => shape(spec) !== shape(all[i]));
    const nativeScene =
      all[0].actor === 'resident'
        ? { ...s, outfitSpec: plans[0].spec }
        : native
          ? { ...s, animalTracks: all }
          : s;
    const originalActor = native
      ? original.start(nativeScene, w, changed ? plans.slice(0, native).map((p) => p.spec) : undefined)
      : !def.custom && !def.story && !RouteActors.templates[id]
        ? def.start(s, w)
        : null;
    const originalStart = native ? plans[0].spec.delaySec || 0 : 0;
    const order = plans.slice(native);
    const games = plans.filter((p) => p.spec.points.some((v) => v.action === 'play'));
    const duration = Math.max(...plans.map((p) => p.start + p.duration));
    let ended = false,
      cursor = 0;
    events.sort((a, b) => a.at - b.at);
    const held = new Map(),
      initial = Display.preview && events.length ? Props.snapshot() : null;
    let previous = -1;
    function advance(t) {
      if (t < previous && initial) {
        Props.restore(initial);
        cursor = 0;
        held.clear();
      }
      previous = t;
      while (cursor < events.length && events[cursor].at <= t) {
        const e = events[cursor++];
        if (e.op === 'carry') {
          Props.change(e.item, 'remove', e.x, e.y);
          held.set(e.item, e.i);
        } else if (e.op === 'give') {
          if (held.get(e.item) === e.i && plans[e.to] && e.to !== e.i) {
            const other = plans[e.to],
              pos = at(other, e.at - other.start);
            if (
              e.at >= other.start &&
              e.at <= other.start + other.duration &&
              Math.hypot(pos.x - e.x, pos.y - e.y) < 105
            )
              held.set(e.item, e.to);
          }
        } else {
          held.delete(e.item);
          Props.change(e.item, e.op, e.x, e.y);
        }
      }
    }
    function release(i) {
      const p = plans[i],
        pos = p.pose || at(p, p.duration);
      for (const [item, owner] of held)
        if (owner === i) {
          Props.change(item, 'place', pos.x, pos.y);
          held.delete(item);
        }
    }
    return {
      duration: originalActor ? undefined : duration,
      writeProps(result) {
        for (const [item, i] of held) {
          const p = plans[i],
            pos = p.pose || at(p, previous - p.start);
          result[item] = { x: pos.x, y: pos.y, on: true };
        }
      },
      finish() {
        for (let i = 0; i < plans.length; i++) release(i);
      },
      draw(c, state, t, dt, world) {
        advance(t);
        let alive = false;
        if (originalActor && !ended) {
          if (t >= originalStart) {
            c.save();
            try {
              ended = originalActor.draw(c, state, t - originalStart, dt, world) === false;
            } finally {
              c.restore();
            }
            if (ended) for (let i = 0; i < native; i++) release(i);
          }
          alive = !ended;
        }
        def.backdrop?.(c, state, plans, t);
        if (order.length > 1) {
          for (const plan of order) {
            const age = t - plan.start;
            const stage = plan.stages.find((st) => age >= st.start && age < st.end);
            plan.ground = stage
              ? stage.point.y +
                (stage.next
                  ? (stage.next.y - stage.point.y) * RouteActors.motion(stage, age - stage.start)[0]
                  : 0)
              : 0;
          }
          order.sort((a, b) => a.ground - b.ground || a.spec.variant - b.spec.variant);
        }
        for (const p of order) {
          const i = p.spec.variant,
            age = t - p.start;
          if (age < 0) {
            alive = true;
            continue;
          }
          c.save();
          try {
            if (p.actor.draw(c, state, age, dt, world) !== false) alive = true;
            else release(i);
          } finally {
            c.restore();
          }
        }
        if (def.banquet) banquet(c, plans, t);
        def.foreground?.(c, state, plans, t);
        let player;
        for (const p of games)
          if (t >= p.start && t < p.start + p.duration && p.pose?.action === 'play') {
            if (player) {
              volley(c, player, p.pose, t);
              player = null;
            } else player = p.pose;
          }
        for (const [item, i] of held) {
          const p = plans[i],
            pos = p.pose || at(p, t - p.start);
          if (item === 'lantern' && p.pose?.handLamp) continue;
          const person = People.is(p.spec.actor);
          Props.carry(
            c,
            state,
            item,
            pos.x + (pos.direction || 1) * (person ? 14 : 18),
            pos.y - (person ? 26 : 16),
            person ? 0.7 : 0.45,
          );
        }
        return alive;
      },
    };
  }
  return { defaults, tracks, register, create, resources, nativeCount, stories };
})();

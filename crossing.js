'use strict';
// Messages contain only a display id, timing, an invitation key and wardrobe number.
// Each display renders its own actors. Neither profile needs to write another's journal.
window.Crossing = (() => {
  const peers = new Map();
  let channel,
    self,
    job,
    at = 0,
    due = 0,
    pulse = 0,
    busy = false,
    available = false,
    weather,
    world,
    previous = '',
    lastFrame = 0;
  const now = () => Date.now();
  const outfit = (set) => Object.fromEntries(Object.keys(Wardrobe.styles).map((k) => [k, { set }]));
  const suit = () => Number(Display.prefs.neighbourSuit ?? Display.variant) % Wardrobe.sets.length;
  const accepts = (id) => !Display.prefs.neighbourTarget || Display.prefs.neighbourTarget === id;
  const gap = () => Math.max(1, Number(Display.prefs.visitMinutes) || 8) * 60000;
  const point = ([x, y, action = 'walk', wait = 0]) => ({ x, y, action, wait });
  function side(id) {
    const position = (id) =>
      Display.prefs.screenLayout?.[id] || { x: +id.split(',')[0], y: +id.split(',')[1] };
    const { x, y } = position(self),
      { x: a, y: b } = position(id);
    return (a > x || (a === x && b > y)) !== Display.mirrored ? 1 : -1;
  }
  function road(id, edge = side(id)) {
    return (
      edge > 0
        ? [
            [1417, 804],
            [1496, 846],
            [1620, 949],
            [1810, 991],
            [1920, 1011],
          ]
        : [
            [1417, 804],
            [1330, 882],
            [1130, 952],
            [930, 1005],
            [660, 1021],
            [175, 1014],
            [0, 1011],
          ]
    ).map(point);
  }
  function walk(back) {
    const points = Trips.journey(road(job.host), back, back ? job.homeAction : job.before);
    const travelParty = Invitations[job.scene]?.travelParty;
    job.actor = travelParty
      ? travelParty(points, back, weather, world, World.rules(job.scene))
      : RouteActors.create(
          {
            actor: 'resident',
            persona: job.persona,
            traveller: Trips.cargo(job.scene),
            outfit: outfit(job.set),
            speed: 93,
            loop: false,
            points,
          },
          weather,
          world,
        );
    job.time = 0;
    job.phase = back ? 'home' : 'depart';
  }
  function send(type, details = {}) {
    channel?.postMessage({ type, id: self, stamp: now(), ticket: job?.ticket, ...details });
  }
  function stop() {
    if (job) {
      send('end');
      due =
        now() +
        (['offer', 'gather'].includes(job.phase)
          ? 5000 + Math.random() * 3000
          : gap() * (0.88 + 0.24 * Math.random()));
      job = null;
    }
  }
  function choose(s) {
    const selected = Display.prefs.visitChoice;
    const eligible = (id) => {
      const d = Invitations[id],
        r = World.rules(id);
      if (!d || !World.visitAllowed(id, s)) return false;
      if (!r.route) return true;
      const tracks = Director.tracks(id, r);
      return (
        tracks.length >= 2 &&
        tracks[0].actor === 'resident' &&
        (d.travelParty
          ? tracks.length >= 3 &&
            tracks.slice(1, 3).every((t) => People.kids.includes(t.actor) || t.actor === 'resident')
          : tracks[1].actor === 'resident')
      );
    };
    if (selected) return eligible(selected) ? selected : null;
    if (s.holiday === 'pumpkins' && eligible('trip_candy')) return 'trip_candy';
    const ids = Object.keys(Invitations).filter(eligible);
    const feast = ids.filter((id) => id.startsWith('feast_'));
    const pool = feast.length ? feast : ids.filter((id) => id !== previous);
    return pool[Math.floor(Math.random() * pool.length)] || ids[0];
  }
  function welcome() {
    const r = World.rules(job.scene);
    const tracks = structuredClone(Director.tracks(job.scene, r));

    const guests = [...job.guests.values()].filter((v) => v.arrived);
    if (!guests.length) return stop();
    const cast = tracks;
    cast[0].outfit = { ...outfit(suit()), ...cast[0].outfit };
    const party = Invitations[job.scene].travelParty;
    const visitors = party ? cast.slice(1, 3).map(() => guests[0]) : guests;
    visitors.forEach(({ id, set, persona }, j) => {
      const a = cast[j + 1];
      if (!a) return;
      if (!party) {
        a.persona = persona;
        a.outfit = { ...outfit(set), ...a.outfit };
        a.traveller = Trips.cargo(job.scene);
      }
      const meeting = a.points.findIndex((p) => p.action !== 'walk' || p.wait);
      const edge = road(id).at(-1);
      const via =
        side(id) > 0
          ? [[1615, 985]]
          : [
              [535, 1021],
              [933, 1002],
            ];
      if (meeting > 0) {
        const target = a.points[meeting];
        if (party) {
          for (const p of via) p[1] += j * 20;
          via.push(
            [side(id) > 0 ? 1510 - j * 25 : 1170 - j * 20, 914 + j * 22],
            [1390 - j * 27, 860 + j * 14],
          );
        }
        if (target.x < 840) via.push([780, 995]);
        a.points = [edge, ...via.map(point), ...a.points.slice(meeting)];
        a.loop = true;
      } else a.points[0] = edge;
    });
    const times = cast.map((a) => {
      const plan = RouteActors.itinerary(a, weather);
      const j = a.points.findIndex((p) => p.action !== 'walk' || p.wait > 0);
      return plan.arrivals[Math.max(0, j)] || 0;
    });
    cast.forEach((a, i) => {
      if (!party && (!a.link || a.link === 'parallel')) a.delaySec = Math.max(...times) - times[i];
    });
    job.actor = Director.create(
      { ...Invitations[job.scene], story: true },
      { ...r, route: cast[0], cast: cast.slice(1) },
      weather,
      world,
    );
    job.phase = 'together';
    job.time = 0;
    previous = job.scene;
    send('welcome');
  }
  function receive({ data: m }) {
    if (
      !m ||
      m.id === self ||
      typeof m.id !== 'string' ||
      !/^[-\d]+,[-\d]+$/.test(m.id) ||
      Math.abs(now() - m.stamp) > 5000 ||
      now() - lastFrame > 2500
    )
      return;
    if (m.type === 'pulse') {
      peers.set(m.id, m);
      return;
    }
    if (
      m.type === 'invite' &&
      Array.isArray(m.targets) &&
      m.targets.includes(self) &&
      !job &&
      available &&
      !busy &&
      accepts(m.id) &&
      Invitations[m.scene] &&
      (!Invitations[m.scene].travelParty || weather.holiday === 'pumpkins') &&
      World.rules(m.scene).enabled !== false
    ) {
      job = {
        ...Trips.travel(m.scene, m),
        ticket: m.ticket,
        phase: 'offer',
        host: m.id,
        scene: m.scene,
        set: suit(),
        persona: People.home(),
        start: now(),
      };
      send('yes', { set: job.set, persona: job.persona });
      return;
    }
    if (!job || m.ticket !== job.ticket) return;
    if (job.host === self) {
      if (m.type === 'yes' && job.phase === 'gather' && job.targets.includes(m.id)) {
        job.guests.set(m.id, {
          id: m.id,
          set: m.set,
          persona: People.adults.includes(m.persona) ? m.persona : People.guest(m.id),
        });
        send('go', { to: m.id });
      }
      if (m.type === 'arrived' && job.guests.has(m.id)) job.guests.get(m.id).arrived = true;
      if (m.type === 'end') job.guests.delete(m.id);
    } else if (m.id === job.host) {
      if (m.type === 'go' && m.to === self && job.phase === 'offer') walk(false);
      if (m.type === 'end') {
        if (job.phase === 'away') walk(true);
        else if (job.phase === 'depart') job.returnEarly = true;
        else if (job.phase === 'offer') stop();
      }
    }
  }
  function update(s, w, occupied) {
    if (Display.preview || typeof BroadcastChannel === 'undefined') return;
    const n = now();
    if (self !== Display.id) {
      stop();
      peers.clear();
      self = Display.id;
      due = n + 17000 + Math.random() * 16000;
    }
    if (!s.happenings || Display.prefs.neighbours === false) {
      stop();
      channel?.close();
      channel = null;
      return;
    }
    if (!channel) {
      try {
        channel = new BroadcastChannel('quiet-bay-visits-v1');
        channel.onmessage = receive;
      } catch {
        return;
      }
    }
    weather = s;
    world = w;
    busy = occupied;
    lastFrame = n;
    available =
      s.wind < 12 && s.kind !== 'storm' && (s.feast || (s.date.getHours() >= 7 && s.date.getHours() < 23));
    if (n < at) return;
    at = n + 400;
    if (n >= pulse) {
      pulse = n + 1150;
      send('pulse', { free: !!available && !busy && !job, target: Display.prefs.neighbourTarget || '', due });
      for (const [id, p] of peers) if (n - p.stamp > 4900) peers.delete(id);
    }
    if (job) {
      if (job.phase === 'offer') {
        if (n - job.start > 5000) return stop();
        send('yes', { set: job.set, persona: job.persona });
      }
      if (
        job.phase === 'away' &&
        (!peers.has(job.host) || (n - job.start > 12000 && peers.get(job.host).ticket !== job.ticket))
      )
        walk(true);
      if (job.phase === 'gather' && n - job.start > 1600) {
        if (!job.guests.size) {
          if (n - job.start > 4500) return stop();
          send('invite', {
            ...Trips.travel(job.scene, World.rules(job.scene)),
            targets: job.targets,
            scene: job.scene,
          });
          return;
        }
        if ([...job.guests.values()].every((v) => v.arrived) || n - job.start > 54000) welcome();
      }
      return;
    }
    if (!available || busy || n < due || !peers.size) return;
    const free = [...peers.values()].filter(
      (p) => p.free && accepts(p.id) && (!p.target || p.target === self),
    );
    if (!free.length || free.some((p) => p.due < due || (p.due === due && p.id < self))) return;
    const scene = choose(s);
    if (!scene) {
      due = n + 20000;
      return;
    }
    const group = scene.startsWith('feast_');
    free.sort((a, b) => a.due - b.due);
    const targets = group
      ? free.slice(0, Director.tracks(scene, World.rules(scene)).length - 1).map((p) => p.id)
      : [free[Math.floor(Math.random() * free.length)].id];
    job = {
      host: self,
      phase: 'gather',
      ticket: self + '/' + n,
      scene,
      targets,
      guests: new Map(),
      start: n,
    };
    send('invite', { ...Trips.travel(job.scene, World.rules(job.scene)), targets, scene });
  }
  function draw(c, s, dt) {
    if (!job?.actor) return;
    job.time += dt * (job.phase === 'together' ? World.rules(job.scene).rate || 1 : 1);
    c.save();
    try {
      if (job.actor.draw(c, s, job.time, dt, world) !== false) return;
      job.actor.finish?.();
      job.actor = null;
      if (job.phase === 'depart') {
        job.phase = 'away';
        if (job.returnEarly || !peers.has(job.host)) walk(true);
        else send('arrived');
      } else {
        if (job.phase === 'together') World.visited(job.scene);
        stop();
      }
    } catch (e) {
      stop();
      console.error('Visit interrupted', e);
    } finally {
      c.restore();
    }
  }
  return {
    rehearsal(d, rule, s, w, leg) {
      const points = Trips.journey(
        road(null, Display.mirrored ? -1 : 1),
        leg === 'homeAction',
        Trips.travel(d.id, rule)[leg],
      );
      if (d.travelParty) return d.travelParty(points, leg === 'homeAction', s, w, rule);
      return RouteActors.create(
        {
          actor: 'resident',
          traveller: Trips.cargo(d.id),
          outfit: outfit(suit()),
          speed: 93,
          loop: false,
          points,
        },
        s,
        w,
      );
    },
    update,
    draw,
    get busy() {
      return !!job;
    },
    get state() {
      return { self, peers: peers.size, phase: job?.phase, scene: job?.scene };
    },
  };
})();

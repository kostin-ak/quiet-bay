'use strict';
(() => {
  const { line, oval, polygon, span } = Resident;
  const point = ([x, y, action = 'walk', wait = 0, facing]) => ({ x, y, action, wait, facing });
  const sweets = ['#ff5682', '#65f4ea', '#ffe168', '#b89afa'];
  function sweet(c, x, y, i) {
    const color = sweets[i % 4];
    polygon(c, color, x - 5, y - 3, x + 5, y + 3, x + 5, y - 3, x - 5, y + 3);
    oval(c, color, x, y, 3, 2.6);
    line(c, '#fff9cc', 1.2, x, y - 2, x - 1, y + 1);
  }
  function bucket(full, i) {
    return (c, p, x, y) => {
      line(c, '#e6a758', 1.5, x - 7, y + 7, x, y, x + 7, y + 7);
      oval(c, '#bf461f', x, y + 12, 9, 7);
      oval(c, '#ff9021', x, y + 12, 6, 7);
      oval(c, '#502131', x, y + 7, 8, 2.7);
      for (const d of [-1, 1]) oval(c, '#5d2137', x + d * 3, y + 11, 1.2, 1.4);
      line(c, '#5d2137', 1.6, x - 3, y + 14, x, y + 16, x + 3, y + 14);
      if (full) {
        sweet(c, x - 3, y + 5, i);
        sweet(c, x + 3, y + 4, i + 1);
      }
    };
  }
  function child(spec, i, filledAt, prank = false) {
    spec.variant = i;
    if (!People.kids.includes(spec.actor)) spec.actor = i === 1 ? 'witchkid' : 'batkid';
    spec.rig = false;
    const empty = bucket(false, i),
      full = bucket(true, i);
    spec.perform = (pose, t, stage) => {
      // The character profile sets height, stride and footprint size.
      if (!stage.next && !['wave', 'jump', 'walk'].includes(pose.action)) return;
      const ask = stage.next ? 0 : pose.beat;
      const boo = prank && i === 1 && ask ? Math.sin(Math.PI * Bay.clamp((pose.age - 0.65) / 0.74)) : 0;
      pose.y -= boo * 15;
      pose.hand = [11 + ask * 7, -15 - ask * 13 - boo * 14 + pose.walking * 2 * Math.sin(t * 7)];
      pose.prop = t >= filledAt ? full : empty;
    };
  }
  // Both children make the trip, including the departure and the walk home on the sending display.
  function travelParty(points, back, s, w, rule) {
    const tracks = Director.tracks('trip_candy', rule);
    const kids = tracks.slice(1, 3).map((track, j) => {
      const spec = { actor: track.actor, points, speed: 98, loop: false, outfit: track.outfit };
      child(spec, j + 1, back ? 0 : Infinity);
      return RouteActors.create(spec, s, w);
    });
    const duration = Math.max(...kids.map((kid, j) => kid.duration + j * 0.62));
    return {
      duration,
      draw(c, state, t, dt, world) {
        if (t >= duration) return false;
        kids.forEach((kid, j) => {
          if (t >= j * 0.62) kid.draw(c, state, t - j * 0.62, dt, world);
        });
        return true;
      },
    };
  }
  function cast() {
    return [
      [
        'Хозяин',
        43,
        [
          [1417, 804],
          [1418, 819, 'wave', 10, -1],
        ],
      ],
      [
        'Старший ребёнок',
        95,
        [
          [1920, 1011],
          [1660, 974],
          [1540, 918],
          [1396, 857],
          [1374, 832, 'wave', 10, 1],
        ],
      ],
      [
        'Младший ребёнок',
        95,
        [
          [1920, 1011],
          [1654, 995],
          [1518, 933],
          [1368, 872],
          [1342, 847, 'wave', 10, 1],
        ],
      ],
    ].map(([label, speed, coords], i) => ({
      actor: ['resident', 'witchkid', 'batkid'][i],
      label,
      speed,
      loop: true,
      points: coords.map(point),
    }));
  }
  const meeting = (plan) => plan.stages.find((stage) => !stage.next);
  function arrange(tracks, s) {
    const participants = tracks.slice(0, 3);
    const times = participants.map((a) => meeting(RouteActors.itinerary(a, s))?.start ?? 0);
    const latest = Math.max(...times);
    participants.forEach((a, i) => {
      if (!a.link || a.link === 'parallel') a.delaySec = latest - times[i] + (a.delaySec || 0);
    });
    return tracks;
  }
  function entry(c, s, plans, t) {
    const host = plans[0];
    if (Math.hypot(host.spec.points[0].x - 1417, host.spec.points[0].y - 804) > 20) return;
    const age = t - host.start;
    const open = span(age, -0.5, 0.15) * (1 - span(age, host.duration - 0.35, host.duration + 0.3));
    if (open > 0) Resident.drawDoor(c, s, open);
  }
  function toss(c, s, plans, t) {
    const host = plans[0],
      p = host.pose;
    if (!p || p.action !== 'wave') return;
    for (let i = 1; i < Math.min(3, plans.length); i++) {
      const q = plans[i].pose;
      if (!q || q.action !== 'wave' || Math.hypot(p.x - q.x, p.y - q.y) > 110) continue;
      const u = (p.age - i * 3) / 0.85;
      if (u < 0 || u > 1) continue;
      const x = p.x + p.direction * 21 * p.scale,
        y = p.y - 23 * p.scale;
      const end = q.x + q.direction * 18 * q.scale;
      sweet(c, x + (end - x) * u, y + (q.y - 21 * q.scale - y) * u - 96 * u * (1 - u), i);
    }
  }
  function register(id, title, trip, scare) {
    const d = {
      id,
      title,
      trip,
      story: true,
      festival: 'pumpkins',
      theme: 'Хэллоуин',
      sample: [10, 20, 'clear'],
      condition:
        'Хэллоуин с 16 до 23 часов, без грозы, ветер слабее 12 м/с.' + (trip ? ' Нужен соседний экран.' : ''),
      when: (s) =>
        s.holiday === 'pumpkins' &&
        s.date.getHours() >= 16 &&
        s.date.getHours() < 23 &&
        s.kind !== 'storm' &&
        s.wind < 12,
      delay: scare ? [65, 100] : [10, 22],
      cooldown: [280, 420],
      before: 'wave',
      homeAction: 'jump',
      host: 'wave',
      guest: 'wave',
      shared: 'wave',
      arrange,
      backdrop: entry,
      foreground: toss,
      prepare(spec, i, plan) {
        if (i > 2 || !People.is(spec.actor)) return;
        const at = meeting(plan)?.start ?? Infinity;
        if (i) return child(spec, i, at + i * 3 + 0.85, scare);
        spec.perform = (pose, t, stage) => {
          if (stage.next || pose.action !== 'wave') return;
          const age = pose.age;
          const recoil = scare ? Math.sin(Math.PI * Bay.clamp((age - 1) / 0.84)) : 0;
          pose.x -= pose.direction * recoil * 9;
          pose.y -= recoil * 8;
          pose.bend = 0.22 * pose.beat - 0.6 * recoil;
          const reach = Math.max(0, 1 - Math.min(Math.abs(age - 3), Math.abs(age - 6)) / 0.75);
          if (age < 8) {
            pose.hand = [12 + 9 * reach, -21 - 2 * reach - 19 * recoil];
            pose.prop = (c, p, x, y) => {
              oval(c, '#88422a', x, y + 3, 10, 5);
              oval(c, '#f0b363', x, y, 11, 3);
              for (let n = 0; n < 4; n++) sweet(c, x - 6 + n * 4, y - 2 - (n % 2) * 3, n);
            };
          }
        };
      },
    };
    if (trip) {
      d.travelParty = travelParty;
      Invitations[id] = d;
      Trips.ids.push(id);
    }
    Director.register(d, cast());
  }
  register('candy_door', 'Сладость или гадость', false, false);
  register('candy_boo', 'Розыгрыш у крыльца', false, true);
  register('trip_candy', 'За конфетами к соседям', true, true);
})();

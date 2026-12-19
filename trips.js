'use strict';
// A trip is only scheduled by the cross-display handshake. Its central act can also
// be rehearsed in Studio. Compile the cast only for selected outings.
window.Trips = (() => {
  const sites = {
    pier: [746, 958, 'Причал'],
    shore: [1110, 970, 'У воды'],
    yard: [1336, 905, 'Двор'],
    meadow: [1038, 1003, 'Поляна'],
    woods: [1640, 969, 'Опушка'],
    garden: [1412, 979, 'У грядок'],
    hill: [1510, 840, 'Склон'],
    porch: [1383, 836, 'Крыльцо'],
  };
  const day = (s) => s.night < 0.42 && ['clouds', 'clear'].includes(s.kind);
  const conditions = {
    day: [[5, 13], 'Сухой день', day],
    summer: [[7, 13], 'Летний день', (s) => day(s) && s.month >= 6 && s.month <= 8],
    winter: [[1, 13], 'Зимний день', (s) => day(s) && [1, 2, 12].includes(s.month)],
    spring: [[5, 13], 'Весенний день', (s) => day(s) && s.month >= 3 && s.month <= 5],
    autumn: [[9, 13], 'Осенний день', (s) => day(s) && s.month >= 9 && s.month <= 11],
    evening: [
      [12, 19],
      'Вечер',
      (s) => s.date.getHours() >= 17 && s.date.getHours() < 23 && ['clear', 'clouds'].includes(s.kind),
    ],
    rain: [[7, 12, 'rain'], 'Дождь днём', (s) => s.kind === 'rain' && s.night < 0.5],
    fog: [[9, 11, 'fog'], 'Туман днём', (s) => s.kind === 'fog' && s.night < 0.5],
    snow: [[1, 12, 'snow'], 'Снегопад днём', (s) => s.kind === 'snow' && s.night < 0.5],
    clear: [[6, 12], 'Ясный день', (s) => s.kind === 'clear' && day(s)],
  };
  const actions = new Set([
    'wave',
    'tea',
    'feed',
    'look',
    'jump',
    'lantern',
    'sniff',
    'shovel',
    ...Object.keys(Visitors.actions),
    ...Object.keys(Pastimes.actions),
  ]);
  const point = ([x, y, action = 'walk', wait = 0, facing = 0]) => ({ x, y, action, wait, facing });
  const water = new Set(['bottle', 'paperBoat', 'visit_fisher']);
  const ids = [];
  function cast(d) {
    const [x, y] = sites[d.place];
    const pair = [false, true].map((guest) => {
      const entry = guest
        ? [
            [1920, 1011],
            [1630, 992],
          ]
        : [
            [1417, 804],
            [1382, 846],
          ];
      if (d.place === 'pier') entry.push([1210, 954], [935, 1006], [781, 998]);
      else if (x < 1200) entry.push([1270, 947]);
      const a = guest ? d.guest : d.host,
        f = guest ? -1 : 1;
      const start = x + (guest ? (d.place === 'pier' ? 40 : 54) : 0);
      const end = x + (guest ? (d.shared === 'snowToss' ? 178 : d.place === 'pier' ? 40 : 55) : 0);
      const points = [
        ...entry,
        [start, y, 'wave', guest ? 1.7 : 1.4, f],
        [start, y, a, guest ? 7.7 : 8, water.has(a) ? -1 : f],
        [end, y, d.shared, 10, water.has(d.shared) ? -1 : f],
        [end, y, 'wave', 1.6, f],
      ].map(point);
      return {
        actor: 'resident',
        traveller: guest && cargo(d.id),
        label: guest ? 'Гость с другого экрана' : 'Хозяин',
        speed: guest ? 78 : 55,
        loop: true,
        points,
      };
    });
    const arrival = pair.map((t) =>
      t.points
        .slice(1, -3)
        .reduce((sum, p, i) => sum + Math.hypot(p.x - t.points[i].x, p.y - t.points[i].y) / t.speed, 0),
    );
    pair.forEach((t, i) => (t.delaySec = Math.max(...arrival) - arrival[i]));
    return pair;
  }
  function series(key, theme, climate, place, rows) {
    const [sample, description, when] = conditions[climate];
    for (const [i, [title, before, host, guest, shared, after]] of rows.entries()) {
      const id = 'trip_' + key + '_' + (i + 1);
      if (![before, host, guest, shared, after].every((a) => actions.has(a)))
        throw Error('Unknown trip action: ' + title);
      const open = [host, guest, shared].some((a) => water.has(a));
      const venue = open ? 'pier' : place;
      const d = {
        id,
        title,
        theme,
        place: venue,
        host,
        guest,
        shared,
        before,
        homeAction: after,
        trip: true,
        story: true,
        sample,
        condition:
          theme +
          ' · ' +
          sites[venue][2] +
          '. ' +
          description +
          (open ? ', открытая вода' : '') +
          '. Нужен соседний экран.',
        when: (s) => when(s) && (!open || !s.frozen),
        group: 'resident',
        start() {
          throw Error('Trip needs a cast');
        },
      };
      ids.push(id);
      Invitations[id] = d;
      Object.defineProperty(Director.stories, id, {
        enumerable: true,
        configurable: true,
        get() {
          const value = cast(d);
          Object.defineProperty(Director.stories, id, { value, enumerable: true });
          return value;
        },
      });
      World.register(d);
    }
  }
  function travel(id, r = {}) {
    const d = Invitations[id];
    if (!d?.trip) return {};
    return {
      before: actions.has(r.before) ? r.before : d.before,
      homeAction: actions.has(r.homeAction) ? r.homeAction : d.homeAction,
    };
  }
  function journey(points, back, action) {
    if (back) points.reverse();
    if (!actions.has(action)) return points;
    const stop = point([1400, 837, action, 4.5, back ? 1 : -1]);
    if (water.has(action)) {
      const lane = [
        [1230, 948],
        [930, 1003],
        [778, 993],
        [754, 951, action, 5, -1],
      ].map(point);
      points.splice(back ? points.length - 1 : 1, 0, ...lane, ...lane.slice(0, -1).reverse());
    } else points.splice(back ? points.length - 1 : 1, 0, stop);
    return points;
  }
  function cargo(id) {
    return id.startsWith('trip_nature_') ? 'herbs' : id.startsWith('trip_craft_') ? 'tools' : 'letter';
  }
  return { series, ids, actions, travel, journey, cargo };
})();

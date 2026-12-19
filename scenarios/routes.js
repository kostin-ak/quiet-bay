'use strict';
(() => {
  const actions = new Set([
    'buildSnowman',
    ...Object.keys(Visitors.actions),
    ...Object.keys(Pastimes.actions),
    'walk',
    'wave',
    'tea',
    'lantern',
    'feed',
    'play',
    'swim',
    'skate',
    'ski',
    'sledRide',
    'sow',
    'water',
    'harvest',
    'weed',
    'fertilize',
    'rake',
    'grill',
    'look',
    'paintBay',
    'shovel',
    'stoke',
    'sniff',
    'drink',
    'jump',
    'habit',
    'sit',
    'groom',
    'sleep',
    'pounce',
  ]);
  const actors = new Set(['resident', 'fox', 'hare', 'wolf', ...Object.keys(Fauna.names)]);
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => {
    const f = clamp(x);
    return f * f * (3 - 2 * f);
  };
  const blend = (a, b, f) => a + (b - a) * f;
  const silentWorld = { track() {} };
  const door = [1417, 804];
  const yard = [door, [1390, 819], [1410, 841], [1361, 861]];
  const yardEnd = [1294, 879];

  function template(actor, speed, loop, coordinates) {
    return {
      actor,
      speed,
      loop,
      points: coordinates.map(([x, y, action = 'walk', wait = 0]) => ({ x, y, action, wait })),
    };
  }

  const templates = {
    shovel: template('resident', 29, true, [
      door,
      [1382, 813],
      [1354, 820, 'shovel', 2.7],
      [1392, 832, 'shovel', 2.7],
      [1430, 846, 'shovel', 2.7],
      [1395, 858, 'shovel', 2.7],
      [1345, 871, 'shovel', 2.7],
      [1290, 880, 'shovel', 2.7],
    ]),
    firewood: template('resident', 23, true, [door, [1478, 812], [1537, 817], [1594, 800, 'stoke', 2.3]]),
    tea: template('resident', 24, true, [door, [1467, 819], [1510, 821, 'tea', 17]]),
    seeds: template('resident', 32, true, [...yard, [...yardEnd, 'feed', 15]]),
    lantern: template('resident', 37, true, [...yard, yardEnd, [1188, 916], [1098, 951, 'lantern', 9]]),
    lookout: template('resident', 43, true, [
      ...yard,
      yardEnd,
      [1198, 912],
      [1040, 968],
      [877, 1000],
      [778, 991],
      [774, 903, 'look', 14],
    ]),
    fox: template('fox', 151, false, [
      [148, 1024],
      [523, 1033],
      [923, 1024, 'look', 1.65],
      [1321, 1024],
      [1772, 1032],
    ]),
    hare: template('hare', 117, false, [
      [1772, 1032],
      [1321, 1024],
      [976, 1024, 'look', 1.3],
      [523, 1033],
      [148, 1024],
    ]),
    chase: template('wolf', 218, false, [
      [148, 1026],
      [600, 1032],
      [1040, 1019],
      [1388, 1027, 'sniff', 2.33],
      [1772, 1032],
    ]),
  };

  function itinerary(spec, scene) {
    const clips = window.BayRigs?.models.get(spec.actor)?.clips;
    const supported = (a) => actions.has(a) || clips?.has(a);
    const speed = Number.isFinite(spec.speed) && spec.speed > 0 ? spec.speed : 60;
    const points = (Array.isArray(spec.points) ? spec.points : [])
      .filter((point) => Number.isFinite(point?.x) && Number.isFinite(point?.y))
      .map((point) => ({
        setLamp: point.event?.item === 'lantern' && point.event.op === 'place',
        facing: point.facing,
        x: point.x,
        y: point.y,
        action: supported(point.action) ? point.action : 'walk',
        wait:
          point.condition && !World.matches({ when: [point.condition] }, scene)
            ? 0
            : Number.isFinite(point.wait)
              ? Math.max(0, point.wait)
              : supported(point.action) && point.action !== 'walk'
                ? 1.5
                : 0,
      }));
    if (spec.loop) {
      const backwards = points
        .slice(0, -1)
        .reverse()
        .map((point) => ({ ...point, action: 'walk', wait: 0 }));
      points.push(...backwards);
    }
    const arrivals = [];
    const stages = [];
    const stoke = [];
    let time = 0;
    let distance = 0;
    let direction = points.find((point) => point.x !== points[0].x)?.x < points[0]?.x ? -1 : 1;
    let angle = direction < 0 ? Math.PI : 0;
    for (let i = 0; i < points.length; i++) {
      if (i < spec.points.length) arrivals.push(time);
      const point = points[i];
      const next = points[i + 1];
      if (point.action === 'stoke') stoke.push(time + Math.min(0.8, point.wait * 0.6));
      if (point.wait > 0) {
        stages.push({ start: time, end: time + point.wait, point, direction, angle, distance });
        time += point.wait;
      }
      if (!next) continue;
      const dx = next.x - point.x;
      const dy = next.y - point.y;
      const length = Math.hypot(dx, dy);
      if (!length) continue;
      direction = Math.sign(dx) || direction;
      angle = Math.atan2(dy, dx);
      const before = points[i - 1];
      const after = points[i + 2];
      const fromStop =
        !before || point.wait > 0 || (point.x - before.x) * dx + (point.y - before.y) * dy <= 0;
      const toStop = !after || next.wait > 0 || (after.x - next.x) * dx + (after.y - next.y) * dy <= 0;
      const seconds = length / speed;
      const ramp = Math.min(seconds * 0.34, 0.25);
      const up = fromStop ? ramp : 0;
      const down = toStop ? ramp : 0;
      stages.push({
        start: time,
        end: time + seconds,
        point,
        next,
        direction,
        angle,
        distance,
        length,
        up,
        down,
      });
      time += seconds;
      distance += length;
    }
    return { stages, duration: time, stoke, arrivals };
  }

  function motion(stage, elapsed) {
    const length = stage.end - stage.start;
    const remaining = length - elapsed;
    const { up, down } = stage;
    const span = length - (up + down) / 2;
    if (elapsed < up) return [(elapsed * elapsed) / (2 * up * span), smooth(elapsed / up)];
    if (remaining < down) return [1 - (remaining * remaining) / (2 * down * span), smooth(remaining / down)];
    return [(elapsed - up / 2) / span, 1];
  }

  function personAction(c, pose, pal, t, lantern) {
    const { action, age, beat } = pose;
    const props = window.RouteProps;
    if (action === 'tea') {
      Object.assign(
        pose,
        props?.mug(t, beat * (0.55 + 0.45 * Math.cos(age * 1.7 + (pose.gesturePhase || 0)))),
      );
    } else if (lantern && (action === 'lantern' || pose.walking || pose.handLamp)) {
      Object.assign(pose, props?.lamp(t, pose.walking, beat, pose.handLamp ? pose.scale : 1));
    } else if (action === 'look') {
      Object.assign(pose, props?.binoculars(age + 1.25));
    } else if (action === 'wave') {
      pose.hand = [6 + beat * (9 + 3.4 * Math.sin(t * 9)), -23 - 24 * beat];
    } else if (action === 'play') {
      pose.hand = [15 + 3 * Math.cos(t * 4.49), -28 + 3 * Math.sin(t * 4.49)];
      pose.bend = 0.12 * beat;
    } else if (action === 'grill') {
      pose.hand = [14 + 3 * Math.sin(t * 2), -21 + 2 * Math.cos(t * 2)];
      pose.bend = 0.21 * beat;
      pose.prop = (c, p, x, y) => {
        Resident.line(c, p.shine, 1.4, x, y, x + 17, y + 6);
        for (let i = 0; i < 3; i++)
          Resident.oval(
            c,
            i === 1 ? '#ed9748' : '#973c2f',
            x + 6 + i * 4,
            y + 2 + i * 1.5,
            2.6,
            2 + Math.sin(t * 3) * 0.6,
          );
      };
    } else if (action === 'feed') {
      const cast = smooth((age % 2.5) * 2) * smooth((1.75 - (age % 2.5)) * 2) * beat;
      pose.hand = [8 + 17 * cast, -26 - 8 * cast];
      pose.bend = 0.12 * cast;
      for (let i = 0; i < 6; i++) {
        const u = (age % 2.5) - 0.35 - i * 0.04;
        if (u <= 0 || u > 0.75) continue;
        Resident.oval(
          c,
          '#deb467',
          pose.x + pose.direction * (16 + (34 + 6 * i) * u),
          pose.y - 26 - u * 20 + u * u * 78,
          1.45,
          0.95,
        );
      }
    } else if (action === 'shovel') {
      const f = age % 2.3;
      const lift = smooth((f - 0.44) / 0.77) * smooth((2.23 - f) / 0.7) * beat;
      pose.tool = [17 - lift * 5, -3 - lift * 25, -2.16 - 1.04 * lift];
      pose.loaded = f > 0.55 && f < 1.2;
      pose.loading = f > 0.27 && f < 1.82;
      pose.bend = 0.38 * smooth(f / 0.3) * smooth((1.18 - f) / 0.39) * beat;
      const u = f - 1.12;
      if (u > 0 && u < 0.7) {
        c.save();
        c.globalAlpha *= (1 - u / 0.7) * pose.alpha;
        for (let i = 0; i < 9; i++) {
          Resident.oval(
            c,
            pal.snow,
            pose.x + pose.direction * (23 + (33 + i * 8) * u),
            pose.y - 36 - Math.sin(i * 2 + 1) * u * 25 + u * u * 80,
            1.3 + (i % 3) * 0.55,
            1.25,
          );
        }
        c.restore();
      }
    } else if (action === 'stoke') {
      pose.bend = 0.59 * beat;
      pose.bundle = age < 0.8;
    } else if (action === 'sniff') {
      pose.bend = 0.63 * beat;
    }
  }

  function create(spec, scene, world) {
    const model = window.BayRigs?.models.get(spec?.actor);
    if (!spec || (!actors.has(spec.actor) && !model)) return { draw: () => false };
    const { stages, duration, stoke } = itinerary(spec, scene);
    const isPerson = People.is(spec.actor);
    const rig =
      model && (spec.rig || (!actors.has(spec.actor) && !People.known(spec.actor)))
        ? BayRigs.create(model, spec, scene)
        : null;
    const person = isPerson && stages.length ? Resident.performer({ ...scene, outfitSpec: spec }) : null;
    const animal =
      !rig && !isPerson && stages.length
        ? Object.hasOwn(Fauna.names, spec.actor)
          ? Fauna.create(spec.actor, spec, scene)
          : window.RouteAnimal?.create(spec.actor, scene, spec)
        : null;
    const lantern = stages.some((stage) => !stage.next && stage.point.action === 'lantern');
    let index = 0;
    let effect = 0;

    return {
      duration,
      draw(c, s, t, dt, w = world) {
        if (!Number.isFinite(t)) return false;
        while (effect < stoke.length && t >= stoke[effect]) {
          w?.stoke?.();
          effect++;
        }
        if ((!person && !animal && !rig) || t >= duration) return false;
        while (index < stages.length - 1 && t >= stages[index].end) index++;
        // Seeking backwards is supported for editor previews, with one-shot world effects kept idempotent.
        while (index > 0 && t < stages[index].start) index--;
        const stage = stages[index];
        const { point, next, direction, angle } = stage;
        const age = Math.max(0, t - stage.start);
        const wait = stage.end - stage.start;
        const [f, walking] = next ? motion(stage, age) : [0, 0];
        const x = next ? blend(point.x, next.x, f) : point.x;
        const y = next ? blend(point.y, next.y, f) : point.y;
        const action = next ? 'walk' : point.action;
        const beat = next
          ? 0
          : smooth(age / Math.min(0.42, wait * 0.32)) * smooth((wait - age) / Math.min(0.42, wait * 0.32));
        const jump =
          action === 'jump'
            ? (isPerson ? 14 : 22) * Math.sin(Math.PI * clamp(age / Math.min(wait, 0.83)))
            : 0;
        const alpha = isPerson ? smooth(t / 0.24) * smooth((duration - t) / 0.3) : 1;
        const pose = {
          x,
          y,

          direction: !next && point.facing ? point.facing : direction,
          angle,
          walking,
          action,

          traveller: spec.traveller,
          gesturePhase: (spec.variant || 0) * 2.4,
          wait,
          timelineSnowman: spec.timelineSnowman,
          age,

          beat,
          jump,
          alpha,
          distance: stage.distance + (next ? stage.length * f : 0),
          stride: 'route',
          scale: 1.09 + smooth((y - 810) / 170) * 0.21,

          onDeck: x > 726 && x < 826 && y > 880 && y < 999,

          canNotice: action === 'walk' || action === 'look',
        };
        if (person) {
          pose.scale *= People.faces[person.colors.persona][2];
          pose.sized = true;
        }
        if (!['owl', 'woodpecker'].includes(spec.actor)) Props.pass(pose);
        spec.onPose?.(pose);
        const clipped = Props.mask(c, pose);
        pose.depthChecked = true;
        try {
          if (
            rig &&
            (!person || model.clips.has(action) || ['walk', 'look', 'jump', 'wave', 'habit'].includes(action))
          ) {
            rig.draw(c, s, pose, t, dt, w);
          } else if (person) {
            if (action === 'shovel' && age >= Math.min(wait * 0.55, 1.12) && !stage.cleared) {
              stage.cleared = true;
              w.clearNear?.(x, y);
            }

            if (action === 'feed' && s.wildlife) {
              c.save();
              c.translate(x, y);
              c.scale(-direction, 1);
              c.translate(-1294, -879);
              RouteProps.visitors(c, pose, (age / wait) * 19 - 2.4, 14.5, s, person.colors, true);
              c.restore();
            }
            const lit = spec.holdsLantern ? spec.holdsLantern() : lantern;
            pose.handLamp = lit && !!spec.holdsLantern && ['walk', 'lantern'].includes(action);
            if (lit) c.drawImage(RouteProps.halo, x + direction * 19 - 37, y - 6, 74, 14);
            pose.y -= jump;

            if (action === 'paintBay') BayPainter.paint(c, pose, stage);
            personAction(c, pose, person.colors, t, lit);
            if (action === 'lantern' && point.setLamp && spec.holdsLantern) {
              const release = Math.min(0.5, wait * 0.45);
              const lower = smooth(age / release) * smooth((2 * release - age) / release);
              pose.bend = lower * 0.71;
              if (lower > 0 || lit)
                pose.hand = [blend(lit ? 15 : 5, 20 / pose.scale, lower), blend(lit ? -23 : -17, -14 / pose.scale, lower)];
            }
            spec.perform?.(pose, t, stage);

            if (outdoor.has(action)) outdoorAction(c, s, pose, t, person, dt, w, stage, wait);
            else person.draw(c, pose, t, dt, w?.track ? w : silentWorld);
          } else {
            animal.draw(c, s, pose, t, dt, w);
          }
        } finally {
          if (clipped) c.restore();
        }
        return true;
      },
    };
  }

  const outdoor = new Set([
    'buildSnowman',
    ...Object.keys(Visitors.actions),
    ...Object.keys(Pastimes.actions),
    'ski',
    'sledRide',
    'sow',
    'weed',
    'fertilize',
    'water',
    'harvest',
    'rake',
    'swim',
    'skate',
  ]);
  function outdoorAction(c, s, pose, t, person, dt, w, stage, wait) {
    pose.wait = wait;
    pose.onDeck = true;
    if (pose.action === 'buildSnowman') return Snowman.build(c, s, pose, t, person, dt, w, stage);
    if (Object.hasOwn(Visitors.actions, pose.action)) return Visitors.draw(c, s, pose, t, person, dt, w);
    if (Object.hasOwn(Pastimes.actions, pose.action)) return Pastimes.draw(c, s, pose, t, person, dt, w);
    if (pose.action === 'ski' || pose.action === 'sledRide') {
      pose.runners = stage.runners ??= [];
      if (s.ground > 0.1 && s.kind !== 'storm') return WinterSports.draw(c, s, pose, t, person, dt, w);
    } else if (
      pose.action === 'rake'
        ? Display.prefs.orchard !== false
        : ['sow', 'weed', 'fertilize', 'water', 'harvest'].includes(pose.action) &&
          Display.prefs.plot !== false
    ) {
      return Gardening.draw(c, s, pose, t, person, dt, w);
    }
    if (pose.action === 'swim' && !s.frozen && s.kind !== 'storm')
      return Swim.draw(c, s, pose, t, person, dt, w);
    if (pose.action === 'skate' && s.frozen && s.kind !== 'storm') {
      pose.blades = stage.blades ??= [];
      return Skate.draw(c, s, pose, t, person, dt, w);
    }
    person.draw(c, pose, t, dt, w);
  }
  window.RouteActors = { motion, templates, create, itinerary, personAction, outdoor, outdoorAction };
})();

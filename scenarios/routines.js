'use strict';
(() => {
  const { performer, doorway, editedOuting, startDoor, endDoor, activeHours, span, line, oval, polygon } =
    Resident;
  const { sin, cos, PI } = Math;
  const dry = (s) =>
    activeHours(s) && s.pathSnow < 0.42 && s.wind < 11 && ['clouds', 'clear', 'fog'].includes(s.kind);
  const yard = [
    [1417, 804],
    [1390, 819],
    [1410, 841],
    [1361, 861],
    [1294, 879],
  ];
  const bank = [...yard, [1198, 912], [1040, 968], [877, 1000], [778, 991], [774, 903]];
  const porch = [
    [1417, 804],
    [1467, 819],
    [1510, 821],
  ];
  function route(points) {
    const stops = [0];
    for (let i = 1; i < points.length; i++)
      stops.push(stops[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const length = stops.at(-1);
    return {
      length,
      at(d, sign) {
        let j = 1;
        while (j < stops.length - 1 && d > stops[j]) j++;
        const [x, y] = points[j - 1],
          dx = points[j][0] - x,
          dy = points[j][1] - y,
          f = (d - stops[j - 1]) / (stops[j] - stops[j - 1]);
        return {
          x: x + dx * f,
          y: y + dy * f,
          direction: sign * Math.sign(dx || -1),
          angle: Math.atan2(sign * dy, sign * dx),
          onDeck: j === bank.length - 1,
        };
      },
    };
  }
  // Every errand shares the same door, footsteps and reaction to the pointer.
  function outing({ points, stay, speed = 35, task, action, travel, scenery, ...definition }) {
    const road = route(points);
    World.register({
      ...definition,
      group: 'resident',
      start(s, w, specs) {
        const edited =
          specs &&
          editedOuting(s, specs[0], {
            speed,
            action: task,
            travel,
            hurry: true,
            act(c, pose, stage) {
              const rhythm = Math.max(1, stay / stage.duration);
              action(pose, pose.age * rhythm, Math.max(stay, stage.duration), s);
            },
            scenery:
              scenery &&
              ((c, pose, scene, p, now, journey) => {
                if (task !== 'feed') {
                  scenery(c, pose, 0, stay, scene, p);
                  return;
                }
                for (const stage of journey.stops) {
                  if (stage.point.action !== task || now < stage.start - 2.4 || now > stage.end + 2) continue;
                  const duration = Math.max(stay, stage.duration);
                  const age =
                    now >= stage.end
                      ? duration + now - stage.end
                      : (now - stage.start) * (now < stage.start ? 1 : duration / stage.duration);
                  const destination = stage.point;
                  c.save();
                  c.translate(destination.x - yard.at(-1)[0], destination.y - yard.at(-1)[1]);
                  scenery(c, pose, age, duration, scene, p);
                  c.restore();
                }
              }),
          });
        if (edited) return edited;
        const person = performer(s),
          walk = road.length / speed,
          stop = startDoor + walk,
          back = stop + stay,
          home = back + walk;
        const direction = road.at(0, 1).direction;
        let hurry = 0,
          extraTime = 0;
        return {
          draw(c, s, t, dt, w) {
            extraTime += hurry * dt * 0.7;
            const now = person.clock(t) + extraTime;
            if (now >= home + endDoor) return false;
            if (s.kind === 'storm') hurry = Math.min(1, hurry + dt);
            if (now < startDoor || now >= home) {
              const entering = now >= home;
              doorway(
                c,
                person.colors,
                s,
                entering ? now - home : now,
                entering,
                entering ? -direction : direction,
                null,
                false,
                travel?.(now, 0) || {},
              );
              return true;
            }
            const sign = now >= back ? -1 : 1;
            const resting = now >= stop && now < back;
            const u = resting ? walk : sign > 0 ? now - startDoor : home - now;
            const d = road.length * Math.min(1, Math.max(0, u / walk));
            const pose = road.at(d, sign);
            pose.walking = resting ? 0 : span(u, 0, 0.24) * (1 - span(u, walk - 0.25, walk));
            pose.distance = sign > 0 ? d : road.length - d;
            pose.stride = sign > 0 ? 'out' : 'back';
            pose.scale = 1.09 + span(pose.y, 810, 980) * 0.21;
            pose.canNotice = true;
            Object.assign(pose, travel?.(now, pose.walking));
            if (resting) action(pose, now - stop, stay, s);
            if (hurry) pose.bend = 0.12 * hurry;
            scenery?.(c, pose, now - stop, stay, s, person.colors);
            person.draw(c, pose, t, dt, w);
            return true;
          },
        };
      },
    });
  }
  function mug(t, sip) {
    return {
      hand: [13 - 4 * sip, -29 - 12 * sip],
      prop(c, p, x, y) {
        c.save();
        c.translate(x + 2, y - 1);
        c.rotate(-sip * 0.44);
        oval(c, p.dark, 4, 0, 3.6, 3.4);
        oval(c, p.coat, 4, 0, 2, 1.9);
        c.fillStyle = '#f7d595';
        c.fillRect(-4, -4, 8, 8);
        oval(c, '#613527', 0, -4, 4, 1.25);
        for (let n = 0; n < 2; n++) {
          const a = (t * 0.8 + n * 0.5) % 1;
          c.save();
          c.globalAlpha *= 0.65 * (1 - a);
          line(c, '#ffffff', 1.3, n - 1, -6 - a * 11, sin(t * 4 + n) * 2, -9 - a * 11, n, -12 - a * 11);
          c.restore();
        }
        c.restore();
      },
    };
  }
  outing({
    id: 'tea',
    title: 'Чай на крыльце',
    condition: 'С 6 до 23 часов, дорожка свободна, без грозы и шквалов.',
    when: (s) => activeHours(s) && s.kind !== 'storm' && s.wind < 14 && s.pathSnow < 0.42,
    delay: [12, 26],
    cooldown: [70, 112],
    points: porch,
    task: 'tea',
    stay: 17,
    speed: 24,
    travel: (t) => mug(t, 0),
    action(p, t) {
      const f = t % 7.2;
      p.direction = t < 1 ? 1 : -1;
      Object.assign(p, mug(t, span(f, 1, 2.3) * (1 - span(f, 3.6, 4.7))));
    },
  });
  function visitors(c, p, t, stay, s, pal, birdsOnly = false) {
    if (t < -2.4 || t > stay + 2) return;
    for (let i = 0; i < 4; i++) {
      const arrival = span(t, -2.4 + i * 0.5, 2 + i * 0.6);
      const leave = span(t, stay - 3 + i * 0.26, stay + 1 + i * 0.26);
      const hop = Math.max(0, sin(t * 4.8 + i * 1.5));
      const x = 1246 - i * 21 + sin(t * 1.5 + i) * 4 - (1 - arrival) * 1350 - leave * 1350;
      const y = 902 + i * 5 - hop * 5 - (1 - arrival) * (423 + i * 22) - leave * (378 + i * 39);
      if (x < -14) continue;
      c.save();
      c.translate(x, y);
      c.scale(leave > 0 ? -1 : 1, 1);
      const flight = arrival < 1 || leave > 0;
      oval(c, pal.dark, 0, -4, 7, 4.5);
      oval(c, i % 2 ? '#e48c57' : '#edd599', 2, -3, 5, 3.2);
      const head = flight ? -8 : -6 + Math.max(0, sin(t * 6 + i)) * 4;
      oval(c, pal.dark, 5, head, 3.3, 3.3);
      oval(c, '#fff', 6, head - 0.5, 0.7, 0.7);
      polygon(c, '#d79640', 8, head - 1, 12, head, 8, head + 1);
      polygon(c, pal.dark, -4, -5, -12, -8, -8, -3);
      polygon(c, pal.hat, 2, -5, -4, flight ? -6 + sin(t * 23 + i) * 13 : -9, -7, -5);
      c.restore();
    }
    if (birdsOnly || t < 0 || t > stay) return;
    for (let j = 0; j < 5; j++) {
      const f = Math.min(1, Math.max(0, ((t % 4) - 1.1 - j * 0.05) / 0.85));
      if (!f || f === 1) continue;
      oval(c, '#e4ae52', 1271 - f * (26 + j * 17), 845 + 62 * f * f - 15 * sin(PI * f), 1.8, 1.3);
    }
  }
  outing({
    id: 'seeds',
    title: 'Угощение для птиц',
    condition: 'Светлое время, птицы летают, сухо, ветер слабее 9 м/с.',
    when: (s) => dry(s) && s.birds && s.wind < 9,
    delay: [5, 11],
    cooldown: [78, 125],
    points: yard,
    task: 'feed',
    stay: 15,
    speed: 32,
    scenery: visitors,
    action(p, t) {
      const f = t % 4,
        v = span(f, 0.55, 1.2) * (1 - span(f, 1.4, 2.6));
      p.bend = 0.15 * v;
      p.hand = [8 + 15 * v, -25 - 8 * v];
      p.direction = -1;
    },
  });

  const halo = document.createElement('canvas');
  halo.width = halo.height = 96;
  const brush = halo.getContext('2d'),
    glow = brush.createRadialGradient(48, 48, 0, 48, 48, 48);
  glow.addColorStop(0, '#ffe590cd');
  glow.addColorStop(0.36, '#ffaf505e');
  glow.addColorStop(1, '#ff963000');
  brush.fillStyle = glow;
  brush.fillRect(0, 0, 96, 96);
  function lamp(t, walking, raise = 0, scale = 1) {
    return {
      hand: [15 + sin(t * 6) * walking * 2, -23 - 11 * raise],
      prop(c, p, x, y) {
        c.save();
        c.translate(x, y);
        c.rotate(0.16 * walking * sin(t * 6));
        c.scale(1 / scale, 1 / scale);
        c.translate(0, 14);
        Props.lantern(c, true, t, 1);
        c.restore();
      },
    };
  }
  outing({
    id: 'lantern',
    title: 'Обход с фонарём',
    condition: 'Сумерки или тёмное время с 6 до 23 часов, сухо и без сильного ветра.',
    when: (s) => dry(s) && s.lit > 0.25,
    delay: [6, 15],
    cooldown: [93, 145],
    points: [...yard, [1188, 916], [1098, 951]],
    task: 'lantern',
    stay: 9,
    speed: 37,
    travel: lamp,
    scenery(c, p) {
      c.drawImage(halo, p.x + p.direction * 19 - 66, p.y - 11, 132, 26);
    },
    action(p, t) {
      p.direction = t < 6 ? -1 : 1;
      Object.assign(p, lamp(t, 0, span(t, 0.5, 2) * (1 - span(t, 6, 8))));
    },
  });
  function binoculars(t) {
    const f = t % 7;
    const v = span(f, 0.4, 1.6) * (1 - span(f, 5.5, 6.9));
    return {
      bend: 0.045 * sin(t * 1.6),
      hand: [11, -25 - 17 * v],
      prop(c, pal, x, y) {
        line(c, pal.dark, 1, 3, -39, x, y);
        line(c, pal.dark, 6, x - 1, y - 2, x + 8, y - 2);
        oval(c, pal.knit, x + 9, y - 2, 2.1, 3.9);
        oval(c, '#b4e7f7', x + 10, y - 3, 1, 1.5);
      },
    };
  }
  outing({
    id: 'lookout',
    title: 'С биноклем на причал',
    condition: 'Светло, с 6 до 23 часов, без осадков и тумана, ветер слабее 11 м/с.',
    when: (s) => dry(s) && s.kind !== 'fog' && s.night < 0.4,
    delay: [20, 37],
    cooldown: [99, 151],
    points: bank,
    task: 'look',
    stay: 14,
    speed: 43,
    action(p, t) {
      p.direction = t < 7 ? -1 : 1;
      Object.assign(p, binoculars(t));
    },
  });

  window.RouteProps = { mug, lamp, binoculars, visitors, halo };
})();

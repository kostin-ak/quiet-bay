'use strict';
(() => {
  const { cos, sin, hypot, PI } = Math;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => {
    const f = clamp(x);
    return f * f * (3 - 2 * f);
  };
  const blend = (a, b, f) => a + (b - a) * f;

  // The first and last bends go past the end of the jetty, between its posts.
  const turns = [
    [0, 0],
    [-2, -32],
    [-15, -52],
    [-48, -59],
    [-130, -75],
    [-222, -109],
    [-283, -117],
    [-322, -102],
    [-315, -73],
    [-277, -51],
    [-218, -47],
    [-148, -62],
    [-101, -91],
    [-120, -115],
    [-177, -116],
    [-223, -99],
    [-231, -74],
    [-196, -52],
    [-136, -46],
    [-84, -52],
    [-48, -61],
    [-13, -51],
    [-2, -33],
    [0, 0],
  ];
  const samples = [{ x: 0, y: 0, d: 0 }];
  let length = 0;
  let iceStart = 0;
  let iceEnd = 0;
  function spline(a, b, c, d, t) {
    const v = t * t;
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * v + (d - a + 3 * (b - c)) * v * t);
  }
  for (let i = 0; i < turns.length - 1; i++) {
    const prev = turns[Math.max(0, i - 1)];
    const start = turns[i];
    const end = turns[i + 1];
    const next = turns[Math.min(turns.length - 1, i + 2)];
    for (let j = 1; j <= 12; j++) {
      const f = j / 12;
      const x = spline(prev[0], start[0], end[0], next[0], f);
      const y = spline(prev[1], start[1], end[1], next[1], f);
      const last = samples.at(-1);
      length += hypot(x - last.x, y - last.y);
      samples.push({ x, y, d: length });
    }
    if (i === 2) iceStart = length;
    if (i === turns.length - 5) iceEnd = length;
  }

  function at(distance) {
    const d = Math.max(0, Math.min(length, distance));
    let lo = 0;
    let hi = samples.length - 1;
    while (hi - lo > 1) {
      const middle = (hi + lo) >> 1;
      if (samples[middle].d < d) lo = middle;
      else hi = middle;
    }
    const a = samples[lo];
    const b = samples[hi];
    const u = (d - a.d) / (b.d - a.d);
    return { x: blend(a.x, b.x, u), y: blend(a.y, b.y, u) };
  }

  function pace(elapsed) {
    const startRamp = 1.05;
    const stopRamp = 1.45;
    const duration = 33.8;
    const t = Math.max(0, Math.min(duration, elapsed));
    const remaining = duration - t;
    const movingTime = duration - (startRamp + stopRamp) / 2;
    const motion =
      t < startRamp
        ? (t * t) / (2 * startRamp * movingTime)
        : remaining < stopRamp
          ? 1 - (remaining * remaining) / (2 * stopRamp * movingTime)
          : (t - startRamp / 2) / movingTime;
    const surge = 0.0027 * sin(motion * PI * 23) * sin(motion * PI);
    return length * (motion + surge);
  }

  function skatingDistance(d) {
    function ramp(x) {
      if (x <= 0) return 0;
      if (x >= 20) return x - 10;
      const f = x / 20;
      return 20 * f * f * f * (1 - f / 2);
    }
    return 0.64 * d - 0.19 * (ramp(d - iceStart) - ramp(d - iceEnd + 20));
  }

  function line(c, color, width, ...points) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }

  function blade(c, p, x, y, far) {
    const edge = far ? p.steel : p.shine;
    line(c, p.dark, 1.1, x - 2.6, y - 0.7, x - 2.3, y + 2, x + 4.3, y + 2.1, x + 4.7, y - 1.1);
    line(c, p.steel, 0.7, x - 2.4, y + 0.1, x - 2.2, y + 1.75);
    line(c, p.steel, 0.7, x + 4.2, y + 0.12, x + 4.1, y + 1.85);
    line(c, p.dark, 1.42, x - 5.2, y + 1.5, x - 3.5, y + 2.65, x + 6.5, y + 2.65, x + 8.15, y + 1.1);
    line(c, edge, 0.73, x - 5, y + 1.48, x - 3.45, y + 2.55, x + 6.56, y + 2.55, x + 8.05, y + 1.13);
  }

  function spare(c, p, x, y, tilt) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.beginPath();
    c.moveTo(-4, -8.5);
    c.quadraticCurveTo(-0.7, -10, 2.1, -7);
    c.lineTo(2.7, -4.2);
    c.quadraticCurveTo(7.8, -4.2, 7.4, -0.7);
    c.lineTo(-4.8, -0.7);
    c.closePath();
    c.fillStyle = p.leather;
    c.fill();
    line(c, p.sole, 0.87, -4.4, -0.8, 7.15, -0.8);
    line(c, p.knit, 0.65, 0.1, -6.55, 3.1, -5.6, 0.9, -5.2, 4.25, -4.4);
    blade(c, p, 0, -0.6, false);
    c.restore();
  }

  // Match the resident's boot centres, so each runner stays attached as the legs alternate.
  function feet(c, p, original, pose, phase, width, worn, onIce, world) {
    const size = pose.scale;
    const contacts = onIce && world?.blade ? [] : null;
    c.save();
    c.globalAlpha *= pose.alpha;
    c.translate(pose.x, pose.y);
    c.scale(pose.direction * size * width, size);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (let i = 0; i < 2; i++) {
      const far = i === 0;
      const angle = phase + i * PI;
      const lift = Math.max(0, cos(angle)) * pose.walking * 3;
      const x = (far ? 1.5 : -2.2) + sin(angle) * pose.walking * 6;
      const y = -lift - (far ? 1.5 : 0);
      if (!worn[i]) continue;
      blade(c, p, x, y, far);
      if (contacts && lift < 0.35) {
        const contactX = pose.x + (x + 1.5) * pose.direction * size * width;
        const contactY = pose.y + (y + 2.6) * size;
        if (contactX <= original.x - 41) contacts.push([i, contactX, contactY]);
      }
    }
    c.restore();
    if (contacts) for (const [leg, x, y] of contacts) world.blade(original, leg, x, y);
  }

  function change(c, original, pose, t, dt, person, w, progress, removing) {
    const p = person.colors;
    const stage = removing ? 1 - progress : progress;
    const ready = [stage > 0.47, stage > 0.82];
    const second = stage > 0.51;
    const working = smooth(stage / 0.16) * smooth((0.99 - stage) / 0.14);
    const knot = 1 - Math.abs(sin((stage * 5.7 + 0.29) * PI));
    const reach = working * (0.71 + knot * 0.25);
    const handX = second ? -3 : 7;
    const handY = -19 + 15 * reach;
    const dressing = {
      ...pose,
      direction: original.direction || -1,
      onDeck: true,
      canNotice: false,
      walking: 0,
      distance: 0,
      bend: 0.74 * reach,
      umbrellaOpen: 0,
      hand: [blend(6, handX, working), handY],
      tool: null,
      bundle: false,
      prop:
        (stage > 0.1 && stage < 0.26) || (stage > 0.52 && stage < 0.67)
          ? (ctx, pal, x, y) => spare(ctx, pal, x + 3, y + 2, -0.4 + 0.18 * sin(stage * 15))
          : undefined,
    };
    c.save();
    c.globalAlpha *= pose.alpha;
    c.translate(pose.x, pose.y);
    c.scale(dressing.direction * pose.scale, pose.scale);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (stage <= 0.1) spare(c, p, 11, -0.64, -0.1);
    if (stage <= 0.52) spare(c, p, 17, -0.43, 0.09);
    c.restore();
    person.draw(c, dressing, t, dt, w);
    if (ready[0] || ready[1]) feet(c, p, original, dressing, 0, 1, ready, false, w);
  }

  function draw(c, s, pose, t, person, dt, w) {
    const wait = Number.isFinite(pose.wait) && pose.wait > 0 ? pose.wait : 42;
    const age = 42 * clamp((pose.age || 0) / wait);
    const base = { ...pose, alpha: pose.alpha ?? 1, scale: pose.scale || 1.21 };
    if (age < 5.1 || age >= 38.9) {
      const removing = age >= 38.9;
      const progress = removing ? (age - 38.9) / 3.1 : age / 5.1;
      change(c, pose, base, t, dt, person, w, clamp(progress), removing);
      return;
    }

    const d = pace(age - 5.1);
    const point = at(d);
    const before = at(d - 3.5);
    const after = at(d + 3.5);
    const tangentX = after.x - before.x;
    const tangentY = after.y - before.y;
    const forward = tangentX / Math.max(0.01, hypot(tangentX, tangentY));
    const direction = Math.sign(forward) || pose.direction || -1;
    const width = 0.69 + 0.31 * smooth(Math.abs(forward) / 0.83);
    const onIce = d >= iceStart && d <= iceEnd;
    const carve = smooth((d - iceStart) / 19) * smooth((iceEnd - d) / 20);
    const drive = smooth((age - 5.1) / 0.92) * smooth((38.9 - age) / 1.38);
    const distance = skatingDistance(d);
    const phase = (distance * PI) / 13;
    const push = sin(phase);
    const steer = Math.abs(tangentY) / Math.max(0.01, hypot(tangentX, tangentY));
    const level = {
      ...base,
      x: pose.x + point.x,
      y: pose.y + point.y,
      direction,
      distance,
      walking: drive * (0.77 + 0.07 * sin(phase + 0.6)),
      bend: drive * (0.08 + carve * (0.17 + 0.06 * push + 0.09 * steer)),
      hand: [6 + drive * (5 + 2 * carve + (10 + 6 * carve) * push), -20 - drive * (3 + 3 * carve + 7 * push)],
      onDeck: true,
      canNotice: false,
      umbrellaOpen: 0,
      tool: null,
      bundle: false,
      prop: undefined,
    };
    c.save();
    c.translate(level.x, 0);
    c.scale(width, 1);
    c.translate(-level.x, 0);
    person.draw(c, level, t, dt, w);
    c.restore();
    feet(c, person.colors, pose, level, phase, width, [true, true], onIce, w);
  }

  window.Skate = { draw };
})();

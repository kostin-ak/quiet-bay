'use strict';
(() => {
  const { PI, sin, cos, atan2, hypot } = Math;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const smooth = (v) => {
    const f = clamp(v);
    return f * f * (3 - 2 * f);
  };
  const blend = (a, b, f) => a + (b - a) * f;
  const ratio = (t, a, b) => clamp((t - a) / (b - a));
  const ramp = (t, a, b) => smooth(ratio(t, a, b));

  function prefs() {
    return typeof Display === 'undefined' ? {} : Display.prefs || {};
  }
  function hex(value, fallback) {
    if (typeof value !== 'string') return fallback;
    if (/^#[0-9a-f]{6}$/i.test(value)) return value;
    if (/^#[0-9a-f]{3}$/i.test(value)) return '#' + [...value.slice(1)].map((ch) => ch + ch).join('');
    return fallback;
  }

  function line(c, color, width, ...points) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function poly(c, color, ...points) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function oval(c, color, x, y, rx, ry, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, 2 * PI);
    c.fillStyle = color;
    c.fill();
  }

  function slope(pose, u, span) {
    const f = clamp(u);
    const x = pose.x - 480 * span * f;
    let y = pose.y + 158 * f + sin(f * PI) * (2.7 + 2.25 * sin(f * PI * 3));
    // Leave a clear strip west of the snow-covered garden before turning downhill.
    const clearY = 855 + 163 * smooth((1404 - x) / 124);
    if (x < 1590 && x > 1280) {
      const overlap = Math.max(0, 7 - Math.abs(y - clearY)) / 7;
      y = Math.min(y, clearY) - overlap * overlap * 1.75;
    }
    if (y > 916 && x < 1380 && typeof Interaction !== 'undefined' && Interaction.surface) {
      const crest =
        (Interaction.surface(x - 12) + 2 * Interaction.surface(x) + Interaction.surface(x + 12)) / 4;
      if (crest < 1078) {
        const bank =
          x < 1204 ? blend(954, 900, clamp((x - 1023) / 181)) : blend(900, 889, clamp((x - 1204) / 181));
        const snowY = Math.max(bank + 14, crest - 11);
        y = blend(y, Math.max(bank + 14, Math.min(y, snowY)), smooth((y - 916) / 29));
      }
    }
    return { x, y };
  }
  function grade(pose, u, span) {
    const a = slope(pose, u - 0.014, span);
    const b = slope(pose, u + 0.014, span);
    return Math.max(0, Math.min(0.43, atan2(b.y - a.y, Math.abs(b.x - a.x))));
  }
  function equipment(c, pose, person, direction, point, pitch = 0) {
    const size = pose.scale || 1.22;
    c.save();
    c.globalAlpha *= pose.alpha ?? 1;
    c.translate(point.x, point.y);
    c.scale(size * direction, size);
    c.rotate(pitch);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    return person.colors;
  }
  function contact(pose, w, leg, point, direction, pitch, x, y) {
    const size = pose.scale || 1.22;
    const a = x * cos(pitch) - y * sin(pitch);
    const b = x * sin(pitch) + y * cos(pitch);
    w?.runner?.(pose, leg, point.x + direction * size * a, point.y + size * b);
  }

  function ski(c, p, color, x, y, pitch, length) {
    c.save();
    c.translate(x, y);
    c.rotate(pitch);
    c.beginPath();
    c.moveTo(-length * 0.49, 0.9);
    c.lineTo(length * 0.46, 0.9);
    c.quadraticCurveTo(length * 0.54, 0.68, length * 0.58, -2.85);
    c.strokeStyle = p.dark;
    c.lineWidth = 2.65;
    c.stroke();
    c.strokeStyle = color;
    c.lineWidth = 1.72;
    c.stroke();
    line(c, p.shine, 0.66, -length * 0.41, 0.56, length * 0.37, 0.53);
    line(c, p.sole, 1.65, -4, -0.2, 4, -0.2);
    c.restore();
  }
  function pole(c, p, from, end, far) {
    line(c, p.dark, 1.65, from[0], from[1] - 1.4, end[0], end[1]);
    line(c, far ? p.steel : p.shine, 0.7, from[0], from[1] + 0.6, end[0], end[1] - 1);
    line(c, p.dark, 1.0, end[0] - 1.75, end[1] - 2.9, end[0] + 1.65, end[1] - 2.75);
    line(c, p.knit, 1.35, from[0], from[1] - 1.4, from[0] + 0.25, from[1] + 2.9);
  }
  function actorPose(original, point, direction, distance, walking) {
    return {
      ...original,
      ...point,
      direction,
      distance,
      walking,
      onDeck: true,
      canNotice: false,
      scale: original.scale || 1.22,
      alpha: original.alpha ?? 1,
      umbrellaOpen: 0,
      tool: null,
      bundle: false,
      prop: undefined,
    };
  }

  function skier(c, original, t, person, dt, w, point, direction, pitch, u, effort, color, preparing) {
    const distance = direction < 0 ? u * 480 * 0.56 : (2 - u) * 480 * 0.72;
    const walking = effort * (direction < 0 ? 0.42 : 0.77);
    const phase = (distance * PI) / 13;
    const drive = sin(phase);
    const pose = actorPose(original, point, direction, distance, walking);
    pose.bend = preparing * 0.62 + effort * (direction < 0 ? 0.24 : 0.2) + 0.062 * drive * effort;
    pose.hand = [10 + 13 * drive * effort, -22 - 7 * drive * effort + 17 * preparing];
    const p = equipment(c, pose, person, direction, point);
    const hip = -21 + Math.max(0, pose.bend) * 7 - Math.abs(cos(phase)) * 1.1 * walking;
    const lean = pose.bend + walking * 0.11;
    const farU = 5 - drive * walking * 5;
    const farHand = [farU * cos(lean) - sin(lean), hip + farU * sin(lean) + cos(lean)];
    const plants = [
      [farHand, [-12 - 13 * drive * effort, -1.5 - Math.max(0, drive) * 8 * effort]],
      [pose.hand, [-11 + 16 * drive * effort, 1.7 - Math.max(0, -drive) * 10 * effort]],
    ];
    const contacts = [];
    for (let i = 0; i < 2; i++) {
      const far = i === 0;
      const angle = phase + i * PI;
      const lift = Math.max(0, cos(angle)) * walking * 3;
      const footX = (far ? 1.5 : -2.2) + sin(angle) * walking * 6;
      const footY = -lift - (far ? 1.5 : 0);
      ski(c, p, color, footX, footY + 0.45, pitch + (far ? -0.041 : 0.031), 37);
      if (lift < 0.47) contacts.push([i, footX + 0.9, footY + 1.33]);
    }
    if (preparing < 0.51) pole(c, p, ...plants[0], true);
    c.restore();
    person.draw(c, pose, t, dt, w);
    if (preparing < 0.76) {
      equipment(c, pose, person, direction, point);
      pole(c, p, ...plants[1], false);
      c.restore();
    }
    if (effort > 0.055)
      for (const [leg, x, y] of contacts) contact(original, w, leg, point, direction, 0, x, y);
  }

  function rail(c, p, x, y) {
    c.beginPath();
    c.moveTo(x - 18.5, y);
    c.lineTo(x + 15.2, y);
    c.bezierCurveTo(x + 23.2, y, x + 26.6, y - 2.7, x + 25, y - 7.05);
    c.strokeStyle = p.dark;
    c.lineWidth = 2.58;
    c.stroke();
    c.strokeStyle = p.steel;
    c.lineWidth = 1.51;
    c.stroke();
    line(c, p.shine, 0.64, x - 17.8, y - 0.34, x + 15.5, y - 0.34, x + 20.3, y - 0.92);
  }
  function sled(c, original, person, point, direction, pitch, color) {
    const p = equipment(c, original, person, direction, point, pitch);
    oval(c, p.dark + '32', 1, 0.35, 25, 3.2);
    rail(c, p, 1.6, -2.6);
    line(c, p.dark, 3.7, -13.6, -3.1, -12.5, -9.1, 12.8, -9, 14.4, -3.1);
    poly(c, p.dark, -19.2, -9.6, -15.3, -12.5, 18.8, -12.65, 22.1, -9.8, 20.5, -7.9, -18.8, -7.9);
    poly(c, color, -18.15, -9.65, -14.6, -11.74, 18.2, -11.88, 21.1, -9.55, 19.6, -8.73, -18.05, -8.73);
    line(c, p.wood, 0.86, -16.3, -10.85, 16.4, -10.99, 20, -10.14);
    line(c, p.sole, 0.7, -10.6, -11.42, -12.8, -9.5);
    line(c, p.sole, 0.7, 11.1, -11.5, 13.2, -9.4);
    line(c, p.dark, 2.6, -10.7, -8.7, -12, 0.4, 13.4, 0.4, 12.6, -8.5);
    line(c, color, 1.2, -10.8, -8.2, -12.1, -0.4);
    line(c, color, 1.2, 12.7, -8.1, 13.5, -0.3);
    rail(c, p, -0.75, 0.8);
    c.restore();
  }

  function seated(c, original, person, point, pitch, seat, t, direction) {
    const p = equipment(c, original, person, direction, point);
    const sway = sin(t * 3.1) * 0.62;
    const hips = blend(-21, -11, seat) + sway * 0.22 * seat;
    const lean = (3 + pitch * 9 + sway) * seat;
    const farBoot = [blend(-1.5, 14.4, seat), blend(-4, -9, seat)];
    const nearBoot = [blend(1.7, 17.2, seat), blend(-3.3, -7.3, seat)];
    line(c, p.dark, 8, -2 - 5 * seat, hips - 1, 6 * seat, blend(-12, hips - 5.7, seat), ...farBoot);
    line(c, p.pants, 6.35, 1 - 6.5 * seat, hips + 0.4, 7.2 * seat, blend(-11, hips - 3.1, seat), ...nearBoot);
    line(c, p.dark, 6.4, ...farBoot, farBoot[0] + 5.6, farBoot[1] + 1);
    line(c, p.leather, 5.5, ...nearBoot, nearBoot[0] + 6, nearBoot[1] + 1.15);
    line(c, p.sole, 1.2, nearBoot[0] - 0.4, nearBoot[1] + 2.6, nearBoot[0] + 6.8, nearBoot[1] + 2.85);
    poly(
      c,
      p.dark,
      -14,
      hips + 1,
      -15,
      hips - 11,
      -11 + lean,
      hips - 23,
      -2 + lean,
      hips - 24,
      4 + lean,
      hips - 17,
      3,
      hips - 7,
      2,
      hips + 1,
    );
    poly(
      c,
      p.coat,
      -12,
      hips,
      -13,
      hips - 11,
      -10 + lean,
      hips - 21,
      -2 + lean,
      hips - 22,
      2.6 + lean,
      hips - 16,
      1,
      hips - 6,
      0.8,
      hips,
    );
    line(c, p.coatDark, 1.5, -12, hips - 3.1, -1.5, hips - 2.9);
    line(c, p.coatLit, 1.2, -9.5 + lean, hips - 20, -5, hips - 14);
    line(c, p.scarf, 2.7, -9 + lean, hips - 22, -1 + lean, hips - 21);
    line(c, p.scarf, 2.2, -8 + lean, hips - 21, -13, hips - 18.6, -22, hips - 18 + sway);
    const headX = -5.9 + lean;
    const headY = hips - 29.2;
    oval(c, p.dark, headX, headY, 6.5, 6.9, 0.2);
    oval(c, p.skin, headX + 0.8, headY + 0.6, 5.2, 5.45, 0.12);
    oval(c, p.skin, headX + 5.75, headY + 1.1, 1.58, 1.08, 0.35);
    oval(c, p.cheek, headX + 3.7, headY + 2.3, 1.23, 0.89);
    oval(c, p.dark, headX + 3.7, headY - 0.05, 0.6, 0.64);
    oval(c, p.hat, headX - 0.65, headY - 3.85, 6.5, 4.9, 0.14);
    line(c, p.knit, 1.9, headX - 5.9, headY - 2.05, headX - 1.1, headY - 3.1, headX + 5.1, headY - 2.45);
    oval(c, p.knit, headX - 1.15, headY - 8.6, 2.25, 2.04);
    const hand = [blend(6, 11.2, seat), hips - blend(3, 7.3, seat)];
    line(c, p.dark, 7.3, -4 + lean, hips - 19, 1 + lean, hips - 11.4, ...hand);
    line(c, p.coat, 5.7, -4 + lean, hips - 19, 1 + lean, hips - 11.4, ...hand);
    line(c, p.coatLit, 1.15, -5 + lean, hips - 18.9, -0.4 + lean, hips - 12.8);
    oval(c, p.dark, hand[0] + 0.25, hand[1] + 0.1, 3.25, 2.45);
    oval(c, p.knit, hand[0] + 1.25, hand[1] - 0.3, 1.37, 0.84);
    c.restore();
  }

  function tow(c, p, from, to, alpha) {
    c.save();
    c.globalAlpha *= alpha;
    c.beginPath();
    c.moveTo(from.x, from.y);
    c.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 + 5, to.x, to.y);
    c.strokeStyle = p.dark;
    c.lineWidth = 1.25;
    c.stroke();
    c.strokeStyle = p.wood;
    c.lineWidth = 0.56;
    c.stroke();
    c.restore();
  }

  function slide(c, pose, t, person, dt, w, age, span, color) {
    const down = ramp(age, 2.25, 11.65);
    const up = ramp(age, 13.05, 25.82);
    const goingUp = age >= 13.05;
    const progress = goingUp ? 1 - up : down;
    const point = slope(pose, progress, span);
    const sit = ramp(age, 0.45, 2.05) * (1 - ramp(age, 11.67, 12.94));
    const distance = up * 480 * span;
    const direction = goingUp ? 1 : -1;
    const pacing = ramp(age, 13.05, 13.91) * (1 - ramp(age, 25.43, 25.98));
    const trailing = goingUp ? ramp(age, 13.02, 14.77) * (0.105 - 0.049 * ramp(age, 25.14, 27.61)) : 0;
    const rigProgress = Math.min(1, progress + trailing);
    const rig = slope(pose, rigProgress, span);
    const early = 24 * (1 - ramp(age, 0.15, 2.15));
    rig.x -= early;
    rig.y += early * 0.14;
    const pitch = grade(pose, rigProgress, span) * (goingUp ? -1 : 1);
    const personPose = actorPose(pose, point, direction, distance, 0.72 * pacing);
    personPose.bend = sit * 0.48 + 0.13 * pacing;
    if (goingUp) personPose.hand = [-13 - pacing * 3, -20 + sin((distance * PI) / 13) * 2 * pacing];
    else personPose.hand = [7 + 12 * sit, -22 + 9 * sit];
    const standingX =
      (early * 0.39 + 8 * (1 - sit) * (1 - ramp(age, 12.95, 14.2))) * ramp(age, 0, 0.8) +
      13 * ramp(age, 11.7, 12.92) * (1 - ramp(age, 13.05, 14.4));
    personPose.x += standingX;

    const size = personPose.scale;
    if (goingUp && hypot(rig.x - point.x, rig.y - point.y) > 17) {
      tow(
        c,
        person.colors,
        { x: personPose.x + personPose.hand[0] * size, y: point.y + personPose.hand[1] * size },
        { x: rig.x + 21 * size, y: rig.y - 5 * size },
        pose.alpha ?? 1,
      );
    }
    sled(c, pose, person, rig, direction, pitch, color);
    if (sit > 0.001) {
      const rider = { x: blend(personPose.x, rig.x, sit), y: blend(personPose.y, rig.y, sit) };
      seated(c, pose, person, rider, pitch, sit, t, direction);
    } else {
      person.draw(c, personPose, t, dt, w);
    }
    if ((age > 2.25 && age < 11.65) || (age > 13.15 && age < 27.5 && rigProgress > 0.004)) {
      contact(pose, w, 0, rig, direction, pitch, 1.6, -2.6);
      contact(pose, w, 1, rig, direction, pitch, -0.75, 0.8);
    }
  }

  function draw(c, s, pose, t, person, dt, w) {
    const isSki = pose.action === 'ski';
    const expected = isSki ? 34 : 28;
    const wait = Number.isFinite(pose.wait) && pose.wait > 0 ? pose.wait : expected;
    const age = expected * clamp((pose.age || 0) / wait);
    const settings = prefs();
    const percent = Number(settings.slopeSpan);
    const span = Number.isFinite(percent) && percent > 0 ? Math.max(70, Math.min(105, percent)) / 100 : 1;
    if (!isSki) {
      slide(c, pose, t, person, dt, w, age, span, hex(settings.sledColor, '#af6550'));
      return;
    }
    const down = ramp(age, 2.35, 14.6);
    const up = ramp(age, 16.0, 32.3);
    const ascending = age >= 15.48;
    const progress = ascending ? 1 - up : down;
    const point = slope(pose, progress, span);
    const pitch = grade(pose, progress, span) * (ascending ? -1 : 1);
    const effort = ascending
      ? ramp(age, 16, 17) * (1 - ramp(age, 31, 32.42))
      : ramp(age, 2.35, 3.45) * (1 - ramp(age, 13.51, 14.65));
    const preparing =
      ramp(age, 0, 0.7) * (1 - ramp(age, 1.21, 2.28)) + ramp(age, 32.5, 33.1) * (1 - ramp(age, 33.36, 34));
    skier(
      c,
      pose,
      t,
      person,
      dt,
      w,
      point,
      ascending ? 1 : -1,
      pitch,
      progress,
      effort,
      hex(settings.skiColor, '#bd5948'),
      preparing,
    );
  }

  window.WinterSports = { draw };
})();

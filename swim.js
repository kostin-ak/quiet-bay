'use strict';
window.Swim = (() => {
  const { PI, sin, cos, atan2 } = Math;
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const lerp = (a, b, f) => a + (b - a) * f;
  const ease = (value) => {
    const f = clamp(value);
    return f * f * (3 - 2 * f);
  };
  const between = (t, a, b) => ease((t - a) / (b - a));
  const duration = 38;

  function pile(c, p, x, y) {
    const { oval, polygon, line } = Resident;
    oval(c, p.dark + '4d', x, y + 1, 13.6, 3.0);
    c.save();
    c.translate(x, y);
    c.rotate(-0.09);
    polygon(c, p.dark, -12, -2, -9, -6, 7, -5, 12, -2, 8, 0, -8, 0);
    polygon(c, p.coat, -9, -5.4, -6, -7.8, 8, -7, 10.5, -4, 7, -2, -8.7, -3.4);
    line(c, p.coatLit, 1.3, -7, -5.6, 4, -5, 8.4, -4.2);
    oval(c, p.hat, -2.6, -8.1, 4.5, 2.25);
    line(c, p.trim, 0.9, -5.7, -7.6, 0.4, -7.6);
    polygon(c, p.leather, 5.8, -2.8, 9.9, -3, 11.6, -0.9, 13.8, -0.7, 13.6, 0.8, 6.2, 0.6);
    c.restore();
  }

  function towel(c, p, x, y, coverage, time) {
    const { oval, polygon, line } = Resident;
    if (coverage <= 0.001) return;
    const width = lerp(9, 24, coverage);
    const top = y - lerp(10, 48, coverage);
    const lower = y - lerp(4, 1, coverage);
    const wave = sin(time * 4) * 1.5 * coverage;
    oval(c, p.dark + '38', x, y + 0.8, width * 0.85, 2.6);
    polygon(
      c,
      p.dark,
      x - width - 1,
      top + 0.1,
      x - width * 0.24,
      top + 3,
      x + width + 1,
      top - 1.1,
      x + width - 1,
      lower - 2.2,
      x + width * 0.3,
      lower + wave + 1,
      x - width * 0.45,
      lower - wave + 0.9,
      x - width + 1,
      lower - 2.2,
    );
    polygon(
      c,
      p.shine,
      x - width,
      top + 1.1,
      x - width * 0.24,
      top + 4.0,
      x + width,
      top + 0.2,
      x + width - 1.9,
      lower - 3,
      x + width * 0.3,
      lower + wave,
      x - width * 0.45,
      lower - wave,
      x - width + 1.9,
      lower - 3,
    );
    for (const f of [0.19, 0.4, 0.75, 0.86]) {
      const row = lerp(top, lower, f);
      line(
        c,
        f > 0.7 ? p.hat : p.knit,
        f === 0.75 ? 2.1 : 1.15,
        x - width + 2.1,
        row + 0.2,
        x - width * 0.42,
        row + 1.9 - wave * f,
        x + width * 0.24,
        row + 2.4 + wave * f,
        x + width - 1.7,
        row - 0.4,
      );
    }
    line(c, p.snow, 1.1, x - width * 0.48, top + 5, x - width * 0.49 + wave, lower - 2.4);
    line(c, p.skin, 2.8, x - width + 1.1, top + 2, x - width + 3.6, top + 1.6);
    line(c, p.skin, 2.8, x + width - 3.6, top + 0.55, x + width - 1.2, top + 1.05);
  }

  function cap(c, p, x, y, r) {
    const { oval, line } = Resident;
    oval(c, p.dark, x, y, r * 1.08, r * 1.1);
    oval(c, p.skin, x + r * 0.24, y + r * 0.15, r * 0.85, r * 0.89);
    oval(c, p.hat, x - r * 0.38, y - r * 0.27, r * 0.8, r * 0.83, -0.29);
    line(c, p.trim, r * 0.2, x - r, y - r * 0.35, x + r * 0.23, y - r * 0.49);
    line(c, p.dark, r * 0.19, x - r * 0.59, y + r * 0.03, x + r * 0.85, y - r * 0.01);
    oval(c, p.dark, x + r * 0.73, y - r * 0.03, r * 0.32, r * 0.26, -0.17);
    oval(c, p.shine, x + r * 0.81, y - r * 0.11, r * 0.15, r * 0.11, -0.17);
  }

  function diver(c, p, x, y, direction, { crouch = 0, tilt = 0, reach = 0, height = 1 } = {}) {
    const { oval, line, polygon } = Resident;
    const hip = -21 + crouch * 5.5;
    c.save();
    c.translate(x, y - 20 * height);
    c.scale(direction, height);
    c.rotate(tilt);
    c.translate(0, 20);
    c.lineJoin = c.lineCap = 'round';
    for (const side of [-1, 1]) {
      const foot = side * 2.4 + reach * 3;
      line(
        c,
        side === 1 ? p.skin : p.cheek,
        5.8,
        side * 2.4,
        hip + 2,
        crouch * 6 + side * 2.2,
        -9.6,
        foot,
        -2.0,
      );
      oval(c, p.skin, foot + 1.8, -1.25, 3.85, 1.85, -0.12);
    }
    polygon(
      c,
      p.dark,
      -7,
      hip - 2.5,
      6.4,
      hip - 2.2,
      7.2,
      hip + 6.7,
      1.0,
      hip + 7.1,
      0.2,
      hip + 3.9,
      -1.6,
      hip + 7.4,
      -6.9,
      hip + 6.6,
    );
    line(c, p.trim, 0.95, -6.1, hip + 4.7, -2.4, hip + 5.2);
    line(c, p.trim, 0.95, 1.9, hip + 4.9, 5.7, hip + 4.7);
    const chest = hip - 14;
    const shoulder = crouch * 4.5;
    polygon(
      c,
      p.cheek,
      -6.1,
      hip - 2,
      shoulder - 7.5,
      chest + 2.0,
      shoulder - 6.2,
      chest - 1.5,
      shoulder - 2.5,
      chest - 3.8,
      shoulder + 4.5,
      chest - 3.2,
      shoulder + 7.5,
      chest + 0.8,
      shoulder + 6.3,
      chest + 5.0,
      5.7,
      hip - 2.1,
    );
    polygon(
      c,
      p.skin,
      -4.1,
      hip - 3.0,
      shoulder - 5.9,
      chest + 2.4,
      shoulder - 4.9,
      chest - 0.9,
      shoulder - 1.4,
      chest - 2.7,
      shoulder + 4.2,
      chest - 2.4,
      shoulder + 6.0,
      chest - 0.25,
      shoulder + 4.9,
      chest + 5.0,
      4.3,
      hip - 2.6,
    );
    line(
      c,
      p.cheek,
      0.85,
      shoulder - 3.9,
      chest + 0.5,
      shoulder + 0.5,
      chest + 2.0,
      shoulder + 4.25,
      chest + 0.8,
    );
    line(c, p.cheek, 0.95, 3.1, hip - 7.2, 2.1, hip - 3.6);
    const elbowY = lerp(hip - 3, chest - 9.6, reach);
    const handY = lerp(hip + 2.6, chest - 20.4, reach);
    for (const side of [-1, 1]) {
      const elbowX = shoulder + lerp(3 + side * 4, 4 + side * 1.8, reach);
      const handX = shoulder + lerp(6.5 + side * 4 + crouch * 4, 6.0 + side * 1.5, reach);
      line(
        c,
        side === 1 ? p.skin : p.cheek,
        4.4,
        shoulder + side * 4,
        chest + 1,
        elbowX,
        elbowY,
        handX,
        handY,
      );
      oval(c, side === 1 ? p.skin : p.cheek, shoulder + side * 4.6, chest + 1.65, 2.7, 3.3, -side * 0.3);
    }
    cap(c, p, shoulder + 0.8, chest - 9.0, 5.75);
    c.restore();
  }

  function waterPosition(pose, direction, f) {
    const arc = sin(PI * f);
    return {
      x: pose.x + direction * (56 + 182 * arc - 12 * f),
      y: pose.y - 28 - 83 * arc - 13 * arc * sin(2 * PI * f),
    };
  }

  function splash(c, p, x, y, age, radius = 1) {
    const { oval, line } = Resident;
    if (age < 0 || age >= 1.32) return;
    c.save();
    c.globalAlpha *= 1 - age / 1.32;
    for (let i = 0; i < 13; i++) {
      const f = sin(i * 7.26 + 1.8);
      const vx = f * (17 + ((i * 11) % 21));
      const a = y - radius * (8 + ((i * 7) % 28)) * age + radius * 34 * age * age;
      if (a > y + 2) continue;
      oval(
        c,
        i % 3 === 0 ? p.shine : p.snow,
        x + radius * vx * age,
        a,
        (1.2 + 0.72 * cos(i * 9.3)) * radius,
        0.8 + 0.28 * radius,
      );
    }
    for (let i = 0; i < 2; i++) {
      const span = radius * (9 + age * 27 - i * 4);
      line(
        c,
        i ? p.shine : p.snow,
        1.35 - i * 0.32,
        x - span,
        y + i * 3 + age * 5,
        x - span * 0.42,
        y + i * 3 + age * 7.5,
        x + span * 0.45,
        y + i * 3 + age * 7.8,
        x + span,
        y + i * 3 + age * 5.1,
      );
    }
    c.restore();
  }

  function stroke(c, p, phase, near) {
    const { line, oval } = Resident;
    const reach = cos(phase);
    const recovery = Math.max(0, sin(phase));
    const elbow = [5 + reach * 9, -4 - recovery * 11];
    const hand = [4 + reach * 21, -1.0 - recovery * 6.8];
    line(c, near ? p.skin : p.cheek, near ? 3.7 : 3.0, 3.8, -3.8, ...elbow, ...hand);
    oval(c, near ? p.skin : p.cheek, 3.8, -3.5, near ? 3.2 : 2.8, 2.25, 0.2);
    if (recovery < 0.14 && reach > 0) {
      oval(c, p.shine, hand[0] + 1, 0.4, 2.9 + reach, 0.82);
      oval(c, p.snow, hand[0] + 2.5, -2.1, 1.1, 0.95);
    }
  }

  function swimmer(c, p, x, y, direction, t, turning = 0, depth = 1) {
    const { oval, line } = Resident;
    const phase = t * 4.7;
    c.save();
    c.translate(x, y);
    c.scale(direction, 1);
    c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < 4; i++) {
      const f = (t * 1.38 + i * 0.25) % 1;
      c.save();
      c.globalAlpha *= (1 - f) * 0.52;
      const trail = -8 - f * 36;
      line(c, p.shine, 1.05, trail - 4 - f * 8, -f * 6, trail + 1, -f * 4, trail + 6, 0, trail - 1, f * 6);
      c.restore();
    }
    c.globalAlpha *= depth;
    c.scale(1 - turning * 0.48, 1);
    const bob = sin(phase * 2) * 0.82;
    c.translate(0, bob);
    stroke(c, p, phase + PI, false);
    oval(c, p.pants, -15.3, 1.45, 7.5, 3.45, -0.07);
    oval(c, p.cheek, -2.0, 0.55, 12.4, 4.15, -0.08);
    oval(c, p.skin, -1.3, -0.65, 11.1, 3.25, -0.08);
    line(c, p.cheek, 0.9, -8.9, -2.15, -2.4, -2.45, 3.7, -2.9);
    cap(c, p, 13.1, -5.0 - turning * 1.35, 4.7);
    stroke(c, p, phase, true);
    line(c, p.shine, 1.1, -23.6, 2.1, -19.1, 3.0, -12.2, 2.9);
    line(c, p.shine, 1.05, 4.5, 2.0, 11.5, 2.5, 18.5, 1.6);
    c.restore();
  }

  function draw(c, s, pose, t, person, dt, w) {
    const wait = pose.wait ?? duration;
    const age = Number.isFinite(pose.age) && wait > 0 ? clamp(pose.age / wait) * duration : 0;
    if (age < 1.6 || age >= 36.6) {
      person.draw(c, pose, t, dt, w);
      return;
    }

    const p = person.colors;
    const direction = pose.direction > 0 ? 1 : -1;
    const pileX = pose.x - direction * 20;
    const pileY = pose.y + 4;
    const entry = waterPosition(pose, direction, 0);
    const exit = waterPosition(pose, direction, 1);
    if (age >= 3.55 && age < 35) pile(c, p, pileX, pileY);

    if (age < 5.7 || age >= 32.45) {
      const changingOut = age < 5.7;
      const cover = changingOut
        ? between(age, 1.6, 2.6) * (1 - between(age, 4.56, 5.7))
        : between(age, 32.45, 33.65) * (1 - between(age, 35.25, 36.6));
      const dressed = changingOut ? age < 3.55 : age >= 35;
      if (dressed) person.draw(c, pose, t, dt, w);
      else diver(c, p, pose.x, pose.y, direction, { crouch: cover * 0.32 });
      towel(c, p, pose.x, pose.y, cover, age);
    } else if (age < 8.12) {
      const spring = between(age, 5.7, 6.66) * (1 - between(age, 6.66, 7.05));
      const leap = clamp((age - 6.67) / 1.45);
      const x = lerp(pose.x, entry.x + 15 * -direction, leap);
      const y = lerp(pose.y, entry.y + 19, leap) - 28 * sin(leap * PI);
      c.save();
      c.beginPath();
      c.rect(
        Math.min(pose.x, entry.x) - 150,
        entry.y - 260,
        Math.abs(pose.x - entry.x) + 300,
        293 - 33 * between(leap, 0.84, 1),
      );
      c.clip();
      c.globalAlpha *= 1 - between(leap, 0.91, 1);
      diver(c, p, x, y, direction, {
        crouch: spring,
        tilt: 1.77 * between(leap, 0.05, 0.91),
        reach: between(leap, 0.07, 0.52),
      });
      c.restore();
      splash(c, p, entry.x, entry.y, age - 7.82, 1.12);
    } else if (age < 29.7) {
      const f = clamp((age - 8.12) / (29.7 - 8.12));
      const at = waterPosition(pose, direction, f);
      const next = waterPosition(pose, direction, Math.min(1, f + 0.012));
      const back = waterPosition(pose, direction, Math.max(0, f - 0.012));
      const dx = next.x - back.x,
        dy = next.y - back.y;
      const turn = 1 - Math.abs(cos(atan2(dy, dx || 0.001)));
      swimmer(c, p, at.x, at.y, dx < 0 ? -1 : 1, age - 8.12, turn, between(age, 8.12, 8.55));
      splash(c, p, entry.x, entry.y, age - 7.82, 1.12);
    } else {
      const f = between(age, 29.7, 32.45);
      const x = lerp(exit.x - direction * 7, pose.x, f);
      const y = lerp(exit.y + 23, pose.y, f);
      const rise = between(age, 30.08, 30.62);
      if (rise < 1)
        swimmer(
          c,
          p,
          lerp(exit.x, x + direction * 6, rise),
          lerp(exit.y, y - 23, rise),
          -direction,
          age - 8.12,
          rise * 0.6,
          1 - rise,
        );
      if (rise > 0) {
        c.save();
        c.globalAlpha *= rise;
        diver(c, p, x, y, -direction, {
          height: 0.55 + f * 0.45,
          crouch: rise * (1 - f),
          tilt: 0.49 * (1 - f),
          reach: 0.42 * (1 - f),
        });
        c.restore();
      }
      splash(c, p, exit.x, exit.y, age - 29.79, 0.48);
    }
  }

  return { draw };
})();

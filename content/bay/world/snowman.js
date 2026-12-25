'use strict';
window.Snowman = (() => {
  const clamp = (x) => Math.max(0, Math.min(1, x));
  function ease(x) {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  }
  function restore(p = {}, now = Date.now()) {
    return {
      updatedAt: Number.isFinite(p.updatedAt) && p.updatedAt > 0 ? Math.min(now, p.updatedAt) : now,
      settled: clamp(+p.settled || 0),
      melt: clamp(+p.melt || 0),
    };
  }
  function evolve(p, s, now, prefs = {}) {
    const hours = (now - p.updatedAt) / 3600000;
    if (hours < 1 / 120) return false;
    p.updatedAt = now;
    const temp = Number.isFinite(s.climate) ? s.climate : 0;
    const warmRain = ['rain', 'storm', 'drizzle'].includes(s.kind) && temp > 0;
    const heat = Math.max(0, temp) * (warmRain ? 1.9 : 1 + (1 - s.night) * (1 - s.cloud) * 0.28);
    p.melt = clamp(p.melt + (hours * heat) / (5 * Math.max(1, +prefs.meltHours || 12)));
    p.settled = clamp(p.settled + hours / Math.max(1, +prefs.settleHours || 48));
    return true;
  }
  function ball(c, x, y, r, night, spin = 0) {
    const { oval } = Resident;
    oval(c, night > 0.6 ? '#617998' : '#8ca5bb', x, y, r, r * 0.94);
    oval(c, night > 0.6 ? '#96b4ce' : '#d4e5f1', x - 1, y - 1, r * 0.94, r * 0.88);
    oval(c, night > 0.6 ? '#b2c8df' : '#f8fcff', x - r * 0.19, y - r * 0.23, r * 0.7, r * 0.59, -0.58);
    for (let j = 0; j < 5; j++)
      oval(
        c,
        '#66839d55',
        x + r * 0.74 * Math.cos(j * 2 + spin),
        y + r * 0.68 * Math.sin(j * 2 + spin),
        0.85,
        0.6,
      );
  }
  const sizes = [19, 14, 10],
    centers = [-15, -38, -56];
  function trim(c, k, t) {
    const { line, oval } = Resident;
    c.lineCap = 'round';
    if (k > 0.06)
      for (const d of [-1, 1]) {
        line(c, '#553733', 2.4, d * 10, -36, d * 23, -42, d * 28, -50);
        line(c, '#553733', 1.7, d * 23, -42, d * 31, -43);
      }
    if (k > 0.24) {
      for (const y of [-35, -27, -18]) oval(c, '#273443', 0, y, 1.8, 1.8);
      for (const x of [-5, 2]) oval(c, '#172236', x, -58, 1.5, 1.7);
      for (let i = -2; i <= 2; i++) oval(c, '#293a47', i * 2 - 1, -51 - i * i * 0.45, 0.8, 0.8);
    }
    if (k > 0.4) {
      line(c, '#c05b24', 3.6, -2, -55, -7, -55);
      line(c, '#f38b28', 2, -2, -56, -14, -55);
    }
    if (k > 0.58) {
      line(c, '#8c2637', 5.4, -10, -49, 1, -47, 10, -49, 14, -35, 18 + Math.sin(t * 3), -33);
      line(c, '#e75143', 3, -10, -50, 1, -48, 10, -50, 14, -36);
      for (let i = 0; i < 2; i++) line(c, '#ffcb77', 2, 9 + i * 1.5, -45 + i * 5, 13 + i * 1.5, -46 + i * 5);
    }
    if (k > 0.8) {
      oval(c, '#a42e43', 1, -64, 9.5, 7.6, 0.15);
      line(c, '#dd4a46', 4, -9, -64, 10, -62);
      oval(c, '#ffe5ad', 4, -72, 3.6, 3.6);
    }
  }
  function paint(c, s, p, t) {
    const m = p.melt;
    c.save();
    c.translate(p.x, p.y);
    if (m > 0.1) Resident.oval(c, '#648ca56e', 0, 0, 22 + 8 * m, 4 + 3 * m);
    c.scale(1 - 0.7 * m, (1 - 0.23 * p.settled) * (1 - m));
    c.rotate(-m * 0.18);
    sizes.forEach((r, i) => ball(c, 0, centers[i], r, s.night));
    trim(c, 1 - m * 0.36, t);
    c.restore();
  }
  function build(c, s, p, t, person, dt, w, stage) {
    const f = clamp(p.age / p.wait),
      d = p.direction,
      x = p.x + d * 29;
    if (p.timelineSnowman && f >= 0.957) return person.draw(c, p, t, dt, w);
    if (!stage.built && f >= 0.957) {
      Props.change('snowman', 'place', x, p.y);
      stage.built = true;
    }
    if (stage.built) return person.draw(c, p, t, dt, w);
    const n = Math.min(3, Math.floor(f * 4)),
      u = f * 4 - n;
    const back = ease(u / 0.22),
      roll = ease((u - 0.22) / 0.48),
      lift = ease((u - 0.7) / 0.23);
    const reach = n ? 28 : 0;
    const offset = n === 3 ? 0 : back * (65 * (1 - roll) + reach * (1 - lift));
    const radius = n === 3 ? 0 : 3 + (sizes[n] - 3) * roll;
    const y =
      n === 3
        ? -32 - u * 39
        : -radius + (centers[n] + radius) * lift - (n ? Math.sin(lift * Math.PI) * 12 : 0);
    p.x -= d * offset;
    p.walking = n === 3 ? 0 : Math.min(1, Math.abs(Math.sin(Math.PI * (u < 0.22 ? back : roll))));
    p.distance += offset;
    p.onDeck = false;
    p.bend = n === 3 ? 0.24 * (1 - u) : back * (1 - lift) * 0.81;
    p.hand = [(27 - radius * 0.56) / p.scale, Math.max(-50, Math.min(-7, y / p.scale))];
    person.draw(c, p, t, dt, w);
    c.save();
    c.translate(x, p.y);
    Resident.oval(c, '#36527644', 0, 1, 20, 4);
    for (let i = 0; i < n; i++) ball(c, 0, centers[i], sizes[i], s.night);
    if (n === 3) trim(c, u / 0.8, t);
    else if (u > 0.16) {
      Resident.oval(c, '#54739455', -d * offset, 0, radius, 2.5);
      ball(c, -d * offset, y, radius, s.night, roll * 5 * d);
      if (roll > 0 && roll < 1)
        for (let i = 1; i < 6; i++) {
          const phase = (t * 2 + i * 0.17) % 1;
          Resident.oval(
            c,
            '#f8fcff',
            -d * (offset + phase * 21),
            -Math.sin(phase * Math.PI) * i * 1.6,
            1.3,
            1,
          );
        }
    }
    c.restore();
  }
  let holes;
  function mask(c, p) {
    if (!holes) {
      holes = [];
      const cut = (fn) => {
        const path = new Path2D();
        path.rect(-20000, -20000, 40000, 40000);
        fn(path);
        holes.push(path);
      };
      for (let i = 0; i < sizes.length; i++)
        cut((path) => {
          const r = sizes[i];
          path.moveTo(r, centers[i]);
          path.ellipse(0, centers[i], r, r * 0.94, 0, 0, Math.PI * 2);
        });
      cut((path) => {
        path.moveTo(10.5, -64);
        path.ellipse(1, -64, 9.5, 7.6, 0.15, 0, Math.PI * 2);
      });
      cut((path) => {
        path.moveTo(7.6, -72);
        path.arc(4, -72, 3.6, 0, Math.PI * 2);
      });
      for (const side of [-1, 1])
        cut((path) => {
          path.moveTo(side * 10, -35);
          path.lineTo(side * 24, -41);
          path.lineTo(side * 29, -50);
          path.lineTo(side * 27, -50);
          path.lineTo(side * 22, -43);
          path.lineTo(side * 10, -37);
          path.closePath();
        });
    }
    const mat = c.getTransform();
    c.translate(p.x, p.y);
    c.scale(1 - 0.7 * p.melt, Math.max(0.001, (1 - 0.23 * p.settled) * (1 - p.melt)));
    c.rotate(-p.melt * 0.18);
    for (const hole of holes) c.clip(hole, 'evenodd');
    c.setTransform(mat);
  }
  return { restore, evolve, paint, build, mask };
})();

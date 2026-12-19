'use strict';
(() => {
  const tau = Math.PI * 2;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const calm = (s) =>
    !s.frozen &&
    s.wildlife &&
    [6, 7, 8].includes(s.month) &&
    ['clear', 'clouds'].includes(s.kind) &&
    s.wind < 8 &&
    s.gust < 13 &&
    s.night < 0.75;
  function oval(c, x, y, a, b, color, angle = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, a, b, angle, 0, tau);
    c.fill();
  }
  function ring(c, x, y, radius, alpha) {
    c.strokeStyle = '#d1e4db';
    c.globalAlpha *= alpha;
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(x, y, radius, radius * 0.22, 0, 0, tau);
    c.stroke();
  }
  function duck(c, x, y, size, dir, t, young) {
    c.save();
    c.translate(x, y);
    c.scale(size * dir, size);
    c.rotate(Math.sin(t * 2.4) * 0.035);
    oval(c, 0, 0, 15, 5.5, young ? '#8c683d' : '#73533a');
    c.fillStyle = young ? '#a38450' : '#805c42';
    c.beginPath();
    c.moveTo(-9, 0);
    c.lineTo(-19, -6);
    c.quadraticCurveTo(-13, 2, -5, 3);
    c.fill();
    oval(c, -2, -2, 9, 3.8, young ? '#c6a46a' : '#ae8961', -0.18);
    oval(c, 9, -6, 5.7, 6.1, young ? '#b49357' : '#37664c');
    oval(c, 15, -4.8, 4.1, 1.8, '#d69a43');
    oval(c, 11, -7.2, 1, 1, '#24241e');
    c.restore();
  }
  World.register({
    id: 'ducks',
    group: 'lake',
    when: calm,
    delay: [12, 24],
    cooldown: [75, 135],
    start() {
      let fright = 0,
        escape = 0;
      const duration = 25;
      return {
        draw(c, s, t, dt) {
          const dir = Math.cos((t - 12) * 0.105) >= 0 ? 1 : -1;
          const x = 742 + 180 * Math.sin((t - 12) * 0.105) + escape;
          const y = 799 + 5 * Math.sin(t * 0.36);
          const near = Interaction.near(x, y, 100);
          fright += ((near ? 1 : 0) - fright) * (1 - Math.exp(-dt * (near ? 4 : 1.2)));
          escape = Math.max(-36, Math.min(36, escape + (near ? dir * fright * 20 * dt : -escape * dt * 0.5)));
          const fade = clamp(t / 3) * clamp((duration - t) / 4);
          c.save();
          c.globalAlpha = fade * 0.9;
          const spacing = 24 + fright * 7;
          for (let i = World.rules('ducks').amount ?? 4; i >= 0; i--) {
            const xx = Math.max(440, Math.min(1045, x - dir * i * spacing));
            const yy = y + (i % 2 ? 4 : -2) + Math.sin(t * 2 + i) * 0.8;
            c.save();
            c.strokeStyle = '#d6e8df';
            c.lineWidth = 1;
            c.globalAlpha *= 0.28;
            c.beginPath();
            c.moveTo(xx - dir * 7, yy);
            c.quadraticCurveTo(xx - dir * 19, yy - 3, xx - dir * 30, yy - 5);
            c.moveTo(xx - dir * 7, yy);
            c.quadraticCurveTo(xx - dir * 19, yy + 3, xx - dir * 30, yy + 5);
            c.stroke();
            c.restore();
            duck(c, xx, yy, i ? 0.44 : 1, dir, t + i, i > 0);
          }
          c.restore();
          return t < duration;
        },
      };
    },
  });
  World.register({
    id: 'fish',
    group: 'lake',
    when: calm,
    delay: [4, 9],
    cooldown: [22, 43],
    start() {
      const duration = 4.4;
      return {
        draw(c, s, t) {
          c.save();
          for (let i = 0; i < 3; i++) {
            const age = t - i * 0.69;
            if (age < 0) continue;
            const x = (World.rules('fish').amount ?? 565) + i * 133;
            const y = 785 + i * 8;
            const u = clamp(age / 0.85);
            const dir = i % 2 ? -1 : 1;
            const xx = x + dir * (u - 0.5) * 35;
            if (u > 0 && u < 1) {
              c.save();
              c.translate(xx, y - Math.sin(u * Math.PI) * (18 + i * 3));
              c.rotate((u - 0.5) * 2.2 * dir);
              c.scale(dir, 1);
              c.globalAlpha = 0.88;
              oval(c, 0, 0, 9, 3.2, '#899d8c');
              oval(c, 1, -1.2, 6, 1.3, '#d1cba0');
              c.fillStyle = '#657e74';
              c.beginPath();
              c.moveTo(-6, 0);
              c.lineTo(-12, -4);
              c.lineTo(-11, 4);
              c.fill();
              oval(c, 6, -0.7, 0.8, 0.8, '#293c34');
              c.restore();
            }
            for (const hit of [0, 0.85]) {
              const elapsed = age - hit;
              if (elapsed < 0 || elapsed > 1.6) continue;
              const p = elapsed / 1.6;
              c.save();
              ring(c, x + dir * (hit ? 17 : -17), y, 2 + p * 35, (1 - p) * 0.5);
              c.restore();
              if (elapsed < 0.33) {
                const q = elapsed / 0.33;
                for (let j = 0; j < 4; j++) {
                  c.save();
                  c.globalAlpha = (1 - q) * 0.7;
                  oval(
                    c,
                    x + dir * (hit ? 17 : -17) + (j - 1.5) * q * 9,
                    y - Math.sin(q * Math.PI) * (5 + j * 2),
                    1.1,
                    1.8,
                    '#c9dfd9',
                  );
                  c.restore();
                }
              }
            }
          }
          c.restore();
          return t < duration;
        },
      };
    },
  });
})();

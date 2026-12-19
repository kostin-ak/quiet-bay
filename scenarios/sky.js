'use strict';
(() => {
  const day = (s) => s.night < 0.25 && ['clear', 'clouds'].includes(s.kind);
  World.register({
    id: 'kite',
    group: 'sky',
    when: (s) => s.holiday === 'kites' && day(s) && s.wind < 11,
    delay: [1, 5],
    cooldown: [20, 45],
    start() {
      return {
        draw(c, s, t) {
          const lift = Math.sin(Math.PI * Math.min(1, t / 36)) ** 0.78;
          const x = 1460 + (Math.sin(t * 0.91) * 43 + s.crosswind * 20) * lift,
            y = 802 - lift * ((World.rules('kite').amount ?? 410) + 30 * Math.sin(t * 0.65));
          c.strokeStyle = '#fff6d3ab';
          c.lineWidth = 1.2;
          c.beginPath();
          c.moveTo(1460, 802);
          c.quadraticCurveTo(1420 + lift * 33, 802 - lift * 106, x, y);
          c.stroke();
          c.translate(x, y);
          c.rotate(Math.sin(t * 1.7) * 0.25 + 0.13);
          c.scale(lift, lift);
          const colors = ['#ffba41', '#d84748', '#39b2b5', '#fff1a6'];
          const corners = [0, -25, 19, -4, 0, 30, -19, -4, 0, -25];
          for (let i = 0; i < 4; i++) {
            c.fillStyle = colors[i];
            c.beginPath();
            c.moveTo(0, -4);
            c.lineTo(corners[2 * i], corners[2 * i + 1]);
            c.lineTo(corners[2 * i + 2], corners[2 * i + 3]);
            c.fill();
          }
          c.beginPath();
          c.moveTo(0, 30);
          for (let i = 1; i < 28; i++) c.lineTo(Math.sin(i * 0.34 - t * 4) * i * 0.6, 30 + i * 3);
          c.stroke();
          for (let i = 4; i < 28; i += 5) {
            c.fillStyle = colors[i % 4];
            c.fillRect(Math.sin(i * 0.34 - t * 4) * i * 0.6 - 4, 30 + i * 3, 9, 4);
          }
          return t < 36;
        },
      };
    },
  });
  World.register({
    id: 'balloon',
    group: 'sky',
    when: (s) => day(s) && s.wind < 5 && s.month >= 4 && s.month <= 9 && s.holiday !== 'kites',
    delay: [31, 66],
    cooldown: [165, 260],
    start(s) {
      const dir = s.crosswind < 0 ? -1 : 1;
      return {
        draw(c, s, t) {
          const u = t / 82;
          const x = 960 + dir * (u - 0.5) * 1770,
            y = 274 - (World.rules('balloon').amount ?? 184) * Math.sin(Math.PI * u) + 18 * Math.sin(u * 11);
          c.globalAlpha = 0.91 * Bay.clamp((u - 0.06) * 9) * Bay.clamp((0.94 - u) * 9);
          c.translate(x, y);
          c.rotate(0.05 * Math.sin(t * 0.6));
          c.strokeStyle = s.palette[6];
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(-10, 20);
          c.lineTo(-4, 35);
          c.lineTo(4, 35);
          c.lineTo(10, 20);
          c.stroke();
          c.fillStyle = s.palette[6];
          c.fillRect(-5, 34, 10, 7);
          for (let i = 0; i < 3; i++) {
            const w = [25, 17, 7][i];
            c.fillStyle = ['#b34a52', '#ffdc95', '#db6657'][i];
            c.beginPath();
            c.moveTo(-w * 0.3, 27);
            c.bezierCurveTo(-w, 6, -w * 1.6, -25, 0, -25);
            c.bezierCurveTo(w * 1.6, -25, w, 6, w * 0.3, 27);
            c.fill();
          }
          if (Math.sin(t * 1.53) > 0.68) {
            c.fillStyle = '#ffed89';
            c.fillRect(-3, 26, 6, 5);
          }
          return u < 1;
        },
      };
    },
  });
})();

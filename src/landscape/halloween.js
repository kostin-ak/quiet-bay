'use strict';
const Halloween = (() => {
  // The carved silhouettes, strings and pools of light belong to the cached landscape.
  const groups = [
    [1359, 803, 18, 0],
    [1339, 808, 10, 2],
    [1463, 805, 22, 1],
    [1490, 808, 14, 3],
    [1510, 802, 10, 2],
    [1247, 839, 16, 3],
    [1225, 842, 11, 1],
    [1380, 863, 13, 0],
    [1152, 922, 18, 2],
    [1131, 928, 12, 0],
    [1008, 966, 27, 1],
    [972, 969, 17, 3],
    [1042, 963, 15, 2],
    [558, 982, 33, 0],
    [516, 990, 22, 2],
    [593, 977, 16, 1],
    [740, 896, 13, 3],
    [823, 935, 18, 0],
    [402, 942, 23, 1],
    [372, 949, 15, 3],
  ];
  const ink = '#180f26';
  function shape(c, color, d) {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  }
  function stroke(c, color, w, d) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke(new Path2D(d));
  }
  function oval(c, color, x, y, w, h, a = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, a, 0, Math.PI * 2);
    c.fill();
  }
  function pumpkin(c, s, x, y, r, k) {
    const light = s.lit,
      fire = Art.mix('#491616', '#ffeb85', light);
    c.save();
    c.translate(x, y);
    c.scale(r / 20, r / 20);
    oval(c, '#100c207d', 2, 13, 24, 5);
    Art.glow(0, 2, 44, '#ff710d', 0.4 * light);
    c.rotate((k - 1.5) * 0.085);
    shape(c, '#523629', 'M-4 -11 Q0 -17 -4 -23 L1 -24 Q5 -19 3 -11Z');
    stroke(c, '#8f8750', 1.6, 'M1 -17 Q12 -23 11 -17 T7 -17');
    for (let i = -2; i <= 2; i++) {
      const color = ['#ff9325', '#df6116', '#b44118'][Math.abs(i)];
      const skin = c.createLinearGradient(0, -16, 0, 16);
      skin.addColorStop(0, Art.mix(color, '#ffc45f', 0.28));
      skin.addColorStop(0.38, Art.mix(color, '#9c2811', light * 0.45));
      skin.addColorStop(1, Art.mix(color, '#35152a', 0.7));
      oval(c, skin, i * 6, 0, 8.7, 16 - Math.abs(i) * 1.85, i * 0.15);
    }
    const eyes = [
      'M-16 -8 L-3 -3 Q-10 5 -16 -8 M16 -8 L3 -3 Q10 5 16 -8',
      'M-15 -2 L-10 -10 L-4 -3Z M15 -2 L10 -10 L4 -3Z',
      'M-15 -8 L-4 -6 L-7 0 L-14 -2Z M15 -8 L4 -6 L7 0 L14 -2Z',
      'M-15 0 Q-11 -15 -4 -3 L-9 -5Z M15 0 Q11 -15 4 -3 L9 -5Z',
    ];
    const mouth =
      k === 2
        ? 'M-6 10 Q0 -3 6 10 L2 8 L1 10 L-1 8Z'
        : 'M-16 2 L-9 5 L-8 8 L-5 8 L-5 5 L3 5 L3 8 L6 7 L6 5 L16 1 Q10 11 3 12 L2 10 L-1 10 L-1 12 Q-12 11 -16 2';
    const mask = eyes[k] + ' M-2 2 L0 -2 L2 2Z ' + mouth;
    stroke(c, '#781d0d', 2.3, mask);
    shape(c, fire, mask);
    Art.glow(0, 1, 17, '#ffb419', 0.24 * light);
    c.restore();
  }
  function web(c, x, y, size, flip) {
    c.save();
    c.translate(x, y);
    c.scale(flip * size, size);
    const silk = '#c2d1f98c';
    for (let i = 0; i <= 5; i++) {
      const a = (i * Math.PI) / 10;
      stroke(c, silk, 0.016, 'M0 0 L' + Math.cos(a) + ' ' + Math.sin(a));
      if (!i) continue;
      for (const r of [0.24, 0.5, 0.74, 0.98]) {
        const pt = (b, f) => [Math.cos(b) * f, Math.sin(b) * f].join(' ');
        stroke(c, silk, 0.014, 'M' + pt(a - 0.314, r) + ' Q' + pt(a - 0.157, r * 0.78) + ' ' + pt(a, r));
      }
    }
    c.restore();
  }
  function facade(c, s) {
    const bulbs = ['#ff8119', '#bd6aff', '#ffb633', '#ee4719'];
    for (const [x, y, w, h, n] of [
      [1330, 700, 87, -86, 9],
      [1417, 614, 83, 86, 9],
      [1500, 700, 105, 0, 11],
      [1335, 707, 162, 0, 15],
    ]) {
      const sag = h ? 9 : 14;
      stroke(c, ink, 1.8, `M${x} ${y} q${w / 2} ${h / 2 + 2 * sag} ${w} ${h}`);
      for (let j = 0; j < n; j++) {
        const f = (j + 0.5) / n,
          a = x + f * w,
          b = y + f * h + 4 * f * (1 - f) * sag;
        const color = bulbs[j % 4];
        if (j % 2 === 0 && !h) shape(c, j % 4 ? '#702355' : '#cb5421', `M${a - 5} ${b} l5 14 5 -14Z`);
        else {
          oval(c, ink, a, b + 1, 2.8, 3.5);
          oval(c, color, a, b + 4, 2.6, 3.5);
          Art.glow(a, b + 4, 14, color, 0.68 * s.lit);
          oval(c, '#ffefd2', a, b + 4, 1, 1.7);
        }
      }
    }
    web(c, 1350, 706, 41, 1);
    web(c, 1484, 706, 34, -1);
    // A watcher behind the attic window.
    shape(
      c,
      ink,
      'M1406 696 Q1407 690 1411 688 L1409 679 L1416 685 L1421 685 L1427 679 L1425 691 L1428 696Z',
    );
  }
  let retreat = 0;
  function visitors(c, t, dt) {
    const near = Interaction.near(1496, 739, 49);
    retreat += ((near ? 1 : 0) - retreat) * (1 - Math.exp(-dt * (near ? 9 : 1.3)));
    const y = 748 + 6 * Math.sin(t * 0.95) - 34 * retreat;
    const blink = Math.min(1, Math.abs((t % 7) - 2) * 7);
    c.save();
    for (const x of [1415, 1422]) oval(c, '#feda5a', x, 690, 1.9, 1.1 * blink);
    c.translate(1496, 706);
    c.rotate(0.06 * Math.sin(t * 1.8));
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, y - 706);
    c.strokeStyle = '#d0d7ed91';
    c.lineWidth = 0.9;
    c.stroke();
    c.translate(0, y - 706);
    oval(c, ink, 0, 0, 4, 5);
    c.beginPath();
    for (const d of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const bend = i * 3 - 6;
        c.moveTo(0, 0);
        c.lineTo(d * 6, bend);
        c.lineTo(d * 10, bend + 4 + Math.sin(t * 4 + i));
      }
    c.strokeStyle = ink;
    c.lineWidth = 1.3;
    c.stroke();
    c.restore();
  }
  function scarecrow(c, s) {
    c.save();
    c.translate(525, 980);
    c.rotate(-0.095);
    oval(c, '#160e2777', 0, 0, 36, 5);
    stroke(c, '#372331', 6, 'M0 1 V-92 M-54 -78 L53 -68');
    for (const d of [-1, 1])
      for (let j = 0; j < 7; j++)
        stroke(c, '#c28947', 1.3, `M${d * 38} ${-73 + d * 4} l${d * (11 + (j % 3) * 4)} ${j * 3 - 8}`);
    shape(
      c,
      '#24152f',
      'M-42 -83 L-12 -82 L5 -87 L43 -74 L39 -55 L33 -63 L29 -54 L16 -63 L18 -39 L32 -14 L11 -23 L9 -14 L-4 -24 L-16 -11 L-15 -25 L-35 -17 L-19 -47 L-17 -65 L-32 -57 L-35 -67 L-44 -63Z',
    );
    shape(c, '#4d2954', 'M-14 -76 L10 -73 L14 -42 L5 -55 L5 -26 L-15 -33 L-7 -57Z');
    stroke(c, '#a24b27', 4, 'M-14 -47 L15 -44');
    shape(c, '#b64524', 'M-12 -82 L13 -82 L6 -74 L-14 -78 L-31 -69 L-29 -76 L-42 -78Z');
    pumpkin(c, s, 0, -96, 19, 0);
    shape(
      c,
      ink,
      'M-30 -104 Q-25 -112 -15 -111 L-5 -138 L11 -141 L18 -132 L8 -134 L15 -112 Q27 -111 30 -116 Q24 -101 -30 -104',
    );
    stroke(c, '#a54726', 4, 'M-14 -113 L14 -115');
    c.restore();
  }
  function draw(c, s) {
    c.save();
    const count = Math.max(0, Math.min(groups.length, s.pumpkincount ?? 20));
    if (s.hallowdecor) {
      facade(c, s);
      scarecrow(c, s);
      web(c, 829, 846, 30, -1);
    }
    for (let i = 0; i < count; i++) pumpkin(c, s, ...groups[i]);
    c.restore();
  }
  let candle;
  function flicker(c, s, t) {
    if (!s.lit || !s.pumpkincount) return;
    if (!candle) {
      candle = document.createElement('canvas');
      candle.width = candle.height = 64;
      const ctx = candle.getContext('2d');
      const glow = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
      glow.addColorStop(0, '#fff7a1');
      glow.addColorStop(0.36, '#ff951883');
      glow.addColorStop(1, '#ff6b0000');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 64, 64);
    }
    c.save();
    const alpha = c.globalAlpha * s.lit;
    for (let i = 0; i < Math.min(s.pumpkincount, groups.length); i++) {
      const [x, y, r] = groups[i];
      if (r < 14) continue;
      c.globalAlpha = alpha * (0.18 + 0.08 * Math.sin(5 * t + i) + 0.06 * Math.cos(t * 11 + i * 4));
      c.drawImage(candle, x - r, y - r, 2 * r, 2 * r);
    }
    c.restore();
  }
  return { draw, flicker, visitors };
})();

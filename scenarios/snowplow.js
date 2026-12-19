'use strict';
(() => {
  const { sin, cos, PI } = Math;
  const steel = '#344557',
    dark = '#192636',
    white = '#e3f2f5';
  function ellipse(c, color, x, y, rx, ry) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 2 * PI);
    c.fill();
  }
  function path(c, color, width, x, y, ...coords) {
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function wheel(c, x, r, travel) {
    c.save();
    c.translate(x, -r);
    c.rotate(travel / r);
    c.scale(r / 15, r / 15);
    ellipse(c, dark, 0, 0, 14, 14);
    for (let i = 0; i < 14; i++) {
      c.rotate((2 * PI) / 14);
      c.fillStyle = '#263344';
      c.fillRect(-2, -15, 4.6, 3);
      if (i % 3 === 0) {
        c.fillStyle = '#a3bdce';
        c.fillRect(-2, -15, 3, 1.1);
      }
    }
    ellipse(c, '#c5d1cc', 0, 0, 9, 9);
    ellipse(c, '#ab5530', 0, 0, 7.6, 7.6);
    ellipse(c, '#fca841', 0, 0, 5.9, 5.9);
    ellipse(c, steel, 0, 0, 2.7, 2.7);
    for (let i = 0; i < 5; i++) {
      c.rotate((2 * PI) / 5);
      ellipse(c, '#ffe6ac', 0, -4.5, 0.85, 0.85);
    }
    c.restore();
  }
  function cab(c, t, night) {
    path(c, steel, 0, -35, -26, -33, -58, -4, -58, 5, -28);
    path(c, '#6797a7', 0, -32, -30, -30, -55, -6, -55, 1, -30);
    path(c, '#bbdbe1', 0, -21, -55, -13, -55, -31, -34, -31, -43);
    path(c, '#aad0db', 0, -7, -54, -3, -41, -8, -36);
    // The operator leans slightly into the wheel as the suspension moves.
    const nod = 0.6 * sin(t * 4);
    path(c, dark, 5, -26, -40, -25, -32, -15, -31);
    ellipse(c, '#df996c', -17 + nod, -45, 5, 5.2);
    path(c, '#353143', 0, -23, -45, -22, -49, -17, -52, -12, -51, -11, -47, -19, -47, -20, -42);
    path(c, '#da4c34', 2.5, -23, -47, -16, -49, -11, -48);
    ellipse(c, dark, -14 + nod, -45, 0.77, 0.77);
    path(c, '#285268', 0, -25, -29, -23, -40, -17, -42, -12, -38, -10, -29);
    path(c, '#ddc451', 1.9, -21, -40, -19, -31);
    path(c, dark, 2, -10, -28, -7, -35, -9, -38, -5, -32);
    path(c, '#37718c', 4, -19, -38, -14, -34, -9, -36);
    ellipse(c, '#e0a06c', -8, -36, 1.8, 1.8);
    path(c, steel, 2.1, -26, -55, -27, -30);
    const wipe = 0.55 + 0.5 * sin(t * 3.1);
    path(c, dark, 1, 0, -32, -4 - 10 * wipe, -49 + 6 * wipe);
    path(c, '#cc5529', 0, -37, -55, -36, -60, -4, -61, 0, -56);
    path(c, white, 0, -38, -59, -35, -62, -24, -61, -14, -63, -4, -62, -1, -60);
    path(c, steel, 2, -2, -48, 4, -50, 6, -46);
    path(c, dark, 3.5, 6, -47, 6, -42);
    // Rotating amber beacon and reflected light on the roof.
    const flash = Math.max(0, cos(t * 9)) ** 4;
    c.fillStyle = dark;
    c.fillRect(-26, -64, 10, 2);
    c.fillStyle = '#ff9123';
    c.fillRect(-24, -69, 6, 5);
    ellipse(c, '#ffd16b', -21, -69, 3, 1.5);
    c.save();
    c.globalAlpha *= flash;
    ellipse(c, '#ff9b2b31', -21, -67, 14, 12);
    ellipse(c, '#ffbc485a', -21, -67, 9, 8);
    ellipse(c, '#ffffcf', -21, -67, 2.5, 3);
    ellipse(c, '#ffc35699', -21, -61, 12, 1.5);
    if (night > 0.2) ellipse(c, '#ff922a55', -24, 0, 35, 4);
    c.restore();
  }
  function body(c, t, night) {
    path(c, dark, 0, -41, -22, -33, -30, 32, -27, 35, -12, -37, -12);
    path(c, steel, 3, 13, -32, 13, -49, 11, -51);
    path(c, '#97a6aa', 1, 14, -45, 14, -34);
    path(c, '#eb762e', 0, -39, -32, 29, -32, 36, -28, 36, -17, -40, -20);
    path(c, '#ffa847', 0, -38, -32, 29, -32, 35, -29, -39, -29);
    path(c, white, 1.7, 3, -32, 14, -33, 27, -32);
    path(c, '#ad4525', 0, -10, -29, 3, -29, 3, -15, -6, -15);
    path(c, '#fece78', 2, -7, -27, -4, -27);
    path(c, steel, 2, -7, -13, 2, -13);
    for (let i = 0; i < 5; i++) path(c, steel, 1.5, 10 + i * 3, -27, 9 + i * 3, -23);
    path(
      c,
      '#cf4828',
      0,
      -42,
      -18,
      -40,
      -30,
      -13,
      -32,
      -6,
      -25,
      -5,
      -19,
      -10,
      -19,
      -15,
      -26,
      -35,
      -26,
      -38,
      -18,
    );
    path(c, white, 2, -41, -30, -29, -32, -14, -32, -9, -28);
    path(c, '#c74023', 3, 10, -16, 13, -22, 29, -22, 34, -18);
    path(c, dark, 2.4, -39, -34, -42, -21);
    path(c, '#ff5642', 3, -41, -29, -41, -26);
    if (night > 0.1) {
      c.save();
      c.globalAlpha *= night;
      path(c, '#ffe49b38', 0, 34, -28, 138, -12, 120, 4, 36, -24);
      ellipse(c, '#ffe9ad52', 94, 0, 43, 5);
      c.restore();
    }
    ellipse(c, '#ffdd7f66', 35, -26, 8, 7);
    ellipse(c, '#fff2bd', 35, -26, 2.4, 3.1);
  }
  function blade(c, t, rise) {
    path(c, dark, 5, 31, -12, 48, -8, 52, -14);
    path(c, '#96a7ac', 2, 35, -16, 49, -10);
    path(c, '#af4624', 0, 45, -22, 57, -25, 54, -11, 62, -3, 49, 0, 43, -9);
    path(c, '#f39833', 0, 44, -21, 51, -22, 48, -12, 53, -3, 49, -2, 44, -10);
    path(c, '#ffe1ad', 2, 44, -22, 57, -25);
    path(c, steel, 2.5, 49, -1, 62, -3);
    path(c, steel, 1.7, 45, -19, 43, -35);
    path(c, '#ff6431', 2.6, 43, -36, 43, -32);
    for (let i = 0; i < 3; i++) path(c, white, 2, 45, -17 + i * 5, 49, -19 + i * 5);
    // Packed curl against the blade, then grains following short ballistic arcs.
    ellipse(c, '#b0cada', 67, -5, 16, 5);
    for (let i = 0; i < 6; i++) {
      const u = (t * 1.3 + i / 6) % 1;
      ellipse(
        c,
        i % 2 ? '#d4e6ef' : '#e9f6f9',
        55 + 23 * u,
        -6 - rise * u - 6 * sin(PI * u),
        7 - u * 3,
        6 - u * 3,
      );
    }
    for (let i = 0; i < 25; i++) {
      const u = (t * (1.1 + (i % 4) * 0.25) + i * 0.618) % 1;
      const r = (1 - u * 0.7) * (1 + (i % 3) * 0.65);
      const h = 13 + (i % 7) * 4 + rise;
      ellipse(
        c,
        i % 3 ? white : '#b4d2e4',
        54 + u * (26 + (i % 6) * 8),
        -12 * (1 - u) - h * 4 * u * (1 - u),
        r * 1.3,
        r,
      );
    }
  }
  World.register({
    id: 'snowplow',
    group: 'meadow',
    title: 'Снегоуборочный трактор',
    sample: [1, 9, 'snow'],
    condition:
      'С 05 до 23 часов, высота сугробов от 56 пикселей. Снегопад, ясно или облачно, ветер слабее 15 м/с.',
    delay: [8, 19],
    cooldown: [150, 260],
    when(s) {
      const h = s.date.getHours();
      return (
        h >= 5 &&
        h < 23 &&
        s.wind < 15 &&
        s.snow !== 0 &&
        Interaction.snowHeight >= 56 &&
        ['snow', 'clear', 'clouds'].includes(s.kind)
      );
    },
    start() {
      const duration = 28;
      return {
        duration,
        draw(c, s, t) {
          const travel = 2180 * Math.min(1, t / duration);
          const x = travel - 130;
          Interaction.plow(x + 53, 1);
          c.save();
          c.translate(x, 1020);
          c.lineCap = c.lineJoin = 'round';
          ellipse(c, '#34486255', 4, -0.5, 56, 4);
          for (let i = 0; i < 6; i++) {
            const u = (t * 0.85 + i / 6) % 1;
            c.save();
            c.globalAlpha *= (1 - u) * 0.4;
            ellipse(c, '#a6b8c6', 11 - u * 62, -52 - 29 * u - 3 * sin(u * 7), 2 + 8 * u, 2 + 5 * u);
            c.restore();
          }
          c.save();
          c.translate(0, 0.5 * sin(travel * 0.17));
          cab(c, t, s.night);
          body(c, t, s.night);
          c.restore();
          wheel(c, -24, 15, travel);
          wheel(c, 22, 10, travel);
          blade(c, t, Math.max(0, 1020 - Interaction.surface(x + 106)));
          c.restore();
          return t < duration;
        },
      };
    },
  });
})();

'use strict';
(() => {
  const tau = Math.PI * 2,
    clamp = (x) => Math.max(0, Math.min(1, x));
  const ink = '#435967',
    dark = '#344a58',
    light = '#d4dfdc',
    gold = '#dfb66d',
    red = '#aa604b',
    wood = '#8c7156';
  function path(c, col, w, ...p) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(...p[0]);
    for (const v of p.slice(1)) c.lineTo(...v);
    c.stroke();
  }
  function poly(c, col, ...p) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(...p[0]);
    for (const v of p.slice(1)) c.lineTo(...v);
    c.closePath();
    c.fill();
  }
  function oval(c, col, x, y, a, b, rot = 0) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, a, b, rot, 0, tau);
    c.fill();
  }
  function rect(c, col, x, y, w, h) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function wake(c, x, y, n = 3) {
    for (let i = 0; i < n; i++)
      path(c, '#b4d0d588', 1, [x - 10 - i * 5, y + i * 2], [x - 24 - i * 9, y + i * 2.5]);
  }
  function person(c, x, y, pose = 0) {
    oval(c, gold, x, y - 9, 2, 2);
    path(c, ink, 2, [x, y - 7], [x + pose * 2, y - 2], [x - 3, y + 3]);
    path(c, ink, 1.6, [x, y - 3], [x + 3, y + 3]);
  }
  function wheel(c, x, y, r, t) {
    oval(c, dark, x, y, r, r);
    oval(c, wood, x, y, r * 0.65, r * 0.65);
    path(
      c,
      light,
      1,
      [x + Math.cos(t) * r * 0.6, y + Math.sin(t) * r * 0.6],
      [x - Math.cos(t) * r * 0.6, y - Math.sin(t) * r * 0.6],
    );
  }
  function boat(c, k, t) {
    switch (k) {
      case 0:
        poly(c, wood, [-17, 0], [17, 0], [11, 5], [-11, 5]);
        person(c, 0, -2);
        path(c, wood, 2, [-6, -5], [8, 8]);
        break;
      case 1:
        poly(c, light, [-20, 0], [19, 0], [13, 5], [-14, 5]);
        rect(c, red, -10, -8, 21, 8);
        rect(c, light, -7, -6, 14, 3);
        break;
      case 2:
        poly(c, wood, [-14, 0], [17, 0], [11, 4], [-9, 4]);
        path(c, ink, 1, [0, 0], [0, -31]);
        poly(c, light, [1, -29], [15, -3], [1, -3]);
        break;
      case 3:
        poly(c, red, [-15, 0], [14, 0], [9, 4], [-10, 4]);
        path(c, ink, 1, [-8, -5], [0, -17], [8, -5]);
        oval(c, gold, 0, -17, 2, 2);
        break;
      case 4:
        poly(c, ink, [-23, 0], [22, 0], [16, 6], [-17, 6]);
        rect(c, wood, -14, -5, 25, 5);
        for (let i = 0; i < 4; i++) rect(c, gold, -12 + i * 6, -4, 3, 2);
        break;
      case 5:
        poly(c, light, [-18, 0], [16, 0], [11, 4], [-13, 4]);
        for (let i = 0; i < 3; i++) {
          person(c, -8 + i * 8, -2);
          path(c, red, 2, [-10 + i * 8, -3], [-4 + i * 8, 7]);
        }
        break;
      case 6:
        poly(c, wood, [-16, 0], [16, 0], [11, 4], [-11, 4]);
        rect(c, light, -8, -8, 15, 8);
        path(c, ink, 1, [5, -8], [5, -15]);
        for (let i = 0; i < 3; i++) oval(c, light, 5 - (t % 4) - i * 3, -16 - i * 3, 2 + i, 1.5 + i);
        break;
      case 7:
        poly(c, red, [-20, 0], [18, 0], [12, 4], [-14, 4]);
        for (let i = 0; i < 5; i++) rect(c, gold, -12 + i * 5, -4, 3, 4);
        break;
      case 8:
        poly(c, light, [-16, 0], [17, 0], [10, 4], [-11, 4]);
        path(c, ink, 1, [0, 0], [0, -19]);
        poly(c, red, [0, -19], [-10, -3], [0, -3]);
        break;
      case 9:
        poly(c, ink, [-19, 0], [19, 0], [13, 5], [-13, 5]);
        rect(c, wood, -10, -6, 19, 6);
        oval(c, gold, 0, -8, 6, 3);
        path(c, ink, 1, [9, -5], [12, -14], [15, -10]);
        break;
    }
    wake(c, -16, 4);
  }
  function aircraft(c, k, t) {
    switch (k) {
      case 0:
        poly(c, light, [-20, 0], [18, -3], [9, 3], [-10, 4]);
        poly(c, ink, [-6, -2], [4, -12], [10, -2]);
        poly(c, light, [-15, 0], [-19, -8], [-13, -5]);
        break;
      case 1:
        oval(c, red, 0, 0, 13, 5);
        path(c, ink, 1, [12, 0], [21, 0], [22, -6]);
        path(c, light, 2, [-18, -7], [18, -7]);
        break;
      case 2:
        c.strokeStyle = gold;
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, 0, 16, Math.PI * 1.13, Math.PI * 1.87);
        c.stroke();
        path(c, ink, 1, [-12, -7], [0, 12], [12, -7]);
        oval(c, ink, 0, 13, 2, 3);
        break;
      case 3:
        poly(c, light, [-24, 0], [0, -4], [24, 0], [4, 2]);
        poly(c, red, [-3, -3], [3, -9], [5, -2]);
        break;
      case 4:
        oval(c, gold, 0, 0, 14, 4);
        path(c, ink, 1, [13, 0], [21, -4], [22, 1]);
        path(c, light, 2, [-11, -7], [10, -7]);
        break;
      case 5:
        poly(c, light, [-16, 0], [0, -3], [16, 0], [0, 3]);
        path(c, ink, 1, [-10, 0], [-22, -7]);
        break;
      case 6:
        oval(c, light, 0, 0, 12, 7);
        rect(c, wood, -3, 10, 6, 4);
        path(c, ink, 1, [-5, 5], [-3, 10], [3, 10], [5, 5]);
        break;
      case 7:
        poly(c, red, [-12, 0], [0, -11], [12, 0], [0, 4]);
        path(c, ink, 1, [0, 4], [7, 13]);
        break;
      case 8:
        poly(c, light, [-20, 0], [17, -2], [13, 3], [-12, 3]);
        rect(c, red, -4, -8, 3, 6);
        path(c, ink, 1, [-20, -4], [-20, 5]);
        break;
      case 9:
        poly(c, gold, [-18, -5], [0, -9], [18, -5], [9, -2], [-9, -2]);
        path(c, ink, 1, [-14, -4], [0, 10], [14, -4]);
        break;
    }
  }
  function birds(c, k, t) {
    if (k === 8) {
      c.save();
      c.rotate(Math.sin(t * 0.45) * 0.16);
      poly(c, ink, [-14, -2], [-4, -4], [0, -2], [4, -4], [14, -2], [6, 2], [1, 1], [0, 5], [-2, 1], [-7, 2]);
      c.restore();
      return;
    }
    const counts = [7, 11, 5, 9, 4, 13, 6, 8, 3, 10],
      n = counts[k];
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1,
        x = -Math.ceil(i / 2) * (8 + k * 0.6),
        y = side * Math.ceil(i / 2) * (2 + k * 0.55) + Math.sin(t * 2 + i) * 2;
      const flap = Math.sin(t * (3 + k * 0.14) + i) * (2 + k * 0.17);
      path(c, k % 3 ? ink : light, 1.4, [x - 5, y - flap], [x, y], [x + 5, y - flap]);
      if (k === 3 || k === 7) path(c, ink, 1, [x, y], [x - 4, y + 2]);
      if (k === 0 || k === 3 || k === 6 || k === 7) path(c, ink, 1, [x, y], [x + 4, y - 1], [x + 8, y - 1]);
      if (k === 2 || k === 9) poly(c, ink, [x - 1, y], [x - 6, y + 4], [x - 3, y], [x, y + 1]);
    }
  }
  function field(c, k, t) {
    const x = 1045 + t * 1.1,
      y = 839 - t * 0.2;
    c.save();
    c.translate(x, y);
    switch (k) {
      case 0:
        rect(c, red, -8, -8, 18, 7);
        rect(c, light, -3, -14, 8, 6);
        wheel(c, -5, 0, 5, t);
        wheel(c, 8, 0, 3, t);
        break;
      case 1:
        rect(c, gold, -10, -10, 20, 8);
        rect(c, ink, 3, -14, 6, 5);
        path(c, wood, 3, [10, -4], [18, -2], [23, -2]);
        wheel(c, -5, 0, 4, t);
        break;
      case 2:
        rect(c, red, -6, -8, 14, 6);
        path(c, wood, 2, [-6, -3], [-17, -3], [-23, 0]);
        wheel(c, 0, 0, 4, t);
        break;
      case 3:
        rect(c, wood, -8, -7, 15, 5);
        for (let i = 0; i < 5; i++) path(c, gold, 1, [-16 - i * 2, -3], [-17 - i * 2, 2]);
        wheel(c, 0, 0, 4, t);
        break;
      case 4:
        rect(c, gold, -7, -9, 14, 7);
        path(c, ink, 2, [6, -5], [17, -6], [20, -11]);
        wheel(c, -3, 0, 4, t);
        break;
      case 5:
        rect(c, red, -7, -8, 15, 6);
        path(c, light, 1, [8, -5], [23, -13], [31, -9]);
        for (let i = 0; i < 4; i++) oval(c, light, 21 + i * 3, -7 + ((t * 4 + i * 2) % 8), 1, 1);
        wheel(c, -3, 0, 4, t);
        break;
      case 6:
        rect(c, wood, -14, -6, 20, 4);
        for (let i = 0; i < 3; i++) oval(c, gold, -11 + i * 7, -9, 3, 3);
        wheel(c, -8, 0, 3, t);
        wheel(c, 3, 0, 3, t);
        break;
      case 7:
        rect(c, light, -9, -9, 16, 7);
        path(c, wood, 2, [-9, -5], [-18, -2], [-23, 1]);
        wheel(c, 0, 0, 4, t);
        break;
      case 8:
        rect(c, red, -6, -10, 12, 8);
        path(c, ink, 2, [-6, -7], [-22, -7], [-23, 0]);
        for (let i = 0; i < 5; i++) oval(c, gold, -22 + i * 3, -2 + Math.sin(t * 4 + i) * 2, 2, 1);
        wheel(c, 0, 0, 4, t);
        break;
      case 9:
        rect(c, wood, -9, -8, 17, 6);
        path(c, light, 2, [7, -5], [19, -12], [23, -8]);
        wheel(c, -5, 0, 4, t);
        wheel(c, 5, 0, 3, t);
        break;
    }
    c.restore();
  }
  function waterwork(c, k, t) {
    switch (k) {
      case 0:
        rect(c, wood, -15, -2, 30, 3);
        path(c, ink, 1, [0, -2], [0, -20], [11, -8]);
        path(c, light, 1, [11, -8], [11, 1 + Math.sin(t) * 2]);
        break;
      case 1:
        oval(c, light, 0, 0, 12, 3);
        path(c, ink, 1, [-5, -1], [0, -15], [8, -3]);
        path(c, wood, 1, [0, -15], [11 + Math.sin(t) * 4, -5]);
        break;
      case 2:
        rect(c, wood, -12, -2, 24, 3);
        for (let i = 0; i < 4; i++) {
          path(c, ink, 1, [-8 + i * 5, -3], [-8 + i * 5, -8]);
          oval(c, gold, -8 + i * 5, -9, 2, 2);
        }
        break;
      case 3:
        oval(c, wood, 0, 0, 13, 3);
        path(c, ink, 1, [0, -2], [0, -19], [12, -13]);
        poly(c, red, [0, -19], [10, -16 + Math.sin(t * 3) * 2], [0, -13]);
        break;
      case 4:
        for (let i = 0; i < 4; i++) {
          let r = 2 + ((t * 5 + i * 4) % 16);
          c.strokeStyle = '#b8d5dd';
          c.lineWidth = 1;
          c.beginPath();
          c.ellipse(0, 0, r, r * 0.22, 0, 0, tau);
          c.stroke();
        }
        break;
      case 5:
        rect(c, wood, -14, -2, 28, 3);
        for (let i = 0; i < 3; i++) {
          path(c, ink, 1, [-8 + i * 8, -3], [-5 + i * 8, -12]);
          oval(c, light, -5 + i * 8, -12, 3, 2);
        }
        break;
      case 6:
        oval(c, red, 0, 0, 10, 3);
        path(c, ink, 1, [-7, -1], [0, -11], [8, -1]);
        for (let i = 0; i < 3; i++) oval(c, gold, -4 + i * 4, -5, 1, 1);
        break;
      case 7:
        rect(c, wood, -15, -2, 30, 3);
        path(c, ink, 2, [-11, -3], [-11, -14], [10, -14], [10, -3]);
        oval(c, light, Math.sin(t) * 4, -11, 4, 3);
        break;
      case 8:
        oval(c, light, 0, 0, 13, 3);
        path(c, ink, 1, [0, -2], [0, -14]);
        poly(c, gold, [0, -14], [7, -9], [0, -8]);
        break;
      case 9:
        rect(c, wood, -12, -2, 24, 3);
        for (let i = 0; i < 4; i++) oval(c, i % 2 ? gold : red, -9 + i * 6, -5, 2, 3);
        break;
    }
  }

  function fauna(c, k, t) {
    const col = [
      '#8b684c',
      '#a67d54',
      '#745c48',
      '#b18b62',
      '#8c7058',
      '#6c6657',
      '#9a7652',
      '#b9a38a',
      '#78664f',
      '#aa8564',
    ][k];
    if (k === 4) {
      oval(c, col, 0, 0, 8, 4);
      oval(c, col, -8, -1, 4, 3);
      path(c, ink, 2, [-4, 2], [-6, 5]);
      return;
    }
    if (k === 6) {
      oval(c, col, 0, 0, 9, 5);
      oval(c, col, 7, -4, 4, 4);
      path(c, col, 2, [-8, 0], [-16, -5], [-21, -3]);
      return;
    }
    if (k === 8) {
      oval(c, col, 0, 0, 8, 4);
      oval(c, col, 7, -3, 4, 4);
      path(c, col, 1.5, [-6, 0], [-13, -2]);
      return;
    }
    const size = k === 2 ? 1.3 : k === 7 ? 1.15 : 1;
    c.save();
    c.scale(size, size);
    oval(c, col, 0, -3, 10, 5);
    oval(c, col, 9, -8, 4, 5);
    for (let i = 0; i < 4; i++) {
      let x = i < 2 ? -6 : 5;
      let v = Math.sin(t * 4 + (i * Math.PI) / 2) * 2;
      path(c, col, 2, [x, -2], [x + v, 5]);
    }
    path(c, col, 2, [-9, -4], [-13, -7]);
    if ([0, 2, 7].includes(k)) {
      path(c, col, 1.5, [9, -11], [7, -18], [3, -21]);
      path(c, col, 1.5, [7, -16], [11, -20]);
    } else if (k === 1 || k === 9) {
      poly(c, col, [7, -12], [6, -18], [10, -13]);
      poly(c, col, [11, -12], [14, -17], [14, -9]);
    } else if (k === 3) {
      oval(c, col, 12, -5, 4, 2);
      path(c, col, 2, [-7, -3], [-11, 0]);
    } else if (k === 5) {
      oval(c, light, 12, -6, 2, 3);
      oval(c, dark, 13, -5, 1, 1);
    }
    c.restore();
  }
  function sport(c, k, t) {
    const q = Math.sin(t * 3),
      r = Math.cos(t * 3);
    switch (k) {
      case 0:
        person(c, 0, 0, q);
        path(c, wood, 1, [-4, 2], [-9, 10]);
        break;
      case 1:
        person(c, 0, 0);
        path(c, ink, 1, [-2, -5], [5, -13], [12, -10]);
        oval(c, gold, 12, -10, 3, 3);
        break;
      case 2:
        person(c, 0, 0);
        path(c, wood, 1, [2, -5], [9, -3], [15, 3]);
        path(c, wood, 2, [13, 1], [18, 3]);
        break;
      case 3:
        person(c, 0, 0, q);
        oval(c, light, 10 + q * 4, -3, 2, 2);
        break;
      case 4:
        person(c, 0, 0);
        path(c, ink, 1, [-3, -5], [-11, -8], [-17, -5]);
        path(c, gold, 1, [-17, -5], [0, -10]);
        break;
      case 5:
        person(c, 0, 0);
        path(c, red, 2, [-2, -6], [q * 6, -14], [q * 10, -18]);
        break;
      case 6:
        person(c, 0, 0);
        path(c, ink, 1, [-2, -5], [5, -12], [10, -17]);
        oval(c, light, 12, -20, 4, 5, -0.5);
        poly(c, light, [19, -15 + q * 4], [23, -18 + q * 4], [23, -12 + q * 4]);
        break;
      case 7:
        person(c, 0, 0);
        path(c, wood, 1, [3, -5], [8, -12], [13, -11]);
        path(c, light, 1, [13, -11], [16, 2]);
        break;
      case 8:
        person(c, 0, 0, q);
        path(c, ink, 1, [-9, 4], [9, 4]);
        path(c, wood, 1, [q * 5, -5], [q * 10, 5]);
        break;
      case 9:
        person(c, 0, 0);
        path(c, red, 2, [-2, -5], [-8, -11 + r * 4], [-13, -9 + r * 4]);
        oval(c, gold, 12, -8, 2, 2);
        break;
    }
  }
  function optics(c, k, t) {
    c.save();
    if (k === 1) {
      for (let i = 0; i < 4; i++) {
        c.strokeStyle = ['#e4a59a88', '#e2ce9988', '#9dc5ae88', '#91aee188'][i];
        c.lineWidth = 2;
        c.beginPath();
        c.arc(640, 595, 143 + i * 2, Math.PI * 1.08, Math.PI * 1.92);
        c.stroke();
      }
      c.restore();
      return;
    }
    if (k === 3) {
      const x = 820 + Math.sin(t * 0.2) * 12;
      oval(c, '#c5d5df66', x, 302, 48, 5);
      path(c, '#fff0c199', 2, [x - 32, 302], [x - 15, 297], [x + 8, 295], [x + 35, 299]);
      c.restore();
      return;
    }
    if (k === 5) {
      for (let i = 0; i < 7; i++) {
        const u = (t * 0.07 + i * 0.14) % 1;
        oval(c, '#d5e2e344', 690 + i * 23 + u * 14, 405 - u * 24, 7 + u * 7, 2);
      }
      c.restore();
      return;
    }
    if (k === 7) {
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = ['#dbb8a277', '#d7d2b477', '#a6bed677'][i];
        c.lineWidth = 1.8;
        c.beginPath();
        c.arc(820, 240, 8 + i * 4 + Math.sin(t * 0.5) * 0.7, 0, tau);
        c.stroke();
      }
      oval(c, light, 820, 240, 4, 4);
      c.restore();
      return;
    }
    if (k === 9) {
      const u = (t * 0.19) % 1,
        x = 260 + u * 630,
        y = 95 + u * 135;
      poly(c, '#bad6ed88', [x - 55, y - 13], [x, y - 2], [x + 4, y + 1], [x - 32, y - 5]);
      oval(c, '#fff0c9', x, y, 4, 2);
      c.restore();
      return;
    }
    switch (k) {
      case 0:
      case 1:
        for (let j = 0; j < (k ? 2 : 1); j++) {
          c.strokeStyle = ['#db897a88', '#e4c58588', '#93b99c88', '#8ab4dc88'][j % 4];
          for (let i = 0; i < 4; i++) {
            c.lineWidth = 2;
            c.strokeStyle = ['#db897a88', '#e4c58588', '#93b99c88', '#8ab4dc88'][i];
            c.beginPath();
            c.arc(640, 595, 110 + j * 27 - i * 3, Math.PI * 1.08, Math.PI * 1.92);
            c.stroke();
          }
        }
        break;
      case 2:
      case 3:
        for (let i = 0; i < 5; i++) {
          const x = 370 + i * 125 + Math.sin(t * 0.15 + i) * 15,
            y = 310 + (i % 2) * 18;
          oval(c, '#dce8e755', x, y, 36, 3);
          oval(c, '#f6d2a477', x + (k === 2 ? 24 : -24), y, 8, 4);
        }
        break;
      case 4:
      case 5:
        for (let i = 0; i < 9; i++) {
          const u = (t * 0.08 + i * 0.117) % 1,
            x = 370 + i * 55,
            y = 340 - u * 25;
          oval(c, '#e5e8e355', x, y, 16 * (1 - u) + 1, 2 * (1 - u) + 1);
        }
        break;
      case 6:
      case 7:
        for (let i = 0; i < 4; i++) {
          c.strokeStyle = '#c9e1ed66';
          c.lineWidth = 2;
          c.beginPath();
          c.arc(820, 240, 25 + i * 7 + Math.sin(t * 0.4) * 2, 0, tau);
          c.stroke();
        }
        oval(c, '#ffe7aa99', 820, 240, 6, 6);
        break;
      case 8:
      case 9:
        for (let i = 0; i < 6; i++) {
          const u = (t * 0.23 + i * 0.173) % 1,
            x = 230 + i * 100 + u * 60,
            y = 95 + (i % 3) * 43 + u * 30;
          path(c, '#d8e9f4', 1.5, [x - 24, y - 12], [x, y]);
          oval(c, light, x, y, 1.6, 1.6);
        }
        break;
    }
    c.restore();
  }
  function rail(c, k, t) {
    const x = 600 + t * 8,
      y = 647;
    c.save();
    c.translate(x, y);
    switch (k) {
      case 0:
        rect(c, ink, -18, -10, 28, 10);
        rect(c, red, 10, -7, 10, 7);
        rect(c, light, -14, -8, 19, 3);
        break;
      case 1:
        rect(c, wood, -19, -8, 36, 8);
        for (let i = 0; i < 4; i++) rect(c, gold, -15 + i * 8, -12, 6, 4);
        break;
      case 2:
        rect(c, red, -15, -12, 29, 12);
        rect(c, light, -11, -10, 8, 4);
        rect(c, ink, 7, -16, 4, 5);
        break;
      case 3:
        rect(c, ink, -20, -7, 40, 7);
        for (let i = 0; i < 6; i++) path(c, light, 1, [-17 + i * 6, -7], [-17 + i * 6, -1]);
        break;
      case 4:
        rect(c, gold, -12, -10, 22, 10);
        path(c, ink, 2, [0, -10], [8, -22], [18, -18]);
        break;
      case 5:
        rect(c, red, -15, -8, 30, 8);
        for (let i = 0; i < 5; i++) rect(c, light, -12 + i * 5, -7, 3, 3);
        break;
      case 6:
        rect(c, wood, -15, -6, 30, 6);
        oval(c, ink, -6, -10, 8, 4);
        path(c, ink, 1, [8, -6], [8, -16]);
        break;
      case 7:
        rect(c, ink, -20, -8, 40, 8);
        poly(c, light, [-20, -8], [-9, -14], [14, -14], [20, -8]);
        break;
      case 8:
        rect(c, red, -13, -10, 26, 10);
        for (let i = 0; i < 3; i++) oval(c, gold, -8 + i * 8, -12, 3, 3);
        break;
      case 9:
        rect(c, wood, -17, -7, 34, 7);
        path(c, ink, 2, [-13, -7], [-13, -18], [9, -18], [9, -7]);
        break;
    }
    wheel(c, -10, 1, 3, t * 5);
    wheel(c, 10, 1, 3, t * 5);
    c.restore();
  }
  function signals(c, k, t) {
    const x = 960 + k * 4,
      y = 704;
    c.save();
    c.translate(x, y);
    switch (k) {
      case 0:
        path(c, ink, 2, [0, 0], [0, -20]);
        oval(c, gold, 0, -21, 3, 3);
        oval(c, '#f1d18a77', 0, -21, 4 + Math.sin(t * 2) * 2, 4 + Math.sin(t * 2) * 2);
        break;
      case 1:
        path(c, ink, 2, [0, 0], [0, -20]);
        oval(c, gold, 0, -21, 3, 3);
        poly(c, '#e5c89044', [0, -21], [Math.sin(t * 0.6) * 45, -34], [Math.sin(t * 0.6) * 45, -12]);
        break;
      case 2:
        path(c, ink, 1, [0, 0], [0, -19]);
        poly(c, red, [0, -19], [14, -18 + Math.sin(t * 3) * 2], [0, -13]);
        break;
      case 3:
        path(c, ink, 1, [0, 0], [0, -19]);
        poly(c, gold, [0, -19], [21, -15 + Math.sin(t * 3) * 3], [0, -15]);
        break;
      case 4:
        path(c, ink, 2, [-5, 0], [0, -22], [5, 0]);
        oval(c, gold, 0, -23, 2 + Math.sin(t * 2), 2);
        break;
      case 5:
        path(c, ink, 1, [0, 0], [0, -25]);
        oval(c, light, 0, -24, 3, 2);
        oval(c, gold, 0, -24, 1.5, 1.5);
        break;
      case 6:
        rect(c, wood, -6, -5, 12, 5);
        for (let i = 0; i < 3; i++) oval(c, gold, -4 + i * 4, -9, 1.5 + Math.sin(t * 2 + i) * 0.7, 2);
        break;
      case 7:
        path(c, ink, 1, [-13, -17], [0, -13], [13, -17]);
        for (let i = -2; i <= 2; i++) oval(c, gold, i * 5, -13 - Math.abs(i) * 1.5, 1.8, 2.5);
        break;
      case 8:
        path(c, ink, 1, [0, 0], [0, -16]);
        oval(c, light, 0, -16, 5, 3, Math.sin(t * 0.8) * 0.8);
        oval(c, gold, 0, -16, 1.5, 1.5);
        break;
      case 9:
        path(c, ink, 2, [0, 0], [0, -14]);
        rect(c, ink, -5, -21, 10, 8);
        poly(c, '#e5c89055', [0, -17], [Math.cos(t) * 32, -22], [Math.cos(t) * 32, -12]);
        break;
    }
    c.restore();
  }

  // Each row defines a separate scene within its staging family.
  const families = [
    [
      'boat',
      boat,
      7,
      14,
      'clear',
      [
        ['rowboat', 'Гребная лодка'],
        ['ferry', 'Рейсовый паром'],
        ['sail', 'Парусная яхта'],
        ['pedal', 'Катамаран'],
        ['barge', 'Грузовая баржа'],
        ['crew', 'Гребная команда'],
        ['steam', 'Паровой катер'],
        ['cargo', 'Перевозка ящиков'],
        ['dinghy', 'Швертбот'],
        ['survey', 'Гидрографический катер'],
      ],
    ],
    [
      'air',
      aircraft,
      6,
      15,
      'clear',
      [
        ['glider', 'Планёр над долиной'],
        ['rotor', 'Вертолёт над долиной'],
        ['para', 'Парапланерист'],
        ['wing', 'Дельтаплан'],
        ['heli', 'Винтокрылый аппарат'],
        ['drone', 'Разведка леса дроном'],
        ['airship', 'Малый дирижабль'],
        ['kite', 'Воздушный змей над полем'],
        ['tow', 'Планёр на буксире'],
        ['canopy', 'Учебный парашют'],
      ],
    ],
    [
      'bird',
      birds,
      9,
      12,
      'clouds',
      [
        ['geese', 'Клин гусей'],
        ['starlings', 'Стая скворцов'],
        ['swallows', 'Стрижи над водой'],
        ['cranes', 'Круги журавлей'],
        ['gulls', 'Чайки над заливом'],
        ['finches', 'Перелёт зябликов'],
        ['swans', 'Полёт лебедей'],
        ['herons', 'Перелёт цапель'],
        ['hawk', 'Парение ястреба'],
        ['martins', 'Стайка ласточек'],
      ],
    ],
    [
      'farm',
      field,
      9,
      16,
      'clear',
      [
        ['tractor', 'Трактор на поле'],
        ['combine', 'Уборка зерна'],
        ['plough', 'Пахота'],
        ['harrow', 'Боронование'],
        ['seeder', 'Посевная машина'],
        ['sprayer', 'Полив поля'],
        ['bales', 'Вывоз тюков'],
        ['roller', 'Прикатка почвы'],
        ['mower', 'Косилка'],
        ['loader', 'Погрузчик урожая'],
      ],
    ],
    [
      'water',
      waterwork,
      7,
      12,
      'clear',
      [
        ['crane', 'Подъём буйка'],
        ['sonar', 'Замер глубины'],
        ['buoys', 'Расстановка буйков'],
        ['pennant', 'Проверка вымпела'],
        ['rings', 'Круги от подводного ключа'],
        ['samples', 'Отбор проб воды'],
        ['float', 'Дрейф спасательного поплавка'],
        ['hoist', 'Подъём сетки'],
        ['marker', 'Маркировка фарватера'],
        ['floats', 'Связка поплавков'],
      ],
    ],
    [
      'animal',
      fauna,
      6,
      12,
      'clouds',
      [
        ['deer', 'Стадо оленей'],
        ['goat', 'Горные козлы'],
        ['elk', 'Переход лосей'],
        ['boar', 'Кабаны у опушки'],
        ['hare', 'Заяц на лугу'],
        ['fox', 'Лисица на склоне'],
        ['otter', 'Выдра у берега'],
        ['reindeer', 'Северные олени'],
        ['marmot', 'Сурок у норы'],
        ['sheep', 'Отара на склоне'],
      ],
    ],
    [
      'sport',
      sport,
      7,
      15,
      'clear',
      [
        ['walk', 'Прогулка с палками'],
        ['frisbee', 'Игра с диском'],
        ['golf', 'Удар по мячу'],
        ['ball', 'Игра в мяч'],
        ['kitefly', 'Запуск воздушного змея'],
        ['dance', 'Танец с лентой'],
        ['badminton', 'Игра в бадминтон'],
        ['hoop', 'Игра с обручем'],
        ['ski', 'Тренировка на роллерах'],
        ['petanque', 'Игра в петанк'],
      ],
    ],
    [
      'optics',
      optics,
      5,
      16,
      'clouds',
      [
        ['rainbow', 'Радуга над долиной'],
        ['double', 'Двойная радуга'],
        ['cloudbank', 'Высокие облака'],
        ['suncloud', 'Солнечный край облака'],
        ['mist', 'Утренние полосы тумана'],
        ['vapour', 'Испарение над склоном'],
        ['halo', 'Солнечный круг'],
        ['corona', 'Лунная корона'],
        ['shooting', 'Метеорные следы'],
        ['bolide', 'Дальний метеор'],
      ],
    ],
    [
      'rail',
      rail,
      12,
      14,
      'clouds',
      [
        ['diesel', 'Дизельный состав'],
        ['timber', 'Лесовоз по мосту'],
        ['service', 'Служебная дрезина'],
        ['freight', 'Грузовой поезд'],
        ['electric', 'Электровоз'],
        ['passenger', 'Пассажирский состав'],
        ['steamtrain', 'Паровоз на мосту'],
        ['snowtrain', 'Снегоочиститель'],
        ['tank', 'Цистерны'],
        ['track', 'Ремонтный поезд'],
      ],
    ],
    [
      'signal',
      signals,
      11,
      20,
      'clouds',
      [
        ['beacon', 'Проблеск бакена'],
        ['sweep', 'Развёртка навигационного огня'],
        ['flag', 'Сигнальный флаг'],
        ['streamer', 'Ветровой вымпел'],
        ['tower', 'Проблесковый огонь'],
        ['mast', 'Огонь на мачте'],
        ['lanterns', 'Огни у причала'],
        ['festival', 'Фонари на берегу'],
        ['mirror', 'Блик отражателя'],
        ['lamp', 'Поворотный фонарь'],
      ],
    ],
  ];
  const months = [
    'январь',
    'февраль',
    'март',
    'апрель',
    'май',
    'июнь',
    'июль',
    'август',
    'сентябрь',
    'октябрь',
    'ноябрь',
    'декабрь',
  ];
  const weather = { clear: 'ясно', clouds: 'облачно', rain: 'дождь', snow: 'снег' };
  const renderers = {
    boat(c, k, t, u) {
      c.translate(570 + u * 375, 795 + Math.sin(u * 5 + k) * 15);
      boat(c, k, t);
    },
    air(c, k, t, u) {
      const x = [1, 4].includes(k) ? 650 + u * 490 : 220 + u * 1240;
      const y = 290 + Math.sin(u * (4 + k * 0.4) + k) * 25 + (k === 2 || k === 9 ? u * 72 : 0);
      c.translate(x, y);
      c.rotate(Math.sin(t * 0.6 + k) * 0.045);
      aircraft(c, k, t);
      if (k === 1 || k === 4) {
        path(c, light, 1, [-15 + Math.sin(t * 28) * 8, -7], [15 - Math.sin(t * 28) * 8, -7]);
      }
    },
    bird(c, k, t, u) {
      c.translate(240 + u * 1150, 260 + Math.sin(u * (4 + k * 0.6) + k) * 28);
      if (k === 3) c.rotate(Math.sin(t * 0.7) * 0.35);
      birds(c, k, t);
    },
    farm(c, k, t, u) {
      field(c, k, t);
    },
    water(c, k, t, u) {
      c.translate(565 + ((k * 43) % 325), 800 + ((k * 17) % 30));
      waterwork(c, k, t);
    },
    animal(c, k, t, u) {
      for (let i = 0; i < ([4, 5, 6, 8].includes(k) ? 1 : 3); i++) {
        c.save();
        c.translate(1060 + u * 160 - i * 21, 846 - u * 29 - i * 3 + Math.sin(t * 3 + i) * 1.2);
        fauna(c, k, t + i);
        c.restore();
      }
    },
    sport(c, k, t, u) {
      c.translate(1050 + u * 95, 865 - u * 24);
      sport(c, k, t);
    },
    optics(c, k, t, u) {
      optics(c, k, t);
    },
    rail(c, k, t, u) {
      rail(c, k, t);
    },
    signal(c, k, t, u) {
      c.translate(-125, 99);
      signals(c, k, t);
    },
  };
  for (const [family, fn, month, hour, forecast, entries] of families) {
    entries.forEach(([id, title], k) => {
      // Night-time optics and lights have samples after sunset.
      const h = family === 'optics' && k >= 7 ? 23 : hour;
      const sky =
        family === 'optics'
          ? ['rain', 'rain', 'clouds', 'clear', 'clouds', 'clouds', 'clear', 'clear', 'clear', 'clear'][k]
          : forecast;
      const when = (s) =>
        s.month === month &&
        Math.abs(s.date.getHours() - h) <= 2 &&
        s.kind === sky &&
        (!(family === 'boat' || family === 'water') || !s.frozen) &&
        (!(family === 'bird' || family === 'animal') || s.wildlife);
      const condition = months[month - 1] + ', ' + h + ':00 ± 2 ч, ' + weather[sky] + '.';
      World.register({
        id: 'pano_' + family + '_' + id,
        title,
        sample: [month, h, sky],
        condition,
        group: 'horizon',
        when,
        delay: [12, 36],
        cooldown: [120, 240],
        start() {
          return {
            duration: 48,
            draw(c, s, t) {
              const u = clamp(t / 48);
              c.save();
              c.globalAlpha = clamp(t / 4) * clamp((48 - t) / 4) * 0.85;
              renderers[family](c, k, t, u);
              c.restore();
              return t < 48;
            },
          };
        },
      });
    });
  }
})();

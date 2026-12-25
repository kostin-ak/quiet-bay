'use strict';
(() => {
  const items = {
    chest: 'Сундучок',
    mitten: 'Варежка',
    basket: 'Корзина',
    lantern: 'Фонарь',
    snowman: 'Снеговик',
    flowers: 'Цветы',
    fire: 'Костёр',
    box: 'Ящик',
    birdhouse: 'Скворечник',
    flag: 'Флажок',
    carrot: 'Морковь',
    sled: 'Санки',
    grill: 'Мангал',
    table: 'Столик с самоваром',
  };
  let placed = {};
  const tau = Math.PI * 2;
  const litItems = new Set(['lantern', 'fire', 'grill']);
  function restore(record) {
    placed = {};
    if (!record || typeof record !== 'object') return;
    for (const id of Object.keys(items)) {
      const p = record[id];
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y))
        placed[id] = {
          x: Math.max(0, Math.min(1920, p.x)),
          y: Math.max(0, Math.min(1080, p.y)),
          ...(id === 'snowman' ? Snowman.restore(p) : {}),
          on: p.on !== false,
        };
    }
  }
  function snapshot() {
    return Object.fromEntries(Object.entries(placed).map(([id, p]) => [id, { ...p }]));
  }
  function change(id, op, x, y) {
    if (!Object.hasOwn(items, id)) return false;
    if (op === 'place' && Number.isFinite(x) && Number.isFinite(y)) {
      const old = placed[id];
      placed[id] = {
        x: Math.max(0, Math.min(1920, x)),
        y: Math.max(0, Math.min(1080, y)),
        ...(id === 'snowman' ? Snowman.restore(old) : {}),
        on: old?.on ?? true,
      };
    } else if (op === 'remove' && placed[id]) delete placed[id];
    else if (op === 'toggle' && litItems.has(id) && placed[id]) placed[id].on = !placed[id].on;
    else return false;
    if (typeof Journal !== 'undefined') Journal.dirty();
    return true;
  }
  function ellipse(c, x, y, rx, ry, color, angle = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, tau);
    c.fill();
  }
  function polygon(c, color, ...points) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(...points[0]);
    for (const p of points.slice(1)) c.lineTo(...p);
    c.closePath();
    c.fill();
  }
  function line(c, color, width, ...points) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(...points[0]);
    for (const p of points.slice(1)) c.lineTo(...p);
    c.stroke();
  }
  function glow(c, x, y, radius, strength) {
    if (strength <= 0) return;
    const g = c.createRadialGradient(x, y, 1, x, y, radius);
    g.addColorStop(0, 'rgba(255,199,102,' + strength + ')');
    g.addColorStop(0.36, 'rgba(255,151,57,' + strength * 0.38 + ')');
    g.addColorStop(1, 'rgba(255,130,40,0)');
    c.fillStyle = g;
    c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }
  function vapour(c, x, y, t, wind, count, color) {
    c.save();
    c.strokeStyle = color;
    c.lineWidth = 1.5;
    c.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const p = (t * 0.21 + i / count) % 1;
      const a = x + (i - (count - 1) / 2) * 2;
      const dx = p * p * Math.max(-18, Math.min(18, wind * 2)) + Math.sin(p * 7 + i) * p * 5;
      c.globalAlpha = Math.sin(p * Math.PI) * 0.36;
      c.beginPath();
      c.moveTo(a + dx, y - p * 34);
      c.bezierCurveTo(a + dx - 5, y - p * 34 - 4, a + dx + 6, y - p * 34 - 7, a + dx + 1, y - p * 34 - 12);
      c.stroke();
    }
    c.restore();
  }
  // Local origin is the foot of the lamp. The top of its handle is 14 units above it.
  function lantern(c, on, t, night) {
    const frame = '#283b43',
      rim = '#926440';
    if (on) glow(c, 0, -6, 15 + Math.sin(t * 3) * 0.6, 0.16 + 0.34 * night);
    c.beginPath();
    c.arc(0, -11.4, 2.35, Math.PI, 2 * Math.PI);
    c.strokeStyle = frame;
    c.lineWidth = 0.85;
    c.stroke();
    polygon(
      c,
      frame,
      [-4, -9],
      [-1.2, -11.6],
      [1.2, -11.6],
      [4, -9],
      [3.2, -8.5],
      [3.5, -1.8],
      [4.1, 0],
      [-4.1, 0],
      [-3.5, -1.8],
      [-3.2, -8.5],
    );
    polygon(c, on ? '#ffbf5c' : '#76909a', [-2.35, -8.5], [2.35, -8.5], [2.6, -2.3], [-2.6, -2.3]);
    if (on) {
      ellipse(c, 0, -4.6, 1.3, 2 + 0.22 * Math.sin(t * 7), '#fff8bf');
      glow(c, 0, -5, 6, 0.23 + 0.17 * night);
    }
    line(c, on ? '#ffedc3' : '#bdd0d3', 0.55, [-1.75, -7.6], [-1.85, -5.2]);
    line(c, rim, 0.7, [-3.4, -9], [3.4, -9]);
    line(c, rim, 0.7, [-3, -1.6], [3, -1.6]);
  }
  function shadow(c, id, x, y) {
    if (id === 'lantern') ellipse(c, x, y, 5.7, 1.35, '#17253152');
    else ellipse(c, x, y, 19, 3, '#14213b38');
  }
  function draw(c, s, id, on, t) {
    const wood = '#845633',
      edge = '#503c2a',
      light = '#bf925b',
      metal = '#414f50';
    const night = Math.max(0, Math.min(1, s?.night || 0));
    switch (id) {
      case 'mitten':
        ellipse(c, 1, -6, 7, 5, '#b73042', -0.5);
        ellipse(c, 4, -11, 2.8, 3, '#d64b52');
        line(c, '#f7c864', 3, [-8, -6], [-4, 0]);
        break;
      case 'chest':
        ellipse(c, 0, -16, 16, 8, wood);
        c.fillStyle = wood;
        c.fillRect(-16, -16, 32, 16);
        line(c, edge, 2, [-16, -14], [16, -14]);
        for (const x of [-11, 11]) line(c, '#dbaf5c', 3, [x, -22], [x, -1]);
        c.fillStyle = '#fcd681';
        c.fillRect(-3, -16, 6, 7);
        ellipse(c, 0, -13, 1, 1, edge);
        break;
      case 'basket':
        c.strokeStyle = edge;
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(0, -19, 17, 16, 0, Math.PI, tau);
        c.stroke();
        polygon(c, wood, [-22, -21], [22, -21], [16, -2], [-15, -2]);
        for (let i = 0; i < 4; i++) line(c, light, 1.5, [-19 + i, -17 + i * 4], [19 - i, -17 + i * 4]);
        for (let i = -12; i <= 12; i += 6) line(c, edge, 1, [i, -20], [i * 0.76, -3]);
        line(c, light, 3, [-23, -22], [23, -22]);
        break;
      case 'lantern':
        lantern(c, on, t, night);
        break;
      case 'snowman':
        ellipse(c, 0, -15, 19, 16, '#cddde3');
        ellipse(c, -4, -19, 13, 10, '#eff4f3');
        ellipse(c, 0, -36, 13, 12, '#e3edef');
        ellipse(c, 0, -52, 10, 10, '#eff4f3');
        line(c, '#ae5543', 4, [-11, -43], [10, -43], [13, -32]);
        for (const y of [-35, -27, -19]) ellipse(c, 0, y, 1.6, 1.6, edge);
        for (const x of [-3, 3]) ellipse(c, x, -54, 1.4, 1.4, edge);
        polygon(c, '#e78734', [0, -51], [10, -49], [0, -48]);
        line(c, edge, 2, [-10, -35], [-24, -42], [-28, -48]);
        line(c, edge, 2, [10, -35], [24, -44], [29, -46]);
        break;
      case 'flowers':
        for (let i = 0; i < 5; i++) {
          const x = (i - 2) * 7,
            y = -20 - (i % 3) * 7;
          line(c, '#497d45', 2, [x * 0.7, 0], [x, y]);
          ellipse(c, x - 3, y + 9, 4, 1.8, '#5f9050', 0.5);
          for (let j = 0; j < 5; j++)
            ellipse(
              c,
              x + Math.cos((j * tau) / 5) * 3.8,
              y + Math.sin((j * tau) / 5) * 3.8,
              2.7,
              2.7,
              ['#e4a0a5', '#e6d7a0', '#af9ad7'][i % 3],
            );
          ellipse(c, x, y, 2, 2, '#e8bd53');
        }
        break;
      case 'fire':
        if (on) glow(c, 0, -20, 64 + 5 * Math.sin(t * 6), 0.45 + night * 0.35);
        line(c, edge, 7, [-19, -2], [16, -8]);
        line(c, wood, 7, [-16, -8], [19, -2]);
        if (on) {
          const sway = Math.sin(t * 5) * 4;
          polygon(c, '#e76c2d', [-13, -7], [-15, -18], [-5, -26], [sway, -39], [10, -25], [14, -14], [8, -7]);
          polygon(c, '#ffd16a', [-7, -8], [-8, -17], [sway, -28], [8, -17], [5, -8]);
        }
        break;
      case 'box':
        polygon(c, wood, [-19, -28], [13, -28], [19, -34], [-12, -34]);
        polygon(c, light, [13, -28], [19, -34], [19, -8], [13, -2]);
        polygon(c, wood, [-19, -28], [13, -28], [13, -2], [-19, -2]);
        line(c, light, 2, [-17, -25], [11, -25]);
        line(c, light, 3, [-16, -5], [10, -24]);
        line(c, edge, 2, [-19, -15], [13, -15]);
        break;
      case 'birdhouse':
        line(c, wood, 6, [0, 0], [0, -48]);
        polygon(c, light, [-15, -29], [15, -29], [15, -48], [0, -58], [-15, -48]);
        polygon(c, '#774735', [-20, -46], [0, -64], [20, -46], [14, -44], [0, -57], [-15, -43]);
        ellipse(c, 0, -44, 5, 5, edge);
        line(c, wood, 2, [-5, -35], [5, -35]);
        break;
      case 'flag':
        line(c, metal, 3, [0, 0], [0, -52]);
        polygon(c, '#d56a4e', [1, -50], [25, -46], [21, -33], [1, -36]);
        break;
      case 'carrot':
        polygon(c, '#e78735', [-14, -2], [-6, -21], [3, -25], [9, -18], [0, -9]);
        for (const x of [-6, 1, 9]) line(c, '#56894a', 3, [3, -22], [x, -34]);
        line(c, '#ba6729', 1, [-5, -16], [1, -14]);
        break;
      case 'sled':
        line(c, edge, 3, [-22, -5], [16, -5], [24, -12]);
        line(c, metal, 2, [-22, -2], [18, -2], [27, -10]);
        line(c, wood, 3, [-13, -6], [-13, -16], [13, -16], [15, -6]);
        line(c, light, 4, [-19, -18], [16, -18]);
        break;
      case 'grill':
        line(c, metal, 3, [-20, -22], [-16, -1]);
        line(c, metal, 3, [18, -22], [15, -1]);
        line(c, edge, 2, [-17, -8], [16, -8]);
        polygon(c, '#3e4544', [-25, -29], [24, -29], [19, -16], [-18, -16]);
        polygon(c, '#252c2d', [-25, -29], [-19, -34], [26, -34], [24, -29]);
        for (let i = 0; i < 9; i++) {
          const x = -18 + i * 4.7,
            y = -30 - (i % 2) * 2;
          ellipse(c, x, y, 3, 1.8, on ? ['#d15a32', '#f49242', '#683f32'][i % 3] : '#42494a');
        }
        for (let i = 0; i < 4; i++) {
          const x = -15 + i * 11;
          line(c, '#aab4aa', 1.4, [x - 4, -36], [x + 3, -26]);
          for (let j = 0; j < 3; j++) {
            const y = -35 + j * 3.3,
              xx = x - 3 + j * 2.3;
            ellipse(c, xx, y, 3.8, 2.7, j % 2 ? '#975132' : '#b76538', 0.3);
            line(c, '#623d2c', 0.8, [xx - 2, y], [xx + 1, y + 1.4]);
          }
        }
        line(c, '#777e77', 2, [-25, -28], [24, -28]);
        if (on) {
          glow(c, 0, -30, 20, 0.12 + night * 0.13);
          vapour(c, 0, -37, t, s?.crosswind || 0, 5, '#d8dfd8');
        }
        break;
      case 'table':
        line(c, wood, 4, [-22, -21], [-25, 0]);
        line(c, wood, 4, [22, -21], [25, 0]);
        line(c, edge, 2, [-24, -6], [24, -6]);
        polygon(c, wood, [-32, -25], [25, -25], [32, -20], [-29, -20]);
        line(c, light, 2, [-30, -24], [25, -24]);
        // Brass samovar, lid, chimney, handles and tap.
        ellipse(c, -3, -27, 9, 2, '#70522c');
        polygon(c, '#b88a3e', [-9, -28], [4, -28], [1, -32], [-6, -32]);
        ellipse(c, -3, -39, 9, 10, '#ad7734');
        ellipse(c, -5, -41, 5.4, 7, '#e3b967');
        ellipse(c, -3, -48, 7, 2.5, '#e0b161');
        polygon(c, '#94652f', [-6, -49], [0, -49], [1, -55], [-7, -55]);
        line(c, '#ebcc85', 2, [-8, -55], [2, -55]);
        line(c, '#76512b', 2, [-11, -44], [-15, -44], [-16, -39], [-11, -37]);
        line(c, '#76512b', 2, [5, -44], [9, -44], [10, -39], [5, -37]);
        line(c, '#d4a457', 2, [4, -34], [10, -34], [11, -31]);
        for (const x of [-22, 20]) {
          ellipse(c, x, -25, 6, 1.7, '#d1c6a3');
          ellipse(c, x + 4, -29, 2.7, 2.7, '#c9ba91');
          ellipse(c, x + 4, -29, 1.3, 1.3, wood);

          polygon(c, '#e0d2ab', [x - 4, -32], [x + 4, -32], [x + 3, -26], [x - 3, -26]);
          ellipse(c, x, -32, 4, 1.4, '#856344');
          vapour(c, x, -34, t + 0.8, s?.crosswind || 0, 2, '#e2e7df');
        }
        vapour(c, -3, -56, t, s?.crosswind || 0, 4, '#e2e7df');
        break;
    }
  }
  function carry(c, s, id, x, y, scale = 1) {
    if (!Object.hasOwn(items, id)) return;
    c.save();
    c.translate(x, y);
    if (id === 'lantern') c.translate(0, 14);
    else {
      c.scale(scale, scale);
      c.translate(0, 22);
    }
    draw(c, s, id, id !== 'grill', 0);
    c.restore();
  }

  function age(s) {
    const p = placed.snowman;
    if (!p || Display.preview || !Snowman.evolve(p, s, Date.now(), Display.prefs)) return;
    if (p.melt >= 1) {
      change('snowman', 'remove');
      if (!placed.carrot) change('carrot', 'place', p.x, p.y);
    }
    Journal.dirty();
  }
  function outside(v, p) {
    return v && (p.x < v.left - 140 || p.x > v.right + 140 || p.y < v.top - 90 || p.y > v.bottom + 180);
  }
  function scenery(c, s, t = 0, animate = false) {
    const decorations = Display.prefs.decorations;
    if (Array.isArray(decorations))
      for (let i = 0; i < Math.min(40, decorations.length); i++) {
        const p = decorations[i];
        if (!p || !Object.hasOwn(items, p.id) || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
        if (outside(c.bayView, p)) continue;
        if ((litItems.has(p.id) || p.id === 'table') !== animate) continue;
        c.save();
        c.translate(p.x, p.y);
        shadow(c, p.id, 0, 0);
        draw(c, s, p.id, p.on !== false, t);
        c.restore();
      }
  }
  function paint(c, s, t = 0, includeDecor = true) {
    if (includeDecor) scenery(c, s, t, true);
    for (const [id, p] of Object.entries(placed)) {
      if (outside(c.bayView, p)) continue;
      if (id === 'snowman') {
        Snowman.paint(c, s, p, t);
        continue;
      }
      c.save();
      if (id === 'lantern') shadow(c, id, p.x, p.y);
      else ellipse(c, p.x, p.y, 22, 4, 'rgba(27,38,34,.22)');
      c.translate(p.x, p.y);
      draw(c, s, id, p.on, t);
      c.restore();
    }
  }
  // A footprint on the ground is an ellipse. Offset a passing route along its normal,
  // choosing the same side on the return trip and keeping the original clock.
  function pass(pose) {
    const item = placed.snowman;
    if (!item || pose.action === 'buildSnowman' || pose.onDeck || pose.avoided) return;
    pose.avoided = true;
    const rx = 30 - 13 * item.melt,
      ry = 13 - 6 * item.melt;
    const x = (pose.x - item.x) / rx,
      y = (pose.y - item.y) / ry;
    if (Math.abs(x) > 3.4 || Math.abs(y) > 3.4) return;
    const angle = pose.angle || 0;
    const vx = Math.cos(angle) / rx,
      vy = Math.sin(angle) / ry;
    const length = Math.hypot(vx, vy);
    const nx = -vy / length,
      ny = vx / length;
    const cross = x * nx + y * ny,
      along = x * ny - y * nx;
    if (Math.abs(cross) >= 1.12 || Math.abs(along) > 3) return;
    const side =
      Math.abs(cross) > 0.001 ? Math.sign(cross) : Math.abs(ny) > 0.5 ? Math.sign(ny) : Math.sign(nx);
    const u = Math.min(1, (3 - Math.abs(along)) / 2.6);
    const shift = side * (1.12 - Math.abs(cross)) * u * u * (3 - 2 * u);
    pose.x += nx * rx * shift;
    pose.y += ny * ry * shift;
  }
  // Exclude the occupied silhouette when the actor's feet are further from the camera.
  function mask(c, pose) {
    const p = placed.snowman;
    if (!p || pose.y >= p.y || p.y - pose.y > 85 || Math.abs(pose.x - p.x) > 115) return false;
    c.save();
    Snowman.mask(c, p);
    return true;
  }
  function single(c, s, id, on, t) {
    if (id === 'snowman') return Snowman.paint(c, s, { x: 0, y: 0, settled: 0, melt: 0 }, t);
    shadow(c,id,0,0);
    draw(c,s,id,on,t);
  }
  window.Props = {
    single,
    lantern,
    pass,
    mask,
    scenery,
    age,
    items,
    restore,
    snapshot,
    change,
    paint,
    carry,
    has: (id) => !!placed[id],
  };
})();

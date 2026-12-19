'use strict';
(() => {
  let wait = 3 + Math.random() * 5,
    age = Infinity,
    event = null,
    requested = false,
    strikeId = 0,
    wasStorm = false;
  const rand = (a, b) => a + Math.random() * (b - a);
  const bound = (n, a, b) => Math.max(a, Math.min(b, n));
  const prefs = () => (typeof Display !== 'undefined' ? Display.prefs || {} : {});
  function config() {
    const p = prefs();
    const num = (v, a, b, d) => (Number.isFinite(v) ? bound(v, a, b) : d);
    return {
      power: num(p.flashPower, 0, 120, 90) / 100,
      interval: num(p.flashInterval, 6, 90, 18),
      branches: num(p.flashBranches, 0, 100, 75) / 100,
      style: ['mixed', 'cloud', 'bolt', 'soft'].includes(p.flashStyle) ? p.flashStyle : 'mixed',
    };
  }
  // Midpoint displacement creates a hierarchy of bends at different spatial scales.
  function jagged(a, b, rough, depth) {
    if (!depth) return [a, b];
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      len = Math.hypot(dx, dy) || 1;
    const d = rand(-1, 1) * len * rough;
    const m = [(a[0] + b[0]) / 2 - (dy / len) * d, (a[1] + b[1]) / 2 + (dx / len) * d];
    const left = jagged(a, m, rough * 0.9, depth - 1),
      right = jagged(m, b, rough * 0.9, depth - 1);
    return left.slice(0, -1).concat(right);
  }
  function ellipseGlow(c, x, y, rx, ry, alpha, color) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(' + color + ',' + alpha + ')');
    g.addColorStop(0.42, 'rgba(' + color + ',' + alpha * 0.43 + ')');
    g.addColorStop(1, 'rgba(' + color + ',0)');
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function worldLight(source, s, style, channel) {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const c = canvas.getContext('2d');
    c.scale(0.5, 0.5);
    function area(points, x, y, rx, ry, strength, color) {
      c.save();
      c.beginPath();
      c.moveTo(...points[0]);
      for (const p of points.slice(1)) c.lineTo(...p);
      c.closePath();
      c.clip();
      ellipseGlow(c, x, y, rx, ry, strength, color);
      c.restore();
    }
    const x = source,
      dir = x < 1217 ? 1 : -1;
    // Cache the scattered skylight together with the local highlights. The far
    // bank and near grass see different parts of the illuminated cloud deck.
    const diffuse = c.createLinearGradient(0, 0, 0, 1080);
    diffuse.addColorStop(0, '#b2cfff38');
    diffuse.addColorStop(0.44, '#bcd9ff21');
    diffuse.addColorStop(0.68, '#859bff17');
    diffuse.addColorStop(0.79, '#b1caff32');
    diffuse.addColorStop(1, '#94baff12');
    c.fillStyle = diffuse;
    c.fillRect(0, 0, 1920, 1080);
    ellipseGlow(c, x, 460, 2010, 895, style === 'cloud' ? 0.56 : 0.42, '177,206,255');
    ellipseGlow(c, x, 205, 1360, 445, 0.42, '213,229,255');
    ellipseGlow(c, 960 + (x - 960) * 0.45, 986, 1740, 288, 0.18, '142,182,255');
    const bounced = 1417 + (x - 1417) * 0.38;
    // Distant ridges receive a broad, diffuse wash from the storm cloud.
    area(
      [
        [0, 320],
        [1920, 320],
        [1920, 744],
        [0, 744],
      ],
      x,
      480,
      1050,
      245,
      0.33,
      '177,199,255',
    );
    // Shore, roof planes and walls are illuminated separately.
    const shore = [
      [973, 861],
      [1135, 811],
      [1320, 775],
      [1462, 769],
      [1920, 714],
      [1920, 1080],
      [0, 1080],
      [0, 810],
      [359, 912],
      [718, 974],
      [856, 986],
      [1023, 954],
      [1204, 900],
      [1385, 889],
      [1125, 875],
    ];
    area(shore, x, 645, 1530, 760, s.ground > 0.2 ? 0.48 : 0.32, '174,199,255');
    // Glints along the pier boards, broken up by the narrow joints.
    for (let i = 0; i < 13; i++) {
      const y = 883 + i * 9.45;
      const width = 51 + i * 3.8;
      ellipseGlow(c, 774 + (x - 774) * 0.025, y, width, 4.3, 0.34, '204,230,255');
    }
    area(
      [
        [1331, 708],
        [1417, 618],
        [1556, 616],
        [1637, 704],
        [1485, 704],
        [1417, 630],
        [1348, 706],
      ],
      bounced,
      595,
      830,
      460,
      0.78,
      '199,216,255',
    );
    area(
      [
        [1348, 697],
        [1417, 626],
        [1486, 693],
        [1615, 704],
        [1615, 790],
        [1348, 790],
      ],
      bounced,
      595,
      910,
      550,
      0.44,
      '185,207,255',
    );
    // Short soft cast shadow, directed away from the source.
    c.save();
    c.beginPath();
    c.moveTo(1201, 829);
    c.lineTo(1233, 829);
    c.lineTo(1217 + dir * 116 + 27, 850);
    c.lineTo(1217 + dir * 116 - 27, 854);
    c.closePath();
    const shadow = c.createLinearGradient(1217, 829, 1217 + dir * 116, 854);
    shadow.addColorStop(0, 'rgba(18,28,52,.27)');
    shadow.addColorStop(1, 'rgba(18,28,52,0)');
    c.fillStyle = shadow;
    c.fill();
    c.restore();
    area(
      [
        [510, 772],
        [980, 770],
        [1030, 811],
        [960, 854],
        [520, 864],
      ],
      bound(x, 545, 940),
      795,
      190,
      36,
      s.frozen ? 0.07 + 0.05 * (1 - (s.ground || 0)) : 0.47,
      '188,209,255',
    );
    const glass = bound(x, 515, 920);
    for (let i = 0; i < 52; i++) {
      const depth = rand(0, 1),
        px = glass + rand(-1, 1) * (15 + depth * 64);
      const py = 736 + depth * 112;
      ellipseGlow(
        c,
        px,
        py,
        rand(4, 36),
        rand(0.6, 2.6),
        s.frozen ? 0.16 * (1 - s.iceCover) : 0.7,
        '219,235,255',
      );
    }
    // Keep the bright core readable under the final atmospheric pass.
    if (style !== 'soft') {
      c.globalCompositeOperation = 'destination-out';
      c.globalAlpha = 0.7;
      c.drawImage(channel, 0, 0);
    }
    return canvas;
  }
  function generate(cfg, s) {
    const canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 920;
    const c = canvas.getContext('2d');
    const style = cfg.style === 'mixed' ? (Math.random() < 0.34 ? 'cloud' : 'bolt') : cfg.style;
    // Keep all channels west of the cottage and above the shoreline.
    const x = rand(230, 1090),
      y = rand(115, 245);
    const ground = style === 'bolt';
    const end = [bound(x + rand(-140, 140), 150, 1180), ground ? rand(505, 550) : rand(255, 350)];
    const soft = style === 'soft';
    ellipseGlow(c, x, y + 75, 510, 270, soft ? 0.24 : 0.42, '164,190,255');
    ellipseGlow(c, x + 30, 345, 430, 155, soft ? 0.08 : 0.22, '175,199,255');
    ellipseGlow(c, x + 45, 515, 355, 105, ground ? 0.23 : 0.12, '177,204,255');
    // Reflection lies on the inlet, with a reduced, broken reflection over ice.
    const paths = [];
    if (style !== 'cloud' && !soft) {
      const main = jagged([x, y], end, 0.21, 7);
      for (let i = 0; i < main.length; i += 4) ellipseGlow(c, ...main[i], 36, 36, 0.18, '147,183,255');
      ellipseGlow(c, x, y, 120, 68, 0.58, '214,228,255');
      paths.push({ points: main, width: 3.1 });
      function fork(start, dx, dy, width, level) {
        const dest = [bound(start[0] + dx, 115, 1200), Math.min(555, start[1] + dy)];
        const points = jagged(start, dest, 0.22, level > 1 ? 4 : 3);
        paths.push({ points, width });
        if (level <= 1) return;
        for (let k = 0; k < 2; k++) {
          if (Math.random() > cfg.branches * 0.88) continue;
          const p = points[Math.floor(points.length * rand(0.32, 0.7))];
          fork(
            p,
            dx * rand(0.25, 0.62) + (k ? 1 : -1) * rand(10, 43),
            dy * rand(0.32, 0.62),
            width * 0.54,
            level - 1,
          );
        }
      }
      for (let i = 5; i < main.length - 5; i += 16) {
        if (Math.random() > cfg.branches * 0.88) continue;
        const sign = Math.random() < 0.5 ? -1 : 1;
        fork(main[i], sign * rand(38, 107), rand(42, 112), 1.45, 2);
      }
    } else if (style === 'cloud') {
      const root = [x - 110, y + 35];
      for (let i = 0; i < 3; i++) {
        const points = jagged(root, [x + rand(20, 190), y + rand(20, 75)], 0.28, 4);
        paths.push({ points, width: rand(1.2, 2.1) });
      }
    }
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (const path of paths) {
      const pts = path.points;
      c.beginPath();
      c.moveTo(...pts[0]);
      for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]);
      c.strokeStyle = 'rgba(114,151,255,.28)';
      c.lineWidth = path.width * 4.8;
      c.stroke();
      c.strokeStyle = 'rgba(182,206,255,.56)';
      c.lineWidth = path.width * 2.1;
      c.stroke();
      // Three tapered sections retain detail without a draw call per segment.
      for (let band = 0; band < 3; band++) {
        const from = Math.floor(((pts.length - 1) * band) / 3),
          to = Math.floor(((pts.length - 1) * (band + 1)) / 3);
        c.beginPath();
        c.moveTo(...pts[from]);
        for (let i = from + 1; i <= to; i++) c.lineTo(...pts[i]);
        c.lineWidth = path.width * (1 - band * 0.29);
        c.strokeStyle = '#ffffff';
        c.stroke();
      }
    }
    return { canvas, x, style, light: worldLight(x, s, style, canvas) };
  }
  function draw(c, s, t, dt) {
    const storm = s.kind === 'storm' && s.intensity > 0.04 && (s.lightning || requested || event);
    illumination = 0;
    if (!storm) {
      age = Infinity;
      event = null;
      wasStorm = false;
      return;
    }
    const cfg = config();
    if (!wasStorm) {
      wait = rand(2, Math.min(8, cfg.interval));
      wasStorm = true;
    }
    wait -= Math.max(0, dt);
    age += Math.max(0, dt);
    if (requested || (s.lightning && wait <= 0 && cfg.power > 0)) {
      const natural = !requested;
      requested = false;
      wait = cfg.interval * rand(0.65, 1.35);
      if (cfg.power > 0) {
        event = generate(cfg, s);
        if (natural) strikeId++;
        age = 0;
      }
    }
    if (!event || age > 1.15) {
      event = null;
      return;
    }
    // One rounded rise and a long fading afterglow, with no repeated full-screen flashes.
    const pulse = (1 - Math.exp(-age * 36)) * Math.exp(-age * 4.3);
    const after = 0.15 * Math.exp(-age * 2.8);
    const alpha = bound((pulse + after) * cfg.power * 0.72, 0, 0.77);
    illumination = event.style === 'soft' ? alpha * 0.35 : Math.min(0.83, alpha * 1.22);
    c.save();
    c.globalAlpha = alpha;
    c.globalCompositeOperation = 'lighter';
    c.drawImage(event.canvas, 0, 0);
    c.restore();
  }
  let illumination = 0;
  function light(c, s) {
    if (!event || !illumination || s.kind !== 'storm') return;
    c.save();
    c.globalAlpha = illumination;
    c.drawImage(event.light, 0, 0, 1920, 1080);
    c.restore();
  }
  window.Lightning = {
    get strikeId() {
      return strikeId;
    },
    draw,
    light,
    test() {
      requested = true;
    },
  };
})();

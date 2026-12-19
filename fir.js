'use strict';
const Fir = (() => {
  function draw(c, x, y, h, color, snow, amount = 0, seed = 0) {
    if (h <= 0) return;
    const { mix } = Art;
    const cover = Math.max(0, Math.min(1, amount));
    let state = Math.floor(seed * 4294967296) >>> 0;
    function random() {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    }
    const shadow = mix(color, '#080f25', 0.36);
    const deep = mix(color, '#0b1729', 0.2);
    const middle = mix(color, snow, 0.11);
    const needles = mix(color, snow, 0.21);
    const tips = mix(color, snow, 0.3);
    const snowHigh = mix(color, snow, 0.88);
    const snowLow = mix(color, snow, 0.59);
    const snowEdge = mix(color, snow, 0.96);

    c.save();
    c.translate(x, y - h);
    c.scale(h, h);

    // The exposed foot and the stem behind the whorls share the same slight bend.
    const bend = (random() - 0.5) * 0.014;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(bend, 0.25, bend - 0.007, 0.66, -0.01, 1);
    c.lineTo(0.011, 1);
    c.bezierCurveTo(bend + 0.01, 0.69, bend + 0.004, 0.29, 0, 0);
    c.fillStyle = shadow;
    c.fill();
    c.beginPath();
    c.moveTo(-0.003, 1);
    c.lineTo(bend - 0.003, 0.83);
    c.lineTo(bend + 0.004, 0.84);
    c.lineTo(0.003, 1);
    c.fillStyle = mix(color, '#7e726f', 0.27);
    c.fill();

    function branch(root, depth, dir, reach, rise, thickness, near) {
      // Each spray has a drooping base and a tip that turns toward the light.
      const bow = thickness * (0.37 + random() * 0.69);
      const point = (t) => depth + rise * t + bow * 4 * t * (1 - t);
      const upper = (t) => point(t) - thickness * (0.82 + 0.48 * t) * Math.sqrt(1 - t);
      const lower = (t) => point(t) + thickness * (0.48 + 0.82 * t) * Math.sqrt(1 - t);

      c.save();
      c.translate(root, 0);
      c.scale(dir, 1);

      // Draw the fine fans behind the broad bough, so each fork merges at its base.
      const fanCount = near ? 5 : 7;
      const fans = [];
      for (let i = 0; i < fanCount; i++) {
        const t = (i + 0.5 + random() * 0.46) / (fanCount + 0.3);
        const up = random() < (near ? 0.41 : 0.54) ? -1 : 1;
        const end = Math.min(1, t + 0.15 + random() * 0.18);
        const dx = reach * (end - t);
        const dy = thickness * up * (0.79 + random() * 0.85) * (1 - t * 0.63);
        const base = point(t);
        const tip = point(end) + dy;
        const spread = thickness * (0.33 + random() * 0.15) * (1 - t * 0.53);
        const sx = t * reach;
        const tx = end * reach;
        fans.push({ sx, tx, base, tip, spread, up });
        c.beginPath();
        c.moveTo(sx, base);
        c.quadraticCurveTo(sx + dx * 0.42, tip - spread, tx - dx * 0.12, tip - spread * 0.62);
        c.lineTo(tx - dx * 0.27, tip - spread * 0.18);
        c.lineTo(tx, tip);
        c.lineTo(tx - dx * 0.24, tip + spread * 0.41);
        c.lineTo(tx - dx * 0.12, tip + spread * 0.72);
        c.quadraticCurveTo(sx + dx * 0.47, base + spread * 0.77, sx, base);
        c.fillStyle = up < 0 ? middle : deep;
        c.fill();
      }

      c.beginPath();
      c.moveTo(0, upper(0));
      c.bezierCurveTo(reach * 0.23, upper(0.17), reach * 0.64, upper(0.83), reach, point(1));
      for (let i = 7; i > 0; i--) {
        const t = (i + random() * 0.54) / 8.4;
        const fringe = thickness * (0.05 + random() * 0.26);
        c.quadraticCurveTo(reach * (t + 0.05), lower(t) + fringe * 0.48, reach * t, lower(t) + fringe);
        c.lineTo(reach * (t - 0.048), lower(t - 0.048) - thickness * 0.11);
      }
      c.quadraticCurveTo(reach * 0.036, lower(0.075), 0, lower(0));
      c.closePath();
      const shade = c.createLinearGradient(0, depth - thickness, reach * 0.08, depth + rise + thickness * 1.45);
      shade.addColorStop(0, near || dir < 0 ? needles : middle);
      shade.addColorStop(0.45, near ? middle : color);
      shade.addColorStop(1, shadow);
      c.fillStyle = shade;
      c.fill();

      // Split the light into small needle clusters and branchlets.
      c.beginPath();
      for (const { sx, tx, base, tip, spread, up } of fans) {
        const length = tx - sx;
        c.moveTo(sx + length * 0.16, base - spread * 0.21);
        c.quadraticCurveTo(sx + length * 0.55, tip + up * spread * 0.46, tx, tip);
        c.quadraticCurveTo(sx + length * 0.59, tip + spread * 0.45, sx + length * 0.16, base - spread * 0.21);
        c.moveTo(sx + length * 0.48, base * 0.42 + tip * 0.58);
        c.lineTo(sx + length * 0.83, tip + spread * 0.7);
        c.lineTo(sx + length * 0.72, tip + spread * 0.21);
      }
      c.fillStyle = near ? tips : needles;
      c.fill();

      // Broken caps follow each bough, with a cool lip below the lit surface.
      const capStart = 0.03 + random() * 0.23;
      const capEnd = 0.75 + random() * 0.19;
      const split = 0.49 + random() * 0.2;
      const pocket = random();
      if (cover > 0.015) {
        const cap = (start, end, weight) => {
          const middle = (start + end) / 2;
          const edge = thickness * (0.16 + 0.7 * cover) * weight;
          c.beginPath();
          c.moveTo(start * reach, upper(start) + edge * 0.19);
          c.bezierCurveTo(
            (start * 0.62 + middle * 0.38) * reach,
            upper(start) - edge * 1.05,
            (middle - 0.05) * reach,
            upper(middle) - edge * 0.98,
            middle * reach,
            upper(middle) - edge * 0.75,
          );
          c.quadraticCurveTo(
            (end - 0.11) * reach,
            upper(end - 0.11) - edge * 0.75,
            end * reach,
            upper(end) + edge * 0.24,
          );
          c.quadraticCurveTo(
            (end - 0.04) * reach,
            upper(end) + edge * 0.83,
            (end - 0.1) * reach,
            upper(end - 0.1) + edge * 0.48,
          );
          c.bezierCurveTo(
            (middle + 0.04) * reach,
            upper(middle) + edge * 1.25,
            (middle - 0.06) * reach,
            upper(middle) + edge * 0.17,
            (start + 0.06) * reach,
            upper(start + 0.06) + edge * 0.55,
          );
          c.closePath();
          c.fillStyle = snowLow;
          c.fill();
          c.beginPath();
          c.moveTo(start * reach, upper(start) + edge * 0.19);
          c.bezierCurveTo(
            (start * 0.62 + middle * 0.38) * reach,
            upper(start) - edge * 1.05,
            (middle - 0.05) * reach,
            upper(middle) - edge * 0.98,
            middle * reach,
            upper(middle) - edge * 0.75,
          );
          c.quadraticCurveTo(
            (end - 0.11) * reach,
            upper(end - 0.11) - edge * 0.75,
            end * reach,
            upper(end) + edge * 0.24,
          );
          c.quadraticCurveTo(
            middle * reach,
            upper(middle) - edge * 0.12,
            start * reach,
            upper(start) + edge * 0.19,
          );
          c.fillStyle = near ? snowEdge : snowHigh;
          c.fill();
        };
        c.save();
        c.globalAlpha *= Math.min(0.94, cover * (1.2 + pocket * 0.64));
        if (pocket < 0.48) {
          cap(capStart + (1 - cover) * 0.12, split + cover * 0.08, 0.89);
          if (cover > 0.37) cap(split + 0.09, Math.max(split + 0.27, capEnd), 0.6 * cover);
        } else {
          cap(capStart + (1 - cover) * 0.17, capEnd, 0.74 + pocket * 0.37);
        }
        c.restore();
      }
      c.restore();
    }

    c.save();
    c.scale(1, 0.94);
    // Fill some of the gaps near the trunk with receding, shorter sprays.
    c.fillStyle = deep;
    for (let j = 0; j < 33; j++) {
      const f = j / 33,
        y0 = 0.042 + f * 0.806;
      const d = j % 2 ? 1 : -1,
        w = d * (0.014 + 0.107 * f) * (0.83 + 0.17 * Math.sin(j * 14 + seed * 7));
      c.beginPath();
      c.moveTo(-w * 0.23, y0 - 0.025);
      c.quadraticCurveTo(w * 0.41, y0 + 0.017, w, y0 + 0.022);
      c.lineTo(w * 0.7, y0 + 0.038);
      c.lineTo(w * 0.73, y0 + 0.029);
      c.quadraticCurveTo(w * 0.39, y0 + 0.055, -w * 0.22, y0 + 0.043);
      c.fill();
    }
    const whorls = 19;
    for (let i = whorls - 1; i >= 0; i--) {
      const f = i / (whorls - 1);
      const tier = 0.085 + f * 0.81 + (random() - 0.5) * 0.019;
      const envelope = 0.038 + Math.pow(f, 1.02) * 0.191;
      const root = Math.sin(f * Math.PI) * bend * 0.57;
      const first = random() < 0.5 ? -1 : 1;
      for (const dir of [first, -first]) {
        const reach = envelope * (0.85 + random() * 0.15);
        const depth = tier + (random() - 0.5) * 0.023;
        const rise = 0.006 + random() * (0.025 + f * 0.026);
        const thickness = 0.017 + f * (0.012 + random() * 0.013);
        branch(root - dir * thickness * 0.23, depth, dir, reach, rise, thickness, false);
      }
      const dir = random() < 0.5 ? -1 : 1;
      branch(
        root - dir * envelope * 0.25,
        tier + 0.006,
        dir,
        envelope * (0.47 + random() * 0.21),
        0.025 + random() * (0.009 + f * 0.006),
        0.012 + f * 0.018,
        true,
      );
    }
    c.restore();

    // Fine leader with short irregular shoots instead of a solid spear.
    for (let j = 0; j < 7; j++) {
      const f = (7 - j) / 7,
        rootY = 0.004 + f * 0.075;
      for (const d of [-1, 1]) {
        const reach = (0.006 + 0.023 * f) * (0.68 + 0.35 * random());
        branch(0, rootY + random() * 0.003, d, reach, 0.003 + f * 0.011, 0.002 + f * 0.006, false);
      }
    }
    c.restore();
  }

  return { draw };
})();

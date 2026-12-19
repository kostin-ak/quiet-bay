'use strict';
const Resident = (() => {
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, v) => a + (b - a) * v;
  const smooth = (v) => {
    const f = clamp(v);
    return f * f * (3 - 2 * f);
  };
  const span = (t, a, b) => smooth((t - a) / (b - a));
  const { PI, cos, sin } = Math;
  const startDoor = 1.65,
    endDoor = 1.6;
  const steps = { x: 1417, y: 804 };
  const carryTool = [12, -8, -1.96, 0.06];
  const workTool = [
    [0, ...carryTool],
    [0.23, 17, -3, -2.13, 0.12],
    [0.43, 26, -1.4, -2.48, 0.47],
    [0.55, 29, -2, -2.61, 0.52],
    [0.72, 25, -19, -2.97, 0.28],
    [0.8, 22, -35, -3.49, -0.12],
    [0.9, 20, -27, -2.9, -0.05],
    [1, ...carryTool],
  ];

  function polygon(c, color, ...points) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function line(c, color, width, ...points) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function oval(c, color, x, y, rx, ry, tilt = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, tilt, 0, 2 * PI);
    c.fillStyle = color;
    c.fill();
  }
  function colors(s, allowUmbrella) {
    const { mix } = Art;
    const p = s.palette;
    const look = Wardrobe.resolve(s, s.outfitSpec);
    const paint = (color, dark, dim = 0.16) => mix(color, dark, dim + s.night * 0.35);
    return {
      persona: look.persona,
      child: People.kids.includes(look.persona),
      hair: paint(People.faces[look.persona][1], p[7], 0.09),
      costume: look.costume,
      summer: look.style === 'summer',
      winter: look.style === 'winter',
      raincoat: look.style === 'raincoat',
      umbrella: allowUmbrella && look.umbrella,
      wind: Math.max(-0.24, Math.min(0.24, (s.crosswind || 0) * 0.019)),
      breath: clamp((4 - s.climate) / 15),
      wet: s.kind === 'rain' || s.kind === 'storm',
      coat: paint(look.coat, p[5]),
      coatLit: paint(mix(look.coat, '#fff1d8', 0.38), p[5]),
      coatDark: paint(mix(look.coat, p[7], 0.44), p[6]),
      trim: paint(look.trim, p[5]),
      hat: paint(look.hat, p[7]),
      knit: paint(mix(look.hat, look.trim, 0.54), p[5]),
      scarf: paint(look.scarf, p[5]),
      canopy: paint(look.canopy, p[5]),
      canopyLight: paint(mix(look.canopy, look.trim, 0.29), p[5]),
      canopyShadow: paint(mix(look.canopy, p[7], 0.46), p[6]),
      pants: paint('#3b4656', p[7]),
      dark: p[7],
      seam: paint('#697381', p[7]),
      skin: paint(look.costume === 'vampire' ? '#efdbde' : People.faces[look.persona][0], p[5]),
      cheek: paint('#c88774', p[5]),
      sole: paint('#8c6551', p[7]),
      leather: paint('#634a42', p[7]),
      wood: paint('#b4774f', p[7]),
      cut: paint('#e7b77e', p[7]),
      bark: paint('#785344', p[7]),
      steel: paint('#738a9a', p[7]),
      shine: paint('#c7dbe4', p[5]),
      snow: p[8],
    };
  }

  function drawDoor(c, s, open) {
    if (open < 0.006) return;
    c.save();
    c.globalAlpha *= open * s.rooms[0] * 0.44;
    polygon(c, '#ffd08a', 1402, 789, 1433, 789, 1450, 819, 1378, 815);
    c.restore();
    const interior = c.createLinearGradient(0, 724, 0, 790);
    interior.addColorStop(0, '#40232b');
    interior.addColorStop(0.75, '#6f3f31');
    interior.addColorStop(1, '#b6794d');
    c.fillStyle = interior;
    c.fillRect(1401, 724, 32, 65);
    line(c, '#e6a972', 1.6, 1432, 726, 1432, 788, 1406, 788);
    const width = 32 * cos(open * 1.27);
    const edge = 1401 + width;
    const dip = open * 9;
    polygon(c, '#694035', 1401, 724, edge, 724 + dip, edge, 790 + dip, 1401, 789);
    polygon(c, '#452b2d', 1402, 729, edge - 1, 729 + dip, edge - 1, 763 + dip, 1402, 763);
    polygon(
      c,
      Art.mix(s.palette[5], '#cc9159', s.rooms[0]),
      1402 + width * 0.13,
      731 + dip * 0.13,
      edge - width * 0.13,
      731 + dip * 0.87,
      edge - width * 0.13,
      760 + dip * 0.87,
      1402 + width * 0.13,
      760 + dip * 0.13,
    );
    line(
      c,
      '#4d3030',
      Math.max(1, width * 0.07),
      1401 + width * 0.5,
      730 + dip * 0.5,
      1401 + width * 0.5,
      762 + dip * 0.5,
    );
    oval(c, '#deb479', edge - 2, 771 + dip, 1.15, 1.35);
    line(c, '#9c664d', 1, edge, 725 + dip, edge, 789 + dip);
  }

  function boot(c, p, x, y, far) {
    const shaft = p.raincoat ? 10.5 : p.summer ? 4.7 : p.winter ? 8.2 : 6.9;
    polygon(
      c,
      far ? p.dark : p.raincoat ? p.coatDark : p.leather,
      x - 3.7,
      y - shaft,
      x + 2.8,
      y - shaft + 0.1,
      x + 3.3,
      y - 3.7,
      x + 6.4,
      y - 3,
      x + 7.2,
      y - 1.2,
      x + 6.7,
      y,
      x - 4.2,
      y,
      x - 4.7,
      y - 2.6,
    );
    line(c, p.sole, 1.05, x - 3.9, y - 0.7, x + 5.9, y - 0.7);
    if (!far) line(c, p.trim, 0.78, x + 0.1, y - shaft + 1.5, x + 2.8, y - shaft + 1.6);
  }
  function arm(c, p, shoulder, hand, far, elbowDown) {
    const elbow =
      !far && hand[1] < -41 && hand[0] > 10
        ? [12, -33]
        : [lerp(shoulder[0], hand[0], 0.44) - 2, lerp(shoulder[1], hand[1], 0.56) + elbowDown];
    const sleeve = p.winter ? 7.9 : p.raincoat ? 7.2 : 6.5;
    const wrist = p.summer ? [lerp(shoulder[0], elbow[0], 0.9), lerp(shoulder[1], elbow[1], 0.9)] : hand;
    line(c, p.dark, sleeve, ...shoulder, ...elbow, ...hand);
    if (p.summer) {
      line(c, far ? p.coatDark : p.coat, sleeve - 1.35, ...shoulder, ...wrist);
      line(c, far ? p.cheek : p.skin, 4.2, ...wrist, ...hand);
    } else {
      line(c, far ? p.coatDark : p.coat, sleeve - 1.35, ...shoulder, ...elbow, ...hand);
    }
    if (!far) line(c, p.coatLit, 1.55, shoulder[0] + 0.7, shoulder[1] - 0.9, elbow[0] + 0.9, elbow[1] - 0.8);
    oval(c, p.winter ? p.dark : p.cheek, ...hand, p.winter ? 3.5 : 3, 2.6, -0.48);
    oval(c, p.winter ? p.knit : p.skin, hand[0] + 0.8, hand[1] - 0.8, 1.8, 1.15, -0.51);
  }

  function umbrella(c, p, hand, angle, open) {
    c.save();
    c.translate(...hand);
    c.rotate(angle);
    const width = 25 * (0.24 + open * 0.76);
    line(c, p.dark, 2.15, 0, 5, 0, -43);
    line(c, p.trim, 0.8, -0.25, -1, -0.25, -40);
    c.beginPath();
    c.moveTo(0, 4);
    c.quadraticCurveTo(0, 9, 4, 9);
    c.quadraticCurveTo(7, 9, 7, 5);
    c.lineWidth = 2.1;
    c.strokeStyle = p.dark;
    c.stroke();

    const edges = [-1, -0.62, -0.2, 0.23, 0.65, 1];
    const colors = [p.canopyShadow, p.canopy, p.canopyLight, p.canopy, p.canopyShadow];
    for (let i = 0; i < edges.length - 1; i++) {
      const a = edges[i],
        b = edges[i + 1];
      const ay = -28 - 2.4 * a * a,
        by = -28 - 2.4 * b * b;
      c.beginPath();
      c.moveTo(0, -46);
      c.quadraticCurveTo(a * width * 0.78, -45, a * width, ay);
      c.quadraticCurveTo((a + b) * width * 0.5, -34, b * width, by);
      c.quadraticCurveTo(b * width * 0.78, -45, 0, -46);
      c.fillStyle = colors[i];
      c.fill();
      c.lineWidth = i === 2 ? 0.75 : 0.52;
      c.strokeStyle = i === 2 ? p.trim : p.canopyShadow;
      c.stroke();
    }
    line(c, p.dark, 1.4, 0, -46, 0, -48.2);
    c.restore();
  }

  function shovel(c, p, bx, by, angle, loaded) {
    const x = cos(angle),
      y = sin(angle);
    line(c, p.dark, 2.8, bx, by, bx + x * 30, by + y * 30);
    line(c, p.wood, 1.65, bx, by, bx + x * 30, by + y * 30);
    oval(c, p.dark, bx + x * 31, by + y * 31, 3.3, 2.5, angle);
    line(
      c,
      p.knit,
      0.95,
      bx + x * 31 - y * 1.4,
      by + y * 31 + x * 1.4,
      bx + x * 31 + y * 1.4,
      by + y * 31 - x * 1.4,
    );
    c.save();
    c.translate(bx, by);
    c.rotate((angle + 2.55) * 0.6);
    polygon(c, p.dark, -3, -4, 1, -5, 7, -2, 9, 0, 5, 1, -1, 0);
    polygon(c, p.steel, -2, -3.5, 1, -4, 7, -1.5, 8.5, -0.4, 4.5, 0.4);
    line(c, p.shine, 0.85, 2, -3.15, 7.8, -0.9);
    if (loaded) {
      polygon(c, p.snow, -2, -3, -1, -5, 2, -7, 4, -5.8, 6, -5.2, 8, -1.7, 3, -2.2);
      oval(c, p.shine, 3.4, -4.6, 2.3, 0.9);
    }
    c.restore();
  }

  function logs(c, p, x, y) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.22);
    for (const [dx, dy, length, tilt] of [
      [-2, -3, 16, -0.2],
      [0, 2, 19, 0.04],
      [3, 5, 14, -0.11],
    ]) {
      c.save();
      c.translate(dx, dy);
      c.rotate(tilt);
      line(c, p.dark, 5.9, -length / 2, 0, length / 2, 0);
      line(c, p.bark, 4.7, -length / 2, 0, length / 2, 0);
      line(c, p.wood, 1, -length / 2, -1.6, length / 2, -1.4);
      oval(c, p.cut, length / 2, 0, 2.5, 2.2, -0.06);
      oval(c, p.wood, length / 2, 0, 1.05, 1.1, -0.11);
      c.restore();
    }
    c.restore();
  }

  function clothing(c, p, walking, time) {
    const width = p.winter ? 9.2 : p.raincoat ? 9.6 : 7.7;
    const hem = p.raincoat ? 11 : p.winter ? 3.7 : p.summer ? -0.9 : 1.7;
    polygon(
      c,
      p.dark,
      -width,
      hem - 0.7,
      -width + 1.4,
      -13,
      -5,
      -18,
      3,
      -19,
      7,
      -14,
      width - 0.3,
      hem - 1.0,
      2,
      hem + 0.6,
      -6.7,
      hem - 0.2,
    );
    polygon(
      c,
      p.coat,
      -width + 1.1,
      hem - 1.7,
      -width + 2.3,
      -12.6,
      -4.7,
      -17,
      2.7,
      -17.7,
      6.1,
      -13.4,
      width - 1.2,
      hem - 1.7,
      1.8,
      hem - 0.4,
      -5.6,
      hem - 1.1,
    );
    polygon(c, p.coatLit, -4.8, -16.7, 3.1, -17.4, 5.1, -14.4, -3.5, -12.7, -width + 2, -10.0);
    polygon(
      c,
      p.coatDark,
      -width + 1.1,
      hem - 6.4,
      -3.9,
      hem - 4.1,
      width - 1.4,
      hem - 3.1,
      width - 1.2,
      hem - 1.7,
      1.8,
      hem - 0.4,
      -5.6,
      hem - 1.1,
    );

    if (p.raincoat) {
      line(c, p.coatDark, 1.65, 3.7, -15, 4.6, -3, 6.6, 7.7);
      line(c, p.trim, 1.15, -7.7, 6.0, -3.2, 7.9, 4.4, 8.2);
      for (const y of [-9, -3, 3]) oval(c, p.trim, 4.9 + y * 0.13, y, 0.64, 0.62);
      return;
    }
    if (p.summer) {
      line(c, p.trim, 1.5, -4.4, -17.4, 0.4, -15.8, 4.2, -17);
      line(c, p.trim, 0.82, -5.5, -2.9, 4.6, -2.3);
      polygon(c, p.coatDark, 0.5, -11, 4.5, -11.5, 4.7, -7.8, 2.3, -7.0, 0.7, -7.4);
      return;
    }
    line(c, p.coatDark, 1.15, 4.8, -13.5, 5.9, hem - 3.2);
    line(c, p.trim, 0.95, 0.9, -6.8, 3.3, -6.0);
    if (p.winter) {
      line(c, p.coatDark, 0.9, -6.1, -8.2, -0.9, -7.0, 4.5, -7.4);
      line(c, p.coatDark, 1.0, -6.9, -2.7, -0.8, -1.55, 5.7, -1.7);
      line(c, p.scarf, 3.1, -4.3, -18, 0, -16.9, 4.2, -17.4);
      line(c, p.scarf, 2.8, -4.6, -17.8, -9.2, -15.2, -12.4, -14 + sin(time * 6) * walking);
    } else {
      line(c, p.scarf, 2.1, -4.4, -16.8, 0.3, -15.9, 4.4, -16.8);
      line(c, p.trim, 1.1, 4.4, -12.1, 4.6, -10.2);
    }
  }

  function breath(c, p, time, direction) {
    const pulse = (time + 0.32) % 2.75;
    if (pulse > 0.85) return;
    for (let i = 0; i < 3; i++) {
      const age = (pulse - i * 0.13) / 0.58;

      if (age <= 0 || age >= 1) continue;
      const opacity = Math.round(72 * sin(PI * age) * p.breath)
        .toString(16)
        .padStart(2, '0');
      oval(
        c,
        p.snow + opacity,
        6 + (9 + 18 * p.wind * direction) * age,
        2 - 7 * age - i * 0.8,
        0.9 + age * 2.25,
        0.6 + age * 1.4,
        -0.28,
      );
    }
  }

  function splash(c, p, x, y, phase, walking) {
    const age = ((phase + 2 * PI - PI * 0.5) % (2 * PI)) / 0.94;
    if (age >= 1) return;
    c.save();
    c.globalAlpha *= (1 - age) * walking * 0.72;
    oval(c, p.shine, x + age * 5, y + 0.6, 1.8 + age * 2.1, 0.46);
    for (const side of [-1, 1]) {
      oval(c, p.shine, x + side * (2.4 + age * 7), y - 11 * age * (1 - age), 0.76, 0.58);
    }
    c.restore();
  }

  function masqueradeBack(c, p, walking, time) {
    const sway = sin(time * 4) * (1 + walking * 1.5) + 5 * p.wind;
    if (p.costume === 'cat') {
      c.beginPath();
      c.moveTo(-5, -2);
      c.bezierCurveTo(-22, 10, -12, -9, -19 + sway, -9);
      c.strokeStyle = '#26213b';
      c.lineWidth = 4;
      c.stroke();
      oval(c, '#e68d43', -19 + sway, -9, 2, 2);
    } else if (p.costume === 'vampire' || p.costume === 'witch') {
      const edge = -15 - walking * 4 + sway;
      const lining = p.costume === 'witch' ? '#9853cb' : '#d63449';
      polygon(c, '#21172e', -4, -18, edge, 10, edge + 6, 8, edge + 10, 12, 2, 5, 3, -14);
      polygon(c, lining, -4, -15, edge + 2, 8, edge + 6, 6, edge + 10, 10);
      if (p.costume === 'vampire') {
        polygon(c, '#24182e', -12, -28, 9, -26, 4, -13, -6, -13);
        polygon(c, lining, -10, -26, 8, -25, 5, -17, -5, -14);
      }
    }
  }
  function masqueradeHead(c, costume, reaction, canopy) {
    const black = '#221832';
    if (costume === 'witch') {
      c.scale(1, 1 - canopy * 0.22);
      oval(c, black, -1, -3, 12, 2.3, -0.08);
      polygon(c, black, -8, -4, -4, -14, -10, -18, -1, -17, 6, -4);
      polygon(c, '#643486', -6, -6, -3, -14, -7, -17, -2, -15, 1, -6);
      line(c, '#bc5abe', 2, -6, -5, 4, -5.6);
      line(c, '#ffcd53', 2.9, 1, -5.3, 2, -5.3);
      oval(c, '#ffbc63', -10, -17, 1.25, 1.25);
      return;
    }
    if (costume === 'vampire') {
      polygon(c, black, -6, 2, -7, -5, -3, -9, 6, -8, 4, -6, 7, -6, 2, -1, -1, -4, -3, 1);
      oval(c, '#ff5140', 3.6 - reaction * 1.6, 0.1, 0.8, 0.85);
      line(c, '#83283d', 1.3, 1, 3, 4.7, 3.4);
      for (const x of [1.6, 4]) polygon(c, '#fff7de', x - 0.7, 3, x + 0.8, 3, x, 5.4);
      return;
    }
    const shift = 1.5 - reaction * 1.5;
    if (costume === 'cat') {
      for (const sign of [-1, 1]) {
        polygon(c, black, sign * 8, -12, sign * 7, -2, 0, -5);
        polygon(c, '#db7c96', sign * 6.6, -9, sign * 6, -5, sign * 3, -6);
      }
      oval(c, '#2d2548', 0, -0.4, 8, 7.2);
      c.translate(shift, 0);
      for (const sign of [-1, 1]) {
        oval(c, '#bbfc69', sign * 3, -1, 2, 1.5, sign * -0.25);
        oval(c, black, sign * 3, -1, 0.45, 1.5);
        for (const y of [1, 4]) line(c, '#e2bfda', 0.6, sign * 3, 2, sign * 9, y);
      }
      polygon(c, '#ff9fa5', -1.4, 1, 1.4, 1, 0, 2.5);
      oval(c, '#ffc957', 0, 7, 1.65, 1.65);
      return;
    }
    line(c, '#5d7438', 3, -0.5, -6, -1, -10, 1, -12);
    oval(c, '#8bac46', -3, -9, 3, 1.35, 0.35);
    oval(c, '#a43b1b', 0, 0, 10, 8.4);
    for (const sign of [-1, 1]) oval(c, '#ed651d', sign * 4, 0, 4.8, 7.7);
    oval(c, '#ff8b22', 0, 0, 3.8, 8);
    c.translate(shift, 0);
    for (const sign of [-1, 1]) {
      polygon(c, '#6b271d', sign * 6, -4.8, sign * 0.5, -1, sign * 5, 0.2);
      polygon(c, '#fff181', sign * 5.2, -3.6, sign * 1.8, -1, sign * 4.6, -0.7);
    }
    polygon(c, '#572039', -6, 1, -2, 3, -1, 2, 2, 3, 6, 1, 4, 5, 0, 6, -4, 5);
    line(c, '#ffec74', 1.2, -4, 3, -2, 4, 0, 3.5, 2, 4.4, 4, 3);
  }
  function resident(c, p, pose, reaction, time) {
    const { x, y, direction, distance = 0, walking = 0, alpha = 1, tool, bundle } = pose;
    if (alpha <= 0) return;
    const phase = (distance * PI) / (p.child ? 9 : 13);
    const swing = [sin(phase), -sin(phase)];
    const lift = [Math.max(0, cos(phase)), Math.max(0, -cos(phase))];
    const bend = pose.bend || 0;
    const lean = bend + walking * (0.11 + (bundle ? 0.04 : 0));
    const hip = -21 + Math.max(0, bend) * 7 - Math.abs(cos(phase)) * 1.1 * walking;
    const rotate = (u, v) => [u * cos(lean) - v * sin(lean), hip + u * sin(lean) + v * cos(lean)];
    c.save();
    c.globalAlpha *= alpha;
    oval(c, p.dark + '45', x, y + 1, 11.4, 3.2);
    c.translate(x, y);
    const scale = (pose.scale || 1.09) * (pose.sized ? 1 : People.faces[p.persona][2]);
    const effects = !(pose.onDeck && scale > 2);
    c.scale(direction * scale, scale);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (let i = 0; i < 2; i++) {
      const far = i === 0;
      const footX = (far ? 1.5 : -2.2) + swing[i] * walking * 6;
      const footY = -lift[i] * walking * 3 - (far ? 1.5 : 0);
      const kneeX = footX * 0.48 + 1.25 + lift[i] * walking * 1.7 + bend * 3;
      if (effects && p.wet && walking > 0.35) splash(c, p, footX, footY, phase + i * PI, walking);
      line(c, p.dark, 9.1, -2 + i * 3, hip, kneeX, -11 + footY * 0.5, footX, footY - 4);
      line(c, far ? p.dark : p.pants, 7.55, -2 + i * 3, hip, kneeX, -11 + footY * 0.5, footX, footY - 4);
      if (!far) line(c, p.seam, 1.25, kneeX + 2, -10.6 + footY * 0.5, footX + 2.3, footY - 5.1);
      boot(c, p, footX, footY, far);
    }
    const shoulder = rotate(1, -14);
    const farShoulder = rotate(4, -15);
    const wave = reaction * (0.65 + 0.35 * sin(time * 23));
    const canopy =
      p.umbrella && !tool && !bundle && pose.action !== 'shovel' && pose.action !== 'stoke'
        ? (pose.umbrellaOpen ?? 1)
        : 0;
    const farHand = bundle
      ? rotate(17, -14)
      : tool && pose.loading
        ? [tool[0] + cos(tool[2]) * 29, tool[1] + sin(tool[2]) * 29]
        : canopy > 0
          ? rotate(10.5 + sin(phase) * walking, -8.2)
          : rotate(lerp(5 - swing[0] * walking * 5, 11 + wave * 5, reaction), lerp(1, -25, reaction));
    if (canopy > 0)
      umbrella(c, p, farHand, direction * p.wind + sin(time * 3.1) * 0.042 + bend * 0.22, canopy);
    arm(c, p, farShoulder, farHand, true, 3.6);
    c.save();
    c.translate(0, hip);
    c.rotate(lean);
    if (p.persona === 'batkid' && p.costume === 'vampire') {
      const flap = 3 * sin(time * 5);
      polygon(c, '#261f39', -3, -15, -20, -26 + flap, -26, -6 + flap, -19, -10, -15, -3, -11, -7, -5, 0);
      line(c, '#a34869', 1.1, -22, -9 + flap, -19, -23 + flap, -4, -13);
    }
    if (p.costume !== 'off') masqueradeBack(c, p, walking, time);
    clothing(c, p, walking, time);
    if (p.persona === 'artist') {
      polygon(c, '#c99764', -5, -14, 5, -15, 8, 2, -7, 2);
      for (const [x, y, color] of [
        [-2, -3, '#8bada8'],
        [4, -10, '#fae9ac'],
        [2, -6, '#a44a40'],
      ])
        oval(c, color, x, y, 1.2, 1.5);
    }
    c.restore();

    const [headX, headY] = rotate(0.8, -24);
    c.save();
    c.translate(headX, headY);
    c.rotate(lean * 0.6 - reaction * 0.15);
    if (p.child) c.scale(1.14, 1.14);
    const who = p.persona,
      hair = p.hair,
      sway = walking * sin(phase) * 1.3;
    if (who === 'mira' || who === 'witchkid') {
      for (let j = 0; j < 5; j++)
        oval(c, hair, -5.8 - j * 0.8 + sway * j * 0.2, 1 + j * 2.6, 3 - j * 0.25, 2.8, -0.25);
      line(c, p.scarf, 1.9, -11 + sway, 10, -7 + sway, 11);
    } else if (who === 'anya') {
      for (const side of [-1, 1]) {
        oval(c, hair, side * 7 - 1, 1 + side * sway, 3.3, 5.3, side * -0.42);
        oval(c, p.hat, side * 6 - 1, -2.4, 1.7, 1.5);
      }
    }
    if (p.raincoat && p.costume === 'off') {
      oval(c, p.dark, -1.6, -1.8, 8.7, 9.9, 0.26);
      oval(c, p.coat, -2, -2.1, 7.85, 9.1, 0.26);
      oval(c, p.coatLit, -3.55, -4, 5.1, 6.9, 0.33);
      oval(c, p.hat, 0.65, -0.9, 6.7, 7.1, 0.17);
    }
    oval(c, p.dark, 0, -0.2, 6.5, 6.7, 0.05);
    oval(c, p.skin, 0.8, 0.6, 5.2, 5.35, 0.12);
    oval(c, p.skin, 5.7 - reaction * 2.7, 1.2, 1.65, 1.1, 0.35);
    oval(c, p.cheek, 3.75 - reaction, 2.5, 1.45, 0.95);
    oval(c, p.dark, 3.65 - reaction * 1.6, 0.1, 0.66, 0.68);
    if (reaction > 0.3) oval(c, p.dark, -0.1, 0.05, 0.45, 0.58);
    if (who !== 'resident') {
      oval(c, hair, -3.7, -1.8, 2.7, 4.5, 0.28);
      if (who === 'lev') {
        polygon(c, hair, -5, 0, -1, 3, 5, 2, 5, 6, 1, 9, -4, 6);
        line(c, '#fff2d9', 1.5, -0.8, 2.7, 4.4, 2.2);
      }
      if (who === 'vera' || who === 'artist') {
        c.strokeStyle = '#2c344b';
        c.lineWidth = 0.9;
        c.beginPath();
        c.arc(3.6 - reaction, 0, 2.45, 0, Math.PI * 2);
        c.stroke();
        line(c, '#313c50', 0.85, -3.5, -1, 1.4, -0.4);
        oval(c, '#faf4dc', 4.5 - reaction, -1, 0.52, 0.5);
      }
    }
    if (p.costume !== 'off') {
      c.save();
      if (who === 'batkid' && p.costume === 'vampire')
        for (const d of [-1, 1]) polygon(c, p.dark, d * 6, -3, d * 7, -13, d * 1, -6);
      masqueradeHead(c, p.costume, reaction, canopy);
      c.restore();
    } else if (p.raincoat) {
      polygon(
        c,
        p.coat,
        -7.5,
        -4.8,
        -3.8,
        -8.8,
        2.8,
        -9.8,
        8.4,
        -5.45,
        4.2,
        -4,
        -2.6,
        -4.5,
        -3.8,
        0.7,
        -2.4,
        6.7,
        -6.5,
        5.1,
      );
      line(c, p.trim, 0.98, -4.8, -5.7, 0.9, -7.0, 5.8, -5.55);
    } else {
      if (who === 'artist' || who === 'mira') {
        oval(c, p.hat, -1.3, -5.7, 8.4, 4.4, -0.19);
        line(c, p.dark, 1.45, -6, -3, 5, -4.1);
        oval(c, p.hat, -2, -10, 1.25, 1.5);
      } else if (who === 'vera') {
        oval(c, hair, -0.7, -5.1, 6.7, 3.4, -0.32);
        oval(c, hair, -6.6, -7, 3.8, 3.8);
        line(c, p.hat, 1.7, -6, -3, -2, -6, 4, -5);
      } else if (who === 'timur') {
        for (let i = 0; i < 6; i++) oval(c, hair, -5 + i * 2, -4.8 - 2 * sin(i * 0.65), 2.4, 2.8);
        line(c, p.hat, 1.6, -3, 0, -4, -6, -1, -9, 3, -8);
        oval(c, p.hat, -3.8, 0.1, 2.8, 3.4);
        oval(c, p.dark, -3.8, 0.1, 1.65, 2.1);
      } else if (who === 'lev' || who === 'max') {
        oval(c, p.hat, -1, -5.5, 7.4, 3.8, -0.09);
        line(c, who === 'lev' ? p.dark : p.hat, 2.1, -3, -3, 6, -3.8, 10, -2.5);
        if (who === 'lev') oval(c, p.scarf, 3.5, -5.7, 1.4, 1.2);
      } else {
        oval(c, p.hat, -0.7, -4, 6.65, p.summer ? 3.9 : 4.9, 0.02);
        if (p.summer) line(c, p.trim, 2.1, 0.9, -3.2, 7.4, -2.95, 10.8, -1.8);
        else line(c, p.knit, p.winter ? 2.2 : 1.45, -6.1, -2.2, -0.2, -3.4, 5.5, -3.1);
        if (p.winter) {
          oval(c, p.knit, -1.1, -9.1, 2.5, 2.25);
          line(c, p.hat, 2.2, -5.7, -2.7, -5.6, 1.6);
        }
      }
    }
    if (effects && p.breath > 0) breath(c, p, time, direction);
    c.restore();

    if (pose.traveller && !tool && !bundle) {
      const bob = walking * sin(phase) * 0.7;
      line(c, p.leather, 1.6, 4, -35, -6, -19 + bob);
      if (pose.traveller === 'herbs') {
        line(c, '#64934e', 1.3, -8, -19 + bob, -12, -29 + bob);
        oval(c, '#9eb467', -10, -26 + bob, 3, 1.2, -0.65);
        oval(c, '#f7d67a', -12, -29 + bob, 1.9, 1.8);
      } else if (pose.traveller === 'tools') {
        line(c, '#c98848', 1.9, -8, -19 + bob, -12, -28 + bob);
        line(c, '#849daa', 3, -15, -26 + bob, -9, -29 + bob);
      } else {
        polygon(c, '#ffebbd', -11, -24 + bob, -4, -25 + bob, -3, -20 + bob, -10, -19 + bob);
        line(c, '#be6142', 0.7, -11, -24 + bob, -7, -22 + bob, -4, -25 + bob);
      }
      polygon(c, p.dark, -12, -22 + bob, -1, -22 + bob, 0, -13 + bob, -11, -12 + bob);
      polygon(c, '#99502f', -11, -21 + bob, -2, -21 + bob, -1, -14 + bob, -10, -13 + bob);
      line(c, '#e8ab58', 1, -11, -18 + bob, -6, -16 + bob, -2, -18 + bob);
      oval(c, '#ffe2a4', -6, -17 + bob, 1.15, 1);
    }
    if (tool) shovel(c, p, ...tool, pose.loaded);
    if (bundle) logs(c, p, ...rotate(12, -13));
    const hand = tool
      ? [tool[0] + cos(tool[2]) * 16.5, tool[1] + sin(tool[2]) * 16.5]
      : bundle
        ? rotate(13.2, -10.5)
        : rotate(3.8 + swing[1] * walking * 6, 1);
    const grip =
      pose.hand ||
      (canopy > 0 && reaction > 0.04
        ? rotate(lerp(hand[0], -10 - 4.5 * wave, reaction), lerp(1, -22, reaction))
        : hand);
    arm(c, p, shoulder, grip, false, bundle ? 4 : 2.8);
    pose.prop?.(c, p, ...grip);
    c.restore();
  }

  function doorway(c, p, s, t, entering, direction, tool, bundle, extras = {}) {
    const open = entering
      ? span(t, 0, 0.4) * (1 - span(t, 1.02, endDoor))
      : span(t, 0.08, 0.59) * (1 - span(t, 1.1, startDoor));
    const along = entering ? 1 - span(t, 0.13, 1.11) : span(t, 0.38, 1.44);
    drawDoor(c, s, open);
    const pose = {
      x: steps.x + (entering ? -1.5 : 1.5) * (1 - along),
      y: lerp(787, steps.y, along),
      direction,
      distance: (entering ? 1 - along : along) * 18,
      walking: sin(along * PI),
      umbrellaOpen: span(along, 0.77, 1),
      ...extras,
      alpha: smooth((along - 0.07) / 0.52),
      tool,
      bundle,
    };
    extras.onPose?.(pose);
    resident(c, p, pose, 0, t);
  }

  function pathPose(route, u, sign, distance, walking, stride, details = {}) {
    const { x, y } = route(u);
    const a = route(clamp(u - 0.014)),
      b = route(clamp(u + 0.014));
    return {
      x,
      y,
      direction: Math.sign((b.x - a.x) * sign) || sign,
      angle: Math.atan2((b.y - a.y) * sign, (b.x - a.x) * sign),
      distance,
      walking,
      stride,
      ...details,
    };
  }

  function performer(s, allowUmbrella = true) {
    const p = colors(s, allowUmbrella);
    let delay = 0,
      gaze = 0,
      alertUntil = 0,
      canAlert = true,
      print;
    return {
      colors: p,
      clock: (t) => t - delay,
      draw(c, pose, t, dt, w) {
        if (w?.track) Props.pass(pose);
        const pointer = !!(pose.canNotice && Interaction.near(pose.x, pose.y - 26, 53));
        if (!pointer) canAlert = true;
        if (pointer && canAlert && t >= alertUntil + 1.7) {
          alertUntil = t + 0.96;
          canAlert = false;
        }
        const waving = t < alertUntil && pose.canNotice;
        gaze += ((waving ? 1 : 0) - gaze) * Math.min(1, dt * 8);
        if (waving) delay += dt * 0.67;
        const beat = Math.floor(pose.distance / (p.child ? 9 : 13));
        const step = pose.stride + '/' + beat;
        if (!pose.onDeck && pose.walking > 0.33 && step !== print) {
          const spread = beat % 2 ? 2.9 : -2.9;
          const dx = cos(pose.angle),
            dy = sin(pose.angle);
          w.track(
            pose.x - spread * dy + 2 * dx,
            pose.y + spread * dx + dy,
            pose.angle,
            p.child ? 2.6 : 4,
            true,
          );
          print = step;
        }
        const v = c.bayView;
        if (
          v &&
          (pose.x < v.left - 120 || pose.x > v.right + 120 || pose.y < v.top - 40 || pose.y > v.bottom + 160)
        )
          return;
        const clipped = !pose.depthChecked && w?.track && Props.mask(c, pose);
        try {
          resident(c, p, pose, gaze, t);
        } finally {
          if (clipped) c.restore();
        }
      },
    };
  }

  function editedRoute(spec, s, baseSpeed, returnFactor) {
    const points = (Array.isArray(spec?.points) ? spec.points : []).filter(
      (p) => p && Number.isFinite(p.x) && Number.isFinite(p.y),
    );
    if (spec?.actor !== 'resident' || !points.length) return null;

    const speed = Number.isFinite(spec.speed) && spec.speed > 0 ? spec.speed : baseSpeed;
    const stages = [],
      stops = [];
    let time = startDoor,
      distance = 0,
      from = steps;
    const firstTurn = points.find(({ x }) => x !== steps.x);
    let direction = Math.sign((firstTurn?.x ?? steps.x - 1) - steps.x);
    let angle = direction < 0 ? PI : 0;

    function travel(to, stride, factor = 1) {
      const dx = to.x - from.x,
        dy = to.y - from.y;
      const length = Math.hypot(dx, dy);
      if (!length) return;
      direction = Math.sign(dx) || direction;
      angle = Math.atan2(dy, dx);
      const duration = (length * factor) / speed;
      stages.push({
        from,
        to,
        stride,
        start: time,
        end: time + duration,
        duration,
        distance,
        length,
        direction,
        angle,
      });
      distance += length;
      time += duration;
      from = to;
    }

    for (const point of points) {
      travel(point, 'out');
      const wait =
        point.condition && !World.matches?.({ when: [point.condition] }, s)
          ? 0
          : Math.max(0, Number.isFinite(point.wait) ? point.wait : 0);
      if (!wait) continue;
      const stage = { point, start: time, end: time + wait, duration: wait, distance, direction, angle };
      stages.push(stage);
      stops.push(stage);
      time += wait;
    }
    if (spec.loop) for (let i = points.length - 2; i >= 0; i--) travel(points[i], 'back', returnFactor);
    travel(steps, 'back', returnFactor);

    let index = 0;
    return {
      home: time,
      stops,
      leavingDirection: stages.find((stage) => stage.to)?.direction ?? direction,
      enteringDirection: direction,
      at(now) {
        while (index < stages.length - 1 && now >= stages[index].end) index++;
        while (index > 0 && now < stages[index].start) index--;
        const stage = stages[index];
        const age = Math.max(0, now - stage.start);
        const ramp = Math.min(stage.duration * 0.34, 0.25);
        const previous = stages[index - 1],
          next = stages[index + 1];
        const continuing = (neighbor) =>
          neighbor?.stride === stage.stride && cos(neighbor.angle - stage.angle) > 0;
        const up = stage.to && continuing(previous) ? 0 : ramp;
        const down = stage.to && continuing(next) ? 0 : ramp;
        const paced = stage.duration - (up + down) / 2;
        const remaining = stage.duration - age;
        const f = clamp(
          age < up
            ? (age * age) / (2 * up * paced)
            : remaining < down
              ? 1 - (remaining * remaining) / (2 * down * paced)
              : (age - up / 2) / paced,
        );
        const x = stage.to ? lerp(stage.from.x, stage.to.x, f) : stage.point.x;
        const y = stage.to ? lerp(stage.from.y, stage.to.y, f) : stage.point.y;

        const blend =
          (up ? span(age, 0, up) : 1) * (down ? 1 - span(age, stage.duration - down, stage.duration) : 1);
        const pose = {
          x,
          y,
          direction: stage.point?.facing || stage.direction,
          angle: stage.angle,
          walking: stage.to ? blend : 0,
          distance: stage.distance + (stage.length || 0) * f,
          stride: stage.stride,
          canNotice:
            !stage.point ||
            !stage.point.action ||
            stage.point.action === 'walk' ||
            stage.point.action === 'look',
          scale: 1.09 + span(y, 810, 980) * 0.21,
          onDeck: x > 726 && x < 826 && y > 880 && y < 999,
          action: stage.point?.action || 'walk',
          age,
          beat: blend,
          alpha: 1,
        };
        return { pose, stage };
      },
    };
  }

  function editedOuting(s, spec, options) {
    const road = editedRoute(spec, s, options.speed, options.returnFactor ?? 1);
    if (!road) return null;
    const person = performer(s, options.action !== 'shovel' && options.action !== 'stoke');
    const p = person.colors;
    const duration = road.home + endDoor;
    const events = road.stops.flatMap((stage) => {
      const { action, x, y } = stage.point;
      if (action === options.action) return options.events?.(stage) || [];
      if (action === 'stoke')
        return [{ time: stage.start + Math.min(0.8, stage.duration * 0.6), run: (w) => w.stoke() }];
      if (action === 'shovel')
        return [
          { time: stage.start + Math.min(1.12, stage.duration * 0.55), run: (w) => w.clearNear?.(x, y) },
        ];
      return [];
    });
    let eventIndex = 0,
      hurry = 0,
      extraTime = 0;
    return {
      duration,
      draw(c, scene, t, dt, w) {
        extraTime += hurry * dt * 0.7;
        const now = person.clock(t) + extraTime;
        if (options.hurry && scene.kind === 'storm') hurry = Math.min(1, hurry + dt);
        while (eventIndex < events.length && now >= events[eventIndex].time) events[eventIndex++].run(w, t);
        options.tick?.(now, road, w);
        if (now >= duration) return false;
        if (now < startDoor || now >= road.home) {
          const entering = now >= road.home;
          const carry = options.carry?.(now, road) || {};
          doorway(
            c,
            p,
            scene,
            entering ? now - road.home : now,
            entering,
            entering ? road.enteringDirection : road.leavingDirection,
            carry.tool,
            carry.bundle,
            { ...options.travel?.(now, 0), onPose: (pose) => spec.onPose?.(pose) },
          );
          return true;
        }
        const { pose, stage } = road.at(now);
        Object.assign(pose, options.carry?.(now, road), options.travel?.(now, pose.walking));
        if (stage.point && pose.action === options.action) options.act?.(c, pose, stage, p);
        else if (stage.point && pose.action !== 'walk') {
          pose.bundle = false;
          if (pose.action !== 'shovel') pose.tool = null;
          window.RouteActors?.personAction?.(c, pose, p, t, false);
          if (pose.action === 'jump')
            pose.y -= 14 * sin(PI * clamp(pose.age / Math.min(stage.duration, 0.83)));
        }
        if (hurry) pose.bend = 0.12 * hurry;
        options.scenery?.(c, pose, scene, p, now, road, t);
        spec.onPose?.(pose);
        if (RouteActors.outdoor.has(pose.action))
          RouteActors.outdoorAction(c, scene, pose, t, person, dt, w, stage, stage.duration);
        else person.draw(c, pose, t, dt, w);
        return true;
      },
    };
  }

  function toolAt(phase) {
    const index = workTool.findIndex(([at]) => at >= phase);
    if (index <= 0) return carryTool;
    const [before, ...a] = workTool[index - 1],
      [after, ...b] = workTool[index];
    const f = span(phase, before, after);
    return a.map((value, i) => lerp(value, b[i], f));
  }

  function snowThrow(c, burst, t, p) {
    const age = t - burst.time;
    if (age < 0 || age > 0.84) return;
    c.save();
    c.globalAlpha *= (1 - smooth((age - 0.49) / 0.4)) * 0.94;
    for (let i = 0; i < 15; i++) {
      const fan = sin(i * 4.817);
      const x = burst.x + burst.sign * (22 + 25 * age + i * 4 * age + fan * 4);
      const y = burst.y - 33 - (29 + 22 * fan) * age + (91 + 2 * i) * age * age;
      const r = (0.86 + 1.12 * (0.5 + 0.5 * cos(i * 7.2))) * (1 - age * 0.42);
      oval(c, i % 4 ? p.snow : p.shine, x, y, r * 1.3, r, age * (i - 7));
    }
    c.restore();
  }

  function editedShovel(s, spec) {
    let burst;
    return editedOuting(s, spec, {
      speed: 29,
      action: 'shovel',
      carry: () => ({ tool: carryTool.slice(0, 3) }),
      act(c, pose, stage) {
        const phase = clamp(pose.age / Math.min(stage.duration, 3.4));
        const [x, y, angle, bend] = toolAt(phase);
        Object.assign(pose, {
          bend,
          tool: [x, y, angle],
          loading: phase >= 0.28 && phase <= 0.9,
          loaded: phase > 0.55 && phase < 0.78,
          canNotice: phase < 0.27 || phase > 0.89,
        });
      },
      events(stage) {
        const { x, y } = stage.point;
        return [
          {
            time: stage.start + Math.min(stage.duration, 3.4) * 0.78,
            run(w, t) {
              w.clearNear?.(x, y);
              burst = { x, y, sign: stage.direction, time: t };
            },
          },
        ];
      },
      scenery(c, pose, scene, p, now, road, t) {
        if (burst) snowThrow(c, burst, t, p);
      },
    });
  }

  function editedFirewood(s, spec) {
    let picked = false,
      delivered = false;
    const pile = (road) => road.stops.find((stage) => stage.point.action === 'stoke');
    return editedOuting(s, spec, {
      speed: 23,
      returnFactor: 9.4 / 8,
      action: 'stoke',
      carry: () => ({ bundle: picked }),
      act(c, pose, stage) {
        const f = clamp(pose.age / Math.min(stage.duration, 2.3));
        pose.bend = 0.73 * span(f, 0.09, 0.38) * (1 - span(f, 0.52, 0.86));
        pose.bundle = picked;
      },
      events: (stage) => [
        {
          time: stage.start + Math.min(stage.duration, 2.3) * 0.49,
          run: () => {
            picked = true;
          },
        },
      ],
      scenery(c, pose, scene, p, now, road) {
        if (picked) return;
        const stage = pile(road);
        if (!stage || Math.hypot(stage.point.x - 1594, stage.point.y - 800) < 24) return;
        c.save();
        c.translate(stage.point.x + stage.direction * 13, stage.point.y - 6);
        c.scale(stage.direction, 1);
        logs(c, p, 0, 0);
        c.restore();
      },
      tick(now, road, w) {
        if (picked && !delivered && now >= road.home + 1.1) {
          delivered = true;
          w.stoke();
        }
      },
    });
  }

  const activeHours = (s) => s.date.getHours() >= 6 && s.date.getHours() < 23;
  World.register({
    id: 'shovel',
    group: 'resident',
    when: (s) => activeHours(s) && s.pathSnow >= 0.42 && s.kind !== 'storm',
    delay: [0, 1],
    cooldown: [38, 55],
    start(s, w, specs) {
      const edited = specs && editedShovel(s, specs[0]);
      if (edited) return edited;
      const person = performer(s, false);
      const route = (u) => w.path(u);
      const cycles = 6,
        workTime = 3.4,
        turnTime = 0.55,
        returnTime = 7.7;
      const workEnd = startDoor + workTime * cycles;
      const goHome = workEnd + turnTime;
      const arrive = goHome + returnTime;
      const duration = arrive + endDoor;
      let cleared = 0,
        burst;
      return {
        draw(c, s, t, dt, w) {
          const now = person.clock(t);
          if (now < startDoor) doorway(c, person.colors, s, now, false, -1, carryTool.slice(0, 3), false);
          else if (now < workEnd) {
            const progress = (now - startDoor) / workTime;
            const cycle = Math.floor(progress),
              phase = progress - cycle;
            const u = (cycle + span(phase, 0, 0.34)) / cycles;
            const moving = 1 - span(phase, 0.2, 0.35);
            const [bx, by, angle, bend] = toolAt(phase);
            const pose = pathPose(route, u, 1, u * 159, moving, cycle, {
              bend,
              tool: [bx, by, angle],
              loading: phase >= 0.28 && phase <= 0.9,
              loaded: phase > 0.55 && phase < 0.78,
              canNotice: phase < 0.27 || phase > 0.89,
            });
            person.draw(c, pose, t, dt, w);
            if (cleared <= cycle && phase >= 0.78) {
              cleared = cycle + 1;
              w.clear(cleared / cycles);
              burst = { x: pose.x, y: pose.y, sign: pose.direction, time: t };
            }
          } else if (now < goHome) {
            const direction = now - workEnd < turnTime * 0.5 ? 1 : -1;
            person.draw(
              c,
              pathPose(route, 1, direction, 159, 0, 'turn', { tool: carryTool.slice(0, 3) }),
              t,
              dt,
              w,
            );
          } else if (now < arrive) {
            const f = clamp((now - goHome) / returnTime);
            person.draw(
              c,
              pathPose(route, 1 - f, -1, f * 159, 1 - span(f, 0.94, 1), 'return', {
                tool: carryTool.slice(0, 3),
                canNotice: f < 0.86,
              }),

              t,
              dt,
              w,
            );
          } else if (now < duration) {
            doorway(c, person.colors, s, now - arrive, true, 1, carryTool.slice(0, 3), false);
          }
          if (burst) snowThrow(c, burst, t, person.colors);
          return now < duration;
        },
      };
    },
  });

  function woodRoute(u) {
    return { x: lerp(steps.x, 1594, u), y: steps.y - 4 * u + sin(u * PI) * 17 };
  }
  World.register({
    id: 'firewood',
    group: 'resident',
    when: (s) =>
      activeHours(s) && s.date.getHours() >= 16 && s.climate < 14 && s.kind !== 'storm' && s.pathSnow < 0.3,
    delay: [14, 30],
    cooldown: [110, 175],
    start(s, w, specs) {
      const edited = specs && editedFirewood(s, specs[0]);
      if (edited) return edited;
      const person = performer(s, false);
      const pickup = startDoor + 8.0;
      const goHome = pickup + 2.3;
      const arrive = goHome + 9.4;
      const duration = arrive + endDoor;
      let delivered = false;
      return {
        draw(c, s, t, dt, w) {
          const now = person.clock(t);
          if (now < startDoor) doorway(c, person.colors, s, now, false, 1, null, false);
          else if (now < pickup) {
            const f = (now - startDoor) / (pickup - startDoor);
            person.draw(
              c,
              pathPose(woodRoute, f, 1, f * 183, 1 - span(f, 0.94, 1), 'fetch', { canNotice: f < 0.87 }),
              t,
              dt,
              w,
            );
          } else if (now < goHome) {
            const f = (now - pickup) / (goHome - pickup);

            const bend = 0.73 * span(f, 0.09, 0.38) * (1 - span(f, 0.52, 0.86));
            const pose = pathPose(woodRoute, 1, f < 0.88 ? 1 : -1, 0, 0, 'pick', { bend, bundle: f > 0.49 });
            person.draw(c, pose, t, dt, w);
          } else if (now < arrive) {
            const f = (now - goHome) / (arrive - goHome);
            person.draw(
              c,
              pathPose(woodRoute, 1 - f, -1, f * 183, 1 - span(f, 0.88, 1), 'bring', {
                bundle: true,
                canNotice: f < 0.84,
              }),
              t,
              dt,
              w,
            );
          } else if (now < duration) {
            doorway(c, person.colors, s, now - arrive, true, -1, null, true);
          }
          if (!delivered && now >= arrive + 1.1) {
            delivered = true;
            w.stoke();
          }
          return now < duration;
        },
      };
    },
  });
  return {
    performer,
    doorway,
    drawDoor,
    editedOuting,
    startDoor,
    endDoor,
    activeHours,
    span,
    line,
    oval,
    polygon,
  };
})();

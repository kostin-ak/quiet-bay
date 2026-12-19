'use strict';
(() => {
  const { mix } = Art;
  const tau = Math.PI * 2;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => {
    const f = clamp(x);
    return f * f * (3 - 2 * f);
  };
  const shape = (d) => new Path2D(d);

  const fox = {
    body: shape(
      'M-27 -11 C-26 -18 -19 -20 -10 -18 C3 -17 9 -24 20 -21 Q31 -19 32 -9 L25 0 L25 5 L20 3 L15 6 C9 5 2 3 -4 5 L-17 7 Q-29 4 -29 -4Z',
    ),
    flank: shape(
      'M-27 -12 Q-17 -20 -8 -16 Q5 -12 14 -19 Q22 -20 26 -15 Q24 -8 16 -8 L20 -5 L10 -6 L4 -3 L-1 -6 Q-13 -3 -23 -5Z',
    ),
    belly: shape(
      'M-25 -3 Q-19 1 -12 0 Q2 0 9 -5 L12 -3 L18 -8 L26 -7 Q28 -1 23 4 L19 2 L14 6 Q3 4 -5 5 L-15 6 L-18 4 Q-24 4 -25 -3Z',
    ),
    bib: shape(
      'M18 -18 Q26 -23 31 -16 Q36 -11 32 -2 L25 5 L26 1 L20 3 L22 -1 L16 0 L20 -5 L15 -5 Q19 -11 18 -18Z',
    ),
    tail: shape(
      'M2 -3 C-11 -13 -20 -15 -29 -13 C-40 -12 -43 -6 -51 1 Q-47 2 -43 1 L-44 4 Q-36 3 -32 2 L-31 4 C-15 3 -13 0 0 5Z',
    ),
    tailShade: shape('M1 2 Q-12 -3 -20 0 C-28 2 -40 4 -50 1 L-43 1 L-44 4 Q-36 3 -32 2 L-31 4 Q-15 4 0 5Z'),
    tailTip: shape(
      'M-34 -11 L-32 -8 L-36 -6 L-34 -3 L-37 -2 L-34 0 Q-38 3 -44 4 L-43 1 Q-46 2 -51 1 Q-44 -4 -42 -7 Q-39 -10 -34 -11Z',
    ),
    face: shape(
      'M-11 -2 Q-13 -11 -9 -14 Q-3 -18 6 -14 Q10 -12 13 -7 L23 -3 Q26 -1 23 2 L15 5 L10 7 Q4 9 -2 6 L-4 5 L-9 5 L-7 2Z',
    ),
    mask: shape('M0 -7 Q6 -10 10 -7 L19 -4 L15 -3 L9 -4 L5 -3Z'),
    cheek: shape(
      'M-6 0 L-2 1 L-3 -2 Q1 1 5 1 L9 -2 L13 -2 L15 0 L23 -1 L23 2 L15 5 Q4 10 -1 6 L-4 5 L-9 5 L-6 2Z',
    ),
    ear: shape('M-6 2 Q-9 -5 -7 -16 Q-6 -21 -3 -20 C1 -17 7 -8 7 0Z'),
    earInner: shape('M-4 -1 Q-6 -8 -5 -16 Q-1 -15 4 -2Z'),
  };
  const hare = {
    body: shape(
      'M-23 -3 C-28 -13 -20 -24 -10 -26 C-3 -28 4 -22 10 -20 Q23 -20 24 -12 Q27 -5 19 1 Q9 6 -3 7 Q-17 8 -23 -3Z',
    ),
    back: shape(
      'M-23 -10 C-23 -19 -16 -25 -8 -25 Q2 -25 9 -20 L13 -18 L9 -17 L13 -14 L7 -15 L5 -12 Q-6 -19 -17 -12Z',
    ),
    belly: shape('M-20 -5 Q-9 2 -1 -1 L4 0 L6 -3 L9 -1 L12 -6 Q17 -8 21 -4 L19 1 Q8 7 -5 7 Q-16 7 -20 -5Z'),
    haunch: shape(
      'M-19 0 Q-24 -7 -19 -14 Q-14 -21 -7 -19 Q4 -17 2 -8 Q1 -4 -2 1 L-5 3 L-9 3 L-11 6 Q-18 6 -19 0Z',
    ),
    tail: shape('M-20 -7 Q-24 -10 -27 -8 Q-32 -5 -28 -2 L-29 0 Q-23 1 -19 -1Z'),
    face: shape(
      'M-9 -1 Q-11 -11 -5 -15 Q2 -21 9 -16 Q13 -14 14 -9 L19 -6 Q22 -2 17 1 Q15 8 8 8 L4 9 L-2 6 Q-8 6 -9 -1Z',
    ),
    cheek: shape('M-5 1 Q-2 2 2 1 L5 -2 L8 -1 L12 -4 L18 -4 L18 0 Q16 7 8 8 Q3 9 -2 6Z'),
    ear: shape('M-5 1 Q-10 -7 -8 -20 C-8 -30 -4 -39 -1 -38 C4 -38 8 -24 7 -15 Q7 -3 4 2Z'),
    earInner: shape('M-2 -3 Q-6 -13 -4 -24 Q-4 -30 -1 -33 Q4 -29 4 -17 Q4 -8 1 -2Z'),
    earTip: shape('M-6 -29 Q-5 -39 -1 -38 Q3 -39 5 -30 L3 -27 L0 -29 L-3 -26Z'),
  };
  const wolf = {
    body: shape(
      'M-33 -6 C-32 -17 -24 -21 -11 -19 C2 -19 9 -23 16 -25 Q27 -27 32 -17 L35 -6 L30 3 L25 2 L22 9 L17 6 L11 9 L5 5 Q-5 3 -15 6 Q-26 10 -31 2Z',
    ),
    saddle: shape(
      'M-32 -11 Q-26 -20 -13 -18 Q3 -18 15 -25 Q26 -28 30 -20 L25 -14 L20 -15 L20 -10 L15 -12 L10 -8 L4 -11 L-3 -7 L-9 -10 Q-21 -6 -30 -6Z',
    ),
    flank: shape(
      'M-30 -7 Q-22 -10 -17 -8 L-10 -11 Q-3 -7 5 -11 Q10 -4 17 -4 L12 -1 L15 3 L9 3 L6 7 Q-5 3 -15 7 L-23 5 L-24 2 L-29 3Z',
    ),
    tail: shape(
      'M3 -4 C-10 -8 -18 -1 -24 8 Q-33 20 -43 17 Q-41 20 -44 21 L-39 22 L-41 24 Q-32 27 -26 22 Q-14 17 -9 7 Q-5 4 1 5Z',
    ),
    tailTip: shape(
      'M-28 13 L-31 18 L-29 18 L-33 22 L-30 23 Q-36 26 -41 24 L-39 22 L-44 21 Q-41 20 -43 17 Q-36 20 -28 13Z',
    ),
    face: shape(
      'M-13 -5 Q-12 -17 -5 -21 Q5 -24 11 -17 L15 -10 L26 -6 Q30 -4 28 2 L19 5 L15 8 L7 9 L1 7 L-4 10 L-6 6 L-11 7 L-9 2 L-15 1 L-11 -1Z',
    ),
    mask: shape('M-10 -12 L-7 -17 Q5 -23 11 -16 L14 -11 L21 -8 L14 -7 L10 -10 L6 -8 L1 -11 L-1 -7 L-7 -7Z'),
    cheek: shape(
      'M-9 0 L-3 -1 L1 1 L5 -3 L10 -2 L17 -5 L25 -4 L27 1 L18 4 L14 7 L8 8 L0 6 L-4 8 L-4 5 L-10 6Z',
    ),
    ear: shape('M-5 2 Q-10 -5 -8 -14 Q-7 -21 -3 -20 Q4 -17 7 -9 L8 -2Z'),
    earInner: shape('M-4 0 Q-6 -7 -5 -14 Q-4 -16 -2 -14 Q3 -11 4 -4Z'),
  };

  function fill(c, path, color) {
    c.fillStyle = color;
    c.fill(path);
  }
  function ellipse(c, color, x, y, rx, ry, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, tau);
    c.fillStyle = color;
    c.fill();
  }
  function colors(s, isFox) {
    const night = s.night || 0;
    const winter = AnimalYear.season(s).cold;
    const shade = s.palette?.[7] || '#182c47';
    const fur = isFox ? mix('#a34c2a', '#de722f', winter) : mix('#907761', '#e2e7e3', winter);
    const belly = isFox ? mix('#ecd2b8', '#fff3dc', winter) : mix('#d7c3a5', '#f7f9f2', winter);
    return {
      fur: mix(fur, shade, 0.09 + night * 0.48),
      top: mix(isFox ? '#e79453' : mix(fur, belly, 0.42), shade, 0.07 + night * 0.51),
      dark: mix(fur, shade, 0.49 + night * 0.25),
      belly: mix(belly, shade, 0.1 + night * 0.49),
      bib: mix(belly, shade, 0.22 + night * 0.42),
      stocking: mix(isFox ? '#3b292b' : '#473e3e', shade, 0.42 + night * 0.31),
      inner: mix(isFox ? '#c99582' : '#a78f91', shade, 0.25 + night * 0.43),
      eye: mix('#180f19', shade, night * 0.35),
      iris: isFox ? '#e0ad6d' : '#a58267',
      shine: mix('#fdf3d8', '#9ba9c0', night * 0.74),
      shade,
    };
  }
  function wolfColors(s) {
    const winter = AnimalYear.season(s).cold;
    const shade = s.palette?.[7] || '#182c47';
    const night = s.night || 0;
    return {
      shade,
      fur: mix(mix('#897e70', '#b1b6ba', winter), shade, 0.13 + night * 0.48),
      top: mix(mix('#534d47', '#707680', winter), shade, 0.16 + night * 0.45),
      dark: mix('#6d6a67', shade, 0.39 + night * 0.38),
      belly: mix('#e5dac8', shade, 0.15 + night * 0.47),
      bib: mix('#c0b8a9', shade, 0.25 + night * 0.44),
      stocking: mix('#706c68', shade, 0.41 + night * 0.36),
      inner: mix('#91827e', shade, 0.37 + night * 0.34),
      eye: mix('#19191d', shade, night * 0.35),
      iris: '#c7ab6b',
      shine: mix('#fcf0d8', '#99a9c5', night * 0.73),
    };
  }

  // Foot positions move back at travel speed during contact and swing forward in the air.
  function foot(phase, stride, duty, lift, rest, drive) {
    const p = phase - Math.floor(phase);
    const span = stride * duty;
    const swing = clamp((p - duty) / (1 - duty));
    const step = p < duty ? 0.5 - p / duty : ease(swing) - 0.5;
    return [rest + span * step * drive, -lift * Math.sin(Math.PI * swing) * drive];
  }
  function leg(c, color, tones, sx, sy, fx, fy, rear, distant, isFox) {
    const spread = rear ? (isFox ? 6 : 8) : 4.6;
    const kneeX = sx * 0.54 + fx * 0.46 + (rear ? 7.7 : -4.1);
    const kneeY = sy * 0.47 + fy * 0.53;
    const ankle = kneeX * 0.24 + fx * 0.76 - (rear ? 3.4 : 0);
    const toe = isFox ? 5.2 : rear ? 10 : 5.5;
    c.beginPath();
    c.moveTo(sx - spread, sy);
    c.quadraticCurveTo(kneeX - spread * 0.81, kneeY - 3, kneeX - 3.1, kneeY + 1);
    c.lineTo(ankle - 2.1, fy - 5);
    c.quadraticCurveTo(fx - 3.2, fy - 1, fx - 2.4, fy + 0.1);
    c.quadraticCurveTo(fx + toe, fy + 1.7, fx + toe, fy - 1.7);
    c.quadraticCurveTo(fx + toe * 0.67, fy - 4.1, fx + 1.8, fy - 3.8);
    c.lineTo(ankle + 2.6, fy - 7.5);
    c.quadraticCurveTo(kneeX + 4.7, kneeY, kneeX + 3.9, kneeY - 3.3);
    c.quadraticCurveTo(sx + spread, sy + 4, sx + spread, sy - 1);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    if (distant) return;
    c.beginPath();
    c.moveTo(kneeX + 1.2, kneeY - 3);
    c.quadraticCurveTo(ankle + 3.6, fy - 9, fx + 2.1, fy - 3.8);
    c.quadraticCurveTo(fx + toe * 1.02, fy - 4, fx + toe, fy - 1.7);
    c.quadraticCurveTo(fx + toe * 0.92, fy + 1.7, fx - 2.4, fy + 0.1);
    c.quadraticCurveTo(ankle - 1.4, fy - 7, kneeX + 1.2, kneeY - 3);
    c.fillStyle = isFox ? tones.stocking : tones.bib;
    c.fill();
  }

  function ear(c, model, tones, x, y, angle, far) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    if (model === fox) c.scale(1.04, 0.77);
    if (far) c.scale(0.82, 0.9);
    fill(c, model.ear, far ? tones.dark : tones.fur);
    if (!far) {
      fill(c, model.earInner, tones.inner);
      if (model.earTip) fill(c, model.earTip, tones.stocking);
    }
    c.restore();
  }
  function foxHead(c, tones, alert, t, drive) {
    ear(c, fox, tones, -4.8, -11, -0.35 - drive * 0.17, true);
    fill(c, fox.face, tones.fur);
    ear(c, fox, tones, -7.4, -11, -0.14 - drive * 0.44 + 0.16 * alert + 0.07 * Math.sin(t * 4.2), false);
    fill(c, fox.mask, tones.top);
    fill(c, fox.cheek, tones.belly);
    ellipse(c, tones.eye, 7.6, -5.6, 2.15, 1.4, -0.24);
    ellipse(c, tones.iris, 8, -5.6, 1.03, 0.94);
    ellipse(c, tones.shine, 8.35, -5.95, 0.43, 0.36);
    ellipse(c, tones.eye, 23, -0.65, 2.2, 1.7, -0.2);
    ellipse(c, tones.bib, 22.55, -1.35, 0.86, 0.38);
  }
  function hareHead(c, tones, alert, t, drive) {
    ear(c, hare, tones, -1, -12, -0.72 - drive * 0.44 + alert * 0.4, true);
    fill(c, hare.face, tones.fur);
    ear(c, hare, tones, -4, -13, -0.29 - drive * 0.89 + alert * 0.34 + 0.09 * Math.sin(t * 7.2), false);
    fill(c, hare.cheek, tones.belly);
    ellipse(c, tones.bib, 7, -8, 4, 3.2, -0.13);
    ellipse(c, tones.eye, 8, -8, 2.54, 2.26, -0.13);
    ellipse(c, tones.iris, 8.55, -7.85, 1.23, 1.32);
    ellipse(c, tones.shine, 8.8, -8.9, 0.63, 0.57);
    ellipse(c, tones.stocking, 18.7, -3.2, 1.7, 1.2);
    ellipse(c, tones.belly, 16.6, -0.7, 2.4, 1.5);
  }
  function wolfHead(c, tones, alert, t, drive) {
    ear(c, wolf, tones, 0, -15, -0.2 - drive * 0.36, true);
    fill(c, wolf.face, tones.fur);
    ear(c, wolf, tones, -6.2, -15, -0.34 - drive * 0.42 + alert * 0.18 + 0.045 * Math.sin(t * 4.6), false);
    fill(c, wolf.mask, tones.top);
    fill(c, wolf.cheek, tones.belly);
    ellipse(c, tones.eye, 9.1, -8.2, 2.6, 1.65, -0.23);
    ellipse(c, tones.iris, 9.75, -8.2, 1.15, 0.96);
    ellipse(c, tones.shine, 10.1, -8.7, 0.47, 0.39);
    ellipse(c, tones.eye, 26.8, -2.8, 3.05, 2.3, -0.16);
    ellipse(c, tones.bib, 26.2, -3.55, 1.15, 0.45);
  }

  const foxFeet = [
    { offset: 0.52, root: -17, rest: -19, rear: true },
    { offset: 0.16, root: 19, rest: 19, rear: false },
    { offset: 0.33, root: -20, rest: -23, rear: true },
    { offset: 0, root: 17, rest: 18, rear: false },
  ];
  const hareFeet = [
    { offset: 0.83, root: -12, rest: -13, rear: true },
    { offset: 0.07, root: 12, rest: 15, rear: false },
    { offset: 0.77, root: -13, rest: -15, rear: true },
    { offset: 0, root: 10, rest: 14, rear: false },
  ];
  const wolfFeet = [
    { offset: 0.51, root: -25, rest: -26, rear: true },
    { offset: 0.17, root: 22, rest: 22, rear: false },
    { offset: 0.35, root: -25, rest: -24, rear: true },
    { offset: 0, root: 20, rest: 23, rear: false },
  ];

  function animal(c, model, tones, phase, drive, alert, t, stride, size, sniff = 0) {
    const isWolf = model === wolf;
    const quadruped = model !== hare;
    const cycle = phase - Math.floor(phase);
    const arch = Math.sin(cycle * tau);
    const leap = quadruped
      ? 4.7 * (0.5 + 0.5 * Math.cos((cycle - 0.75) * tau))
      : 17 * Math.sin(Math.PI * clamp((cycle - 0.34) / 0.65));
    const level = isWolf ? -34 + sniff * 1.3 : quadruped ? -25 : -16 - 5 * drive;
    const bodyY = level - drive * leap + Math.sin(t * 3.4) * (1 - drive) * 0.6;
    const angle = (quadruped ? 0.075 : 0.24) * arch * drive - alert * (quadruped ? 0.07 : 0.15) + sniff * 0.1;
    const stretch = 1 + (quadruped ? 0.11 : 0.21) * Math.cos((cycle - 0.66) * tau) * drive;
    const duty = quadruped ? 0.43 : 0.34;

    c.save();
    c.scale(size, size);
    if (quadruped) {
      c.save();
      c.translate(isWolf ? -28 : -24, bodyY - 2);
      c.rotate(
        (isWolf ? -0.16 - 0.31 * drive : -0.16) + arch * drive * 0.12 + 0.06 * Math.sin(t * 4) + alert * 0.16,
      );
      fill(c, model.tail, isWolf ? tones.fur : tones.top);
      if (!isWolf) fill(c, fox.tailShade, tones.fur);
      fill(c, model.tailTip, isWolf ? tones.top : tones.bib);
      c.restore();
    }

    const feet = isWolf ? wolfFeet : quadruped ? foxFeet : hareFeet;
    function legs(start) {
      for (let i = start; i < start + 2; i++) {
        const { offset, root, rest, rear } = feet[i];
        const [fx, fy] = foot(phase + offset, stride / size, duty, quadruped ? 13 : 18, rest, drive);
        const y = quadruped ? bodyY - 1 : bodyY - 8;
        leg(
          c,
          start ? tones.fur : tones.dark,
          tones,
          root * stretch,
          y + root * angle,
          fx,
          fy,
          rear,
          !start,
          quadruped,
        );
      }
    }
    legs(0);
    c.save();
    c.translate(0, bodyY);
    c.rotate(angle);
    c.scale(stretch, 1);
    if (isWolf) {
      fill(c, wolf.body, tones.fur);
      fill(c, wolf.saddle, tones.top);
      fill(c, wolf.flank, tones.bib);
    } else if (quadruped) {
      fill(c, fox.body, tones.fur);
      fill(c, fox.flank, tones.top);
      fill(c, fox.belly, tones.dark);
      fill(c, fox.bib, tones.bib);
    } else {
      fill(c, hare.tail, tones.belly);
      fill(c, hare.body, tones.fur);
      fill(c, hare.back, tones.top);
      fill(c, hare.belly, tones.bib);
    }
    c.restore();
    legs(2);
    c.translate(0, bodyY);
    c.rotate(angle);
    c.scale(stretch, 1);
    if (isWolf) {
      const headY = -22 + sniff * 24 - alert * 3;
      c.beginPath();
      c.moveTo(10, -23);
      c.quadraticCurveTo(25, -32, 35 + sniff * 7, headY - 10);
      c.lineTo(39 + sniff * 7, headY + 2);
      c.quadraticCurveTo(33, headY + 13, 25, 5);
      c.lineTo(23, 9);
      c.lineTo(21, 5);
      c.lineTo(16, 8);
      c.quadraticCurveTo(15, -6, 10, -23);
      c.fillStyle = tones.fur;
      c.fill();
      c.translate(26 + 8 * sniff, headY);
      c.rotate(-0.1 + 0.73 * sniff - 0.21 * alert + drive * 0.07 * arch);
      wolfHead(c, tones, alert, t, drive);
    } else {
      if (!quadruped) fill(c, hare.haunch, tones.top);
      c.translate((quadruped ? 22 : 12) + sniff * 3, (quadruped ? -16 : -18) - alert * 3 + sniff * 9);
      c.rotate(-0.12 - alert * 0.12 + drive * (0.04 + 0.07 * arch) + sniff * 0.52);
      if (quadruped) foxHead(c, tones, alert, t, drive);
      else hareHead(c, tones, alert, t, drive);
    }
    c.restore();
  }

  function snowLine(x, path) {
    const crest =
      (Interaction.surface(x - 12) + 2 * Interaction.surface(x) + Interaction.surface(x + 12)) / 4;
    // Near the jetty keep the route on the high rim of the near bank.
    const bank = 974 + 12 * Math.exp(-(((x - 854) / 150) ** 2));
    return crest < 1080 ? Math.min(path, Math.max(bank - 4, crest - 5)) : path;
  }
  const trail = (x) => snowLine(x, 1027 + Math.sin(x * 0.0046 - 0.75) * 8 + Math.sin(x * 0.0103) * 3);

  const chaseHare = {
    actor: 'hare',
    speed: 227,
    loop: false,
    points: [
      [140, 1026],
      [610, 1025],
      [1120, 1028],
      [1740, 1020],
    ].map(([x, y]) => ({ x, y })),
  };
  const chaseWolf = {
    actor: 'wolf',
    speed: 218,
    loop: false,
    points: [
      [148, 1026],
      [600, 1032],
      [1040, 1019],
      [1388, 1027, 'sniff', 2.33],
      [1772, 1032],
    ].map(([x, y, action, wait]) => ({ x, y, action, wait })),
  };

  function isEdited(spec, base) {
    if (!Array.isArray(spec?.points) || !spec.points.length) return false;
    return (
      !base ||
      !!spec.loop !== !!base.loop ||
      spec.points.length !== base.points.length ||
      spec.points.some((point, i) => {
        const original = base.points[i];
        return (
          point?.x !== original.x ||
          point?.y !== original.y ||
          (point.action || 'walk') !== (original.action || 'walk') ||
          (point.wait || 0) !== (original.wait || 0)
        );
      })
    );
  }

  const changedSpeed = (spec, base) =>
    Number.isFinite(spec?.speed) && spec.speed > 0 && spec.speed !== base?.speed ? spec.speed : undefined;

  // Distance along the edited polyline drives the original gait and stop timers.
  function editedTrail(spec, startingGap = 0) {
    const points = spec.points.filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y));
    if (!points.length) return null;
    const nodes = [];
    const rests = [];
    let total = 0;
    let facing = Math.sign(points.at(-1).x - points[0].x) || 1;
    function add(point, action = 'walk', wait = 0) {
      const last = nodes.at(-1);
      const dx = point.x - (last?.x ?? point.x);
      const dy = point.y - (last?.y ?? point.y);
      const length = Math.hypot(dx, dy);
      if (!last || length > 0) {
        total += length;
        facing = Math.sign(dx) || facing;
        nodes.push({ x: point.x, y: point.y, at: total, direction: facing, angle: Math.atan2(dy, dx) });
      }
      if (Number.isFinite(wait) && wait > 0) rests.push({ at: total, action, wait });
    }
    function extension(point, other, gap, entry) {
      const dx = point.x - other.x;
      const edge = dx < -1 && point.x <= 205 ? -135 - gap : dx > 1 && point.x >= 1715 ? 2055 + gap : point.x;
      return { x: edge, y: point.y + (entry ? 0 : Math.max(-14, Math.min(14, (point.y - other.y) * 0.35))) };
    }
    if (points.length > 1) {
      const entry = extension(points[0], points[1], startingGap, true);
      if (entry.x !== points[0].x) add(entry);
    }
    for (const { x, y, action, wait } of points) add({ x, y }, action, wait);
    if (points.length > 1 && spec.loop) {
      const back = nodes.slice(0, -1).reverse();
      for (const p of back) add(p);
    } else if (points.length > 1) {
      const last = points.at(-1);
      const exit = extension(last, points.at(-2), 0, false);
      if (exit.x !== last.x) add(exit);
    }
    if (nodes[1]) {
      nodes[0].direction = nodes[1].direction;
      nodes[0].angle = nodes[1].angle;
    }
    const terminal = nodes.at(-1);
    let distance = 0;
    let segment = 1;
    let restIndex = 0;
    let rest = null;
    let until = 0;
    function position() {
      if (nodes.length === 1) return nodes[0];
      while (segment + 1 < nodes.length && nodes[segment].at <= distance) segment++;
      const from = nodes[segment - 1];
      const to = nodes[segment];
      const f = clamp((distance - from.at) / (to.at - from.at));
      return {
        x: from.x + (to.x - from.x) * f,
        y: from.y + (to.y - from.y) * f,
        direction: to.direction,
        angle: to.angle,
      };
    }
    return {
      speed: Number.isFinite(spec.speed) && spec.speed > 0 ? spec.speed : undefined,
      position,
      done(t) {
        return distance >= total && restIndex >= rests.length && t >= until;
      },
      pause(t) {
        return t < until ? rest : null;
      },
      release(t) {
        until = t;
      },
      limit() {
        const next = rests[restIndex];
        const remaining = (next?.at ?? total) - distance;
        return Math.sqrt(2 * 950 * Math.max(0, remaining));
      },
      advance(step, t) {
        if (t < until) return 0;
        const previous = distance;
        const next = rests[restIndex];
        const target = next?.at ?? total;
        distance = Math.min(target, distance + step);
        if (target - distance < 0.35) {
          distance = target;
          if (next) {
            restIndex++;
            rest = { ...next, start: t, until: t + next.wait };
            until = rest.until;
          }
        }
        return distance - previous;
      },
      fade(t, x) {
        const entry = nodes[0].x >= 0 && nodes[0].x <= 1920 ? ease(t / 0.35) : 1;
        const exit =
          terminal.x > 100 && terminal.x < 1820 && restIndex >= rests.length && !this.pause(t)
            ? ease((total - distance) / 30)
            : 1;
        return x < -180 || x > 2100 ? 0 : entry * exit;
      },
    };
  }
  function canVisit(s) {
    return (
      s.wildlife &&
      s.kind !== 'storm' &&
      s.gust < 19 &&
      !(s.kind === 'rain' && s.intensity > 0.7) &&
      !(s.kind === 'snow' && s.intensity > 0.85 && s.wind > 7)
    );
  }
  function leaveTracks(world, x, dir, size, stride, feet, drive, previous, phase, pose) {
    const span = (stride * (feet === hareFeet ? 0.34 : 0.43)) / 2;
    for (let i = 0; i < feet.length; i++) {
      const { offset, rest, rear } = feet[i];
      if (Math.floor(previous + offset) === Math.floor(phase + offset)) continue;
      const ahead = rest * size + span * drive;
      const side = i > 1 ? 1.5 : -1.5;
      const dx = pose ? Math.cos(pose.angle) : dir;
      const dy = pose ? Math.sin(pose.angle) : 0;
      const footX = x + dx * ahead - dy * side;
      const footY = pose ? snowLine(footX, pose.y + dy * ahead + dx * side) : trail(footX) + side;
      const heading = pose?.angle ?? Math.atan2(trail(footX + dir * 7) - trail(footX - dir * 7), dir * 14);
      const radius = feet === wolfFeet ? 3.15 : feet === foxFeet ? 2.2 : rear ? 2.5 : 1.55;
      world.track(footX, footY, heading, radius);
    }
  }

  function jumpAt(rest, t) {
    if (rest?.action !== 'jump') return 0;
    return 19 * Math.sin(Math.PI * clamp((t - rest.start) / Math.min(rest.wait, 0.86)));
  }
  function sniffAt(rest, t) {
    return rest?.action === 'sniff' ? ease((t - rest.start) / 0.28) * ease((rest.until - t) / 0.28) : 0;
  }

  function visit(s, isFox, spec) {
    const tones = colors(s, isFox);
    const key = isFox ? 'fox' : 'hare';
    const traits = AnimalYear.traits(key, s, spec ?? s.animalTracks?.[0]);
    const base = window.RouteActors?.templates?.[key];
    const route = isEdited(spec, base) ? editedTrail(spec) : null;
    let pose = route?.position();
    let dir = pose?.direction ?? (Math.random() < 0.5 ? -1 : 1);
    const start = dir > 0 ? -135 : 2055;
    const finish = 1920 - start;
    const pauseAt = 0.41 + Math.random() * 0.2;
    const size = isFox ? 0.95 + Math.random() * 0.1 : 0.82 + Math.random() * 0.1;

    const stride = (isFox ? 78 : 81) * size;
    const speed = route?.speed ?? changedSpeed(spec, base) ?? (isFox ? 153 : 130) * size;
    const feet = isFox ? foxFeet : hareFeet;
    let x = pose?.x ?? start;
    let velocity = speed * 0.55;
    let phase = 0.19;
    let drive = 0;
    let alert = 0;
    let y = pose ? snowLine(x, pose.y) : trail(x);
    let paused = false;
    let pauseUntil = 0;
    let freezeUntil = 0;
    let boltUntil = 0;
    let pointerWasNear = false;

    return {
      draw(c, scene, t, dt, world) {
        if (!scene.wildlife || (route ? route.done(t) : (x - finish) * dir >= 0)) return false;
        const progress = (x - start) / (finish - start);
        const pointerNear = Interaction.near(x, y - 20, traits.radius);
        if (pointerNear && !pointerWasNear && t >= boltUntil) {
          freezeUntil = t + (traits.mood === 'curious' ? 0.82 : isFox ? 0.26 : 0.18);
          boltUntil = freezeUntil + 1.75 * traits.startle;
          if (pauseUntil > t) pauseUntil = t;
          route?.release(t);
        }
        pointerWasNear = pointerNear;
        if (!route && !paused && progress >= pauseAt) {
          paused = true;
          if (t >= boltUntil) pauseUntil = t + (isFox ? 1.65 : 1.32);
        }
        const still = t < Math.max(pauseUntil, freezeUntil) || !!route?.pause(t);
        const flee = !canVisit(scene) || t < boltUntil;
        const pace = speed * (flee ? 1 + 0.72 * traits.startle : 1 + 0.07 * Math.sin(t * 1.55));
        const goal = still ? 0 : Math.min(pace, route?.limit() ?? Infinity);
        velocity += (goal - velocity) * (1 - Math.exp(-dt * (still ? 10 : 6)));
        drive +=
          ((still ? clamp(velocity / speed) : clamp(velocity / speed + 0.17)) - drive) *
          (1 - Math.exp(-dt * 10));
        alert = traits.watch(t, dt, pointerNear, still);
        const step = route ? route.advance(velocity * dt, t) : velocity * dt;
        if (route) {
          pose = route.position();
          dir = pose.direction;
          x = pose.x;
          if (route.pause(t)) velocity = 0;
        } else {
          x += step * dir;
        }
        const ground = pose ? snowLine(x, pose.y) : trail(x);
        y += (ground - y) * (1 - Math.exp(-dt * 17));
        y = Math.min(y, ground + 7);
        const previousPhase = phase;
        phase += step / stride;

        if (scene.ground > 0.28 && drive > 0.48) {
          leaveTracks(world, x, dir, size, stride, feet, drive, previousPhase, phase, pose);
        }

        const rest = route?.pause(t);
        const sniff = sniffAt(rest, t);
        const jump = jumpAt(rest, t);
        spec?.onPose?.({ x, y: y - jump, direction: dir });
        c.save();
        if (route) c.globalAlpha *= route.fade(t, x);
        c.translate(x, y);
        c.scale(dir, 1);
        c.save();
        c.globalAlpha *= 0.23 - 0.07 * drive;
        ellipse(c, tones.shade, isFox ? -6 : 0, 0.4, (isFox ? 35 : 22) * size, (isFox ? 4 : 3) * size);
        c.globalAlpha *= 0.52;
        ellipse(c, tones.shade, isFox ? -8 : -1, 0, (isFox ? 48 : 28) * size, (isFox ? 6 : 4.6) * size);
        c.restore();
        c.translate(0, -jump);
        animal(c, isFox ? fox : hare, tones, phase, drive, alert, t, stride, size, sniff);
        c.restore();
        return true;
      },
    };
  }

  function chase(s, w, specs) {
    const wolfMind = AnimalYear.traits('wolf', s, (specs ?? s.animalTracks)?.[0]);
    const hareMind = AnimalYear.traits('hare', s, (specs ?? s.animalTracks)?.[1]);
    const wolfSpec = specs?.[0];
    const hareSpec = specs?.[1];
    const wolfBase = window.RouteActors?.templates?.chase || chaseWolf;
    const wolfChanged = isEdited(wolfSpec, wolfBase);
    const hareChanged = isEdited(hareSpec, chaseHare);
    const custom = wolfChanged || hareChanged;
    const leadSpec = wolfChanged ? wolfSpec : hareChanged ? hareSpec : null;
    const axis = leadSpec?.points?.at(-1)?.x - leadSpec?.points?.[0]?.x;
    const dir = Math.sign(axis) || (Math.random() < 0.5 ? -1 : 1);
    const start = dir > 0 ? -135 : 2055;
    const finish = 1920 - start;
    function road(spec, changed, base, gap) {
      if (!custom) return null;
      if (changed) return editedTrail(spec, gap);
      const points = dir > 0 ? base.points : base.points.map((p) => ({ ...p, x: 1920 - p.x }));
      return editedTrail({ ...base, points, speed: changedSpeed(spec, base) ?? base.speed }, gap);
    }
    const runnerRoute = road(hareSpec, hareChanged, chaseHare, 0);
    const wolfRoute = road(wolfSpec, wolfChanged, wolfBase, 164);
    const runner = {
      model: hare,
      tones: colors(s, false),
      feet: hareFeet,
      size: 0.88,
      stride: 90,
      speed: changedSpeed(hareSpec, chaseHare) ?? 227,
      x: start,
      y: trail(start),
      velocity: 180,
      phase: 0.1,
      drive: 1,
      alert: 0,
      route: runnerRoute,
      spec: hareSpec,
    };
    const pursuer = {
      model: wolf,
      tones: wolfColors(s),
      feet: wolfFeet,
      size: 1.22,
      stride: 117,
      speed: changedSpeed(wolfSpec, wolfBase) ?? 218,
      x: start - dir * 164,
      y: trail(start - dir * 164),
      velocity: 178,
      phase: 0.58,
      drive: 1,
      alert: 0,
      route: wolfRoute,
      spec: wolfSpec,
    };
    for (const actor of [runner, pursuer]) {
      actor.velocity = Math.min(actor.velocity, actor.speed);
      if (!actor.route) continue;
      actor.pose = actor.route.position();
      actor.x = actor.pose.x;
      actor.y = snowLine(actor.x, actor.pose.y);
      actor.speed = actor.route.speed ?? actor.speed;
      actor.velocity = Math.min(actor.velocity, actor.speed);
    }
    let sniffStart = Infinity;
    let freezeUntil = 0;
    let watchUntil = 0;
    let sprintUntil = 0;
    let pointerWasNearWolf = false;
    let pointerWasNearHare = false;
    let passedSniff = false;

    function move(c, actor, scene, t, dt, world, goal, listening, sniff) {
      if (actor.route) goal = Math.min(goal, actor.route.limit());
      actor.velocity += (goal - actor.velocity) * (1 - Math.exp(-dt * (goal ? 5.5 : 10)));
      actor.drive += (clamp(actor.velocity / actor.speed) - actor.drive) * (1 - Math.exp(-dt * 9));
      actor.alert += (listening - actor.alert) * (1 - Math.exp(-dt * 11));
      const step = actor.route ? actor.route.advance(actor.velocity * dt, t) : actor.velocity * dt;
      if (actor.route) {
        actor.pose = actor.route.position();
        actor.x = actor.pose.x;
        if (actor.route.pause(t)) actor.velocity = 0;
      } else {
        actor.x += step * dir;
      }
      const facing = actor.pose?.direction ?? dir;
      const ground = actor.pose ? snowLine(actor.x, actor.pose.y) : trail(actor.x);
      actor.y += (ground - actor.y) * (1 - Math.exp(-dt * 17));
      actor.y = Math.min(actor.y, ground + 7);
      const previous = actor.phase;
      actor.phase += step / actor.stride;

      if (scene.ground > 0.28 && actor.drive > 0.47) {
        leaveTracks(
          world,
          actor.x,
          facing,
          actor.size,
          actor.stride,
          actor.feet,
          actor.drive,
          previous,
          actor.phase,
          actor.pose,
        );
      }
      const jump = jumpAt(actor.route?.pause(t), t);
      actor.spec?.onPose?.({ x: actor.x, y: actor.y - jump, direction: facing });
      c.save();
      if (actor.route) c.globalAlpha *= actor.route.fade(t, actor.x);
      c.translate(actor.x, actor.y);
      c.scale(facing, 1);
      c.save();
      c.globalAlpha *= 0.23 - 0.07 * actor.drive;
      const isWolf = actor.model === wolf;
      ellipse(c, actor.tones.shade, isWolf ? -5 : 0, 0, isWolf ? 54 : 19, isWolf ? 5 : 3);
      c.globalAlpha *= 0.45;
      ellipse(c, actor.tones.shade, isWolf ? -6 : 0, 0, isWolf ? 69 : 26, isWolf ? 7 : 4);
      c.restore();
      c.translate(0, -jump);
      animal(
        c,
        actor.model,
        actor.tones,
        actor.phase,
        actor.drive,
        actor.alert,
        t,
        actor.stride,
        actor.size,
        sniff,
      );
      c.restore();
    }

    return {
      draw(c, scene, t, dt, world) {
        const runnerDone = runnerRoute ? runnerRoute.done(t) : (runner.x - finish) * dir >= 0;
        const wolfDone = wolfRoute ? wolfRoute.done(t) : (pursuer.x - finish) * dir >= 0;
        if (!scene.wildlife || (wolfDone && (!custom || runnerDone))) return false;
        const hurried = !canVisit(scene);
        if (!runnerDone) {
          const pointerNear = Interaction.near(runner.x, runner.y - 16, hareMind.radius);
          if (pointerNear && !pointerWasNearHare && t >= sprintUntil)
            sprintUntil = t + 1.5 * hareMind.startle;
          pointerWasNearHare = pointerNear;
          const rest = runnerRoute?.pause(t);
          const pace = runner.speed * (t < sprintUntil || hurried ? 1.33 : 1);
          move(
            c,
            runner,
            scene,
            t,
            dt,
            world,
            rest ? 0 : pace,
            rest?.action === 'look' ? 1 : 0,
            sniffAt(rest, t),
          );
        }

        if (wolfDone) return true;
        const pointerNear = Interaction.near(pursuer.x, pursuer.y - 30, wolfMind.radius);
        if (pointerNear && !pointerWasNearWolf && t >= watchUntil) {
          freezeUntil = t + 0.35;
          watchUntil = t + 1.25 * wolfMind.startle;
        }
        pointerWasNearWolf = pointerNear;
        if (!wolfRoute && sniffStart === Infinity && (pursuer.x - start) * dir >= 1478) sniffStart = t;
        const rest = wolfRoute?.pause(t);
        const sniffing = wolfRoute ? rest?.action === 'sniff' : t >= sniffStart && t < sniffStart + 2.33;
        const elapsed = t - (rest?.start ?? sniffStart);
        const sniffDuration = rest?.wait ?? 2.33;
        const listening = t < freezeUntil || rest?.action === 'look' ? 1 : t < watchUntil ? 0.35 : 0;
        // A short pause lets the hare vanish into cover before the wolf lowers its muzzle.
        const sniff = sniffing
          ? ease((elapsed - Math.min(0.33, sniffDuration * 0.18)) / Math.min(0.46, sniffDuration * 0.36)) *
            ease((sniffDuration - elapsed) / Math.min(0.62, sniffDuration * 0.38)) *
            (0.93 + 0.07 * Math.sin(elapsed * 13)) *
            (1 - listening)
          : 0;
        if (sniffing) passedSniff = true;
        const pace = passedSniff ? pursuer.speed * (141 / 218) : pursuer.speed;
        let goal = rest || sniffing || t < freezeUntil ? 0 : pace * (hurried ? 1.28 : 1);
        if (custom && !runnerDone && (runner.x - pursuer.x) * (pursuer.pose?.direction ?? dir) > 0) {
          const separation = Math.hypot(runner.x - pursuer.x, runner.y - pursuer.y);
          goal = Math.min(goal, Math.max(0, separation - 102) * 10);
        }
        move(c, pursuer, scene, t, dt, world, goal, listening, sniff);
        return true;
      },
    };
  }

  World.register({
    id: 'fox',
    group: 'meadow',
    when: canVisit,
    delay: [8, 16],
    cooldown: [75, 138],
    start: (s, w, specs) => visit(s, true, specs?.[0]),
  });
  World.register({
    id: 'hare',
    group: 'meadow',
    when: canVisit,
    delay: [25, 42],
    cooldown: [71, 126],
    start: (s, w, specs) => visit(s, false, specs?.[0]),
  });
  World.register({
    id: 'chase',
    group: 'meadow',
    when: canVisit,
    delay: [183, 316],
    cooldown: [401, 725],
    start: chase,
  });

  window.RouteAnimal = {
    create(name, scene, spec) {
      const traits = AnimalYear.traits(name, scene, spec);
      const model = name === 'wolf' ? wolf : name === 'fox' ? fox : hare;
      const feet = model === wolf ? wolfFeet : model === fox ? foxFeet : hareFeet;
      const size = model === wolf ? 1.22 : model === fox ? 1 : 0.87;
      const stride = (model === wolf ? 98 : model === fox ? 80 : 82) * size;
      const tones = model === wolf ? wolfColors(scene) : colors(scene, model === fox);
      let previous = 0;
      let attention = 0;
      return {
        draw(c, s, pose, t, dt, w) {
          const { x, y, direction, distance, walking, action, beat, alpha, angle, jump } = pose;
          const phase = distance / stride;
          attention = traits.watch(
            t,
            dt,
            Interaction.near(x, y - 25, traits.radius),
            action === 'look' || action === 'wave',
          );
          const sniff = action === 'sniff' || action === 'feed' ? beat * (0.91 + 0.09 * Math.sin(t * 11)) : 0;
          if (walking > 0.25 && s.ground > 0.28 && alpha > 0.2) {
            const dx = Math.cos(angle),
              dy = Math.sin(angle);
            for (const [index, foot] of feet.entries()) {
              if (Math.floor(previous + foot.offset) === Math.floor(phase + foot.offset)) continue;
              const ahead = foot.rest * size + stride * walking * (model === hare ? 0.17 : 0.215);
              const across = index < 2 ? -1.5 : 1.5;
              const radius = model === wolf ? 3.15 : model === fox ? 2.2 : foot.rear ? 2.5 : 1.55;
              w?.track?.(x + dx * ahead - dy * across, y + dy * ahead + dx * across, angle, radius);
            }
          }
          previous = phase;
          c.save();
          c.globalAlpha *= alpha;
          c.translate(x, y);
          c.scale(direction, 1);
          ellipse(c, tones.shade + '42', -4, 0, (model === hare ? 22 : 35) * size, 3.6 * size);
          c.translate(0, -jump);
          animal(c, model, tones, phase, walking, attention, t, stride, size, sniff);
          c.restore();
        },
      };
    },
  };
})();

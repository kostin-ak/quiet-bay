'use strict';
const Shore = (() => {
  const { mix, gradient, path, rect, oval, glow, pine, random } = Art;
  const pathHome = new Path2D(
    'M1404 804 C1358 814 1307 819 1361 832 C1455 854 1310 863 1142 908 L1259 924 C1520 858 1540 843 1407 828 Q1344 818 1430 804 Z',
  );
  function cabin(c, s, p, snow) {
    const dark = p[7],
      wood = mix(
        /^#[0-9a-f]{6}$/i.test(Display.prefs.cabinColor)
          ? Display.prefs.cabinColor
          : ['#874538', '#346d6c', '#996937', '#586091', '#7c435f'][Display.variant % 5],
        p[6],
        0.38 + 0.35 * s.night,
      ),
      light = mix(mix(p[7], p[1], 0.48), '#ffbd69', s.rooms[0]);
    // South gable and the longer wall overlooking the water.
    path([1348, 790, 1348, 693, 1417, 626, 1486, 693, 1486, 790], wood);
    rect(1485, 690, 130, 100, mix(wood, dark, 0.36));
    for (let y = 704; y < 789; y += 8) rect(1348, y, 267, 2, dark + '50');
    rect(1543, 613, 23, 56, dark);
    rect(1539, 609, 31, 8, p[6]);
    path([1416, 616, 1556, 616, 1637, 704, 1485, 704], dark);
    for (let i = 0; i < 10; i++) path([1423 + 14 * i, 620, 1492 + 14 * i, 702], p[5], 1.4);
    path([1331, 708, 1417, 618, 1500, 708], dark, 13);
    if (s.ground > 0.01) {
      const h = 17 * s.ground;
      path([1414, 616 - h, 1558, 616 - h, 1637, 700, 1484, 700], mix(dark, snow, s.ground * 0.88));
      path([1330, 700, 1416, 616 - h * 0.5, 1557, 616 - h * 0.5, 1637, 700], snow, h);
      path([1416, 616 - h * 0.5, 1499, 702], snow, h);
      rect(1539, 609 - h * 0.55, 31, h * 0.62, snow);
    }
    // Deep, shadowed eaves and a stone foundation.
    rect(1486, 704, 129, 10, dark + '6e');
    path([1347, 697, 1417, 626, 1485, 697], dark + '94', 7);
    for (let x = 1495; x < 1615; x += 27) rect(x, 703, 5, 11, dark);
    rect(1348, 777, 267, 9, dark);
    for (let x = 1350; x < 1605; x += 19) rect(x, 778, 17, 5, mix(dark, p[5], 0.37));
    for (const x of [1347, 1483, 1612]) {
      rect(x, 699, 5, 84, dark);
      rect(x + 1, 704, 1.5, 70, wood);
    }
    rect(1543, 595, 23, 26, dark);
    rect(1539, 590, 31, 7, p[6]);
    rect(1539, 588, 31, 4, mix(p[5], snow, s.ground));
    for (let i = 0; i < 7; i++) {
      rect(1543, 597 + i * 3, 23, 1, p[5]);
      rect(1548 + (i % 2) * 8, 598 + i * 3, 1, 2, p[5]);
    }
    if (s.ground > 0.32)
      for (let i = 0; i < 17; i++) {
        const x = 1498 + 7.5 * i;
        path([x, 701, x + 3, 701, x + 1, 701 + s.ground * (6 + 6 * Math.sin(i * 13.8))], snow + 'bc');
      }
    rect(1400, 723, 34, 67, dark);
    rect(1404, 727, 26, 57, wood);
    rect(1407, 764, 20, 17, dark + '88');
    rect(1409, 766, 16, 13, wood);
    oval(1426, 762, 1.7, 1.7, '#ffce77');
    rect(1406, 729, 22, 31, light);
    rect(1416, 729, 2, 31, wood);
    for (const [x, y, w, h] of [
      [1360, 722, 26, 37],
      [1448, 722, 25, 37],
      [1502, 720, 42, 41],
      [1561, 720, 38, 41],
      [1404, 668, 26, 27],
    ]) {
      const lumen = s.rooms[[1360, 1448, 1502, 1561, 1404].indexOf(x)];
      rect(x - 5, y - 5, w + 10, h + 10, dark);
      rect(
        x,
        y,
        w,
        h,
        gradient(
          y,
          y + h,
          mix(mix(p[1], dark, 0.4), '#ff954b', lumen),
          mix(mix(p[5], dark, 0.52), '#ffed9d', lumen),
        ),
      );
      if (lumen < 0.95) path([x, y + h * 0.25, x + w, y + 1, x + w, y + 4, x, y + h * 0.4], p[8] + '40');
      for (const d of [-1, 1]) {
        const side = d === 1 ? x + w : x;
        path(
          [side, y, side - d * w * 0.28, y, side - d * 2, y + h * 0.53, side - d * 5, y + h, side, y + h],
          dark + '58',
        );
      }
      rect(x + w / 2 - 1.5, y, 3, h, wood);
      rect(x, y + h * 0.42, w, 2, wood);
      rect(x - 6, y + h + 3, w + 12, 4, mix(dark, snow, s.ground));
      glow(x + w / 2, y + h / 2, 58, '#ff8c37', lumen * 0.3);
    }
    rect(1391, 716, 52, 6, dark);
    rect(1393, 715, 48, 3, mix(wood, snow, s.ground));
    for (const x of [1395, 1435]) {
      rect(x, 722, 4, 65, dark);
      rect(x, 723, 1, 64, wood);
    }
    rect(1333, 785, 297, 7, dark);
    for (const left of [1334, 1440]) {
      const end = left === 1334 ? 1395 : 1569;
      for (let x = left; x < end; x += 11) rect(x, 767, 3, 19, dark);
      rect(left, 767, end - left, 4, dark);
      rect(left, 766, end - left, 2, mix(wood, snow, s.ground));
    }
    // Stacked rounds at the far end of the porch.
    rect(1575, 789, 65, 5, dark);
    for (let row = 0; row < 3; row++)
      for (let j = 0; j < 6 - row; j++) {
        const a = 1580 + j * 10 + row * 5,
          b = 785 - row * 8;
        oval(a, b, 5.7, 5.1, dark);
        oval(a, b, 4.4, 3.9, mix('#bd7751', dark, 0.19 + 0.45 * s.night));
        oval(a, b, 2.3, 2.1, wood);
        oval(a, b, 1, 1, '#ffc27b');
      }
    path([1580, 764, 1590, 760, 1628, 760, 1635, 765], mix(wood, snow, s.ground), 4);
    if (s.holiday === 'hearts') {
      for (const x of [1373, 1461]) {
        c.save();
        c.translate(x, 741);
        c.fillStyle = '#db355a';
        c.fill(new Path2D('M0 8 C-18 -3 -6 -12 0 -5 C7 -12 17 -3 0 8'));
        c.restore();
      }
    }
    for (let i = 0; i < 3; i++) rect(1395 - i * 6, 790 + 5 * i, 44 + 12 * i, 4, p[6]);
    if (s.tree) {
      for (let i = 0; i < 32; i++) {
        const x = 1334 + i * 9.5,
          y = x < 1499 ? 625 + Math.abs(x - 1416) * 1.02 : 711 + 5 * Math.sin((x - 1499) * 0.068);
        oval(x, y, 2, 2.4, mix(p[6], p[8], 0.42));
        s.bulbs.push([x, y, i]);
      }
    }
  }
  function christmas(c, s, p, snow) {
    const x = 1217,
      y = 830;
    c.save();
    c.translate(x, y);
    c.scale(1.36, 1);
    Fir.draw(c, 0, 0, 275, mix('#105054', p[7], 0.46), snow, s.ground * 0.77, 0.16796875);
    c.restore();
  }
  function draw(c, s, p) {
    s.bulbs = [];
    const snow = mix(p[8], '#ffffff', 0.24 * (1 - s.night)),
      g = s.ground;
    const autumn = s.month === 9 || s.month === 10,
      flowers = s.month === 4 || s.month === 5;
    const winter = [11, 12, 1, 2, 3].includes(s.month);
    const leaf = winter ? '#46607f' : autumn ? '#db6832' : flowers ? '#ec9cab' : '#529660';
    const grass = mix(autumn ? '#af5731' : '#3b8266', p[6], 0.45 + s.night * 0.51);
    const turf = mix(grass, snow, g);
    function forest(x1, x2, y, h, n) {
      for (let i = 0; i < n; i++) {
        const x = x1 + (x2 - x1) * random(),
          a = h * (0.25 + 0.78 * random());
        const color = mix(p[6], p[7], random() * 0.8);
        pine(x, y, a, color, mix(color, snow, 0.51), g * 0.72);
      }
    }
    forest(-20, 312, 770, 209, 43);
    forest(1374, 1955, 764, 241, 68);
    // Small rocky outcrop across the inlet.
    path([0, 738, 244, 737, 413, 758, 510, 772, 254, 784, 0, 780], p[6]);
    for (let i = 0; i < 39; i++) {
      const x = 190 + random() * 266;
      pine(x, 752 + (x - 190) * 0.055, (476 - x) * (0.16 + random() * 0.37), p[6], mix(p[6], snow, 0.63), g);
    }
    path([0, 740, 250, 750, 494, 770, 266, 763, 0, 750], turf);
    // Lit promontory and its reflection.
    path([973, 861, 1225, 793, 1388, 768, 1920, 728, 1920, 1080, 1442, 921, 1143, 883], p[7]);
    path([973, 861, 1135, 811, 1320, 775, 1462, 769, 1920, 714, 1920, 999, 1450, 899, 1204, 855], turf);
    for (let i = 0; i < 48; i++) {
      const x = 1000 + random() * 355,
        y = 863 + Math.abs(1150 - x) * 0.075 + random() * 38;
      rect(x, y, random() * 63 + 5, 1 + random() * 3, p[7] + '66');
    }
    for (let i = 0; i < 13; i++) {
      const x = 1040 + i * 25,
        y = 858 + i * 1.8 + random() * 9,
        h = 4 + random() * 13;
      path([x - 23, y, x - 12, y - h, x + 13, y - h * 0.81, x + 31, y + 3, x - 6, y + 7], p[6]);
      path(
        [x - 23, y, x - 12, y - h, x + 13, y - h * 0.81, x + 21, y - h * 0.4, x - 6, y - h * 0.6],
        mix(p[5], snow, g),
      );
    }
    for (const [x, y, h] of [
      [1293, 793, 193],
      [1332, 784, 239],
      [1639, 790, 281],
      [1706, 801, 219],
    ])
      pine(x, y, h, p[7], mix(p[6], snow, 0.74), g, true);
    for (const [x, y, h] of [
      [385, 906, 232],
      [293, 903, 382],
      [158, 888, 530],
      [1293, 793, 193],
      [1197, 830, 180],
      [1736, 894, 425],
    ]) {
      oval(x - 12, y - 1, h * 0.18, h * 0.021, p[7] + '45', -0.028);
    }
    // Cache just the unlit house and its path. No landscape redraw during a brownout.
    const v = c.bayView;
    s.unlitHouse = null;
    if (
      (!v || (v.left < 1656 && v.right > 1300 && v.top < 861 && v.bottom > 615)) &&
      s.kind === 'storm' &&
      s.happenings &&
      s.rooms.some((v) => v > 0)
    ) {
      const patch = document.createElement('canvas');
      const { a, d, e, f } = c.getTransform();
      patch.width = Math.min(1600, Math.ceil(356 * a));
      patch.height = Math.min(1100, Math.ceil(246 * d));
      const off = patch.getContext('2d');
      off.drawImage(c.canvas, 1300 * a + e, 615 * d + f, 356 * a, 246 * d, 0, 0, patch.width, patch.height);
      off.setTransform(
        patch.width / 356,
        0,
        0,
        patch.height / 246,
        (-1300 * patch.width) / 356,
        (-615 * patch.height) / 246,
      );
      Art.withContext(off, () => {
        cabin(off, { ...s, rooms: [0, 0, 0, 0, 0], bulbs: [] }, p, snow);
        off.fillStyle = mix(turf, '#ffbd77', 0.17 + 0.12 * s.lit);
        off.fill(pathHome);
        if (s.holiday === 'pumpkins') Halloween.draw(off, s);
      });
      s.unlitHouse = patch;
    }
    cabin(c, s, p, snow);
    // A continuous track with a narrow entrance and a wider near bend.
    c.fillStyle = mix(turf, '#ffbd77', 0.17 + 0.12 * s.lit);
    c.fill(pathHome);
    glow(1417, 792, 93, '#ffaf4f', 0.29 * s.rooms[0]);
    const pool = gradient(789, 849, '#ffbc6473', '#ffdb8f00');
    c.save();
    for (const x of [1372, 1417, 1460, 1523, 1580]) {
      c.globalAlpha = s.rooms[x === 1417 ? 0 : [1372, 1460, 1523, 1580].indexOf(x)];
      for (const offset of [-10, 3]) {
        const a = x + offset;
        path([a, 792, a + 8, 792, a - 12 + offset * 0.48, 849, a - 28 + offset * 0.48, 849], pool);
      }
    }
    c.restore();
    if (s.tree) christmas(c, s, p, snow);
    else pine(1195, 834, 155, p[6], snow, g, true);
    // The deck, posts and rope share one centreline and vanishing point.
    const centre = 774;
    const span = (y) => 52 + (y - 880) * 0.39;
    const woodTone = mix('#ae714f', p[7], 0.34 + s.night * 0.55);
    path([722, 880, 826, 880, 874, 1003, 674, 1003], p[7]);
    for (let j = 0; j < 13; j++) {
      const y = 880 + 5 * j + 0.32 * j * j,
        b = y + 4.2 + 0.61 * j;
      const left = centre - span(y),
        right = centre + span(y);
      path(
        [left, y, right, y, centre + span(b), b, centre - span(b), b],
        mix(woodTone, snow, g * (0.56 + 0.06 * Math.sin(j))),
      );
      const rim = mix(p[8], snow, g);
      path([left, y, right, y], rim + '99', 1.2);
      for (let k = 0; k < 4; k++) {
        const x = left + 4 + ((k * 29 + j * 13) % (2 * span(y) - 32));
        rect(x, y + 1.7 + k * 0.72, 13 + 9 * Math.cos(k * j), 0.63, p[7] + '50');
      }

      for (const x of [left + 8, right - 8]) oval(x, y + 2.9, 1.3, 0.86, p[7] + 'a0');
    }
    for (const d of [-1, 1]) {
      c.beginPath();
      c.moveTo(centre + d * 54, 851);

      c.quadraticCurveTo(centre + d * 66, 900, centre + d * 77, 901);
      c.strokeStyle = p[7];
      c.lineWidth = 3;
      c.stroke();
      for (const [w, y, h] of [
        [54, 884, 36],
        [77, 944, 47],
      ]) {
        const x = centre + d * w;
        rect(x - 6, y - h, 12, h + 7, p[7]);
        rect(x - 3, y - h, 3, h + 5, woodTone);
        for (let k = 0; k < 3; k++) rect(x - 7, y - h + 5 + 3 * k, 14, 2, mix(woodTone, snow, 0.4));
        oval(x, y - h, 7, 3, mix(p[5], snow, g));
      }
    }
    rect(819, 824, 18, 23, p[7]);
    rect(822, 826, 12, 18, mix(p[5], '#ffce77', s.lit));
    rect(827, 826, 1.5, 18, woodTone);
    rect(817, 844, 22, 4, p[7]);
    path([815, 825, 828, 814, 841, 825], p[7]);
    path([815, 825, 828, 814, 841, 825], mix(p[7], snow, g), 2.8);
    const bank = [
      0, 791, 169, 816, 359, 912, 585, 936, 718, 974, 856, 986, 1023, 954, 1204, 900, 1385, 889, 1691, 803,
      1920, 769, 1920, 1080, 0, 1080,
    ];
    path(bank, mix(p[7], turf, 0.84));
    path(
      [0, 819, 312, 922, 599, 955, 855, 1001, 1186, 930, 1558, 920, 1920, 819, 1920, 1080, 0, 1080],
      gradient(865, 1090, mix(p[7], turf, 0.7), mix(p[7], turf, 0.29)),
    );
    for (let i = 0; i < 310; i++) {
      const x = random() * 1920,
        y = 1008 - (161 * Math.abs(x - 856)) / 1064 + random() * 146;
      if ((x > 645 && x < 970) || g > 0.65 || winter) continue;
      const h = random() * 22 + 6;
      path([x - 4, y, x - 6, y - h, x, y - 6, x + 8, y - h * 0.72, x + 3, y], p[7] + '88');
      if (i % 4 === 0) oval(x - 6, y - h, 3, 2, flowers ? '#ffc1d1' : autumn ? '#ffa653' : '#ffdc83');
    }
    const groves = [
      [
        -105,
        334,
        550,
        610,
        [
          [385, 906, 232],
          [293, 903, 382],
          [158, 888, 530],
        ],
      ],
      [
        -220,
        145,
        465,
        850,
        [
          [51, 924, 742],
          [-45, 973, 592],
        ],
      ],
      [1590, 450, 320, 465, [[1736, 894, 425]]],
      [
        1650,
        143,
        530,
        856,
        [
          [1852, 907, 652],
          [1945, 967, 780],
        ],
      ],
    ];
    groves.forEach(([left, top, w, h, trees], index) => {
      Art.layer('f' + index, left, top, w, h, 910, 0.00122, () => {
        for (const [x, y, height] of trees) pine(x, y, height, p[7], mix(p[6], snow, 0.78), g, true);
      });
    });
    // Close banks with arching sprays of leaves, berries and powder.
    for (const right of [false, true]) {
      Art.layer('b' + right, right ? 1330 : -66, 746, 656, 360, 1054, 0.0045, (c) => {
        c.save();
        if (right) {
          c.translate(1920, 0);
          c.scale(-1, 1);
        }
        path([0, 843, 158, 920, 320, 968, 563, 1080, 0, 1080], p[7]);
        for (let i = 0; i < 56; i++) {
          const x = random() * 485,
            base = 962 + x * 0.34 + random() * 58,
            h = 51 + random() * 128;
          const lean = (random() - 0.28) * h * 0.76;
          const color = mix(p[7], leaf, (0.04 + random() * 0.69) * (1 - s.night * 0.7));
          path([x, base, x + lean * 0.45, base - h * 0.66, x + lean, base - h], color, 3);
          for (let j = 0; j < 7; j++) {
            const f = 0.28 + j * 0.107,
              dir = j % 2 ? 1 : -1;
            const a = x + lean * f * 0.84 + dir * 10,
              b = base - h * f;
            oval(a, b, 18, 6, color, dir * -0.65);
            if (g > 0.12 && j % 2 === 0) oval(a, b - 4, 16, 4, mix(color, snow, g * 0.78), dir * -0.65);
            if (j === 6 && i % 3 === 0) oval(a, b - 4, 4, 4, flowers ? '#ffd3dd' : '#db5540');
          }
        }
        c.restore();
      });
    }
    if (s.eggs)
      for (const [i, x] of [409, 465, 521, 1133, 1187, 1252, 1324, 1538].entries()) {
        const y = 977 + Math.sin(i * 12.2) * 38;
        c.save();
        c.translate(x, y);
        c.rotate(Math.sin(i * 7) * 0.4);
        oval(0, 0, 17, 24, ['#f696ad', '#8ee1d0', '#f7c761', '#b09ae5'][i % 4]);
        c.clip();
        path([-20, -4, -12, 3, -4, -4, 4, 3, 12, -4, 20, 3], '#fff3cb', 4);
        for (let a = -2; a <= 2; a++) oval(a * 7, 10, 2, 2, '#fff');
        c.restore();
      }
  }
  return { draw, pathHome };
})();

'use strict';
const Peaks = (() => {
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const lerp = (a, b, t) => a + (b - a) * t;

  const skyline = [
    0, 416, 42, 405, 85, 429, 127, 417, 168, 450, 202, 434, 246, 468, 304, 486, 349, 473, 411, 506, 474, 492, 534,
    525, 598, 486, 634, 480, 650, 459, 664, 465, 689, 448, 708, 481, 739, 492, 768, 514, 797, 507, 839, 488, 861,
    503, 910, 520, 947, 512, 991, 475, 1017, 486, 1052, 524, 1095, 510, 1142, 531, 1185, 496, 1232, 500, 1299, 455,
    1371, 414, 1452, 429, 1480, 399, 1513, 416, 1559, 394, 1579, 368, 1590, 374, 1601, 361, 1632, 389, 1660, 401,
    1688, 433, 1714, 440, 1752, 421, 1798, 447, 1842, 413, 1920, 383,
  ];

  // Each crest station gives x, elevation on screen, and the horizontal drift of its buttress.
  const crest = [
    [0, 468, -32],
    [69, 493, -32],
    [137, 513, -27],
    [175, 502, -24],
    [214, 465, -34],
    [247, 448, -36],
    [270, 411, -25],
    [293, 404, -19],
    [330, 358, -31],
    [350, 350, -24],
    [370, 323, -9],
    [387, 349, 5],
    [410, 369, -4],
    [441, 419, 12],
    [468, 441, 5],
    [491, 410, 6],
    [515, 395, 17],
    [532, 417, 25],
    [563, 447, 34],
    [584, 481, 38],
    [623, 529, 28],
    [660, 520, 13],
    [696, 490, 5],
    [710, 483, 6],
    [747, 522, 5],
    [796, 547, -12],
    [839, 524, -9],
    [876, 513, -14],
    [912, 536, -6],
    [951, 533, -5],
    [973, 507, -4],
    [990, 495, 5],
    [1026, 529, 8],
    [1077, 539, 0],
    [1123, 562, -9],
    [1172, 537, -25],
    [1221, 479, -46],
    [1242, 453, -32],
    [1277, 419, -33],
    [1300, 391, -39],
    [1315, 381, -34],
    [1340, 338, -25],
    [1357, 309, -10],
    [1371, 325, -8],
    [1391, 360, 8],
    [1416, 378, 15],
    [1452, 424, 23],
    [1475, 392, 21],
    [1494, 356, 23],
    [1505, 349, 23],
    [1525, 375, 30],
    [1544, 416, 40],
    [1586, 462, 39],
    [1620, 499, 36],
    [1660, 490, 25],
    [1691, 465, 15],
    [1717, 444, 15],
    [1742, 434, 14],
    [1774, 406, 12],
    [1793, 373, 11],
    [1816, 352, 15],
    [1847, 393, 16],
    [1875, 407, 15],
    [1920, 450, 23],
  ];

  function outline(points) {
    const shape = new Path2D();
    shape.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) shape.lineTo(points[i], points[i + 1]);
    shape.closePath();
    return shape;
  }

  function prepareRange() {
    let seed = 42031;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const stations = crest.map(([x, y, drift]) => ({
      x,
      y,
      drift: drift * 1.85,
      kneeX: x + drift * (0.83 + random() * 0.19) + 17 * Math.sin(x * 0.018),
      kneeY: lerp(y, 708, 0.42 + 0.12 * random()),
    }));
    function project(station, v) {
      const { x, y, drift, kneeX, kneeY } = station;
      return v < 0.54
        ? [lerp(x, kneeX, v / 0.54), lerp(y, kneeY, v / 0.54)]
        : [lerp(kneeX, x + drift, (v - 0.54) / 0.46), lerp(kneeY, 708, (v - 0.54) / 0.46)];
    }
    const contour = [];
    const faces = [];
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1];
      const b = stations[i];
      const center = lerp(a.x, b.x, 0.48);
      const middle = lerp(a.y, b.y, 0.48) + (random() - 0.5) * Math.min(9, (b.x - a.x) * 0.45);
      const crestEdge = [a.x, a.y, center - 3, middle + 3, center + 2, middle, b.x, b.y];
      contour.push(...crestEdge.slice(0, -2));
      const face = outline([
        ...crestEdge,
        ...project(b, 0.54),
        ...project(b, 1),
        ...project(a, 1),
        ...project(a, 0.54),
      ]);

      function point(u, v) {
        const [x1, y1] = project(a, v);
        const [x2, y2] = project(b, v);
        return [lerp(x1, x2, u), lerp(y1, y2, u)];
      }
      const depth = (0.23 + random() * 0.39) * clamp((510 - Math.min(a.y, b.y)) / 135);
      const snowLip = [
        ...crestEdge,
        ...point(1, depth * (0.24 + 0.26 * random())),
        ...point(0.85, depth * 0.56),
        ...point(0.75, depth * (0.8 + 0.2 * random())),
        ...point(0.57, depth * 0.49),
        ...point(0.43, depth * 0.55),
        ...point(0.28, depth * (0.83 + 0.17 * random())),
        ...point(0.22, depth * 0.5),
        ...point(0, depth * (0.25 + 0.32 * random())),
      ];
      const cracks = [];
      if (depth > 0.13) {
        for (let j = 0; j < (b.x - a.x > 28 ? 2 : 1); j++) {
          const u = 0.19 + j * 0.42 + random() * 0.14;
          const start = depth * (0.07 + 0.19 * random());
          const end = start + 0.18 + random() * 0.25;
          cracks.push(
            outline([
              ...point(u, start),
              ...point(u + 0.06, lerp(start, end, 0.37)),
              ...point(u + 0.12, lerp(start, end, 0.64)),
              ...point(u + 0.12, end),
              ...point(u + 0.035, lerp(start, end, 0.66)),
              ...point(u + 0.01, lerp(start, end, 0.49)),
            ]),
          );
        }
      }
      const strata = outline([
        ...point(0.04, 0.55),
        ...point(0.55, 0.4),
        ...point(0.94, 0.33),
        ...point(0.64, 0.47),
        ...point(0.29, 0.57),
        ...point(0.12, 0.65),
      ]);
      const slope = Math.atan2(b.y - a.y, b.x - a.x);
      faces.push({
        face,
        center,
        depth,
        snow: outline(snowLip),
        cracks,
        strata,
        slope,
        variation: random() - 0.5,
      });
    }
    return {
      faces,
      silhouette: outline([...contour, 1920, 450, 1920, 708, 0, 708]),
      distant: outline([...skyline, 1920, 708, 0, 708]),
    };
  }

  const { faces, silhouette, distant } = prepareRange();

  function draw(c, s, p) {
    const { mix } = Art;
    const diffuse = s.cloud * 0.68 + (s.kind === 'fog' ? 0.16 : 0);
    const haze = mix(mix(p[3], p[1], 0.44), p[2], 0.13);
    const rock = mix(p[4], p[3], 0.67);
    const ice = mix(p[8], p[2], 0.14 * (1 - s.night));
    function fade(top, bottom, high, low) {
      const g = c.createLinearGradient(0, top, 0, bottom);
      g.addColorStop(0, high);
      g.addColorStop(1, low);
      return g;
    }
    function fill(shape, paint) {
      c.fillStyle = paint;
      c.fill(shape);
    }

    c.save();
    fill(distant, fade(345, 670, mix(haze, p[4], 0.17), haze));
    fill(silhouette, rock);
    c.clip(silhouette);
    for (const part of faces) {
      const direction = Math.tanh((s.sunX - part.center) / 255);
      const light = 0.49 + direction * Math.sin(part.slope) * 0.44 * (1 - diffuse) * (1 - s.night * 0.46);
      const stone = mix(rock, p[8], 0.055 + light * 0.35 + part.variation * 0.13);
      fill(part.face, stone);
      if (part.depth > 0.025) {
        const snow = mix(stone, ice, (0.28 + 0.59 * light + part.variation * 0.15) * (0.84 + 0.16 * s.ground));
        c.save();
        c.clip(part.face);
        fill(part.snow, snow);
        fill(part.strata, mix(stone, snow, 0.34));
        for (const crack of part.cracks) fill(crack, mix(stone, p[4], 0.09 + (1 - light) * 0.25));
        c.restore();
      }
    }
    fill(silhouette, fade(363, 689, haze + '00', haze));
    c.restore();
  }
  return { draw };
})();

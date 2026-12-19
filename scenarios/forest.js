'use strict';
window.Stag = (() => {
  const { sin, cos, PI } = Math;
  const shape = (d) => new Path2D(d);
  const body = shape(
    'M-33 -47 Q-30 -56 -16 -55 L12 -53 Q28 -60 33 -49 Q39 -37 22 -32 L1 -31 Q-14 -36 -22 -31 Q-36 -30 -33 -47Z',
  );
  const rump = shape('M-32 -48 Q-28 -55 -20 -52 Q-31 -47 -26 -33 Q-36 -37 -32 -48Z');
  const face = shape('M-9 -6 Q-4 -14 6 -8 L16 0 L25 5 L24 11 L15 12 L8 7 Q-8 10 -9 -6Z');
  const rack = shape(
    'M-2 -7 Q-15 -19 -21 -27 L-23 -39 M-18 -23 L-30 -29 L-35 -38 M-13 -18 L-11 -32 M-7 -12 L-4 -24 M-26 -27 L-26 -35 M-20 -26 L-15 -39',
  );
  function create(spec, s) {
    const { line, oval, polygon, span } = Resident;
    const traits = AnimalYear.traits('stag', s, spec);
    const { cold, rack: antlers } = traits;
    const bone = Art.mix('#c09a69', s.palette[7], 0.12 + s.night * 0.5);
    const velvet = Art.mix('#a37a54', s.palette[7], 0.14 + s.night * 0.45);
    const tint = (color) => Art.mix(color, s.palette[7], 0.1 + s.night * 0.53);
    const fur = tint(Art.mix('#bf6c38', '#796b5f', cold)),
      dark = tint(Art.mix('#653626', '#463c39', cold)),
      cream = tint('#ffe5ae'),
      shade = tint('#392536');
    const scale = Bay.clamp(spec.size ?? 1, 0.45, 1.35);
    let alert = 0,
      hoof = -1;
    return {
      draw(c, scene, pose, t, dt, w) {
        const { x, y, walking, distance, angle, action, age, wait, direction } = pose;
        const near = Interaction.near(x, y - 39, traits.radius);
        alert = traits.watch(t, dt, near, action === 'look');
        const sip =
          action === 'drink' && !scene.frozen
            ? span(age, 0, 1.6) * span(wait - age, 0, 1.6) * (1 - alert)
            : 0;
        const lower = sip * (0.97 + 0.03 * cos(age * 3)) + (action === 'sniff' ? 0.82 * pose.beat : 0);
        const phase = (distance * 2 * PI) / (58 * scale);
        const step = Math.floor(phase / PI);
        if (walking > 0.2 && step !== hoof && !pose.onDeck) {
          w?.track?.(x, y + (step % 2 ? 2 : -2), angle, 3.1 * scale);
          hoof = step;
        }
        const bob = 1.35 * walking * cos(2 * phase);
        c.save();
        c.translate(x, y);
        c.scale(direction * scale, scale);
        c.lineCap = 'round';
        c.lineJoin = 'round';
        oval(c, '#13152642', 0, 0, 36, 4);
        c.translate(0, -pose.jump);
        const fill = (color, path) => {
          c.fillStyle = color;
          c.fill(path);
        };
        function legs(far) {
          for (const hind of [false, true]) {
            const a = phase + (far ? PI : 0) + (hind ? 1.9 : 0);
            const hip = (hind ? -22 : 22) + (far ? 3 : -2);
            const stride = walking * sin(a) * 14,
              lift = walking * Math.max(0, cos(a)) * 9;
            const foot = hip + stride + (hind ? -3 : 2);
            const knee = hip + stride * 0.52 + (hind ? -5 : 1) + lift * 0.32;
            const color = far ? dark : fur;
            polygon(
              c,
              color,
              hip - 8,
              -44 + bob,
              hip + 7,
              -43 + bob,
              knee + 2,
              -19 - lift * 0.5,
              knee - 2,
              -19 - lift * 0.5,
            );
            line(
              c,
              far ? shade : dark,
              3.2,
              knee,
              -20 - lift * 0.5,
              foot - 1,
              -5 - lift,
              foot + 1,
              -2 - lift,
            );
            line(c, shade, 3.5, foot, -2 - lift, foot + 3, -1.7 - lift);
          }
        }
        legs(true);
        c.save();
        c.translate(0, bob);
        fill(fur, body);
        fill(cream, rump);
        line(c, dark, 4, -30, -50, -37, -44 + sin(t * 3));
        oval(c, dark, 11, -37, 14, 5, -0.14);
        c.restore();
        legs(false);
        const call = traits.rut && action === 'look' ? pose.beat : 0;
        const hx = 37 + 18 * lower - 3 * call,
          hy = -74 + 43 * lower + bob - 3 * alert - 6 * call + sin(t * 2) * 0.8;
        polygon(
          c,
          dark,
          10,
          -49 + bob,
          23,
          -57 + bob,
          hx - 7,
          hy - 5,
          hx + 5,
          hy + 6,
          30,
          -35 + bob,
          22,
          -29 + bob,
        );
        polygon(c, fur, 12, -48 + bob, hx - 7, hy - 4, hx - 2, hy + 5, 24, -35 + bob);
        if (traits.rut || cold > 0.35) {
          polygon(
            c,
            dark,
            27,
            -37 + bob,
            hx + 4,
            hy + 4,
            33,
            -42 + bob,
            35,
            -34 + bob,
            30,
            -37 + bob,
            28,
            -30 + bob,
          );
        }
        line(c, cream, 2.2, hx + 2, hy + 5, 30, -39 + bob);
        c.save();
        c.translate(hx, hy);
        c.rotate(0.53 * lower - 0.12 * alert - 0.36 * call + 0.025 * sin(t * 2.3));
        if (antlers.size > 0.02)
          for (const side of [-1, 1]) {
            c.save();
            c.translate(side * 3, -7);
            c.scale((side < 0 ? 1 : 0.54) * antlers.size, (side < 0 ? 1 : 1.09) * antlers.size);
            c.translate(0, 7);
            c.strokeStyle = side < 0 ? dark : antlers.velvet ? velvet : bone;
            c.lineWidth = (side < 0 ? 2.4 : 1.65) + (antlers.velvet ? 1.8 : 0);
            c.stroke(rack);
            if (!antlers.velvet) {
              c.globalAlpha *= side < 0 ? 0.43 : 0.84;
              line(c,cream,1.2,-23,-39,-22,-34);
              line(c,cream,1.1,-15,-39,-16.5,-35);
              line(c,cream,1.1,-11,-32,-11.6,-28);
              line(c,cream,1.1,-35,-38,-33,-34);
            }
            c.restore();
          }
        oval(c, dark, -11, -9, 9, 3.5, 0.45 + 0.14 * sin(t * 3));
        oval(c, cream, -11, -9, 5, 1.6, 0.45);
        fill(fur, face);
        if (call > 0.1) oval(c, shade, 17, 9, 6, call * 2.5, 0.28);
        line(c, cream, 3, 9, 6, 17, 10, 22, 10);
        oval(c, shade, 23, 6, 3.6, 3);
        oval(c, shade, 5, -2, 2.1, 1.8);
        oval(c, '#fff4de', 5.7, -2.6, 0.7, 0.7);
        c.restore();
        if (sip > 0.94) {
          for (const off of [0, 0.5]) {
            const u = (age * 0.85 + off) % 1;
            c.globalAlpha = (1 - u) * 0.7;
            c.strokeStyle = scene.palette[8];
            c.lineWidth = 1;
            c.beginPath();
            c.ellipse(72, -12, 4 + 22 * u, 1 + 4 * u, 0, 0, 2 * PI);
            c.stroke();
          }
        }
        c.restore();
      },
    };
  }
  return { create };
})();

(() => {
  const quiet = (s) => s.wildlife && s.kind !== 'storm' && s.wind < 10;
  const path = (actor, speed, points, size = 1) => ({
    actor,
    speed,
    size,
    loop: true,
    points: points.map(([x, y, action = 'walk', wait = 0]) => ({ x, y, action, wait })),
  });
  const scene = (id, title, sample, condition, when, tracks) =>
    Director.register(
      {
        id: 'wild_' + id,
        title,
        sample,
        condition,
        when: (s) => quiet(s) && when(s),
        delay: [8, 30],
        cooldown: [210, 390],
      },
      tracks,
    );
  scene(
    'stag_drink',
    'Олень на водопое',
    [7, 7, 'clear'],
    'Открытая вода, утром или под вечер, без сильного ветра и осадков.',
    (s) =>
      !s.frozen &&
      ['clear', 'clouds', 'fog'].includes(s.kind) &&
      [5, 6, 7, 8, 9, 17, 18, 19, 20, 21].includes(s.date.getHours()),
    [
      path('stag', 61, [
        [0, 983],
        [272, 976, 'look', 2],
        [443, 966],
        [537, 959, 'drink', 9],
        [538, 959, 'look', 2.5],
      ]),
    ],
  );
  scene(
    'stag_pines',
    'Рогач у зимнего леса',
    [1, 15, 'snow'],
    'Заснеженный берег, тихая погода.',
    (s) => s.ground > 0.25,
    [
      path('stag', 68, [
        [1920, 1009],
        [1390, 1020],
        [1060, 1023, 'look', 5],
        [945, 1011, 'sniff', 3],
      ]),
    ],
  );
  scene(
    'bear_berries',
    'Медведь у ягодника',
    [8, 17, 'clouds'],
    'С мая по октябрь, светло и без снега.',
    (s) => s.month >= 5 && s.month <= 10 && s.ground < 0.2 && s.night < 0.65,
    [
      path('bear', 48, [
        [1920, 1000],
        [1405, 1011, 'sniff', 3],
        [1050, 1030, 'look', 2],
        [868, 1038, 'sniff', 5],
      ]),
    ],
  );
  scene(
    'boar_family',
    'Кабан и полосатые поросята',
    [7, 20, 'clear'],
    'Семейство у кромки леса, с апреля по октябрь, после 16 часов.',
    (s) => s.month >= 4 && s.month <= 10 && s.date.getHours() >= 16,
    [0, 1, 2].map((i) => ({
      ...path(
        'boar',
        75,
        [
          [0, 1016 + i * 10],
          [565 - i * 26, 1015 + i * 12, 'sniff', 3],
          [1040 - i * 45, 1010 + i * 10, 'look', 3],
        ],
        i ? 0.56 : 1,
      ),
      delaySec: i * 0.85,
    })),
  );
})();

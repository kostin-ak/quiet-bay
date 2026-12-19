'use strict';
window.BayPainter = (() => {
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => {
    const f = clamp(x);
    return f * f * (3 - 2 * f);
  };
  function capture(c) {
    // Only the wallpaper's two landscape layers, before the painter enters the picture.
    const tile = document.createElement('canvas');
    tile.width = 80;
    tile.height = 45;
    const ink = tile.getContext('2d');
    ink.imageSmoothingQuality = 'high';
    const panorama = document.getElementById('land');
    ink.drawImage(panorama.overview || panorama, 0, 0, 80, 45);
    if (!c.bayView) ink.drawImage(c.canvas, 0, 0, 80, 45);
    ink.fillStyle = '#ffd49019';
    ink.fillRect(0, 0, 80, 45);
    return tile;
  }
  function paint(c, pose, stage) {
    const picture = (stage.study ??= capture(c));
    const { oval, line, polygon } = Resident;
    const u = clamp(pose.age / pose.wait),
      reveal = clamp((u - 0.1) / 0.74);
    const open = ease(u / 0.08) * ease((1 - u) / 0.07);
    const strokes = 12 * reveal,
      row = Math.min(11, Math.floor(strokes)),
      f = strokes - row;
    const progress = row % 2 ? 1 - f : f;
    const active = u > 0.1 && u < 0.84;
    const dir = pose.direction;
    c.save();
    c.translate(pose.x, pose.y);
    c.scale(dir * pose.scale, pose.scale);
    oval(c, '#1522354a', 45, 0, 32 * open, 3);
    c.save();
    c.translate(44, 0);
    c.scale(0.36 + 0.64 * open, 0.03 + 0.97 * open);
    for (const x of [-19, 18, 5]) {
      line(c, '#422e2a', 3, 0, -53, x, 0);
      line(c, '#c18a53', 1.4, 0, -53, x, -1);
    }
    line(c, '#764734', 3, -26, -16, 26, -16);
    c.fillStyle = '#583d31';
    c.fillRect(-26, -46, 52, 30);
    c.fillStyle = '#fff1cf';
    c.fillRect(-25, -45, 50, 28);
    c.save();
    c.beginPath();
    for (let i = 0; i <= row; i++) {
      const amount = i === row ? f : 1;
      const w = 48 * amount;
      c.rect(i % 2 ? 24 - w : -24, -44 + i * 2.25, w, 2.65);
    }
    c.clip();
    if (dir < 0) c.scale(-1, 1);
    c.drawImage(picture, -24, -44, 48, 27);
    c.restore();
    line(c, '#e1bc85', 1.4, -26, -16, 26, -16);
    c.fillStyle = '#835338';
    c.fillRect(-3, -48, 6, 4);
    oval(c, '#edc364', 0, -46, 1, 1);
    c.restore();
    oval(c, '#d1a16e', 14, -18, 9, 3, -0.15);
    for (const [i, color] of ['#c55138', '#f0c44e', '#6e9282', '#427798'].entries())
      oval(c, color, 9 + i * 3.2, -18.8, 1.4, 1);
    c.restore();
    const contact = active ? Math.sin(Math.PI * f) ** 0.35 : 0;
    const reach = active ? progress : 0;
    pose.bend = 0.09 + reach * 0.26;
    pose.hand = [12 + reach * 11, -22 - contact * (14 - row * 0.92)];
    pose.prop = (ctx, p, x, y) => {
      const tipX = active ? 20 + reach * 48 : 15;
      const tipY = active ? -43 + row * 2.25 + 0.65 * Math.sin(f * 12) : -18;
      line(ctx, '#593c2c', 1.4, x - 3, y + 1, tipX, tipY);
      line(ctx, '#f1cf93', 0.7, x, y, tipX, tipY);
      oval(ctx, '#81492b', tipX, tipY, 1.4, 0.8);
    };
  }
  Director.register(
    {
      id: 'visit_plein_air',
      title: 'Художник пишет бухту',
      sample: [9, 17, 'clear'],
      condition: 'С 8 до 20 часов, ясно или облачно, ветер до 6 м/с. Редкий визит.',
      chance: 14,
      delay: [145, 340],
      cooldown: [1500, 3000],
      when: (s) =>
        s.date.getHours() >= 8 &&
        s.date.getHours() < 20 &&
        s.night < 0.4 &&
        s.wind <= 6 &&
        ['clear', 'clouds'].includes(s.kind),
    },
    [
      {
        actor: 'artist',
        speed: 62,
        loop: true,
        points: [
          { x: 1920, y: 992 },
          { x: 1630, y: 968 },
          { x: 1182, y: 977, action: 'look', wait: 2.7, facing: -1 },
          { x: 1134, y: 983, action: 'paintBay', wait: 37, facing: -1 },
          { x: 1150, y: 984, action: 'wave', wait: 2, facing: 1 },
        ],
      },
    ],
  );
  return { paint };
})();

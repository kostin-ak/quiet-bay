const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  path = require('node:path');
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  try {
    const p = await b.newPage({ timezoneId: 'Asia/Omsk', viewport: { width: 880, height: 320 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(
      require('node:url').pathToFileURL(path.resolve(__dirname, '../index.html')).href +
        '?editor=1&season=1&hour=13&forecast=snow',
    );
    const result = await p.evaluate(() => {
      wallpaperPropertyListener.setPaused(true);
      const canvas = document.createElement('canvas');
      canvas.width = 880;
      canvas.height = 320;
      canvas.style = 'position:fixed;inset:0;z-index:9999';
      document.body.append(canvas);
      const c = canvas.getContext('2d', { willReadFrequently: true }),
        s = { ...previewState, night: 0, pack: 0, kind: 'clear', holiday: 'none' };
      c.fillStyle = '#283e55';
      c.fillRect(0, 0, 880, 320);
      c.textAlign = 'center';
      c.font = 'bold 18px Arial';
      const w = { track() {} },
        pixels = [],
        depths = [];
      for (let i = 0; i < 2; i++) {
        Props.restore({ snowman: { x: 1000, y: 900 } });
        const actor = RouteActors.create(
          {
            actor: 'mira',
            speed: 80,
            points: [
              { x: 900, y: 898 + i * 4 },
              { x: 1100, y: 898 + i * 4 },
            ],
            onPose: (p) => depths.push(p.y),
          },
          s,
          w,
        );
        c.save();
        c.translate(220 + i * 440, 253);
        c.scale(2.4, 2.4);
        c.translate(-1000, -900);
        Props.paint(c, s);
        const read = () => [...c.getImageData(215 + i * 440, 210, 10, 10).data].join(',');
        const before = read();
        actor.draw(c, s, actor.duration / 2, 0.04, w);
        pixels.push(read() === before);
        c.restore();
        c.fillStyle = '#eef6ff';
        c.fillText(i ? 'Перед снеговиком' : 'За снеговиком', 220 + i * 440, 30);
      }
      let closest = 99;
      for (const angle of [0, Math.PI / 2, Math.PI, -0.64]) {
        for (let i = -150; i <= 150; i++) {
          const p = { x: 1000 + Math.cos(angle) * i, y: 900 + Math.sin(angle) * i, angle };
          Props.pass(p);
          closest = Math.min(closest, Math.hypot((p.x - 1000) / 30, (p.y - 900) / 13));
        }
      }
      Props.restore({});
      const cast = Director.defaults('trip_candy').map((t) => t.actor);
      const profiles = Object.keys(People.faces).filter((k) => BayRigs.models.has(k));
      const data = Director.defaults('family_shovel')[0].points.filter((p) => p.action === 'shovel').length;
      return { pixels, depths, closest, cast, profiles, data };
    });
    console.log(result);
    assert.deepEqual(result.pixels, [true, false]);
    assert.ok(result.closest >= 1);
    assert.equal(result.profiles.length, 10);
    assert.deepEqual(result.cast, ['resident', 'witchkid', 'batkid']);
    assert.equal(result.data, 4);
    assert.deepEqual(errors, []);
    if (process.env.BAY_SHOTS) await p.screenshot({ path: path.join(process.env.BAY_SHOTS, 'depth.png') });
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

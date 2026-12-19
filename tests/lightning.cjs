const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  path = require('node:path'),
  { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const page = await browser.newPage({ timezoneId: 'Asia/Omsk', viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(
      pathToFileURL(path.resolve(__dirname, '../index.html')).href + '?season=7&forecast=storm&hour=23',
    );
    await page.evaluate(() => {
      BayEditor.set(
        { season: 7, hour: 23, forecast: 'storm', flashPower: 100, flashStyle: 'bolt', flashBranches: 96 },
        null,
      );
      wallpaperPropertyListener.setPaused(true);
      const c = document.getElementById('motion').getContext('2d');
      window.testFlash = (dt) => {
        c.clearRect(0, 0, 1920, 1080);
        World.paint(c, previewState, 0.05);
        Lightning.draw(c, previewState, 1, dt);
        Lightning.light(c, previewState);
      };
      testFlash(0.04);
    });
    const shot = async (id) => {
      if (process.env.BAY_SHOTS)
        await page.screenshot({ path: path.join(process.env.BAY_SHOTS, id + '.jpg'), quality: 95 });
    };
    await shot('before-flash');
    const initialId = await page.evaluate(() => Lightning.strikeId);
    const samples = await page.evaluate(() => {
      Lightning.test();
      testFlash(0.04);
      testFlash(0.06);
      const c = document.createElement('canvas');
      c.width = 1920;
      c.height = 1080;
      const ctx = c.getContext('2d');
      Lightning.light(ctx, previewState);
      return [
        [1450, 668],
        [1400, 756],
        [804, 795],
        [1132, 929],
        [1860, 1050],
        [20, 35],
        [774, 921],
      ].map(([x, y]) => ctx.getImageData(x, y, 1, 1).data[3]);
    });
    console.log('roof, facade, lake, shore, far bank, upper sky, pier', samples);
    assert.ok(samples.every((n) => n > 0));
    assert.ok(samples[0] > 40 && samples[4] < samples[0]);
    assert.equal(await page.evaluate(() => Lightning.strikeId), initialId);
    await shot('flash');
    assert.ok(
      await page.evaluate(() => {
        testFlash(1.5);
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.translate(-1430, -655);
        Lightning.light(ctx, previewState);
        return ctx.getImageData(4, 4, 1, 1).data[3] === 0;
      }),
    );
    assert.deepEqual(
      await page.evaluate(() => {
        testFlash(32);
        const first = Lightning.strikeId;
        testFlash(0.06);
        const same = Lightning.strikeId;
        testFlash(32);
        return [first, same, Lightning.strikeId];
      }),
      [initialId + 1, initialId + 1, initialId + 2],
    );
    const blackout = await page.evaluate(() => {
      const s = previewState,
        c = document.getElementById('motion').getContext('2d');
      World.preview(null);
      Display.previewSettings({ rules: { weather_brownout: { chance: 100 } } });
      World.configure();
      World.update(s, 0.05);
      const started = World.active.includes('weather_brownout');
      let darkest = 0;
      for (let i = 0; i < 85; i++) {
        World.paint(c, s, 0.05);
        World.update(s, 0.05);
        darkest = Math.max(darkest, s.houseDim);
      }
      return [!!s.unlitHouse, started, darkest, s.houseDim, World.active.includes('weather_brownout')];
    });
    assert.deepEqual(blackout, [true, true, 0.97, 0, false]);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

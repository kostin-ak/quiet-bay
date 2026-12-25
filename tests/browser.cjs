// Run with playwright-core and Microsoft Edge installed.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ timezoneId: 'Asia/Omsk', viewport: { width: 2560, height: 1440 } });
    const errors = [];
    await page.route('**/settings.local.js*', r => r.fulfill({
      contentType: 'application/javascript', body: 'window.BaySettings({});'
    }));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.wallpaperRegisterAudioListener = (fn) => (window.feed = fn);
      window.wallpaperRegisterMediaPropertiesListener = (fn) => (window.song = fn);
      const clear = CanvasRenderingContext2D.prototype.clearRect;
      window.framesDrawn = 0;
      CanvasRenderingContext2D.prototype.clearRect = function (...a) {
        if (this.canvas.id === 'motion') window.framesDrawn++;
        return clear.apply(this, a);
      };
    });
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    await page.goto(url + '?forecast=clear&season=12&hour=16');
    const apply = (values) =>
      page.evaluate(
        (v) =>
          wallpaperPropertyListener.applyUserProperties(
            Object.fromEntries(Object.entries(v).map(([k, value]) => [k, { value }])),
          ),
        values,
      );
    const time = page.locator('#time');
    const start = await time.innerText();
    assert.match(start, /^\d\d:\d\d:\d\d$/);
    await page.waitForTimeout(1150);
    assert.notEqual(await time.innerText(), start);
    await apply({ edit: true, track: true, sun: true, moon: true, year: true });
    await page.locator('#side').click();
    const r = await time.boundingBox();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await page.mouse.down();
    await page.mouse.move(1780, 600, { steps: 6 });
    await page.mouse.up();
    await page.locator('#done').click();
    await apply({ layoutprofile: '2' });
    assert.ok(Math.abs((await time.evaluate((el) => parseFloat(el.style.left))) - 50) < 0.2);
    await apply({ layoutprofile: 'auto' });
    await page.reload();
    const moved = await time.boundingBox();
    assert.ok(Math.abs(moved.x + moved.width / 2 - 1780) < 7);
    await apply({ edit: true });
    await page.locator('#reset').click();
    await page.locator('#done').click();
    await apply({ edit: false, track: true, seconds: false, caption: '<img src=x>', note: true });
    assert.equal(await page.locator('#note').innerText(), '<img src=x>');
    assert.equal((await time.innerText()).length, 5);
    await page.evaluate(() => {
      song({ artist: 'A', title: 'B' });
      feed(new Array(128).fill(0.12));
    });
    await page.waitForTimeout(140);
    assert.ok(await page.locator('#spectrum').isVisible());
    assert.equal(await page.locator('#track').innerText(), 'A • B');
    assert.ok(
      await page
        .locator('#spectrum i')
        .first()
        .evaluate((el) => parseFloat(el.style.transform.slice(7)) > 0.2),
    );
    await page.waitForTimeout(1800);
    assert.ok(await page.locator('#spectrum').isHidden());
    for (const width of [2560, 1920]) {
      await page.setViewportSize({ width, height: (width * 9) / 16 });
      for (const forecast of ['fog', 'clouds', 'rain', 'clear', 'snow', 'storm']) {
        await apply({ forecast, seconds: true, festival: forecast === 'fog' ? 'easter' : 'winter' });
        await page.waitForTimeout(180);
        assert.equal(await page.evaluate(() => previewState.kind), forecast);
        if (['clear', 'snow', 'storm'].includes(forecast)) {
          const count = await page.evaluate(() => framesDrawn);
          await page.waitForTimeout(1100);
          const rate = ((await page.evaluate(() => framesDrawn)) - count) / 1.1;
          console.log(width, forecast, rate.toFixed(1), 'fps');
          assert.ok(rate > 0 && rate < 28);
        }
      }
    }
    await apply({ forecast: 'clear', season: 7, hour: 13, breeze: 0, interactive: true });
    await page.mouse.move(60, 583);
    await page.waitForTimeout(65);
    await page.mouse.move(160, 608);
    await page.waitForTimeout(85);
    assert.ok(await page.evaluate(() => Interaction.influence(160, 608, 120) > 0));
    await page.mouse.move(720, 842);
    await page.waitForTimeout(85);
    assert.ok(await page.evaluate(() => Interaction.near(720, 842, 90)));
    await apply({ interactive: false });
    await page.waitForTimeout(120);
    assert.ok(!(await page.evaluate(() => Interaction.near(720, 842, 90))));
    await apply({ forecast: 'snow', season: 1, interactive: true });
    await page.waitForTimeout(150);
    await page.evaluate(() => {
      Interaction.begin({ ...previewState, pack: 1 }, 1);
    });
    const drift = await page.evaluate(() => {
      const scene = { ...previewState, pack: 1 };
      Interaction.begin(scene, 0.1);
      const a = Interaction.surface(840);
      Interaction.deposit(840, 3);
      Interaction.begin(scene, 0.05);
      const b = Interaction.surface(840);
      window.dispatchEvent(new PointerEvent('pointermove', { clientX: 840, clientY: b }));
      Interaction.begin(scene, 0.02);
      return [a, b, Interaction.surface(840)];
    });
    assert.ok(drift[1] < drift[0] && drift[2] > drift[1]);
    await page.evaluate(() => wallpaperPropertyListener.setPaused(true));
    const before = await page.evaluate(() => framesDrawn);
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => framesDrawn), before);
    await page.evaluate(() => wallpaperPropertyListener.setPaused(false));
    await page.goto(pathToFileURL(path.resolve(__dirname, '../studio/studio.html')).href);
    await page.getByText('Салют', { exact: true }).click();
    await page.waitForTimeout(400);
    assert.equal(await page.frames()[1].evaluate(() => previewState.fireworks), true);
    assert.deepEqual(errors, []);
    console.log('OK');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

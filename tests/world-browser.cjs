const { chromium } = require('playwright-core');
const path = require('node:path'),
  os = require('node:os'),
  fs = require('node:fs'),
  assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bay-sandbox-'));
const errors = [];
let context;
async function start() {
  context = await chromium.launchPersistentContext(profile, {
    timezoneId: 'Asia/Omsk',
    channel: 'msedge',
    headless: true,
    viewport: { width: 1536, height: 864 },
  });
  const page = context.pages()[0];
  await page.route('**/settings.local.js*', r => r.fulfill({
      contentType: 'application/javascript', body: 'window.BaySettings({});'
    }));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.text().includes('Scenario disabled')) errors.push(m.text());
  });
  await page.route('https://api.open-meteo.com/**', (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: {
        current: {
          time: Math.floor(Date.now() / 1000),
          temperature_2m: -9,
          wind_speed_10m: 2,
          wind_direction_10m: 233,
          wind_gusts_10m: 3,
          cloud_cover: 23,
          snow_depth: 0.2,
          weather_code: 1,
        },
      },
    }),
  );
  await page.goto(url);
  await page.waitForFunction(() => typeof World !== 'undefined' && World.ids.length >= 14);
  await page.waitForTimeout(280);
  return page;
}
(async () => {
  try {
    let page = await start();
    await page.evaluate(() => {
      World.register({
        id: 'memory-next',
        after: 'memory-test',
        delay: [0, 0],
        when: () => false,
        start() {
          throw Error('Weather gate ignored');
        },
      });
      World.register({
        id: 'memory-test',
        delay: [0, 0],
        start(s, w) {
          w.track(610, 1010, 0.01, 3);
          s.palette = Array(10).fill('#8197af');
          const c = document.createElement('canvas').getContext('2d');
          const visit = Director.create({ id: 'samovar', story: true }, {}, s, w);
          for (let i = 0; i < 400; i++) visit.draw(c, s, i * 0.1, 0.1, w);
          visit.finish();
          return {
            draw() {
              return false;
            },
          };
        },
      });
      const s = Bay.resolve(new Date(), Bay.defaults, { kind: 'clear', depth: 19, temp: -9 }, 0);
      World.update(s, 1);
      World.paint(document.createElement('canvas').getContext('2d'), s, 0.1);
      const skater = { blades: [] };
      Journal.blade(skater, 0, 610, 830);
      Journal.blade(skater, 0, 617, 832);
      Journal.grass(1520, 930);
      Props.change('snowman', 'place', 1230, 922);
      Props.change('sled', 'place', 1110, 958);
      Journal.flush();
    });
    assert.ok(await page.evaluate(() => Journal.count > 0));
    // Confirm the write in Chromium before shutting down the persistent profile.
    const savedKey = await page.evaluate(() =>
      Object.keys(localStorage).find(
        (k) => k.startsWith('quiet-bay-world-v1:') && JSON.parse(localStorage[k]).marks.length > 0,
      ),
    );
    assert.ok(savedKey, 'track did not reach local storage');
    assert.equal(
      await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).pending['memory-next'], savedKey),
      'memory-test',
    );
    await page.goto('about:blank');
    await context.close();
    page = await start();
    assert.ok(
      await page.evaluate((k) => JSON.parse(localStorage.getItem(k))?.marks?.length > 0, savedKey),
      'empty browser profile',
    );
    assert.deepEqual(
      await page.evaluate((k) => {
        const boots = JSON.parse(localStorage.getItem(k)).marks.filter((m) => m[5] === 1);
        return [boots.some((m) => m[0] < 1350), boots.some((m) => m[0] > 1650)];
      }, savedKey),
      [true, true],
      'Missing prints from house or forest after restart',
    );
    await page.waitForFunction(() => Journal.count > 0, null, { timeout: 3000 });
    assert.ok(await page.evaluate(() => Journal.count > 0), 'restart lost marks');
    assert.ok(await page.evaluate(() => Props.snapshot().snowman?.updatedAt > 0), 'restart lost snowman');
    assert.deepEqual(await page.evaluate(() => [Trails.green, Trails.blades]), [1, 1]);
    assert.deepEqual(
      await page.evaluate(() => Props.snapshot().sled),
      { x: 1110, y: 958, on: true },
      'restart lost sled',
    );
    await page.goto(url + '?scene=tea&season=3&hour=12');
    await page.waitForFunction(() => World.active.includes('tea'));
    await page.goto(url);
    await page.waitForFunction(() => Props.has('sled'));
    assert.deepEqual(
      await page.evaluate(() => Props.snapshot().sled),
      { x: 1110, y: 958, on: true },
      'demo erased sled',
    );
    await page.evaluate(() => wallpaperPropertyListener.applyUserProperties({ forecast: { value: 'snow' } }));
    await page.waitForTimeout(110);
    await page.evaluate(() => wallpaperPropertyListener.applyUserProperties({ forecast: { value: 'auto' } }));
    await page.waitForFunction(() => Journal.count > 0, null, { timeout: 3500 });
    assert.ok(await page.evaluate(() => Journal.count > 0), 'demo erased marks');
    assert.deepEqual(
      await page.evaluate(() => {
        const c = document.createElement('canvas').getContext('2d');
        const s = Bay.resolve(new Date(), Bay.defaults, { kind: 'snow', depth: 18, temp: -7 }, 0);
        s.palette = Array(10).fill('#aaa');
        function advance(stale, t) {
          s.stale = stale;
          Journal.tick(s, 65, t);
          Journal.paint(c, s, t);
          return Journal.count;
        }
        const results = [advance(true, 100) > 0, advance(false, 200)];
        Journal.track(620, 1010, 0, 3);
        return results;
      }),
      [true, 0],
    );
    await page.evaluate(() =>
      window.BaySettings({
        '*': {
          clearTracks: Date.now(),
          clearProps: Date.now(),
          view: 'mirror',
          rules: { fox: { when: [{ key: 'wind', op: 'gt', value: 6 }] } },
        },
      }),
    );
    await page.waitForTimeout(200);
    assert.deepEqual(
      await page.evaluate(() => [
        Journal.count,
        Props.has('sled'),
        Display.mirrored,
        World.allowed('fox', { wind: 3 }),
        World.allowed('fox', { wind: 9 }),
      ]),
      [0, false, true, false, true],
    );
    const cases = {
      seeds: [12, 13, 'clear', 12],
      tea: [3, 9, 'clear', 8],
      lantern: [12, 19, 'clear', 16],
      lookout: [7, 14, 'clear', 25],
      shovel: [12, 14, 'snow', 12],
      firewood: [12, 18, 'clouds', 14],
      chase: [12, 15, 'clear', 5.5],
      train: [12, 15, 'clear', 10],
      ducks: [7, 12, 'clear', 12],
      fish: [7, 12, 'clear', 1],
      fox: [12, 15, 'clear', 6],
      hare: [12, 15, 'clear', 6],
      kite: [6, 12, 'clear', 16],
      balloon: [7, 12, 'clear', 25],
    };
    for (const [id, [season, hour, kind, t]] of Object.entries(cases)) {
      await page.goto(
        url +
          '?season=' +
          season +
          '&hour=' +
          hour +
          '&forecast=' +
          kind +
          '&scene=' +
          id +
          (id === 'kite' ? '&festival=kites' : ''),
      );
      await page.waitForFunction((id) => World.active.includes(id), id, { timeout: 3500 });
      const outcome = await page.evaluate(
        ([id, t]) => {
          wallpaperPropertyListener.setPaused(true);
          const c = document.getElementById('motion').getContext('2d'),
            s = previewState;
          if (['fox', 'hare', 'chase'].includes(id)) {
            const fill = c.fill;
            window.crossing = { left: false, right: false, transparent: false };
            c.fill = function (p, ...args) {
              if (p instanceof Path2D && window.animalFrame) {
                const x = this.getTransform().e / this.canvas.width;
                if (x < 0.17) crossing.left = true;
                if (x > 0.83) crossing.right = true;
                if (this.globalAlpha < 0.999) crossing.transparent = true;
              }
              return fill.call(this, p, ...args);
            };
          }
          function step() {
            World.update(s, 0.08);
            c.clearRect(0, 0, 1920, 1080);
            c.save();
            Life.draw(c, s, 12, 0.08);
            c.restore();
            window.animalFrame = true;
            World.paint(c, s, 0.08);
            window.animalFrame = false;
          }
          for (let i = 0; i < t / 0.08; i++) step();
          window.stepWorld = step;
          return [World.active.includes(id), Journal.count];
        },
        [id, t],
      );
      console.log(id, ...outcome);
      assert.ok(outcome[0], id);
      if (process.env.BAY_SHOTS)
        await page.screenshot({ path: path.join(process.env.BAY_SHOTS, id + '.jpg'), quality: 94 });
      if (['fox', 'hare', 'chase'].includes(id)) {
        assert.deepEqual(
          await page.evaluate(() => {
            for (let i = 0; i < 400 && World.active.length; i++) stepWorld();
            return {
              ...crossing,
              finished: !World.active.length,
              front: document.getElementById('motion').nextElementSibling?.tagName,
            };
          }),
          { left: true, right: true, transparent: false, finished: true, front: 'CANVAS' },
        );
      }
      if (['tea', 'lookout', 'lantern', 'seeds'].includes(id)) {
        const done = await page.evaluate(() => {
          for (let i = 0; i < 750 && World.active.length; i++) stepWorld();
          return World.active.length === 0;
        });
        assert.ok(done, id + ' did not return home');
      }
      if (id === 'shovel' || id === 'firewood') {
        const [snow, heat] = await page.evaluate(() => {
          for (let i = 0; i < 350 && World.active.length; i++) stepWorld();
          return [previewState.pathSnow, World.heat];
        });
        if (id === 'shovel') assert.ok(snow < 0.5, 'path remains buried ' + snow);
        else assert.ok(heat > 0.8);
      }
    }
    assert.deepEqual(errors, []);
    console.log('World OK');
  } finally {
    await context?.close();
    fs.rmSync(profile, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

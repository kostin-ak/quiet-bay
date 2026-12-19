const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict');
const url = require('node:url').pathToFileURL(require('node:path').resolve(__dirname, '../index.html')).href;
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  try {
    const context = await b.newContext({ timezoneId: 'Asia/Omsk', viewport: { width: 800, height: 450 } });
    const errors = [];
    await context.route('https://api.open-meteo.com/**', (r) => r.abort());
    await context.route('**/settings.local.js*', (r) =>
      r.fulfill({ body: '', contentType: 'application/javascript' }),
    );
    const pages = [];
    for (let i = 0; i < 3; i++) {
      const p = await context.newPage();
      pages.push(p);
      p.on('pageerror', (e) => errors.push(e.message));
      await p.addInitScript((x) => {
        Object.defineProperty(screen, 'availLeft', { value: x });
        Object.defineProperty(screen, 'availTop', { value: 0 });
        Date.now = () => window.ms || 100000;
      }, i * 800);
      await p.goto(url);
      await p.evaluate((i) => {
        wallpaperPropertyListener.setPaused(true);
        window.BaySettings({
          '*': { visitChoice: 'feast_19', neighbourSuit: i, screenLayout: { '800,0': { x: -800, y: 0 } } },
        });
        window.scene = Bay.resolve(
          new Date(),
          { ...Bay.defaults, forecast: 'clear', festival: 'christmas', season: 12, hour: 19 },
          null,
          0,
        );
        scene.palette = Array(10).fill('#647890');
        window.c = document.getElementById('motion').getContext('2d');
        window.visited = new Set();
        window.tracks = 0;
        window.w = {
          track() {
            window.tracks++;
          },
        };
      }, i);
    }
    const step = (p, t) =>
      p.evaluate((t) => {
        window.ms = 100000 + t * 500;
        Crossing.update(scene, w, false);
        c.clearRect(0, 0, 1920, 1080);
        Crossing.draw(c, scene, 0.5);
        if (Crossing.state.phase) visited.add(Crossing.state.phase);
      }, t);
    for (let t = 0; t < 240; t++) {
      if (t % 2 === 0) await new Promise((r) => setTimeout(r, 7));
      await Promise.all(pages.map((p) => step(p, t)));
    }
    const states = await Promise.all(
      pages.map((p) => p.evaluate(() => [Crossing.state, [...visited], window.tracks])),
    );
    console.log(states);
    assert.deepEqual(errors, []);
    assert.equal(states.filter(([, list]) => list.includes('together')).length, 1);
    assert.equal(
      states.filter(([, list]) => ['depart', 'away', 'home'].every((k) => list.includes(k))).length,
      2,
    );
    assert.ok(states.every(([s, , tracks]) => s.peers === 2 && !s.phase && tracks > 0));
    // A paused display stops responding. The remaining pair should still visit each other.
    await Promise.all(
      pages.map((p) =>
        p.evaluate(() => {
          visited.clear();
          window.ms = 800000;
          window.BaySettings({ '*': { visitChoice: 'trip_nature_lake_2' } });
          window.scene = Bay.resolve(
            new Date(),
            { ...Bay.defaults, forecast: 'clear', season: 7, hour: 14 },
            null,
            0,
          );
          scene.palette = Array(10).fill('#647890');
        }),
      ),
    );
    for (let t = 1400; t < 1660; t++) {
      if (t % 2 === 0) await new Promise((r) => setTimeout(r, 7));
      await Promise.all(pages.slice(0, 2).map((p) => step(p, t)));
    }
    const pair = await Promise.all(pages.map((p) => p.evaluate(() => [Crossing.state, [...visited]])));
    console.log(pair);
    assert.deepEqual(errors, []);
    assert.deepEqual(pair[2][1], []);
    assert.ok(pair.slice(0, 2).every(([s]) => s.peers === 1 && !s.phase));
    assert.ok(pair.some(([, v]) => v.includes('together')) && pair.some(([, v]) => v.includes('home')));
    await Promise.all(
      pages.slice(0, 2).map((p) =>
        p.evaluate(() => {
          window.ms = 1700000;
          visited.clear();
          window.tracks = 0;
          window.BaySettings({ '*': { visitChoice: 'trip_candy' } });
          window.scene = Bay.resolve(
            new Date(),
            { ...Bay.defaults, forecast: 'clear', season: 10, hour: 20, festival: 'pumpkins' },
            null,
            0,
          );
          scene.palette = Array(10).fill('#647890');
        }),
      ),
    );
    for (let t = 3200; t < 3480; t++) {
      if (t % 2 === 0) await new Promise((r) => setTimeout(r, 7));
      await Promise.all(pages.slice(0, 2).map((p) => step(p, t)));
    }
    const halloween = await Promise.all(
      pages.slice(0, 2).map((p) => p.evaluate(() => [Crossing.state, [...visited], tracks])),
    );
    console.log('Halloween', halloween);
    assert.ok(halloween.some(([, v]) => v.includes('together')));
    assert.ok(halloween.some(([, v]) => ['depart', 'away', 'home'].every((k) => v.includes(k))));
    assert.ok(halloween.every(([s, , marks]) => !s.phase && marks > 0));
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

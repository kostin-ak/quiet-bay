const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const p = await browser.newPage({ timezoneId: 'Asia/Omsk' });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(
      require('node:url').pathToFileURL(require('node:path').resolve(__dirname, '../index.html')).href +
        '?editor=1&season=7&hour=14&forecast=clear',
    );
    const report = await p.evaluate(() => {
      wallpaperPropertyListener.setPaused(true);
      const all = World.catalog(),
        names = new Set(all.map((d) => d.title)),
        seen = new Map(),
        duplicates = [],
        unavailable = [];
      const c = document.createElement('canvas').getContext('2d');
      c.canvas.width = 480;
      c.canvas.height = 270;
      c.scale(0.25, 0.25);
      let count = 0;
      const w = { track() {}, clearNear() {} };
      for (const id of Trips.ids) {
        const d = Invitations[id],
          [season, hour, forecast = 'clear'] = d.sample;
        const s = Bay.resolve(
          new Date(),
          { ...Bay.defaults, season, hour, forecast, festival: d.festival || 'none' },
          null,
          0,
        );
        s.palette = previewState.palette;
        if (!d.when(s)) unavailable.push(id);
        const key = [d.before, d.host, d.guest, d.shared, d.homeAction].join('/');
        if (seen.has(key)) duplicates.push([id, seen.get(key)]);
        seen.set(key, id);
        const cast = Director.tracks(id);
        if (
          !cast[0].points.some((p) => p.action === d.host) ||
          !cast[1].points.some((p) => p.action === d.guest)
        )
          throw Error(id);
        for (const leg of ['before', '', 'homeAction']) {
          const actor = leg ? Crossing.rehearsal(d, {}, s, w, leg) : Director.create(d, {}, s, w);
          if (!actor.duration || actor.duration > 200) throw Error(id);
          for (let t = 0; t < actor.duration; t += 1.2) {
            c.clearRect(0, 0, 1920, 1080);
            actor.draw(c, s, t, 1.2, w);
          }
          if (actor.draw(c, s, actor.duration + 1, 1.2, w) !== false) throw Error('unfinished ' + id);
          actor.finish?.();
          count++;
        }
      }
      return {
        local: all.filter((d) => !d.trip).length,
        trips: all.filter((d) => d.trip).length,
        titles: names.size,
        duplicates,
        unavailable,
        count,
      };
    });
    console.log(report);
    assert.deepEqual(errors, []);
    assert.ok(report.local >= 500 && report.trips >= 300);
    assert.equal(report.count, report.trips * 3);
    assert.equal(report.titles, report.local + report.trips);
    assert.deepEqual(report.duplicates, []);
    assert.deepEqual(report.unavailable, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

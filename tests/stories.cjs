const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  path = require('node:path'),
  { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const page = await browser.newPage({ timezoneId: 'Asia/Omsk', viewport: { width: 1440, height: 810 } });
    const errors = [];
    await page.route('**/settings.local.js*', r => r.fulfill({
      contentType: 'application/javascript', body: 'window.BaySettings({});'
    }));
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.goto(
      pathToFileURL(path.resolve(__dirname, '../index.html')).href + '?season=12&forecast=clear&hour=14',
    );
    const alpha = await page.evaluate(() => {
      wallpaperPropertyListener.setPaused(true);
      const c = document.createElement('canvas').getContext('2d');
      c.canvas.width = 1920;
      c.canvas.height = 1080;
      return [0, 0.15, 0.8].map((smoke) => {
        c.clearRect(0, 0, 1920, 1080);
        c.save();
        Life.draw(c, { ...previewState, tree: true, smoke, lit: 0.2, birds: false }, 8, 0.04);
        c.restore();
        return c.getImageData(1186, 821, 1, 1).data[3];
      });
    });
    assert.deepEqual(alpha, [255, 255, 255]);
    const ids = await page.evaluate(() =>
      World.catalog()
        .filter((d) => !d.trip && (d.story || d.group === 'horizon' || d.id.startsWith('lake_')))
        .map((d) => d.id),
    );
    assert.equal(ids.filter((id) => !id.startsWith('cat_')).length, 680);
    assert.equal(ids.filter((id) => id.startsWith('cat_')).length, 24);
    for (const id of ids) {
      const result = await page.evaluate((id) => {
        wallpaperPropertyListener.setPaused(false);
        const [season, hour, forecast = 'clear'] = World.catalog().find((d) => d.id === id).sample;
        BayEditor.set(
          {
            season: id === 'samovar' ? 12 : season,
            hour,
            forecast,
            festival: World.catalog().find((d) => d.id === id).festival || 'none',
          },
          id,
        );
        wallpaperPropertyListener.setPaused(true);
        const c = document.getElementById('motion').getContext('2d'),
          s = previewState;
        const original = Props.carry,
          held = [];
        Props.carry = (c, s, item, x, y, size) => {
          held.push(x);
          original(c, s, item, x, y, size);
        };
        window.endStory = () => {
          Props.carry = original;
          return held;
        };
        let visited = false;
        window.stepOnce = () => {
          World.update(s, 0.08);
          c.clearRect(0, 0, 1920, 1080);
          World.paint(c, s, 0.08);
          if (World.active.includes(id)) visited = true;
        };
        for (
          let i = 0;
          i <
          ({
            feeding: 105,
            weeding: 100,
            skiing: 158,
            downhill: 170,
            sowing: 102,
            watering: 122,
            picking: 97,
            raking: 169,
            swimming: 435,
            skating: 465,
            feast_19: 330,
            snowfriend: 420,
            chapter_treasure: 155,
            chapter_festival: 190,
            chapter_map: 148,
            chapter_mitten: 176,
            chapter_letter: 298,
            village: 157,
            squirrel_cone: 41,
            parcel: 202,
            picnic: 185,
            bunnies: 87,
            camp: 216,
            drizzle: 131,
            barbecue: 205,
            samovar: 182,
            volley: 201,
          }[id] || 35);
          i++
        )
          stepOnce();
        if (id === 'feast_19') {
          c.clearRect(0, 0, 1920, 1080);
          c.save();
          Life.draw(c, s, 25, 0.08);
          c.restore();
          World.paint(c, s, 0);
        }
        return visited;
      }, id);
      assert.ok(result, id);
      if (
        process.env.BAY_SHOTS &&
        [
          'weeding',
          'feeding',
          'skiing',
          'downhill',
          'sowing',
          'watering',
          'picking',
          'raking',
          'swimming',
          'skating',
          'feast_19',
          'snowfriend',
          'chapter_treasure',
          'chapter_festival',
          'chapter_map',
          'chapter_mitten',
          'chapter_letter',
          'village',
          'squirrel_cone',
          'parcel',
          'picnic',
          'bunnies',
          'camp',
          'drizzle',
          'barbecue',
          'samovar',
          'volley',
        ].includes(id)
      )
        await page.screenshot({ path: path.join(process.env.BAY_SHOTS, id + '.jpg'), quality: 94 });
      const out = await page.evaluate(() => {
        for (let i = 0; i < 1600 && World.active.length; i++) {
          if (/^(town_|wild_|neighbour_|pano_)/.test(World.active[0])) {
            World.update(previewState, 0.48);
            World.paint(document.getElementById('motion').getContext('2d'), previewState, 0.48);
          } else stepOnce();
        }
        const xs = endStory();
        return {
          plot: Gardening.snapshot(),
          leaves: Orchard.snapshot(),
          grooves: Trails.grooves,
          blades: Trails.blades,
          done: !World.active.length,
          props: Props.snapshot(),
          min: xs.length ? Math.min(...xs) : null,
        };
      });
      console.log(id, out.min, Object.keys(out.props));
      assert.ok(out.done, id);
      const expected = {
        chapter_treasure: 'chest',
        chapter_mitten: 'mitten',
        snowfriend: 'snowman',
        sledge: 'sled',
        birdhome: 'birdhouse',
        garden: 'flowers',
        camp: 'fire',
        dockflag: 'flag',
        lanternpost: 'lantern',
      };
      if (['barbecue', 'samovar'].includes(id)) assert.deepEqual(out.props, {});
      if (expected[id]) assert.ok(out.props[expected[id]], id);
      if (id === 'skiing' || id === 'downhill') assert.ok(out.grooves > 40, 'No tracks from ' + id);
      if (id === 'feeding') assert.ok(out.plot.fedAt);
      if (id === 'weeding') assert.equal(out.plot.weeds, 0);
      if (id === 'sowing') assert.ok(out.plot.sownAt);
      if (id === 'watering') assert.ok(out.plot.wateredAt);
      if (id === 'picking') assert.ok(out.plot.harvestedAt);
      if (id === 'raking') assert.ok(out.leaves.removed > 0);
      if (id === 'skating') assert.ok(out.blades > 80, 'Missing skate edges');
      if (id === 'swimming') assert.equal(out.blades, 0);
      if (id === 'parcel') assert.ok(out.min < 690, 'handoff did not reach receiver');
    }
    const interrupted = await page.evaluate(() => {
      const c = document.createElement('canvas').getContext('2d');
      const actor = Director.create({ id: 'parcel', story: true }, {}, previewState, { track() {} });
      actor.draw(c, previewState, 4, 0.05, { track() {} });
      const record = {};
      actor.writeProps(record);
      actor.finish();
      return [record.box?.x, Props.snapshot().box?.x];
    });
    assert.ok(interrupted[0] > 0 && interrupted[1] === interrupted[0]);
    const paths = await page.evaluate(() => {
      const c = document.createElement('canvas').getContext('2d');
      const s = { ...previewState, ground: 1, night: 0, kind: 'clear', frozen: true };
      const sample = (n, grass) => {
        Journal.resetPreview();
        s.ground = grass ? 0 : 1;
        for (let i = 0; i < n; i++)
          for (let x = 1110; x < 1700; x += 13) {
            if (grass) Journal.grass(x, 941 + (i % 3));
            else Journal.track(x, 941 + (i % 3), 0, 4, true);
          }
        Journal.paint(c, s, 100);
        return Trails.dense;
      };
      const counts = [sample(1, false), sample(8, false), sample(1, true), sample(8, true)];
      const pose = { blades: [] };
      Journal.blade(pose, 0, 440, 840);
      Journal.blade(pose, 0, 446, 840);
      counts.push(Trails.blades);
      Journal.tick({ ...s, frozen: false }, 1, 200);
      counts.push(Trails.blades);
      return counts;
    });
    const cycles = await page.evaluate(() => {
      const c = document.createElement('canvas').getContext('2d');
      const s = { ...previewState, ground: 1, frozen: true, kind: 'snow', intensity: 1, stale: false };
      const pose = { runners: [], action: 'ski' };
      Journal.runner(pose, 0, 1150, 935);
      Journal.runner(pose, 0, 1164, 932);
      for (let n = 0; n < 8; n++) for (let x = 1150; x < 1450; x += 12) Journal.track(x, 946, 0, 4, true);
      Journal.paint(c, s, 230);
      if (!Trails.dense) throw Error('missing packed track');
      const before = Trails.grooves;
      Journal.tick(s, 68, 300);
      Journal.tick(s, 0.1, 301);
      Journal.paint(c, s, 301);
      const after = Trails.grooves;
      if (Journal.count || Trails.dense) throw Error('packed path survived fresh snow');
      const now = Date.now();
      Trails.weather({ ...s, ground: 0, kind: 'rain' }, 1, 0, now);
      const mud = [0, 30, 60].map((m) => Trails.wetness(now + m * 60000));
      const record = Trails.snapshot();
      Trails.restore({ ...record, grass: record.grass.map(([key, [n, time]]) => [key, [n, time - 6000]]) });
      Journal.paint(c, { ...s, ground: 0 }, 310);
      return [before, after, ...mud, Trails.green];
    });
    assert.deepEqual(cycles, [1, 0, 1, 0.5, 0, 0]);
    const fade = await page.evaluate(() => {
      const s = { ...previewState, frozen: true, ground: 0 },
        t = Date.now();
      const marks = Array.from({ length: 500 }, (_, i) => [400, 830, 406, 831, 0, t + i]);
      Trails.restore({ edges: marks });
      Trails.weather(s, 0, 0, t + 1000);
      const c = document.createElement('canvas');
      c.width = 1920;
      c.height = 340;
      const ink = c.getContext('2d');
      const opacity = (dt) => {
        ink.clearRect(0, 0, 1920, 340);
        Trails.inkSegments(ink, s, Imprints.context(s, dt / 1000, 0), 0, 0, 0, () => {}, t + dt);
        return ink.getImageData(403, 89, 1, 1).data[3];
      };
      const n = Trails.blades;
      Trails.restore({ edges: [marks[0]] });
      const fresh = opacity(0),
        old = opacity(150000);
      Trails.weather(s, 0, 0, t + 181000);
      return [n, fresh, old, Trails.blades];
    });
    console.log('skate fade', fade);
    assert.ok(fade[0] === 360 && fade[1] > fade[2] && fade[2] > 0 && fade[3] === 0);
    console.log('density and thaw', paths);
    assert.ok(
      paths[0] === 0 && paths[1] > 0 && paths[2] === 0 && paths[3] > 0 && paths[4] === 1 && paths[5] === 0,
    );
    assert.deepEqual(errors, []);
    console.log('Stories OK');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

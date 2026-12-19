const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  try {
    const p = await b.newPage({ timezoneId: 'Asia/Omsk', viewport: { width: 960, height: 540 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    await p.goto(url + '?editor=1&season=7&hour=15&forecast=clear');
    const read = () =>
      p.evaluate(() => {
        const layers = ['motion', 'land'].map((id) => {
          const c = document.getElementById(id).getContext('2d');
          const m = c.getTransform();
          return [m.a, m.d, m.e, m.f, c.canvas.width, c.canvas.height];
        });
        return { layers, visible: document.querySelectorAll('#landscape canvas:not([hidden])').length };
      });
    const zoom = async (z, x, y) => {
      await p.evaluate(([z, x, y]) => BayEditor.camera(z, x, y), [z, x, y]);
      await p.waitForFunction(
        (z) => (document.querySelector('#land').getContext('2d').bayView?.zoom || 1) === z,
        z,
        { timeout: 4000 },
      );
      return read();
    };
    const full = await read();
    const close = await zoom(4, -1, -1);
    assert.equal(close.layers[0][0], 2.5);
    assert.equal(close.layers[0][2], -3000);
    assert.equal(close.layers[1][4], 1200);
    assert.ok(close.visible < full.visible);
    if (process.env.SAVE_LENS) await p.screenshot({ path: 'previews/zoom-house.png' });
    await p.evaluate(() => wallpaperPropertyListener.setPaused(true));
    const lake = await zoom(8, 1, -2);
    assert.ok(
      await p.evaluate(
        () => document.getElementById('land').getContext('2d').getImageData(130, 130, 1, 1).data[0] > 0,
      ),
    );
    await p.evaluate(() => wallpaperPropertyListener.setPaused(false));
    assert.equal(lake.layers[1][0], 5);
    if (process.env.SAVE_LENS) await p.screenshot({ path: 'previews/zoom-lake.png' });
    await p.evaluate(() => BayEditor.set({ view: 'mirror', forecast: 'snow', season: 1, hour: 13 }));
    const mirrored = await zoom(8, 1, -2);
    assert.equal(mirrored.layers[1][2], -5400);
    const restored = await zoom(1, 0, 0);
    assert.deepEqual(restored, full);
    let allow = false;
    await p.route('**/lens.local.js?*', (r) =>
      r.fulfill({
        contentType: 'application/javascript',
        body: allow ? 'BayLens.confirm(Date.now())' : 'BayLens.confirm(0)',
      }),
    );
    await p.goto(url);
    await p.mouse.dblclick(400, 300);
    await p.waitForTimeout(450);
    allow = true;
    assert.deepEqual((await read()).layers, full.layers);
    await p.mouse.dblclick(400, 300);
    await p.waitForFunction(() => document.body.classList.contains('inspecting'), null, { timeout: 4000 });
    assert.equal((await read()).layers[0][0], 2.1875);
    await p.mouse.dblclick(400, 300);
    await p.waitForFunction(() => !document.body.classList.contains('inspecting'), null, { timeout: 4000 });
    assert.deepEqual((await read()).layers, full.layers);
    assert.deepEqual(errors, []);
    console.log({ full, close, lake, mirrored, errors });
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

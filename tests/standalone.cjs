'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const parent = fs.realpathSync(os.tmpdir());
  const work = fs.mkdtempSync(path.join(parent, 'bay-standalone-'));
  let browser;
  try {
    execFileSync(
      'python',
      [
        '-B',
        '-X',
        'utf8',
        '-c',
        "import runpy,sys; runpy.run_path('tests/export_runtime_test.py')['extract_cases'](sys.argv[1])",
        work,
      ],
      { cwd: path.resolve(__dirname, '..'), windowsHide: true },
    );
    browser = await chromium.launch({ channel: 'msedge' });
    for (const name of ['orbit', 'town', 'dunes', 'reef', 'attic', 'rail', 'particles', 'actor', 'bay']) {
      const page = await browser.newPage({ viewport: { width: 800, height: 450 }, timezoneId: 'Asia/Omsk' });
      const errors = [];
      page.on('pageerror', (err) => errors.push(err.message));
      page.on('requestfailed', (request) => errors.push(path.basename(request.url())));
      await page.route(/^https?:/, (route) => route.abort());
      await page.goto(pathToFileURL(path.join(work, name, 'index.html')).href);
      assert.deepEqual(errors, [], name);
      await page.waitForFunction(() => window.BayComposer?.time > 0.2, null, { timeout: 5000 });
      const state = await page.evaluate(() => {
        const image = (id) => {
          const canvas = document.getElementById(id);
          return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        };
        const pixels = image('motion');
        let ink = 0;
        for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) ink++;
        const colors = new Set();
        const land = image('land');
        for (let i = 0; i < land.length; i += 152) {
          colors.add((land[i] << 16) | (land[i + 1] << 8) | land[i + 2]);
        }
        return {
          issues: BayComposer.diagnostics.issues,
          layers: BayComposer.plan.entries.length,
          actorIds: window.BayRigs ? [...BayRigs.models.keys()] : null,
          particles: BayEngine.renderers.has('particles'),
          world: typeof World !== 'undefined',
          standalone: window.BayStandalone,
          colors: colors.size,
          ink,
        };
      });
      assert.deepEqual(errors, [], name);
      assert.deepEqual(state.issues, [], name);
      assert.equal(state.standalone, true, name);
      assert.ok(state.layers > 0, name);
      assert.equal(state.world, ['actor', 'bay'].includes(name), name);
      if (name === 'bay') {
        assert.ok(state.actorIds.includes('resident'));
        assert.ok(!state.actorIds.some((id) => id.startsWith('own_') || id === 'not_requested'));
      } else assert.deepEqual(state.actorIds, name === 'actor' ? ['own_kit'] : null, name);
      assert.equal(state.particles, ['particles', 'actor', 'bay'].includes(name), name);
      if (['particles', 'actor'].includes(name)) assert.ok(state.ink > 0, name);
      else assert.ok(state.colors > 12, name);
      console.log(
        name,
        'standalone:',
        state.layers,
        'layers,',
        state.colors,
        'sampled colors,',
        state.ink,
        'moving pixels',
      );
      await page.close();
    }
  } finally {
    await browser?.close();
    const target = fs.realpathSync(work);
    assert.equal(path.dirname(target), parent);
    assert.match(path.basename(target), /^bay-standalone-[a-zA-Z0-9]+$/);
    fs.rmSync(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

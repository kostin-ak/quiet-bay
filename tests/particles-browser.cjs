'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bay-particles-'));
const pack = `
from io import BytesIO
import json, sys
from pathlib import Path
from zipfile import ZipFile
from content.effects.library import blocks
from studio.blockpack import pack_wallpaper

presets = blocks()
confetti = next(block for block in presets if block['id'] == 'particles-confetti')
layers = [{'id': 'paper', 'block': confetti['id'], 'params': {'rate': 0, 'burstSize': 0, 'burstEvery': 0}}]
scene = {'version': 1, 'title': 'Synthetic particle preview', 'background': '#152238', 'layers': layers, 'events': []}
archive = pack_wallpaper(Path.cwd(), scene, {confetti['id']: confetti}, [])
with ZipFile(BytesIO(archive)) as bundle:
    bundle.extractall(sys.argv[1])
print(json.dumps(presets))
`;

(async () => {
  let browser;
  try {
    const process = spawnSync('python', ['-c', pack, temp], { cwd: root, encoding: 'utf8', windowsHide: true });
    assert.equal(process.status, 0, process.stderr);
    const presets = JSON.parse(process.stdout);
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.setDefaultTimeout(7500);
    const failures = [];
    page.on('pageerror', (error) => failures.push(error.message));
    await page.route('http*://**', (route) => route.abort());
    await page.goto(pathToFileURL(path.join(temp, 'index.html')).href);
    await page.waitForFunction(() => window.BayComposer?.plan?.items?.get('paper')?.particles);
    assert.deepEqual(await page.evaluate(() => [typeof World, typeof Art, typeof BayNative]), ['undefined', 'undefined', 'undefined']);
    assert.equal(await page.evaluate(() => BayComposer.plan.items.get('paper').particles.pool.length), 0);
    await page.mouse.click(640, 450);
    await page.waitForFunction(() => BayComposer.plan.items.get('paper').particles.pool.length >= 25);
    await page.waitForFunction(() => {
      const { particles } = BayComposer.plan.items.get('paper');
      const main = document.querySelector('#motion');
      return particles.pool.some((p) => p.age > .1) && main.getContext('2d').getImageData(0, 0, main.width, main.height).data.some((v, i) => i % 4 === 3 && v > 32);
    });
    assert.deepEqual(await page.evaluate(() => BayComposer.diagnostics.issues), []);

    const counts = await page.evaluate((presets) => {
      const renderer = BayEngine.renderers.get('particles');
      const state = { date: new Date(2026, 11, 25, 16), month: 12, night: .65, kind: 'clear', wind: 5, crosswind: 2 };
      return presets.map((block) => {
        const canvas = document.createElement('canvas');
        canvas.width = 480;
        canvas.height = 270;
        const context = canvas.getContext('2d');
        context.scale(.25, .25);
        const entry = { block, values: { ...block.defaults }, item: { id: 'preview' } };
        renderer.prepare(entry, state);
        renderer.draw(context, entry, 4, 0);
        const data = context.getImageData(0, 0, 480, 270).data;
        let visible = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 4) visible++;
        return [block.id, visible];
      });
    }, presets);
    for (const [id, visible] of counts) assert.ok(visible > 12, `${id}: ${visible} visible pixels`);
    assert.deepEqual(failures, []);

    const designer = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await designer.setContent('<main></main>');
    await designer.addStyleTag({ path: path.join(root, 'studio/blocks/designer.css') });
    for (const file of ['src/core/host.js', 'src/blocks/expressions.js', 'src/blocks/vector.js', 'src/blocks/model.js',
      'content/effects/particles.js', 'studio/blocks/designer.js']) {
      await designer.addScriptTag({ path: path.join(root, file) });
    }
    await designer.evaluate(() => {
      window.previewState = { date: new Date(2026, 11, 25, 16), month: 12, kind: 'clear', night: 0 };
      const renderer = BayEngine.renderers.get('particles');
      const draw = renderer.draw;
      renderer.draw = (c, e, time, dt) => {
        draw(c, e, time, dt);
        const particle = e.particles.pool[0];
        if (particle) window.previewProbe = { scriptResolved: e.scriptResolved, speed: e.values.speed, vx: particle.vx };
      };
      BlockDesigner.open({ api: window, block: {
        version: 1, id: 'fx-synthetic', title: 'Synthetic preview', group: 'effects', renderer: 'particles', phase: 'motion',
        bounds: [20, 40, 300, 240], script: { speed: 'speed * 2' },
        defaults: { rate: 0, burstSize: 1, warmStart: false, speed: 10, speedSpread: 0, direction: 0, spread: 0, drag: 0 },
        nodes: [{ type: 'circle', r: 3, fill: '#aaeedd' }],
      } });
    });
    await designer.waitForFunction(() => window.previewProbe);
    assert.deepEqual(await designer.evaluate(() => previewProbe), { scriptResolved: true, speed: 20, vx: 20 });

    console.log(`Standalone particle export, click trigger and Studio preview OK. Visible glyphs: ${counts.map(([id, n]) => `${id} ${n}`).join(', ')}`);
  } finally {
    await browser?.close();
    assert.equal(path.dirname(temp), os.tmpdir());
    assert.ok(path.basename(temp).startsWith('bay-particles-'));
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 4 });
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

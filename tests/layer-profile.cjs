// node tests/layer-profile.cjs [snapshot-directory] [reference-sources.json] [--reverse]
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const directory = process.argv[2];
const reference = process.argv[3] && JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const reverse = process.argv[4] === '--reverse';
const testFiles = ['src/blocks/expressions.js', 'src/blocks/vector.js'];
const scenes = ['town', 'reef'];
const samples = 100;

async function profile(browser, sources, name) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, timezoneId: 'Asia/Omsk' });
  try {
    await page.route('**/settings.local.js*', route => route.fulfill({ contentType: 'application/javascript', body: 'window.BaySettings({});' }));
    await page.route(/^https?:/, route => route.abort());
    for (const [file, body] of Object.entries(sources || {})) {
      await page.route('**/' + file, route => route.fulfill({ contentType: 'application/javascript', body }));
    }
    await page.addInitScript(() => {
      let seed = 147;
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      const Clock = Date;
      const now = new Clock(2026, 6, 15, 15).getTime();
      window.Date = class extends Clock {
        constructor(...args) { super(...(args.length ? args : [now])); }
        static now() { return now; }
      };
      // Draw only the selected synthetic frames, including a fixed time for motion.
      window.requestAnimationFrame = () => 0;
    });
    const url = pathToFileURL(path.resolve(root, 'index.html')).href;
    await page.goto(url + '?editor=1&season=7&forecast=clouds&hour=15');
    const rows = [];
    for (const id of scenes) {
      const scene = await page.evaluate(async ({ id, samples }) => {
        let painter;
        BayEngine.use({ prepared(api) { painter = api; } });
        const project = BayBlocks.templates.get(id);
        BayEditor.set({ project, view: 'normal', season: 7, hour: 15, forecast: 'clouds', interactive: true });
        await document.fonts.ready;
        const frame = time => {
          const ink = document.querySelector('#motion').getContext('2d');
          ink.clearRect(0, 0, 1920, 1080);
          BayEditor.time(time);
          const composed = document.createElement('canvas');
          composed.width = 1920;
          composed.height = 1080;
          const composite = composed.getContext('2d');
          composite.drawImage(document.querySelector('#land'), 0, 0);
          composite.drawImage(document.querySelector('#motion'), 0, 0);
          return composed.toDataURL();
        };
        const frames = [frame(2.5), frame(11.25)];
        const tile = document.createElement('canvas');
        tile.width = 1920;
        tile.height = 1080;
        const context = tile.getContext('2d', { willReadFrequently: true });
        const ordered = painter.plan.entries.filter(entry => entry.visible);
        const entries = ordered.map(entry => ({ entry, readings: [] }));
        for (let i = 0; i < samples + 24; i++) {
          // Measure each real layer separately on a software canvas.
          for (const { entry, readings } of entries) {
            context.clearRect(0, 0, tile.width, tile.height);
            const begin = performance.now();
            painter.draw(context, entry);
            const duration = performance.now() - begin;
            if (i >= 24) readings.push(duration);
          }
        }
        return { frames, issues: BayComposer.diagnostics.issues, layers: entries.map(({ entry, readings }) => ({
          id: entry.item.id, moving: entry.dynamic, total: readings.reduce((a, b) => a + b, 0),
          p95: readings.sort((a, b) => a - b)[Math.floor(readings.length * .95)],
        })) };
      }, { id, samples });
      assert.deepEqual(scene.issues, [], id);
      if (directory) {
        for (const [i, image] of scene.frames.entries()) {
          fs.writeFileSync(path.join(directory, `${id}-${i}-${name}.png`), Buffer.from(image.split(',')[1], 'base64'));
        }
      }
      rows.push({ id, ...scene });
    }
    return rows;
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', args: ['--disable-gpu'] });
  try {
    if (directory) fs.mkdirSync(directory, { recursive: true });
    const sources = reference && { ...reference, ...Object.fromEntries(testFiles.map(file => [file, fs.readFileSync(path.join(root, file), 'utf8')])) };
    let baseline, current;
    if (reference && reverse) {
      current = await profile(browser, sources, 'after');
      baseline = await profile(browser, reference, 'before');
    } else {
      baseline = reference && await profile(browser, reference, 'before');
      current = await profile(browser, sources, 'after');
    }
    for (const [index, { id, frames, layers }] of current.entries()) {
      console.log(`${id} · 1920x1080 · ${samples} submissions/layer · mean/p95 in ms`);
      const prior = baseline?.[index];
      if (prior) assert.ok(frames.every((frame, i) => frame === prior.frames[i]), id + ' synthetic frames changed');
      for (const { id, total, p95, moving } of layers) {
        const before = prior?.layers.find(layer => layer.id === id);
        const comparison = before ? `${(before.total / samples).toFixed(3)}/${before.p95.toFixed(3)} → ` : '';
        console.log(`${id.padEnd(19)} ${moving ? 'moving' : 'static'}  ${comparison}${(total / samples).toFixed(3)}/${p95.toFixed(3)}`);
      }
      for (const moving of [false, true]) {
        const sum = group => group.filter(layer => layer.moving === moving).reduce((a, b) => a + b.total / samples, 0);
        const before = prior ? `${sum(prior.layers).toFixed(3)} → ` : '';
        console.log(`${moving ? 'moving' : 'static'} sum          ${before}${sum(layers).toFixed(3)} ms`);
      }
    }
    if (baseline) console.log('The four synthetic PNG frames are byte-identical.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });

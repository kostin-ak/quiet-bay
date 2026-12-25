'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'bay-sky-edge-'));
const output = path.join(root, 'previews/worlds/sky');
const pack = String.raw`
from io import BytesIO
from pathlib import Path
import sys
from zipfile import ZipFile
from content.bay.sky import make_panel
from studio.blockpack import pack_wallpaper, unpack_block, unpack_scene
from studio.collection import _panels

root = Path.cwd()
layer_ids = {
    'sky', 'stars', 'aurora', 'celestial', 'peaks', 'ridge', 'slopes', 'foothills', 'bridge', 'village',
    'belfry', 'lodge', 'haze', 'lake', 'west-forest', 'east-forest', 'inlet', 'cape', 'cabin', 'clouds', 'grain',
    'porch-fir', 'path-fir', 'roof-fir', 'yard-fir', 'footpath', 'porch-light', 'festive-fir', 'pier', 'pier-lamp',
    'bank', 'grasses', 'pine-1', 'pine-2', 'pine-3', 'pine-4', 'pine-5', 'pine-6', 'pine-7', 'pine-8',
    'waves', 'house-lights', 'pier-glow', 'smoke', 'bush-west', 'bush-east',
}
scene, _ = unpack_scene((root / 'blocks/templates/bay.bayscene').read_bytes(), template=True)
scene['id'] = 'sky-workshop-preview'
scene['layers'] = [layer for layer in scene['layers'] if layer['id'] in layer_ids]
scene['events'] = []
scene.pop('rules', None)
models = {
    key: unpack_block((root / 'blocks/library' / (key + '.bayblock')).read_bytes())
    for key in {layer['block'] for layer in scene['layers']}
}
assert _panels([make_panel()], set(), set(), models) == {'sky', 'celestial', 'stars', 'aurora', 'haze', 'clouds'}
with ZipFile(BytesIO(pack_wallpaper(root, scene, models))) as archive:
    archive.extractall(sys.argv[1])
`;

(async () => {
  let browser;
  try {
    const result = spawnSync('python', ['-B', '-c', pack, folder], { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    fs.mkdirSync(output, { recursive: true });
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, timezoneId: 'Asia/Omsk' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route(/https?:\/\//, route => route.abort());
    await page.clock.setFixedTime(new Date('2026-09-24T06:00:00Z'));
    await page.goto(pathToFileURL(path.join(folder, 'index.html')).href);
    await page.waitForFunction(() => window.BayComposer?.plan?.project.id === 'sky-workshop-preview');

    const baseline = await page.evaluate(() => {
      const { state, values } = BayComposer.plan.items.get('sky');
      function sample(paint) {
        const c = document.createElement('canvas').getContext('2d');
        c.canvas.width = 240; c.canvas.height = 135;
        c.scale(1 / 8, 1 / 8);
        paint(c);
        return c.getImageData(0, 0, 240, 135).data;
      }
      const original = sample(c => {
        const g = c.createLinearGradient(0, 0, 0, 680);
        state.palette.slice(0, 3).forEach((value, i) => g.addColorStop(i / 2, value));
        c.fillStyle = g;
        c.fillRect(0, 0, 1920, 1080);
      });
      const actual = sample(c => Art.paint(c, state, 'sky', values));
      const legacy = sample(c => Art.paint(c, state, 'sky', {
        ...values, customSky: true, high: '#133055', mid: '#133055', low: '#133055',
      }));
      const inherited = Object.assign(Object.create(state), { night: 0, dusk: 0, cloud: 0 });
      const manual = sample(c => Art.paint(c, inherited, 'sky', {
        ...values, skyPalette: 'manual', dayTop: '#234567', dayMid: '#234567', dayLow: '#234567',
      }));
      const noCloud = sample(c => Art.paint(c, Object.assign(Object.create(state), { cloud: 0.9 }), 'sky', { ...values, skyWeather: 0 }));
      return {
        peakDifference: actual.reduce((difference, value, i) => Math.max(difference, Math.abs(value - original[i])), 0),
        legacy: [...legacy.slice(0, 4)], manual: [...manual.slice(0, 4)], cloudFree: noCloud[3],
      };
    });
    assert.equal(baseline.peakDifference, 0);
    assert.ok(baseline.legacy.every((value, i) => Math.abs(value - [19, 48, 85, 255][i]) <= 1));
    assert.ok(baseline.manual.every((value, i) => Math.abs(value - [35, 69, 103, 255][i]) <= 1));
    assert.equal(baseline.cloudFree, 255);
    await page.screenshot({ path: path.join(output, 'natural-day.png') });

    const examples = [
      ['glacier-dawn', 6, 9, 'clear', {
        sky: { skyPalette: 'glacier', skyHeight: 610, skyCurve: 1.25, skyHalo: 0.24, skyHaloColor: '#f5cbba' },
        haze: { hazeMode: 'fixed', hazeTint: true, hazeColor: '#c4e7e8', hazeDensity: 1.13 },
      }],
      ['copper-evening', 18, 9, 'clouds', {
        sky: { skyPalette: 'copper', skyHeight: 770, skyAngle: -12, skyHalo: 0.22, skyHaloColor: '#ffc286' },
        celestial: { body: 'sun', lightPosition: 'manual', sunX: 28, sunY: 28, sunSize: 1.3, sunDisk: '#fff2bb', sunGlow: '#ffd0a1', sunHalo: 0.56 },
        clouds: { cloudMode: 'manual', cloudCover: 0.45, cloudTint: true, cloudBody: '#dbb1ad', cloudEdge: '#edb4a1', cloudHeight: 0.72, cloudOffset: 32 },
      }],
      ['violet-night', 23, 9, 'clear', {
        sky: { skyPalette: 'violet', skyHeight: 900, skyMidpoint: 0.4 },
        celestial: { body: 'moon', lightPosition: 'manual', moonX: 70, moonY: 16, moonSize: 1.28, moonDisk: '#fee2ea', moonGlow: '#d49fe1', moonPhase: 'manual', moonPhaseValue: 0.32, moonLean: -30 },
        stars: { count: 540, starHeight: 640, starSeed: 915, starTint: '#f5dff2', starGlow: '#c8b7fd' },
        aurora: { always: true, auroraCore: '#c98cee', auroraMist: '#b895d7', auroraEdge: '#f3a5db', auroraDepth: 0.72, auroraRibbons: 3, auroraOffset: 50 },
      }],
      ['deep-night', 0, 3, 'clear', {
        sky: { skyPalette: 'deep', skyHeight: 960, skyCurve: 1.18 },
        celestial: { body: 'moon', lightPosition: 'manual', moonX: 43, moonY: 16, moonSize: 1.1, moonHaloSize: 277, moonPhase: 'manual', moonPhaseValue: 0.5 },
        stars: { count: 680, starBias: 1.25, starHeight: 540, starTint: '#d8eaff', starHalo: 0.9 },
        aurora: { always: true, auroraCore: '#79e9ef', auroraMist: '#5aa8b5', auroraEdge: '#91d9f9', auroraOffset: 60, auroraWave: 0.82 },
      }],
      ['manual-storm', 16, 10, 'storm', {
        sky: { skyPalette: 'manual', dayTop: '#524c6e', dayMid: '#9489a5', dayLow: '#c5a6ac', overcastTop: '#424d69', overcastMid: '#8a8ca2', overcastLow: '#b0b0bc', skyCurve: 1.55, skyMidpoint: 0.62, skyAngle: 10, skyHeight: 680 },
        celestial: { body: 'none' }, clouds: { cloudTint: true, cloudBody: '#8f91a5', cloudEdge: '#b0a7b6', cloudHeight: 1.58, cloudOffset: 28 },
        haze: { hazeMode: 'fixed', hazeTint: true, hazeColor: '#b2adbd', hazeDensity: 2, hazeDepth: 370, hazeSoftness: 0.75 },
      }],
    ];
    for (const [name, hour, season, forecast, controls] of examples) {
      await page.evaluate(({ hour, season, forecast, controls }) => {
        const source = BayBlocks.templates.get('sky-workshop-preview');
        const project = { ...source, layers: source.layers.map(layer => ({ ...layer, params: { ...layer.params, ...controls[layer.id] } })) };
        BaySettings({ '*': { project, forecast, hour, season, view: 'normal' } });
      }, { hour, season, forecast, controls });
      await page.waitForFunction(mode => BayComposer.plan.items.get('sky').values.skyPalette === mode, controls.sky.skyPalette);
      const report = await page.evaluate(() => ({
        faults: BayComposer.diagnostics.issues,
        actualReflection: BayComposer.plan.items.get('lake')?.state.sunX,
        skySun: BayComposer.plan.items.get('sky').state.skySun,
        skySunEnabled: BayComposer.plan.items.get('sky').state.skySunEnabled,
        light: Art.lightPosition(BayComposer.plan.items.get('celestial').state, BayComposer.plan.items.get('celestial').values),
      }));
      assert.deepEqual(report.faults, [], name);
      if (controls.celestial?.lightPosition === 'manual') {
        const expected = (controls.celestial.body === 'moon' ? controls.celestial.moonX : controls.celestial.sunX) * 19.2;
        assert.ok(Math.abs(report.light.x - expected) < 1e-8, name);
        assert.ok(Math.abs(report.actualReflection - expected) < 1e-8, name);
        if (controls.celestial.body === 'sun') assert.ok(Math.abs(report.skySun[0] - expected) < 1e-8, name);
      }
      if (controls.celestial?.body === 'none') assert.equal(report.skySunEnabled, false, name);
      await page.screenshot({ path: path.join(output, `${name}.png`) });
    }
    assert.deepEqual(errors, []);
    console.log('Sky panel and six Edge previews passed.');
  } finally {
    await browser?.close();
    const resolved = fs.realpathSync(folder);
    if (path.dirname(resolved) === fs.realpathSync(os.tmpdir()) && path.basename(resolved).startsWith('bay-sky-edge-')) {
      fs.rmSync(resolved, { recursive: true, force: true });
    }
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

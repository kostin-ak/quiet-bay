'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48" viewBox="0 0 64 48"><path d="M0 0 H64 V48 H0 Z" fill="#d5a74e"/></svg>';
const builtin = {
  version: 1, id: 'clock-tower', title: 'Часовая башня', group: 'town', renderer: 'vector', phase: 'motion',
  bounds: [130, 412, 200, 140], defaults: {}, controls: [], variants: [],
  nodes: [{ type: 'rect', x: 8, y: 8, width: 35, height: 45, fill: '#99443377' }],
};

function portable(manifest) {
  const command = [
    'import json, sys',
    'from studio.blockpack import pack_block, unpack_block',
    'block = json.loads(sys.stdin.buffer.read())',
    'print(json.dumps(unpack_block(pack_block(block))))',
  ].join('\n');
  const result = spawnSync('python', ['-c', command], { cwd: root, input: JSON.stringify(manifest), encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1380, height: 860 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setContent('<button id="open">Открыть редактор</button>');
    await page.addStyleTag({ path: path.join(root, 'studio/editor.css') });
    await page.addStyleTag({ path: path.join(root, 'studio/blocks/designer.css') });
    for (const script of ['src/blocks/expressions.js', 'src/blocks/vector.js', 'src/blocks/model.js', 'studio/blocks/designer.js']) {
      await page.addScriptTag({ path: path.join(root, script) });
    }
    await page.evaluate((block) => {
      window.previewState = { date: new Date(2026, 11, 25, 16), month: 12, hour: 16, kind: 'clear', night: .1 };
      window.saves = [];
      window.exports = [];
      BayBlocks.records.set(block.id, block);
      window.source = block;
      window.openEditor = (block, prior) => BlockDesigner.open({ block, prior, api: window,
        save: async (manifest, prior) => { saves.push({ manifest, prior }); return { block: manifest }; },
        download: async (manifest) => exports.push(manifest),
      });
      document.querySelector('#open').onclick = () => openEditor(block);
    }, builtin);
    await page.click('#open');
    const dialog = page.locator('#blockDesigner');
    const action = (name) => dialog.locator(`[data-action="${name}"]`);
    const tab = (name) => dialog.locator(`[data-tab="${name}"]`);
    const field = (name) => dialog.locator(`[data-field="${name}"]`);
    const canvas = dialog.locator('canvas');
    const draft = async () => {
      await tab('json').click();
      const value = JSON.parse(await dialog.locator('.bd-json textarea').inputValue());
      await tab('drawing').click();
      return value;
    };
    assert.equal(await dialog.isVisible(), true);
    assert.equal(await tab('drawing').getAttribute('aria-selected'), 'true');
    assert.match(await dialog.locator('.bd-identity').textContent(), /own_clock-tower/);
    await dialog.locator('[data-add-type]').selectOption('circle');
    await action('add').click();
    assert.equal(await dialog.locator('.bd-tree button').count(), 2);

    const area = await canvas.boundingBox();
    await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2);
    await page.mouse.down();
    await page.mouse.move(area.x + area.width / 2 + 60, area.y + area.height / 2 - 25, { steps: 4 });
    await page.mouse.up();
    const moved = (await draft()).nodes[1].transform;
    assert.ok(moved.x > 0 && moved.y < 0, JSON.stringify(moved));

    await canvas.focus();
    await page.keyboard.press('Control+z');
    assert.equal((await draft()).nodes[1].transform, undefined);
    await canvas.focus();
    await page.keyboard.press('Control+Shift+z');
    const restored = (await draft()).nodes[1];
    assert.deepEqual(restored.transform, moved);
    const fit = Math.min((area.width - 30) / 200, (area.height - 30) / 140);
    const handleX = area.x + area.width / 2 + (moved.x + restored.r) * fit;
    const handleY = area.y + area.height / 2 + (moved.y + restored.r) * fit;
    await page.mouse.move(handleX, handleY);
    await page.mouse.down();
    await page.mouse.move(handleX + 30, handleY + 25, { steps: 4 });
    await page.mouse.up();
    const resized = (await draft()).nodes[1].transform;
    assert.ok(resized.scaleX > 1 && resized.scaleY > 1, JSON.stringify(resized));
    await field('transform.scaleX').fill('1.5');
    await field('transform.scaleX').press('Tab');
    await field('fill').fill('#ab8848bd');
    await field('fill').press('Tab');
    assert.equal((await draft()).nodes[1].transform.scaleX, 1.5);
    assert.equal((await draft()).nodes[1].fill, '#ab8848bd');

    await dialog.locator('[type=file]').setInputFiles({ name: 'часы.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg) });
    await dialog.locator('.bd-tree [data-node="2"]').waitFor();
    await dialog.locator('.bd-stage').evaluate((stage, svg) => {
      const files = new DataTransfer();
      files.items.add(new File([svg], 'dial.svg', { type: 'image/svg+xml' }));
      stage.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: files }));
    }, svg);
    await dialog.locator('.bd-tree [data-node="3"]').waitFor();
    const raster = await page.evaluate(() => {
      const sample = document.createElement('canvas');
      sample.width = 12;
      sample.height = 9;
      const c = sample.getContext('2d');
      c.fillStyle = '#b88b80';
      c.fillRect(0, 0, 12, 9);
      return ['image/png', 'image/jpeg', 'image/webp'].map((type) => sample.toDataURL(type).split(',')[1]);
    });
    await dialog.locator('[type=file]').setInputFiles(['png', 'jpeg', 'webp'].map((type, i) => ({
      name: `badge.${type}`, mimeType: `image/${type}`, buffer: Buffer.from(raster[i], 'base64'),
    })));
    await dialog.locator('.bd-tree [data-node="6"]').waitFor();
    await dialog.locator('[type=file]').setInputFiles({ name: 'invalid.svg', mimeType: 'image/svg+xml',
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>throw 1</script></svg>') });
    await dialog.locator('.bd-tail output[data-error="true"]').waitFor();
    assert.match(await dialog.locator('.bd-tail output').textContent(), /Недопустимый элемент SVG/);

    await tab('script').click();
    await dialog.getByRole('button', { name: 'Добавить формулу' }).click();
    await field('script.value1.formula').fill('time.x');
    await field('script.value1.formula').press('Tab');
    assert.match(await dialog.locator('.bd-script output').textContent(), /script\.value1.*Unexpected/);
    await action('save').click();
    assert.equal(await page.evaluate(() => saves.length), 0);
    await field('script.value1.formula').fill('sin(time)');
    await field('script.value1.formula').press('Tab');
    assert.equal(await dialog.locator('.bd-script output').isHidden(), true);

    await tab('block').click();
    await field('block.title').fill('Моя башня');
    await field('block.title').press('Tab');
    await dialog.getByRole('button', { name: 'Добавить параметр' }).click();
    await field('controls.param1.type').selectOption('range');
    await dialog.getByRole('button', { name: 'Добавить условие' }).click();
    await field('variants.0.when.weather').fill('rain, storm');
    await field('variants.0.when.weather').press('Tab');

    await tab('json').click();
    const json = dialog.locator('.bd-json textarea');
    const jsonDraft = JSON.parse(await json.inputValue());
    await json.fill('{');
    await tab('drawing').click();
    assert.equal(await tab('json').getAttribute('aria-selected'), 'true');
    assert.match(await dialog.locator('.bd-json output').textContent(), /JSON/);
    jsonDraft.description = 'Местные часы';
    await json.fill(JSON.stringify(jsonDraft));
    await action('apply-json').click();
    assert.equal(await dialog.locator('.bd-json output').textContent(), 'JSON применён');
    await action('download').click();
    await action('save').click();
    await page.waitForFunction(() => saves.length === 1 && exports.length === 1);
    const result = await page.evaluate(() => ({ saves, exports, source }));
    const manifest = result.saves[0].manifest;
    assert.equal(result.saves[0].prior, undefined);
    assert.deepEqual(result.source, builtin);
    assert.deepEqual(result.exports[0], manifest);
    assert.equal(manifest.id, 'own_clock-tower');
    assert.equal(manifest.title, 'Моя башня');
    assert.equal(manifest.description, 'Местные часы');
    assert.equal(manifest.controls[0].type, 'range');
    assert.deepEqual(manifest.variants[0].when.weather, ['rain', 'storm']);
    assert.equal(manifest.script.value1, 'sin(time)');
    assert.deepEqual(Object.keys(manifest.assets).sort(), ['badge.jpg', 'badge.png', 'badge.webp', 'dial.svg', 'image.svg']);
    assert.deepEqual(portable(manifest), manifest);

    await action('close').click();
    await dialog.waitFor({ state: 'detached' });
    await page.evaluate((manifest) => openEditor(manifest, manifest).id, manifest);
    await tab('block').click();
    assert.equal(await field('block.id').getAttribute('readonly'), '');
    await field('block.title').fill('Локальные часы');
    await field('block.title').press('Control+s');
    await page.waitForFunction(() => saves.length === 2);
    const local = await page.evaluate(() => saves[1]);
    assert.deepEqual(local.prior, manifest);
    assert.equal(local.manifest.id, manifest.id);
    assert.equal(local.manifest.title, 'Локальные часы');
    await action('close').click();
    await dialog.waitFor({ state: 'detached' });

    await page.evaluate((manifest) => {
      window.BayNative = {
        painters: new Map([['cabin', true]]), prepare: () => {},
        paint: (c, e) => { c.fillStyle = '#aa9673'; c.fillRect(...e.block.bounds); },
      };
      openEditor({ ...manifest, id: 'cabin', renderer: 'cabin', nodes: [] });
    }, builtin);
    assert.equal(await action('add').isDisabled(), true);
    await page.waitForFunction(() => {
      const el = document.querySelector('#blockDesigner canvas');
      return el.getContext('2d').getImageData(el.width >> 1, el.height >> 1, 1, 1).data[0] === 170;
    });
    const center = await canvas.evaluate((el) => Array.from(el.getContext('2d').getImageData(el.width >> 1, el.height >> 1, 1, 1).data));
    assert.deepEqual(center, [170, 150, 115, 255]);
    await action('save').click();
    const native = await page.evaluate(() => saves[2]);
    assert.equal(native.manifest.renderer, 'cabin');
    assert.match(native.manifest.id, /^own_/);
    assert.deepEqual(portable(native.manifest), native.manifest);
    assert.deepEqual(errors, []);
    console.log('Block designer OK: vector and native preview, drag, undo, assets, formulas, JSON, save and archive round trip');
  } finally { await browser.close(); }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

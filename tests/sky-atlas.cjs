'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const isolatedStudio = require('./isolated-studio.cjs');

const folder = path.resolve(__dirname, '../content/panels/sky-atlas');
const output = path.resolve(__dirname, '../previews/worlds/sky-atlas');
const panel = {
  id: 'sky-atlas', title: 'Небесный атлас', description: 'Палитра неба, светила и атмосфера.',
  web: Object.fromEntries(['html', 'css', 'js'].map(kind => [kind, fs.readFileSync(path.join(folder, 'panel.' + kind), 'utf8')])),
  bindings: JSON.parse(fs.readFileSync(path.join(folder, 'bindings.json'), 'utf8')),
};

isolatedStudio(async ({ page, temp }) => {
  fs.mkdirSync(output, { recursive: true });
  await page.click('[data-tab=blocks]');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.evaluate(panel => BlockFiles.post('packs/export', { version: 1, id: 'atlas-test', title: 'Небесный атлас', panels: [panel] }, 'atlas-test.baypack'), panel),
  ]);
  const archive = path.join(temp, 'atlas-test.baypack');
  await download.saveAs(archive);
  await page.click('#blockPacks');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#packOpen')]);
  await chooser.setFiles(archive);
  await page.click('#packInstall');
  await page.locator('#packLibrary .bb-group button.primary').first().click();
  await page.waitForSelector('#packWebEnable');
  assert.equal(await page.locator('iframe.bp-frame').count(), 0);
  const before = await page.evaluate(() => JSON.stringify(BlockStudio.project()));
  await page.click('#packWebEnable');
  const frame = page.frameLocator('iframe.bp-frame');
  const atlas = frame.locator('.atlas');
  await atlas.waitFor();
  await frame.locator('[data-palette="natural"][aria-pressed="true"]').waitFor();
  assert.equal(await page.evaluate(() => JSON.stringify(BlockStudio.project())), before, 'a panel must not edit a scene on startup');
  await frame.locator('canvas').scrollIntoViewIfNeeded();
  const actual = page.frames().find(f=>f.url().endsWith('/blocks/panel-frame.html'));
  await actual.waitForFunction(()=>document.querySelector('canvas')?.getContext('2d').getImageData(1,1,1,1).data[3]===255);
  assert.equal(await frame.locator('canvas').evaluate(canvas => canvas.getContext('2d').getImageData(1, 1, 1, 1).data[3]), 255);
  const narrowWidth = await atlas.evaluate(element => element.getBoundingClientRect().width);
  assert.ok(narrowWidth >= 200 && narrowWidth <= 750, `Studio panel width: ${narrowWidth}`);
  await atlas.screenshot({ path: path.join(output, 'studio-default.png') });

  await frame.locator('[data-palette="copper"]').click();
  await page.waitForFunction(() => win.BayComposer.plan.items.get('sky').values.skyPalette === 'copper');
  await frame.locator('[data-light="sun"]').click();
  const handle = frame.locator('[data-body-handle="sun"]');
  const from = await handle.boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x - 26, from.y + 16, { steps: 5 });
  await page.mouse.up();
  await page.waitForFunction(() => win.BayComposer.plan.items.get('celestial').values.lightPosition === 'manual');
  const x = await page.evaluate(() => win.BayComposer.plan.items.get('celestial').values.sunX);
  await handle.press('Shift+ArrowRight');
  await page.waitForFunction(x => win.BayComposer.plan.items.get('celestial').values.sunX === Math.min(100, x + 5), x);

  await frame.locator('[data-light="moon"]').click();
  await frame.locator('[data-phase="0.25"]').click();
  await page.waitForFunction(() => {
    const v = win.BayComposer.plan.items.get('celestial').values;
    return v.body === 'moon' && v.moonPhase === 'manual' && v.moonPhaseValue === 0.25;
  });
  const slider = frame.locator('[data-setting="cloudCover"]');
  await slider.fill('0.76');
  await page.waitForFunction(() => {
    const v = win.BayComposer.plan.items.get('clouds').values;
    return v.cloudMode === 'manual' && v.cloudCover === 0.76;
  });
  await frame.locator('#weather').click();
  await page.waitForFunction(() => win.BayComposer.plan.items.get('clouds').values.cloudMode === 'weather');

  await frame.locator('[data-palette="manual"]').click();
  await frame.locator('#color-period').selectOption('night');
  await frame.locator('[data-stop="Top"]').fill('#20365a');
  await page.waitForFunction(() => win.BayComposer.plan.items.get('sky').values.nightTop === '#20365a');
  const beforeAudition = await page.evaluate(() => JSON.stringify(BlockStudio.project()));
  await frame.locator('#preview-period').selectOption('night');
  assert.match(await frame.locator('#panorama-label').textContent(), /ночь/);
  assert.equal(await page.evaluate(() => JSON.stringify(BlockStudio.project())), beforeAudition, 'audition must not alter the scene time');
  const aurora=frame.locator('[data-setting="auroraAlways"]');
  await aurora.scrollIntoViewIfNeeded();
  await aurora.click();
  await page.waitForFunction(() => win.BayComposer.plan.items.get('aurora').values.always === true);
  assert.equal(await page.locator('.bp-web-status').textContent(), '');
  for (const width of [240, 650]) {
    await page.locator('.bp-frame-box').evaluate((box, width) => {
      Object.assign(box.style, { position: 'fixed', inset: '12px auto auto 12px', width: `${width}px`, zIndex: '2147483000' });
    }, width);
    await atlas.evaluate(async () => { await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
    const measure = await atlas.evaluate(element => ({ width: element.clientWidth, overflow: element.scrollWidth - element.clientWidth }));
    assert.ok(measure.width >= width - 10 && measure.width <= width + 2, `Panel width ${width}`);
    assert.ok(measure.overflow <= 1, `No horizontal overflow at ${width}px`);
    await atlas.screenshot({ path: path.join(output, `studio-${width}.png`) });
  }
  await frame.locator('[data-palette="violet"]').click();
  await page.waitForFunction(() => win.BayComposer.plan.items.get('sky').values.skyPalette === 'violet');
  await atlas.screenshot({ path: path.join(output, 'studio-violet-night.png') });
  await page.locator('.bp-frame-box').evaluate(box=>box.removeAttribute('style'));
  await page.click('#packWebStop');
  await page.waitForSelector('iframe.bp-frame', { state: 'detached' });
  console.log('Atlas .baypack export, import, startup without writes, renderer input, sandbox stop, 240px and 650px passed.');
}).catch(error => { console.error(error); process.exitCode = 1; });

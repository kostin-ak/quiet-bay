'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const preview = pathToFileURL(path.resolve(__dirname, '../studio/studio.html')).href;
const bundledWorlds = ['attic', 'bay', 'dunes', 'orbit', 'rail', 'reef', 'town'];
const demos = [
  'Сейчас', 'Ужин', 'Снеговик', 'Уборка', 'Дрова', 'Погоня', 'Лиса', 'Заяц', 'Поезд',
  'Утки', 'Рыба', 'Шар', 'Змей', 'Хэллоуин', 'Салют', 'Весна', 'Лето', 'Штиль', 'Ветер',
  'Лёд', 'Осень', 'Закат', 'Сияние', 'Метель', 'Гроза', 'Туман', 'Виджеты',
];

async function checkScene(page, id, query) {
  const element = await page.locator('#scene-frame').elementHandle();
  const frame = await element.contentFrame();
  const expected = { template: id, ...query };
  await frame.waitForFunction((params) => {
    const url = new URLSearchParams(location.search);
    return Object.entries(params).every(([key, value]) => url.get(key) === value) &&
      typeof BayComposer !== 'undefined' && BayComposer.plan?.project?.id === params.template;
  }, expected);
  assert.equal(await frame.evaluate(() => BayComposer.diagnostics.issues.length), 0);
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 850 } });
    page.setDefaultTimeout(7500);
    const external = [];
    await page.route('**/settings.local.js', route => route.fulfill({ contentType: 'text/javascript', body: '' }));
    await page.route(/^https?:/, route => {
      external.push(new URL(route.request().url()).hostname);
      return route.abort();
    });
    await page.goto(preview);
    const world = page.locator('#world');
    const buttons = page.locator('#demos button');
    const choices = await world.locator('option').evaluateAll(options => options.map(option => option.value));
    const imported = await page.evaluate(() => [...window.BayBlocks.templates.keys()].sort());
    assert.deepEqual([...choices].sort(), imported);
    for (const id of bundledWorlds) assert.ok(choices.includes(id), 'Missing world ' + id);
    assert.deepEqual(await buttons.allTextContents(), demos);
    const noWidgets = { time: 'false', weather: 'false', date: 'false', spectrum: 'false' };
    await checkScene(page, 'bay', { forecast: 'clear', ...noWidgets });
    assert.equal(await buttons.first().getAttribute('aria-pressed'), 'true');

    for (const id of choices.filter(id => id !== 'bay')) {
      await world.selectOption(id);
      await checkScene(page, id, { season: '7', hour: '15', forecast: 'clear', ...noWidgets });
      assert.equal(await page.locator('#demos button[aria-pressed="true"]').count(), 0);
    }
    await page.getByRole('button', { name: 'Поезд', exact: true }).click();
    await checkScene(page, 'bay', { scene: 'train', forecast: 'clear', ...noWidgets });
    assert.equal(await world.inputValue(), 'bay');
    await page.getByRole('button', { name: 'Сияние', exact: true }).click();
    await checkScene(page, 'bay', { showAurora: '1', forecast: 'clear', ...noWidgets });
    await page.getByRole('button', { name: 'Виджеты', exact: true }).click();
    await checkScene(page, 'bay', { edit: 'true', forecast: 'clear', time: 'true', weather: 'true' });

    for (const width of [1366, 390, 320]) {
      await page.setViewportSize({ width, height: 800 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      const { width: w, height: h } = await page.locator('#scene-frame').boundingBox();
      assert.ok(Math.abs(w * 9 / 16 - h) < 1);
    }
    assert.deepEqual(external, []);
    console.log(`Offline preview OK: ${choices.length} worlds, ${demos.length} Bay demos, no network requests`);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

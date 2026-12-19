'use strict';
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const url = pathToFileURL(path.resolve(__dirname, '../docs/gallery/index.html')).href;
    for (const [lang, width] of [
      ['en', 1366],
      ['ru', 390],
    ]) {
      await page.setViewportSize({ width, height: 870 });
      await page.goto(url + '?lang=' + lang);
      const result = await page.evaluate(async () => {
        const images = [...document.querySelectorAll('.tile img')];
        for (const img of images) img.loading = 'eager';
        await Promise.all(images.map((i) => i.decode()));
        return [
          document.documentElement.lang,
          document.documentElement.scrollWidth,
          new Set(images.map((i) => i.src)).size,
          images.every((i) => i.alt && i.naturalWidth === 960 && i.naturalHeight === 540),
        ];
      });
      assert.deepEqual(result, [lang, width, 108, true]);
      await page.locator('#wildlife .tile').first().click();
      const before = await page.locator('#caption').textContent();
      await page.keyboard.press('ArrowRight');
      assert.notEqual(before, await page.locator('#caption').textContent());
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('dialog').isVisible(), false);
    }
    assert.deepEqual(errors, []);
    console.log('Gallery OK: 108 scenes, desktop and mobile, EN and RU');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

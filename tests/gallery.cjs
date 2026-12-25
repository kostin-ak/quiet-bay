'use strict';
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const { fileURLToPath, pathToFileURL } = require('node:url');
const path = require('node:path');
const vm = require('node:vm');

const originals = 108;
const builder = 109;
const titles = { en: 'Live wallpaper gallery', ru: 'Галерея живых обоев' };
const worlds = ['orbit', 'dunes', 'town', 'bay', 'mixes'];
const galleryDir = path.resolve(__dirname, '../docs/gallery');
const galleryUrl = pathToFileURL(path.join(galleryDir, 'index.html')).href;
const gallerySite = 'https://kostin-ak.github.io/scene-harbor/';
const repository = 'https://github.com/kostin-ak/scene-harbor';
const legacyAnchors = ['seasons', 'events', 'special', 'weather', 'holidays', 'stories', 'wildlife', 'details'];
const hasPlayer = existsSync(path.join(galleryDir, 'player/index.html'));

async function checkImages(page, lang, width) {
  const result = await page.evaluate(async () => {
    const images = [...document.querySelectorAll('.tile img')];
    const detailImages = images.filter((img) => img.closest('#builder'));
    const data = window.builderGallery;
    const lazy = images.every((img) => img.loading === 'lazy' && img.decoding === 'async');
    const fullSize = detailImages.map((thumb) => {
      const image = new Image();
      image.src = thumb.src.replace('-thumb.jpg', '.jpg');
      return image;
    });
    for (const img of images) img.loading = 'eager';
    await Promise.all([...images, ...fullSize].map((image) => image.decode()));
    return {
      lang: document.documentElement.lang,
      width: document.documentElement.scrollWidth,
      lazy,
      original: images.length - detailImages.length,
      thumbs: detailImages.length,
      expectedThumbnails: data.flatMap((world) => world.groups.flatMap((group) => group.shots)).length,
      unique: new Set(images.map((i) => i.src)).size,
      fullSize: fullSize.every((i) => i.naturalWidth === 960 && i.naturalHeight === 540),
      dimensions: images.every((img) => img.alt &&
        (img.src.endsWith('-thumb.jpg')
          ? img.naturalWidth === 480 && img.naturalHeight === 270
          : img.naturalWidth === 960 && img.naturalHeight === 540)),
    };
  });
  assert.ok(result.thumbs >= builder);
  assert.deepEqual(result, { lang, width, lazy: true, original: originals, thumbs: result.expectedThumbnails,
    expectedThumbnails: result.expectedThumbnails, unique: originals + result.expectedThumbnails, fullSize: true, dimensions: true });
}

async function checkBrowsing(page, lang) {
  assert.equal(await page.locator('#opening-title').textContent(), titles[lang]);
  assert.equal(await page.locator('.brand').innerText(), 'Scene Harbor');
  assert.equal(await page.title(), `Scene Harbor · ${lang === 'ru' ? 'Галерея живых обоев' : 'Live Wallpaper Gallery'}`);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), gallerySite + (lang === 'ru' ? '?lang=ru' : ''));
  assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), gallerySite + (lang === 'ru' ? '?lang=ru' : ''));
  assert.equal(await page.locator('meta[property="og:locale"]').getAttribute('content'), lang === 'ru' ? 'ru_RU' : 'en_US');
  assert.deepEqual(await page.locator('link[rel="alternate"]').evaluateAll((links) => links.map((a) => [a.hreflang, a.href])),
    [['en', gallerySite], ['ru', gallerySite + '?lang=ru'], ['x-default', gallerySite]]);
  assert.equal(await page.locator('#nav-bay').getAttribute('href'), '#seasons');
  assert.equal(await page.locator('#studio-guide').getAttribute('href'),
    repository + `/blob/main/docs/guide.${lang}.md`);
  assert.deepEqual(await page.locator('a[href$="/releases"]').evaluateAll((links) => links.map((a) => a.href)),
    [repository + '/releases', repository + '/releases']);
  for (const id of legacyAnchors) assert.equal(await page.locator('#' + id).count(), 1, `legacy #${id}`);
  const generated = await page.evaluate(() => window.builderGallery.map(({ id }) => id));
  for (const world of worlds) assert.ok(generated.includes(world));
  assert.deepEqual(await page.locator('.world-link').evaluateAll((links) => links.map((a) => a.hash)),
    generated.map((world) => '#world-' + world));
  assert.deepEqual(await page.locator('.world').evaluateAll((sections) => sections.map((s) => s.id)),
    generated.map((world) => 'world-' + world));
  const generatedTitles = await page.evaluate((lang) => window.builderGallery.map(({ title }) => title[lang === 'ru' ? 1 : 0]), lang);
  assert.deepEqual(await page.locator('.world-title').allTextContents(), generatedTitles);

  const newWorlds = {
    fjord: { en: 'Fjord Station', ru: 'Полустанок у фьорда' },
    reef: { en: 'Lantern Reef', ru: 'Фонарный риф' },
  };
  for (const [id, name] of Object.entries(newWorlds)) {
    if (generated.includes(id)) assert.equal(await page.locator(`#world-${id} .world-title`).textContent(), name[lang]);
  }

  await page.locator('#make-link').focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(galleryUrl + '?lang=' + lang + '#studio');
  await page.waitForFunction(() => document.querySelector('#chapters a[aria-current]')?.hash === '#studio');
  await page.waitForFunction(() => document.querySelector('#chapters a[lang]')?.hash === '#studio');

  await page.locator('#browse').focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(galleryUrl + '?lang=' + lang + '#builder');
  await page.locator('.world-link[href="#world-town"]').focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(galleryUrl + '?lang=' + lang + '#world-town');
  await page.waitForFunction(() => document.querySelector('#chapters a[aria-current]')?.hash === '#builder');

  const opposite = lang === 'en' ? 'ru' : 'en';
  const languageLink = page.locator('#chapters a[lang="' + opposite + '"]');
  await page.waitForFunction((lang) => document.querySelector('#chapters a[lang="' + lang + '"]').hash === '#world-town',
    opposite);
  await languageLink.click();
  await page.waitForURL(galleryUrl + '?lang=' + opposite + '#world-town');
  assert.equal(await page.locator('#opening-title').textContent(), titles[opposite]);
  await page.locator('#chapters a[lang="' + lang + '"]').click();
  await page.waitForURL(galleryUrl + '?lang=' + lang + '#world-town');

  if (generated.includes('fjord')) {
    await page.goto(galleryUrl + '?lang=' + lang + '#world-fjord');
    await page.waitForFunction((lang) => document.querySelector('#chapters a[lang="' + lang + '"]')?.hash === '#world-fjord',
      opposite);
    await languageLink.click();
    await page.waitForURL(galleryUrl + '?lang=' + opposite + '#world-fjord');
    assert.equal(await page.locator('#world-fjord .world-title').textContent(), newWorlds.fjord[opposite]);
    await page.goto(galleryUrl + '?lang=' + lang + '#world-town');
  }

  const clockwork = page.locator('.tile:has(img[src$="town-clockwork-thumb.jpg"])');
  await clockwork.focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#still-dialog').isVisible(), true);
  assert.match(await page.locator('#caption').textContent(), lang === 'ru' ? /Механизм часов/ : /Inside the clock/);
  assert.equal(await page.locator('#caption-detail').isVisible(), true);
  assert.match(await page.locator('#large').getAttribute('src'), /\/town-clockwork\.jpg$/);
  await page.locator('#large').evaluate((img) => img.decode());
  const before = await page.locator('#caption').textContent();
  await page.keyboard.press('ArrowRight');
  assert.notEqual(before, await page.locator('#caption').textContent());
  await page.keyboard.press('ArrowLeft');
  assert.equal(before, await page.locator('#caption').textContent());
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#still-dialog').isVisible(), false);
  assert.equal(await clockwork.evaluate((tile) => tile === document.activeElement), true);

  await page.locator('#wildlife .tile').first().click();
  const legacy = await page.locator('#caption').textContent();
  assert.equal(await page.locator('#caption-detail').isVisible(), false);
  await page.locator('#next').click();
  assert.notEqual(legacy, await page.locator('#caption').textContent());
  await page.locator('#exit').click();
  assert.equal(await page.locator('#still-dialog').isVisible(), false);

  assert.equal(await page.locator('#download').getAttribute('href'), repository + '/releases');

  await page.goto(galleryUrl + '?lang=' + lang + '#events');
  await page.waitForFunction((lang) => document.querySelector('#chapters a[lang="' + lang + '"]')?.hash === '#events',
    opposite);
  await page.locator('#chapters a[lang="' + opposite + '"]').click();
  await page.waitForURL(galleryUrl + '?lang=' + opposite + '#events');
}

function archiveWorlds(links) {
  const script = `
import io, json, sys, zipfile
from pathlib import Path
def worlds(path):
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None, path
        if path.suffix == '.bayscene':
            return [json.loads(archive.read('scene.json'))['id']]
        names = [name for name in archive.namelist() if name.startswith('scenes/') and name.endswith('.bayscene')]
        result = []
        for name in names:
            with zipfile.ZipFile(io.BytesIO(archive.read(name))) as scene:
                assert scene.testzip() is None, name
                result.append(json.loads(scene.read('scene.json'))['id'])
        return result
print(json.dumps({Path(arg).name: worlds(Path(arg)) for arg in sys.argv[1:]}))
`;
  return JSON.parse(execFileSync('python', ['-B', '-c', script, ...links.map(({ url }) => fileURLToPath(url))], { encoding: 'utf8' }));
}

function playerEvents(world) {
  assert.match(world, /^[a-z][a-z0-9_-]*$/);
  let data;
  const source = path.join(galleryDir, 'player', 'worlds', world, 'blocks.js');
  const window = { BayBlocks: { load: (manifest) => { data = manifest; } } };
  vm.runInNewContext(readFileSync(source, 'utf8'), { window }, { filename: source });
  const project = data.templates.find(({ id }) => id === world);
  assert.ok(project, `Missing player project ${world}`);
  const blocks = new Map(data.blocks.map(block => [block.id, block]));
  return new Set([
    ...(project.events || []).filter(event => event.enabled !== false).map(event => event.id),
    ...project.layers.filter(layer => layer.params?.useEvents !== false).flatMap(layer =>
      (blocks.get(layer.block)?.events || []).filter(event => event.enabled !== false).map(event => `${layer.id}/${event.id}`)),
  ]);
}

async function checkAllFrameTargets(page) {
  await page.goto(galleryUrl);
  const { frames, links, episodes, choices } = await page.evaluate(() => {
    const tiles = [...document.querySelectorAll('.tile')];
    const still = document.querySelector('#still-dialog');
    const launch = document.querySelector('#view-live');
    const large = document.querySelector('#large');
    const frames = tiles.map((tile, index) => {
      tile.click();
      const thumb = tile.querySelector('img').src;
      return { file: thumb.replace('-thumb.jpg', '.jpg'), opened: large.src, opensLive: !launch.hidden, scene: pictures[index].live };
    });
    still.close();
    const links = [...document.querySelectorAll('.world .scene-source')].map(link => ({ name: link.download, url: link.href }));
    const choices = Object.fromEntries(['world', 'light', 'weather', 'season'].map(key => [key,
      [...document.querySelector(`#live-${key}`).options].map(option => option.value)]));
    return { frames, links, choices, episodes: window.harborEpisodes };
  });
  assert.equal(frames.length, originals + builder);
  assert.equal(links.length, 8);
  const linkedNames = new Set(links.map(({ name }) => name));
  for (const { name, url } of links) {
    assert.match(name, /^[a-z][a-z0-9_-]*\.(?:bayscene|baypack)$/);
    assert.equal(url, new URL('player/downloads/' + name, galleryUrl).href);
  }
  const archives = hasPlayer ? archiveWorlds(links) : {};
  const worldProjects = new Map(choices.world.map(world => [world, hasPlayer ? playerEvents(world) : null]));
  const frameWorlds = new Set();
  for (const { file, opened, opensLive, scene } of frames) {
    assert.equal(opened, file);
    assert.ok(opensLive && scene, file);
    assert.ok(worldProjects.has(scene.world), file);
    frameWorlds.add(scene.world);
    for (const key of ['light', 'weather', 'season']) {
      if (scene[key]) assert.ok(choices[key].includes(scene[key]), `${file} has invalid ${key}`);
    }
    const preset = scene.episode && episodes[scene.world]?.[scene.episode];
    if (scene.episode) assert.ok(preset, `${file} uses an unknown episode: ${scene.episode}`);
    const events = worldProjects.get(scene.world);
    if (events && (preset?.event || Number.isFinite(preset?.at))) {
      assert.ok(events.has(scene.episode), `${file} uses an episode without a project event`);
    }
    const ownArchive = scene.world + '.bayscene';
    const archive = linkedNames.has(ownArchive) ? ownArchive : 'studies.baypack';
    assert.ok(linkedNames.has(archive), `${file} has no download`);
    if (hasPlayer) assert.ok(archives[archive].includes(scene.world), `${file} has no project in ${archive}`);
  }
  assert.deepEqual(frameWorlds, new Set(choices.world));
  return frames.length;
}

async function checkStillToLive(page, lang) {
  await page.goto(galleryUrl + '?lang=' + lang + '#world-town');
  const tile = page.locator('.tile:has(img[src$="town-clockwork-thumb.jpg"])');
  const launch = page.locator('#view-live');
  const frame = page.locator('#live-stage iframe');
  const live = page.frameLocator('#live-stage iframe');
  await tile.click();
  assert.equal(await page.locator('#still-dialog').isVisible(), true);
  assert.equal(await launch.textContent(), lang === 'ru' ? 'Оживить сцену' : 'Open live scene');
  await launch.click();
  assert.equal(await page.locator('#still-dialog').isVisible(), false);
  assert.equal(await page.locator('#live-dialog').isVisible(), true);
  assert.equal(await frame.getAttribute('src'), `player/index.html?world=town&lang=${lang}&light=dusk&weather=clear&season=summer&episode=show-clockwork`);
  if (hasPlayer) {
    const running = live.locator('html[data-world="town"][data-episode="show-clockwork"]');
    await running.waitFor({ state: 'attached' });
    assert.equal(await running.getAttribute('lang'), lang);
  }
  for (const paused of [false, true]) {
    if (paused) await page.locator('#live-pause').click();
    const clipped = await page.locator('.live-tools button:visible').evaluateAll(buttons =>
      buttons.filter(b => b.scrollWidth > b.clientWidth || b.scrollHeight > b.clientHeight ||
        b.clientWidth < 90).map(b => b.id));
    assert.deepEqual(clipped, [], 'Live controls must fit both languages');
  }
  await page.locator('#live-close').click();
  await frame.waitFor({ state: 'detached' });
  assert.equal(await tile.evaluate(el => el === document.activeElement), true);
  const link = page.locator('#world-town .scene-source');
  assert.equal(await link.textContent(), lang === 'ru' ? '↓ В Студию' : '↓ Edit in Studio');
  assert.equal(await link.getAttribute('href'), 'player/downloads/town.bayscene');
  if (hasPlayer) {
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
    assert.equal(download.suggestedFilename(), 'town.bayscene');
    assert.deepEqual(readFileSync(await download.path()), readFileSync(path.join(galleryDir, 'player/downloads/town.bayscene')));
    await download.delete();
  }
}

async function checkStoryWeather(page, lang) {
  if (!hasPlayer) return;
  await page.goto(galleryUrl + '?lang=' + lang + '#world-orbit');
  await page.locator('.tile:has(img[src$="orbit-autumn-thumb.jpg"])').click();
  await page.locator('#view-live').click();
  const weather = page.locator('#live-weather');
  const restore = page.locator('#live-restore');
  const running = page.frameLocator('#live-stage iframe').locator('html[data-world="orbit"][data-episode="squall"]');
  await running.waitFor({ state: 'attached' });
  assert.equal(await weather.inputValue(), 'storm');
  assert.equal(await restore.isVisible(), false);
  await weather.selectOption('clear');
  await restore.waitFor();
  assert.equal(await restore.textContent(), lang === 'ru' ? 'Вернуть условия сценария' : 'Restore story conditions');
  assert.match(await page.locator('#live-hint').textContent(), lang === 'ru' ? /Мир продолжает жить/ : /scene is still running/);
  await restore.click();
  const player = await (await page.locator('#live-stage iframe').elementHandle()).contentFrame();
  await player.waitForFunction(() => document.documentElement.dataset.episode === 'squall' &&
    BayComposer.plan?.env.weather === 'storm' && BayComposer.plan.signals.some(signal => signal.event.id === 'squall'));
  assert.equal(await weather.inputValue(), 'storm');
  assert.equal(await restore.isVisible(), false);
  await page.locator('#live-close').click();
}

async function checkLivePreview(page, lang, width) {
  const liveWorlds = ['orbit', 'dunes', 'town', 'bay', 'fjord', 'reef', 'attic','mixes'];
  const modal = page.locator('#live-dialog');
  const frame = modal.locator('iframe');
  const close = page.locator('#live-close');
  const launch = page.locator('#world-bay .live-launch');
  await page.setViewportSize({ width, height: width < 500 ? 340 : 800 });
  await page.goto(galleryUrl + '?lang=' + lang + '#world-bay');
  assert.equal(await frame.count(), 0);
  const generated = await page.evaluate(() => window.builderGallery.map(({ id }) => id));
  for (const id of liveWorlds) assert.ok(generated.includes(id), 'Missing live world ' + id);
  const buttons = await page.locator('.live-launch').evaluateAll(all => all.map(button => button.closest('.world').id));
  assert.deepEqual(buttons, generated.filter(id => liveWorlds.includes(id)).map(id => 'world-' + id));
  await launch.focus();
  await page.keyboard.press('Enter');
  await frame.waitFor({ state: 'attached' });
  assert.equal(await modal.isVisible(), true);
  assert.equal(await close.evaluate(el => el === document.activeElement), true);
  assert.equal(await frame.getAttribute('src'), `player/index.html?world=bay&lang=${lang}&light=day&weather=clear`);
  const size = await frame.boundingBox();
  assert.ok(Math.abs(size.width * 9 / 16 - size.height) < 1);
  assert.equal(await modal.evaluate(el => el.scrollWidth <= el.clientWidth), true);
  assert.match(await page.locator('#live-hint').textContent(), lang === 'ru' ? /башню или мост/ : /tower or the bridge/);
  const world = page.locator('#live-world');
  const light = page.locator('#live-light');
  const weather = page.locator('#live-weather');
  const values = (select) => select.locator('option').evaluateAll(options => options.map(option => option.value));
  assert.deepEqual(await values(world), ['orbit', 'dunes', 'town', 'bay', 'rail', 'reef', 'attic', 'oasismoon', 'lakestation','oasismarket','squareorbit']);
  assert.deepEqual(await values(light), ['dawn', 'day', 'dusk', 'night']);
  assert.deepEqual(await values(weather), ['clear', 'clouds', 'rain', 'storm', 'fog', 'snow']);
  await world.selectOption('rail');
  await light.selectOption('night');
  await weather.selectOption('storm');
  assert.equal(await frame.getAttribute('src'), `player/index.html?world=rail&lang=${lang}&light=night&weather=storm`);
  await page.evaluate(() => new Promise(resolve => {
    window.addEventListener('message', resolve, { once: true });
    window.postMessage('scene-harbor:close', '*');
  }));
  assert.equal(await modal.isVisible(), true);
  await close.click();
  await frame.waitFor({ state: 'detached' });
  assert.equal(await launch.evaluate(el => el === document.activeElement), true);

  const fjord = page.locator('#world-fjord .live-launch');
  await fjord.focus();
  await page.keyboard.press('Enter');
  assert.equal(await frame.getAttribute('src'), `player/index.html?world=rail&lang=${lang}&light=day&weather=clear`);
  if (hasPlayer) {
    await page.frameLocator('#live-stage iframe').locator('html[data-world="rail"]').waitFor({ state: 'attached' });
    for (const select of [world, light, weather, page.locator('#live-season'),page.locator('#live-episode'),
      page.locator('#live-replay'),page.locator('#live-pause'),page.locator('#live-share')]) {
      await page.keyboard.press('Tab');
      assert.equal(await select.evaluate(el => el === document.activeElement), true);
    }
    await page.keyboard.press('Tab');
    assert.equal(await frame.evaluate(el => el === document.activeElement), true);
  }
  await page.keyboard.press('Escape');
  await frame.waitFor({ state: 'detached' });
  assert.equal(await fjord.evaluate(el => el === document.activeElement), true);
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    const playerRequests = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (request) => {
      if (request.url().includes('/gallery/player/')) playerRequests.push(request.url());
    });
    await page.goto(galleryUrl);
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal(await page.locator('#opening-title').textContent(), titles.en);
    for (const [lang, width] of [
      ['en', 1366],
      ['ru', 1366],
      ['en', 390],
      ['ru', 390],
      ['ru', 320],
    ]) {
      await page.setViewportSize({ width, height: 870 });
      await page.goto(galleryUrl + '?lang=' + lang);
      await checkImages(page, lang, width);
      await checkBrowsing(page, lang);
    }
    assert.deepEqual(playerRequests, []);
    const frames = await checkAllFrameTargets(page);
    await checkLivePreview(page, 'en', 1366);
    await checkLivePreview(page, 'ru', 390);
    for (const lang of ['en', 'ru']) {
      await page.setViewportSize(lang === 'en' ? { width: 1366, height: 800 } : { width: 390, height: 700 });
      await checkStillToLive(page, lang);
      await checkStoryWeather(page, lang);
    }
    assert.deepEqual(errors, []);
    console.log(`Scene Harbor gallery OK: ${frames} frames, EN and RU, live stories and downloadable scenes`);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

const { chromium } = require('playwright-core'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  { spawn } = require('child_process'),
  assert = require('assert/strict');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bay-editor-'));
const root = path.resolve(__dirname, '..');
for (const file of fs.readdirSync(root))
  if (/\.(js|html|css|pyw|py)$/.test(file) || ['src','content','studio','scenarios','characters','blocks'].includes(file))
    fs.cpSync(path.join(root, file), path.join(tmp, file), { recursive: true });
fs.writeFileSync(path.join(tmp, 'settings.local.js'), 'window.BaySettings({});');
const fake = path.join(tmp, 'fake');
fs.mkdirSync(fake);
fs.writeFileSync(path.join(fake, '.quiet-bay'), '');
const server = spawn(
  'python',
  [
    '-u',
    '-c',
    "import runpy; from pathlib import Path; d=runpy.run_path('manager.pyw');s=d['make_server'](Path.cwd(),Path.cwd()/'fake');import threading;t=d['make_server'](Path.cwd(),Path.cwd()/'fake');threading.Thread(target=t.serve_forever,daemon=True).start();print(s.panel_url,t.panel_url);s.serve_forever()",
  ],
  { cwd: tmp, windowsHide: true },
);
server.stderr.pipe(process.stderr);
(async () => {
  let b;
  try {
    const [url, reopened] = await new Promise((resolve) =>
      server.stdout.once('data', (v) => resolve(String(v).trim().split(' '))),
    );
    b = await chromium.launch({ channel: 'msedge', headless: true });
    const p = await b.newPage({ timezoneId: 'Asia/Omsk', viewport: { width: 1440, height: 900 } });
    p.setDefaultTimeout(process.env.CI ? 12000 : 3500);
    const errors = [];
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().split('?')[0]);
    });
    await p.goto(url);
    await p.waitForTimeout(650);
    const shot = async (name) => {
      if (process.env.BAY_SHOTS)
        await p.screenshot({ path: path.join(process.env.BAY_SHOTS, name + '.jpg'), quality: 94 });
    };
    console.log(await p.locator('#category').innerText());
    await shot('editor');
    await p.keyboard.press('F1');
    await shot('hotkeys');
    await p.keyboard.press('Escape');
    await p.keyboard.press('Control+f');
    assert.ok(await p.locator('#search').evaluate((el) => el === document.activeElement));
    await p.keyboard.press('Escape');
    await p.keyboard.press('c');
    await p.selectOption('.cat-pane [name=breed]', 'fold');
    assert.equal(await p.inputValue('.cat-pane [name=fur]'), '#ffffff');
    await p.selectOption('.cat-pane [name=coat]', 'cream');
    await p.selectOption('.cat-pane [name=coat]', 'white');
    await p.click('.cat-pane [data-action=groom]');
    await p.waitForTimeout(130);
    await shot('cat-pane');
    await p.click('#catEdit');
    assert.equal(await p.inputValue('#actor'), 'cat');
    const x0 = await p.evaluate(() => route().points[index].x);
    await p.keyboard.press('Shift+ArrowRight');
    assert.equal(await p.evaluate(() => route().points[index].x), x0 + 10);
    await p.keyboard.press('Control+z');
    assert.equal(await p.evaluate(() => route().points[index].x), x0);
    await p.keyboard.press('Alt+1');
    console.log(await p.locator('#status').innerText(), await p.locator('.item').count());
    assert.equal(await p.locator('.item').count(), 1021);
    const click = (s) => p.locator(s).click();
    const measure = (id) =>
      p.locator('#' + id).evaluate((el) => (el.id === 'tray' ? el.offsetHeight : el.offsetWidth));
    const split = (id) => p.locator('.split[aria-controls="' + id + '"]');
    const widths = {};
    for (const id of ['library', 'side', 'tray']) {
      const original = await measure(id);
      const { x, y, width, height } = await split(id).boundingBox();
      const a = x + width / 2,
        b = y + height / 2;
      await p.mouse.move(a, b);
      await p.mouse.down();
      await p.mouse.move(a + (id === 'tray' ? 0 : id === 'side' ? -50 : 50), b - (id === 'tray' ? 50 : 0), {
        steps: 5,
      });
      await p.mouse.up();
      assert.equal(await measure(id), original + 50, id);
      widths[id] = original;
    }
    await p.goto(reopened);
    await p.waitForSelector('.item');
    await p.setViewportSize({ width: 1020, height: 720 });
    assert.ok((await p.locator('#center').boundingBox()).width >= 460);
    await p.setViewportSize({ width: 1440, height: 900 });
    await click('#fit');
    assert.equal(await p.locator('.split:visible').count(), 0);
    await click('#fit');
    for (const id in widths) {
      assert.equal(await measure(id), widths[id] + 50, id + ' persisted');
      await split(id).dblclick();
      assert.equal(await measure(id), widths[id], id + ' reset');
    }
    await split('side').press('ArrowLeft');
    assert.equal(await measure('side'), widths.side + 8);
    await split('side').press('Home');
    await click('[data-tab="screens"]');
    assert.equal(await p.locator('.split:visible').count(), 2);
    assert.equal(await p.locator('#physical-visit-choice option').count(), 411);
    await shot('screens');
    await click('[data-tab="scene"]');
    await p.selectOption('#category', 'Межэкранные');
    assert.equal(await p.locator('.item').count(), 301);
    await p.selectOption('#tripTheme', { index: 1 });
    assert.equal(await p.locator('.item').count(), 10);
    await p.locator('.item').first().click();
    await p.selectOption('#tripLeg', 'before');
    await p.waitForTimeout(350);
    assert.ok(await p.frames()[1].evaluate(() => World.active[0]?.startsWith('trip_')));
    await shot('trips');
    await p.selectOption('#tripLeg', 'homeAction');
    await p.selectOption('#category', 'Соседи');
    assert.equal(await p.locator('.item').count(), 100);
    await p.selectOption('#category', '');
    await click('[data-tab="yard"]');
    await click('#yardZoom');
    await click('#show_picking');
    await p.waitForTimeout(360);
    await shot('yard');
    await click('#editYard');
    assert.equal(await p.innerText('#caption'), 'Сбор урожая');
    await click('[data-tab="tree"]');
    await click('#treeZoom');
    await click('[data-decor="1"]');
    await p.selectOption('#top', 'snowflake');
    await p.selectOption('#glow', 'twinkle');
    await p.waitForTimeout(350);
    await shot('decor');
    assert.ok(await p.frames()[1].evaluate(() => previewState.tree));
    await click('[data-tab="scene"]');
    await click('[data-id="chapter_map"]');
    await click('#conditionsTab');
    assert.equal(await p.inputValue('#afterScene'), 'chapter_message');
    await p.selectOption('#afterScene', 'chapter_reward');
    assert.equal(await p.inputValue('#afterScene'), 'chapter_message');
    await click('[data-id="drizzle"]');
    await click('[data-lane="1"]');
    await click('#dress');
    await p.selectOption('#wear', 'raincoat');
    await p.selectOption('#clothSet', '1');
    await shot('clothes');
    await p.fill('#setName', 'Осень');
    await click('#saveSet');
    await click('[data-lane="0"]');
    await click('#dress');
    assert.equal(await p.inputValue('#wear'), 'auto');
    await click('[data-id="chase"]');
    assert.equal(await p.locator('.lane').count(), 2);
    await click('[data-lane="1"]');
    await click('#addLane');
    assert.equal(await p.locator('#actorPicker [data-actor]').count(), 25);
    await shot('actor-picker');
    await click('#skeleton');
    await shot('rig-picker');
    await click('#svgMode');
    await click('#exportRig');
    const dl = p.waitForEvent('download');
    await click('[data-actor="cat"]');
    const pack = await dl;
    assert.equal(pack.suggestedFilename(), 'cat.baychar');
    assert.deepEqual(
      fs.readFileSync(await pack.path()),
      fs.readFileSync(path.join(tmp, 'characters/cat.baychar')),
    );
    await click('#exportRig');
    await p.setInputFiles('#svgFile', {
      name: 'cat.baychar',
      mimeType: 'application/zip',
      buffer: fs.readFileSync(await pack.path()),
    });
    await p.waitForFunction(() => document.querySelector('#rigMessage').textContent.includes('занят'));
    const incoming = require('child_process').execFileSync(
      'python',
      [
        '-c',
        "from studio import baypack;import sys;from pathlib import Path;s=baypack.checked(Path('characters/hare.baychar').read_bytes());sys.stdout.buffer.write(baypack.pack(s.replace('data-id=\\\"hare\\\"','data-id=\\\"bunny\\\"')))",
      ],
      { cwd: tmp, windowsHide: true },
    );
    await p.setInputFiles('#svgFile', {
      name: 'bunny.baychar',
      mimeType: 'application/zip',
      buffer: incoming,
    });
    await p.waitForSelector('[data-actor="bunny"]');
    await p.setInputFiles('#svgFile', {
      name: 'test.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from(
        fs
          .readFileSync(path.join(root, 'characters/sources/fox.svg'), 'utf8')
          .replace('data-id="fox"', 'data-id="testfox"'),
      ),
    });
    await p.waitForSelector('[data-actor="testfox"]');
    assert.ok(fs.existsSync(path.join(tmp, 'characters/testfox.baychar')));
    await click('#actorPicker [data-actor="stag"]');
    assert.equal(await p.inputValue('#actor'), 'stag');
    await click('#rig');
    assert.ok(await p.isChecked('#rig'));
    await p.selectOption('#action', 'clip_listen');
    assert.equal(await p.inputValue('#action'), 'clip_listen');
    await p.selectOption('#action', 'walk');
    await click('#rig');
    await p.selectOption('#temper', 'curious');
    await p.selectOption('#antlers', 'velvet');
    assert.equal(await p.inputValue('#temper'), 'curious');
    assert.equal(await p.inputValue('#antlers'), 'velvet');
    await p.selectOption('#link', 'signal');
    await p.selectOption('#target', '1');
    await p.selectOption('#objectOp', 'carry');
    await p.selectOption('#objectItem', 'box');
    await click('#links');
    await shot('ensemble');
    await click('#run');
    await p.waitForTimeout(450);
    assert.ok(await p.frames()[1].evaluate(() => World.active.includes('chase')));
    await click('#run');
    await click('#reset');
    await click('[data-id="lookout"]');
    await click('#zoom');
    await p.waitForTimeout(200);
    await shot('map-detail');
    const scene = await p.locator('#canvas').boundingBox();
    const screenX = scene.x + scene.width * 0.47,
      screenY = scene.y + scene.height * 0.54;
    const project = async () => {
      const rect = await p.locator('#map').boundingBox();
      return [(screenX - rect.x) / rect.width, (screenY - rect.y) / rect.height];
    };
    const anchor = await project();
    await p.mouse.move(screenX, screenY);
    await p.mouse.wheel(0, -180);
    const previewFrame = p.frames()[1];
    await previewFrame.waitForFunction(
      () => document.querySelector('#land').getContext('2d').bayView?.zoom > 3,
    );
    const after = await project();
    assert.ok(after.every((f, i) => Math.abs(f - anchor[i]) < 0.001));
    await p.mouse.down({ button: 'middle' });
    await p.mouse.move(screenX + 35, screenY + 30, { steps: 3 });
    await p.mouse.up({ button: 'middle' });
    const moved = await project();
    assert.ok(moved.some((f, i) => Math.abs(f - after[i]) > 0.002));
    const worldPoint = await previewFrame.evaluate(() => {
      const v = document.querySelector('#land').getContext('2d').bayView;
      const x = (v.left + 0.47 * (v.right - v.left)) / 1920;
      return [BayEditor.mirror ? 1 - x : x, (v.top + 0.54 * (v.bottom - v.top)) / 1080];
    });
    assert.ok(worldPoint.every((f, i) => Math.abs(f - moved[i]) < 0.003));
    await click('#zoom');
    await click('#new');
    const rect = await p.locator('#map').boundingBox();
    await p.mouse.click(rect.x + rect.width * 0.64, rect.y + rect.height * 0.83);
    await p.mouse.move(rect.x + rect.width * 0.64, rect.y + rect.height * 0.83);
    await p.mouse.down();
    await p.mouse.move(rect.x + rect.width * 0.57, rect.y + rect.height * 0.87, { steps: 6 });
    await p.mouse.up();
    assert.ok(Math.abs(+(await p.inputValue('#px')) - 1094) < 5);
    await p.selectOption('#action', 'wave');
    await p.locator('circle[data-pt="1"]').click({ button: 'right' });
    await p.selectOption('#localkey', 'kind');
    await p.selectOption('#localvalue', 'clear');
    await shot('point');
    await click('#done');
    await click('#zoom');
    await click('#zoom');
    await click('#undo');
    await click('#redo');
    const download = p.waitForEvent('download');
    await click('#export');
    const json = await (await download).path();
    await p.setInputFiles('#file', json);
    await p.waitForFunction(() => document.querySelectorAll('[data-id^="user_"]').length === 2);
    await click('#undo');
    await click('#conditionsTab');
    await click('#condition');
    await p.selectOption('#k0', 'hour');
    await p.selectOption('#op0', 'gte');
    await p.selectOption('#v0', '5');
    await click('#run');
    await p.waitForTimeout(400);
    console.log('active', await p.frames()[1].evaluate(() => World.active));
    assert.ok(await p.frames()[1].evaluate(() => World.active.some((id) => id.startsWith('user_'))));
    assert.ok(await p.isVisible('#seek'));
    await p.locator('#seek').evaluate((el) => {
      el.value = 3;
      el.dispatchEvent(new Event('input'));
    });
    await click('#run');
    await click('[data-tab="style"]');
    await p.waitForTimeout(200);
    await p.locator('.style-card').nth(4).click();
    await p.waitForTimeout(300);
    await p.fill('#paletteName', 'Сумерки');
    await click('#storePalette');
    await shot('styles');

    await click('[data-tab="widgets"]');
    await p.waitForTimeout(200);
    await shot('widgets');
    await p.locator('.wp-list input').first().click();
    await click('[data-tab="weather"]');
    await click('#preset5');
    assert.equal(await p.frames()[1].evaluate(() => previewState.holiday), 'pumpkins');
    await click('#hallowOptions summary');
    await p.selectOption('#costume', 'vampire');
    await p.frames()[1].waitForFunction(() => Wardrobe.resolve(previewState).costume === 'vampire');
    await p.selectOption('#costume', 'auto');
    await p.fill('#pumpkincount', '12');
    await p.press('#pumpkincount', 'Tab');
    await p.frames()[1].waitForFunction(() => previewState.pumpkincount === 12);
    await click('#hallowOptions summary');
    assert.equal(await p.inputValue('#auroranights'), '3');
    await click('#preset4');
    assert.ok(await p.frames()[1].evaluate(() => previewState.lights));
    await click('#live');
    assert.ok(!(await p.frames()[1].evaluate(() => previewState.previewAurora)));
    const requests = [];
    await p.route('https://services.swpc.noaa.gov/**', (route) => {
      requests.push(route.request().url());
      return route.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    await p.selectOption('#auroramode', 'real');
    assert.ok(await p.isDisabled('#auroranights'));
    await p.waitForFunction(() =>
      document.querySelector('#magneticStatus').textContent.includes('Нет свежей карты'),
    );
    assert.equal(requests.length, 2);
    await click('#locationOptions summary');
    await p.fill('#latitude', '65.25');
    await p.press('#latitude', 'Tab');
    await p.frames()[1].waitForFunction(() => previewState.latitude === 65.25);
    await p.fill('#latitude', '');
    await p.press('#latitude', 'Tab');
    await p.selectOption('#auroramode', 'sim');
    await p
      .frames()[1]
      .waitForFunction(() => previewState.latitude === 54.99 && previewState.auroramode === 'sim');
    assert.ok(await p.isEnabled('#auroranights'));
    await p.selectOption('#flashStyle', 'bolt');
    await click('#strike');
    await p.waitForTimeout(160);
    assert.equal(await p.frames()[1].evaluate(() => previewState.kind), 'storm');
    await p.selectOption('#forecastOpt', 'storm');
    const [savedProfile] = await Promise.all([
      p.waitForResponse(r=>r.request().method()==='POST' && new URL(r.url()).pathname==='/api/settings'),
      click('#save')
    ]);
    assert.equal(savedProfile.status(),200);
    assert.ok((await savedProfile.json()).installed);
    console.log(await p.locator('#status').innerText());
    const saved = JSON.parse(
      fs.readFileSync(path.join(tmp, 'settings.local.js'), 'utf8').trim().slice(19, -2),
    );
    assert.equal(saved['*'].forecast, 'storm');
    assert.ok(saved['*'].theme.preset);
    assert.equal(saved['*'].widgets.time, false);
    assert.equal(
      Object.entries(saved['*'].rules).find(([id]) => id.startsWith('user_'))[1].route.points[1].action,
      'wave',
    );
    assert.equal(saved['*'].rules.drizzle.cast[0].outfit.raincoat.set, 1);
    assert.equal(saved['*'].ornaments.top, 'snowflake');
    assert.equal(saved['*'].palettes.length, 1);
    assert.deepEqual(
      fs.readFileSync(path.join(tmp, 'settings.local.js')),
      fs.readFileSync(path.join(fake, 'settings.local.js')),
    );
    const desktop = await b.newPage();
    await desktop.goto(require('url').pathToFileURL(path.join(tmp, 'index.html')).href);
    await desktop.waitForFunction(() => World.ids.length === 1022);
    assert.ok(await desktop.evaluate(() => !!Display.prefs.theme.preset && !Display.prefs.widgets.time));
    assert.ok(await desktop.evaluate(() => BayRigs.models.has('testfox') && !BayRigs.errors.length));
    assert.match(fs.readFileSync(path.join(fake, 'characters.js'), 'utf8'), /testfox/);
    assert.match(fs.readFileSync(path.join(fake, 'characters.js'), 'utf8'), /bunny/);
    await desktop.close();
    await p.reload();
    await p.waitForSelector('[data-id^=user_]');
    await click('[data-id="train"]');
    await p.fill('#amount', '7');
    await p.press('#amount', 'Tab');
    await p.selectOption('#traffic', 'pair');
    await p.selectOption('#trainType', 'steam');
    await p.fill('#cars', '5');
    await p.press('#cars', 'Tab');
    await shot('railway');
    await click('#addLane');
    await click('#actorPicker [data-actor="resident"]');
    assert.equal(await p.inputValue('#actor'), 'resident');
    await click('#run');
    await p.waitForTimeout(360);
    assert.ok(await p.frames()[1].evaluate(() => World.active.includes('train')));
    await click('#run');
    await click('[data-id="fox"]');
    await p.fill('#velocity', '90');
    await p.press('#velocity', 'Enter');
    await click('#run');
    await p.waitForTimeout(350);
    assert.deepEqual(errors, []);
    console.log('Studio OK');
  } finally {
    await b?.close();
    if (server.exitCode === null) {
      const exit = new Promise((resolve) => server.once('exit', resolve));
      server.kill();
      await exit;
    }
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 4 });
  }
})().catch((e) => {
  console.error(e.message.split('?')[0]);
  process.exitCode = 1;
});

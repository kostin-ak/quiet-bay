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

    await p.click('#charactersOpen');
    await p.selectOption('#dSelect', 'cat');
    await p.waitForTimeout(120);
    await shot('designer');
    const stage = await p.locator('#designer canvas').boundingBox();
    await p.mouse.move(stage.x + 100, stage.y + 120);
    await p.mouse.wheel(0, -230);
    await p.waitForTimeout(80);
    assert.notEqual(await p.innerText('#dFit'), '100%');
    await p.mouse.down();
    await p.mouse.move(stage.x + 230, stage.y + 150, { steps: 5 });
    await p.mouse.up();
    await p.click('#dFit');
    await p.fill('#dX', '16');
    await p.press('#dX', 'Tab');
    await p.click('#dUndo');
    assert.equal(await p.inputValue('#dX'), '13');
    await p.click('#dRedo');
    assert.equal(await p.inputValue('#dX'), '16');
    await p.click('[data-mode="look"]');
    await p.mouse.click(stage.x + stage.width / 2, stage.y + stage.height * 0.6);
    await shot('designer-look');
    await p.click('[data-mode="motion"]');
    await p.click('#rcCreate');
    await p.click('#rcAdd');
    await p.waitForTimeout(80);
    const scale = Math.min((stage.width * 0.77) / 80, (stage.height * 0.73) / 46);
    const sx = stage.x + stage.width / 2 + 16 * scale,
      sy = stage.y + stage.height / 2;
    await p.mouse.move(sx, sy);
    await p.mouse.down();
    await p.mouse.move(sx + 3 * scale, sy - 2 * scale, { steps: 4 });
    await p.mouse.up();
    await p.waitForTimeout(80);
    assert.ok(+(await p.inputValue('#rcX')) > 2);
    await p.click('#dUndo');
    assert.equal(+(await p.inputValue('#rcX')), 0);
    await p.fill('#rcAngle', '30');
    await p.press('#rcAngle', 'Tab');
    await p.click('#rcPreview');
    await p.waitForTimeout(200);
    await p.click('#rcPreview');
    await shot('designer-motion');
    await p.click('[data-mode="habits"]');
    await p.selectOption('#dTemper', 'bold');
    await p.fill('#dName', 'Пушок');
    await p.click('#dCopy');
    await p.waitForSelector('#dSave:visible');
    const actor = await p.inputValue('#dSelect');
    assert.ok(actor.startsWith('own_'));
    await p.fill('#dName', 'Снежок');
    await p.click('#dSave');
    await p.waitForFunction(() => document.querySelector('#dSave').disabled);
    await p.click('#dClose');
    await p.reload();
    await p.waitForSelector('[data-id="fox"]');
    await p.click('#charactersOpen');
    await p.selectOption('#dSelect', actor);
    assert.equal(await p.inputValue('#dName'), 'Снежок');
    assert.equal(await p.inputValue('#dX'), '16');
    await p.click('[data-mode="motion"]');
    await p.selectOption('#rcClip', 'take1');
    await p.click('#dClose');
    console.log('Designer OK', actor);
    assert.deepEqual(errors, []);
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

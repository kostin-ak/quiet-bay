'use strict';
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const out = path.resolve(__dirname, '../docs/gallery/images');
const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 }, timezoneId: 'Asia/Omsk' });
    await page.route('https://**/*', (r) => r.abort());
    await page.route('**/settings.local.js*', (r) =>
      r.fulfill({ contentType: 'application/javascript', body: 'window.BaySettings({});' }),
    );
    await page.addInitScript(() => {
      let seed = 14;
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url + '?editor=1&forecast=clear');
    async function capture(name, month, time, forecast = 'clear', festival = 'none') {
      const stamp = await page.evaluate(
        ({ month, time }) => {
          const date = new Date(2026, month - 1, 15, 13);
          if (time === 'night') date.setHours(0, 30);
          if (time === 'dawn' || time === 'dusk') {
            const am = time === 'dawn';
            for (let n = 0; n < 720; n++) {
              date.setHours(am ? 0 : 12, n);
              const alt = Almanac.sun(date, Bay.defaults.latitude, Bay.defaults.longitude).altitude;
              if (am ? alt >= 0.5 : alt <= -4.1) break;
            }
          }
          if (time === 'evening') date.setHours(20, 30);
          return +date;
        },
        { month, time },
      );
      await page.clock.setFixedTime(new Date(stamp));
      await page.goto(
        url +
          '?editor=1&forecast=' +
          forecast +
          '&festival=' +
          festival +
          (name === 'special-aurora' ? '&showAurora=1' : ''),
      );
      await page.addStyleTag({ content: '.widget {display:none!important}' });
      await page.waitForTimeout(320);
      if (forecast === 'storm') {
        await page.evaluate(() => {
          wallpaperPropertyListener.setPaused(true);
          const c = document.querySelector('#motion').getContext('2d');
          Lightning.test();
          Lightning.draw(c, previewState, 1, 0);
          Lightning.draw(c, previewState, 1.06, 0.06);
          Lightning.light(c, previewState);
        });
      }
      await page.evaluate(() => wallpaperPropertyListener.setPaused(true));
      const info = await page.evaluate(() => [
        previewState.month,
        previewState.kind,
        previewState.holiday,
        previewState.night.toFixed(2),
        previewState.auroraStrength,
      ]);
      console.log(name, info);
      await page.screenshot({ path: path.join(out, name + '.jpg'), quality: 91 });
    }
    const requested = new Set(process.argv.slice(2));
    if (!requested.size) {
      for (const [season, month] of Object.entries({ spring: 5, summer: 7, autumn: 10, winter: 1 }))
        for (const time of ['dawn', 'day', 'dusk', 'night']) await capture(season + '-' + time, month, time);
      await capture('special-storm', 7, 'night', 'storm');
      await capture('special-halloween', 10, 'evening', 'clear', 'pumpkins');
      await capture('special-aurora', 2, 'night');
      await capture('special-christmas', 12, 'evening', 'snow', 'winter');
    }
    const matrices = require('./gallery-scenes.cjs');
    const catalogue = new Map((await page.evaluate(() => World.catalog())).map(s=>[s.id,s]));
    const forMonth = month => ['winter','spring','summer','autumn'][Math.floor(month % 12 / 3)];
    for (const group of matrices) {
      for (const row of group.rows)
        for (const cell of row.cells) {
          const { file, shot } = cell;
          delete cell.shot;
          if(group.id==='weather') {
            cell.live={world:'bay',weather:shot[2],light:shot[1],season:forMonth(shot[0])};
          } else {
            const d=catalogue.get(file);
            const [month,hour,weather='clear']=d.sample;
            const light=hour<5||hour>=21?'night':hour<8?'dawn':hour>=18?'dusk':'day';
            cell.live={world:'bay',episode:file,light,weather,season:forMonth(month)};
            const [,x,y,z]=shot;
            cell.preset={month,focus:[x,y,Math.round(Math.min(z*.73,5)*10)/10]};
            if(d.festival)cell.preset.festival=d.festival;
          }
          if (requested.size && !requested.has(file)) continue;
          if (group.id === 'weather') {
            await capture(file, ...shot);
            continue;
          }
          await page.evaluate(() => BayEditor.camera(1, 0, 0));
          await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
          const [seconds, x, y, z] = shot;
          const info = await page.evaluate(
            ({ file, seconds, x, y, z }) => {
              wallpaperPropertyListener.setPaused(false);
              const d = World.catalog().find((v) => v.id === file);
              if (!d) throw Error(file);
              const [season, hour, forecast = 'clear'] = d.sample;
              BayEditor.set(
                { forecast, season, hour, festival: d.festival || 'none', happenings: true },
                file,
              );
              wallpaperPropertyListener.setPaused(true);
              const c = document.createElement('canvas').getContext('2d');
              c.canvas.width = 480;
              c.canvas.height = 270;
              c.scale(0.25, 0.25);
              for (let i = 0; i < seconds * 8; i++) {
                World.update(previewState, 0.125);
                c.clearRect(0, 0, 1920, 1080);
                World.paint(c, previewState, 0.125);
              }
              BayEditor.camera(z, (0.5 - x / 1920) * z, (0.5 - y / 1080) * z);
              return World.active.includes(file);
            },
            { file, seconds, x, y, z },
          );
          if (!info) throw Error('Inactive: ' + file);
          await page.evaluate(
            () =>
              new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
          );
          await page.screenshot({ path: path.join(out, file + '.jpg'), quality: 91 });
        }
      console.log('Captured', group.id);
    }
    fs.writeFileSync(
      path.join(out, '../matrices.js'),
      'window.matrices = ' + JSON.stringify(matrices, null, 2) + ';\n',
    );
    if (errors.length) throw Error(errors.join('\n'));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

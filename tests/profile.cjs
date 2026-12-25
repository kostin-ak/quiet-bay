// node tests/profile.cjs <baseline directory> [forecast] [runs] [scene]
// Two independent headless Edge pages, using only this browser's process IDs.
const { chromium } = require('playwright-core');
const path = require('node:path'),
  { pathToFileURL } = require('node:url');
const exec = require('node:util').promisify(require('node:child_process').execFile);
const root = path.resolve(__dirname, '..');
const forecast = encodeURIComponent(process.argv[3] || 'clouds');
const scenario = encodeURIComponent(process.argv[5] || 'train');
async function run(i,settle=1200) {
  if (!process.argv[2]) throw Error('Pass the baseline directory');
  const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-gpu'] });
  try {
    const session = await b.newBrowserCDPSession();
    const gpu = (await session.send('SystemInfo.getInfo')).gpu;
    console.log(gpu.devices[0].deviceString, gpu.featureStatus.gpu_compositing);
    const pages = await Promise.all(
      [2560, 1920].map((width) => b.newPage({ timezoneId: 'Asia/Omsk', viewport: { width, height: (width * 9) / 16 } })),
    );
    const errors = [];
    for (const p of pages) {
      p.on('pageerror', (err) => errors.push(err.message));
      await p.route('**/settings.local.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.BaySettings({});'}));
      await p.route(/^https?:/,r=>r.abort());
      await p.addInitScript(() => {
        let n = 4321;
        Math.random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
        const clear = CanvasRenderingContext2D.prototype.clearRect;
        window.count = 0;
        CanvasRenderingContext2D.prototype.clearRect = function (...a) {
          if (this.canvas.id === 'motion') window.count++;
          return clear.apply(this, a);
        };
      });
    }
    {
      const old = i % 4 === 0 || i % 4 === 3;
      const base = old ? path.resolve(process.argv[2]) : root;
      await Promise.all(
        pages.map(async (p, k) => {
          const url = pathToFileURL(path.join(base, 'index.html')).href;
          await p.goto(
            url +
              '?forecast=' +
              forecast +
              `&season=12&hour=14&scene=${scenario}&view=` +
              (k ? 'mirror' : 'normal'),
          );
          if (scenario === 'train') {
            // Different versions consume random numbers in different orders.
            // Compare the same service, direction, number of cars and speed.
            await p.evaluate(() => {
              const train = { traffic: 'right', amount: 4, fleet: ['express'], pace: 26 };
              BayEditor.set({ rules: { train } }, 'train');
              window.count = 0;
            });
          }
          await p.waitForFunction(() => window.count >= 24);
          if (!(await p.evaluate((id) => World.active.includes(id), decodeURIComponent(scenario))))
            throw Error('Missing scene: ' + scenario);
        }),
      );
      // A detached initial tab can leave a short-lived spare renderer in CDP.
      // Measure a stable set of live processes rather than accepting a PID
      // disappearance half-way through the measurement.
      const processes = async()=> (await session.send('SystemInfo.getProcessInfo')).processInfo;
      const warm=await processes();
      await new Promise(resolve=>setTimeout(resolve,settle));
      const ids = (await processes()).filter(p=>warm.some(a=>a.id===p.id && a.type===p.type))
        .map((p) => p.id)
        .filter((id) => id > 0);
      const ticks = () => Promise.all(pages.map((p) => p.evaluate(() => [window.count, performance.now()])));
      const start = await ticks();
      const { stdout } = await exec(
        'powershell.exe',
        [
          '-NoProfile',
          '-Command',
          `. ./tests/gpu.ps1; $processIds=@(${ids.join(',')}); Measure-BayWindow sample 5|Select-Object cpu,gpu,MHz,W|ConvertTo-Json -Compress`,
        ],
        { cwd: root, windowsHide: true },
      );
      const end = await ticks();
      const fps = start.map(([c, t], k) => +((1000 * (end[k][0] - c)) / (end[k][1] - t)).toFixed(1));
      console.log(
        base === root && path.resolve(process.argv[2]) === root ? 'current' : old ? 'before' : 'after',
        scenario,
        forecast,
        stdout.trim(),
        'fps',
        fps,
      );
      if (errors.length || fps.some((f) => f < 22)) throw Error('Invalid sample ' + errors.join(','));
    }
  } finally {
    await b.close();
  }
}
async function main() {
  for (let i = 0; i < Number(process.argv[4] || 4); i++) {
    for(let attempt=0;;attempt++) {
      try { await run(i,1200+attempt*2600);break; }
      catch(error) {
        if(attempt>=2||!error.stderr?.includes('Wallpaper processes changed'))throw error;
        // Never mix measurements from different sets of browser processes.
        // Restart the whole sample with a longer settling period.
        console.warn('Discarded a sample because an Edge process closed, retrying');
      }
    }
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const studio = require('./isolated-studio.cjs');

const types = ['express', 'local', 'freight', 'night', 'steam'];
const paints = ['#d4554e', '#81bf87', '#d2a35a', '#987cce', '#8d785f'];
const offsets = [-330, -164, 0, 166, 331];
const project = {
  version: 1, id: 'rail-test', title: 'Пять железнодорожных линий', background: '#142139',
  layers: types.flatMap((type, i) => [
    { id: `rail-${type}`, block: 'rail-line', y: offsets[i],
      params: i % 2 ? { bendA: -92, bendB: 49, endY: -12 } : { bendA: 72, bendB: -50, endY: 15 } },
    { id: type, block: `train-${type}`, parent: `rail-${type}`,
      params: { mode: 'manual', progress: 0.53, cars: i + 1, course: i % 2 ? 'west' : 'east', bodyColor: paints[i], plume: false, headlight: false } },
  ]),
  events: [],
};

const service = {
  ...project, id: 'rail-service', title: 'Диспетчерский рейс',
  layers: [...project.layers.map(layer => ['express', 'local'].includes(layer.id) ?
    { ...layer, params: { ...layer.params, mode: 'service', pace: 60, cars: 1, inherit: false } } : layer),
  { id: 'dispatch', block: 'stories', params: { bind_train: 'rail-express' } }],
  rules: { train: { delay: 90, traffic: 'pair', fleet: ['express', 'local'], pace: 20, amount: 7 } },
  events: [{ id: 'leave', title: 'Выход пары поездов', trigger: 'load', offset: 1.1, duration: 0.8,
    actions: [{ target: 'dispatch', command: 'story', args: { id: 'train' }, start: 0, end: 0.8 }] }],
};

function pixelReport() {
  const plan = BayComposer.plan;
  const canvas = document.createElement('canvas');
  canvas.width = 385; canvas.height = 590;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  const measure = (e, t = 0, setup = {}) => {
    if (typeof e === 'string') e = plan.items.get(e);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 385, 590);
    c.translate(-615, -300);
    const values = { ...e.values, ...setup.values };
    const state = Object.assign(Object.create(e.state), setup.state);
    BayEngine.renderers.get(e.block.renderer).draw(c, { ...e, state, values, parent: setup.detach ? null : e.parent }, t, 0);
    const data = c.getImageData(0, 0, 385, 590).data;
    let pixels = 0, left = 9999, top = 9999, right = 0, bottom = 0, sumX = 0, sumY = 0, rgb = 0, key = 2166136261;
    const columns = Array.from({ length: 385 }, () => [0, 0]);
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 12) continue;
      const x = (i / 4) % 385, y = Math.floor(i / 4 / 385);
      pixels++;
      left = Math.min(left,x); top = Math.min(top,y); right = Math.max(right,x); bottom = Math.max(bottom,y);
      sumX += x; sumY += y; rgb += data[i] - data[i + 2];
      columns[x][0] += y; columns[x][1]++;
      key = Math.imul(key ^ i, 16777619) ^ (data[i] << 16 | data[i + 1] << 8 | data[i + 2]);
    }
    return { pixels, left, top, right, bottom, x: sumX / pixels, y: sumY / pixels, redBias: rgb / pixels, key,
      railY: [60, 170, 286].map(x => columns[x][0] / columns[x][1]) };
  };

  const specimens = plan.entries.filter(e => e.block.renderer === 'train');
  const flat = { startY: 0, endY: 0, bendA: 0, bendB: 0, cars: 0, mode: 'timetable', depart: 0, period: 40, pace: 41, parallel: false };
  const straight = (time, values) => measure('express', time, { detach: true, values: { ...flat, ...values } });
  return {
    roster: specimens.map(e => [e.item.id, e.values.type, e.values.bodyColor, e.values.cars, e.parent.item.id, measure(e)]),
    rails: ['rail-express','rail-local'].map(id => measure(id)),
    east: [straight(3.4, { course: 'east' }), straight(6.1, { course: 'east' })],
    west: [straight(3.4, { course: 'west' }), straight(6.1, { course: 'west' })],
    alternate: [straight(3.4, { course: 'alternate' }), straight(43.4, { course: 'alternate' })],
    wagons: [straight(6, { cars: 0 }), straight(6, { cars: 3 })],
    color: ['#ff3322', '#3344ff'].map(bodyColor => straight(4.5, { bodyColor })),
    bend: [measure('express'), measure('express', 0, { detach: true })],
    offset: [straight(4.5, { offsetY: 0 }), straight(4.5, { offsetY: 45 })],
    fog: [true,false].map(closedFog => measure('night', 0, { state: { kind: 'fog' }, values: { closedFog } })),
    plume: [false,true].map(plume => measure('steam', 0, { values: { plume } })),
    headlights: [false,true].map(headlight => measure('express', 0, { state: { lit: 1 }, values: { headlight } })),
  };
}

function serviceDraws() {
  if (!World.active.includes('train')) return false;
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  c.canvas.width = 360; c.canvas.height = 230;
  return ['express', 'local'].every(id => {
    const e = BayComposer.plan.items.get(id);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 360, 230);
    c.translate(-628, -498);
    Railway.paint(c, e.state, 0, e);
    return c.getImageData(0, 0, 360, 230).data.some((value, i) => i % 4 === 3 && value > 60);
  });
}

studio(async ({ page, temp, browser }) => {
  const shots = path.resolve(__dirname, '../previews/worlds/trains');
  fs.mkdirSync(shots, { recursive: true });
  const scenarios = [];
  const record = message => { if (message.text().includes('Scenario disabled: train')) scenarios.push(message.text()); };
  page.on('console', record);
  await page.click('[data-tab=blocks]');
  await page.evaluate(project => {
    BlockStudio.replace(project);
    win.BayEditor.set({ project, view: 'normal', forecast: 'clear', hour: 12, season: 7 }, '', 1);
  }, project);
  const frame = page.frames().find(frame => frame.url().includes('index.html'));
  await frame.waitForFunction(() => BayComposer.plan?.project.id === 'rail-test');
  assert.deepEqual(await frame.evaluate(() => BayComposer.diagnostics.issues), []);
  const result = await frame.evaluate(pixelReport);
  assert.deepEqual(result.roster.map(([id, type, color, cars, parent]) => [id, type, color, cars, parent]),
    types.map((type, i) => [type, type, paints[i], i + 1, `rail-${type}`]));
  assert.ok(result.roster.every(([, , , , , stats]) => stats.pixels > 600));
  assert.equal(new Set(result.roster.map(([, , , , , stats]) => stats.key)).size, types.length);
  assert.ok(result.east[1].x - result.east[0].x > 85 && result.west[0].x - result.west[1].x > 85, 'opposite direction motion');
  assert.ok(result.alternate[1].x - result.alternate[0].x > 55, 'repeating alternation');
  assert.ok(result.wagons[1].pixels > result.wagons[0].pixels * 2.6, 'wagon count changes rendered length');
  assert.ok(result.color[0].redBias > result.color[1].redBias + 26, 'independent livery changes pixels');
  assert.ok(Math.abs(result.rails[0].railY[0] - result.rails[1].railY[0]) > 38, 'different route splines');
  assert.ok(result.bend[0].bottom - result.bend[0].top > result.bend[1].bottom - result.bend[1].top + 5 &&
    Math.abs(result.bend[0].y - result.bend[1].y) > 4, 'parent curve bends and shifts the train');
  assert.ok(Math.abs(result.offset[1].y - result.offset[0].y - 45) < 1, 'lane offset');
  assert.equal(result.fog[0].pixels, 0);
  assert.ok(result.fog[1].pixels > 600);
  assert.ok(result.plume[1].pixels > result.plume[0].pixels, 'steam plume toggle');
  assert.ok(result.headlights[1].pixels > result.headlights[0].pixels, 'night headlight toggle');
  await frame.locator('#landscape').screenshot({ path: path.join(shots, 'five-trains.png') });

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.evaluate(project => BlockFiles.post('scenes/wallpaper', { project }, 'trains.zip'), service),
  ]);
  const zip = path.join(temp, 'trains.zip'), unpacked = path.join(temp, 'trains-export');
  await download.saveAs(zip);
  const unzip = spawnSync('python', ['-B', '-m', 'zipfile', '-e', zip, unpacked], { encoding: 'utf8' });
  assert.equal(unzip.status, 0, unzip.stderr);
  assert.ok(fs.existsSync(path.join(unpacked, 'content/bay/transport/railway.js')));
  assert.ok(fs.existsSync(path.join(unpacked, 'scenarios/railway.js')));
  const desktop = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  desktop.on('console', record);
  const errors = [];
  desktop.on('pageerror', error => errors.push(error.message));
  await desktop.route(/https?:\/\//, route => route.abort());
  await desktop.goto(pathToFileURL(path.join(unpacked, 'index.html')).href);
  await desktop.waitForFunction(() => BayComposer.plan?.project.id === 'rail-service');
  assert.equal(await desktop.evaluate(() => World.active.includes('train')), false, 'no departure before story command');
  try {
    await desktop.waitForFunction(serviceDraws, null, { timeout: 9500, polling: 120 });
  } catch (error) {
    const state = await desktop.evaluate(() => ({ active: World.active, rules: World.rules('train'), time: BayComposer.time,
      diagnostic: BayComposer.diagnostics, service: Railway.serviceLayers().map(e => [e.item.id, e.values.mode]),
      signals: BayComposer.plan.signals.map(s => [s.event.id, s.active, s.age]) }));
    throw new Error(JSON.stringify({ state, errors, scenarios }), { cause: error });
  }
  assert.deepEqual(await desktop.evaluate(() => Railway.serviceLayers().map(e => e.item.id)), ['express', 'local']);
  assert.deepEqual(await desktop.evaluate(() => BayComposer.diagnostics.issues), []);
  await desktop.screenshot({ path: path.join(shots, 'exported-dispatch.png') });
  await desktop.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(scenarios, []);
  console.log('Five train sprites, route geometry, controls, opposing travel and exported story dispatch passed.');
}).catch(error => { console.error(error); process.exitCode = 1; });

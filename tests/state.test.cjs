const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const ctx = vm.createContext({});
for (const name of ['schema', 'calendar', 'state'])
  vm.runInContext(fs.readFileSync(require.resolve('../src/' + (name === 'geomagnetic' ? 'weather/' : 'core/') + name + '.js'), 'utf8'), ctx);
const bay = vm.runInContext('Bay', ctx);
const state = (when, opts = {}, report = null, pack = 0) =>
  bay.resolve(new Date(when), { ...bay.defaults, ...opts }, report, pack);
test('native property defaults match offline defaults', () => {
  const props = require('../project.json').general.properties;
  for (const [key, value] of Object.entries(bay.defaults))
    assert.equal(String(props[key].value), String(value), key);
});
test('combined conditions and explicit overrides', () => {
  const evening = '2026-12-31T23:50:00+06:00';
  const s = state(evening, { festival: 'winter' });
  assert.ok(s.night > 0.9 && s.tree && !s.lights);
  assert.ok(state(evening, { festival: 'fireworks' }).fireworks);
  assert.ok(!state(evening, { forecast: 'storm', festival: 'none' }).lights);
  assert.ok(!state(evening, { festival: 'none' }).tree);
});
test('aurora has bounded nights, fades and survives midnight and restarts', () => {
  const nights = [];
  for (let d = 1; d <= 31; d++) {
    const start = new Date(2026, 11, d, 21);
    const samples = [];
    for (let m = 0; m < 300; m += 5) {
      const at = +start + m * 60000;
      const s = state(at);
      if (s.lights) samples.push([at, s.auroraStrength]);
    }
    if (!samples.length) continue;
    nights.push(d);
    assert.ok(samples.length >= 12 && samples.length <= 22);
    assert.ok(samples[0][1] < 1 && samples.at(-1)[1] < 1);
    assert.ok(samples.every(([at], i) => at === samples[0][0] + i * 300000));
    const at = samples[5][0];
    assert.equal(state(at).auroraStrength, 1);
    for (const opts of [{ aurora: false }, { auroranights: 0 }, { forecast: 'storm' }, { season: 7 }])
      assert.ok(!state(at, opts).lights);
    assert.ok(!state(at, {}, { kind: 'clear', cloud: 0.8 }).lights);
  }
  assert.equal(nights.length, 3);
  assert.ok(state(new Date(2026, 11, 31, 23), { previewAurora: true }).lights);
});
test('snow builds up and melts within bounds, manual depth wins', () => {
  const date = '2026-07-12T12:00:00+06:00';
  const snow = state(date, { forecast: 'snow' });
  const partial = bay.accumulate(0, snow, 90);
  assert.ok(partial > 0 && partial < 1);
  assert.equal(bay.accumulate(partial, snow, 3600), 1);
  assert.equal(state(date, { snow: 12 }, null, 1).ground, 0.12);
  const warm = state(date, {}, { kind: 'rain', temp: 18, depth: 0 }, partial);
  assert.equal(warm.ground, partial);
  assert.equal(bay.accumulate(partial, warm, 8000), 0);
});
test('all monthly palettes, seasons and weather combinations resolve', () => {
  for (let season = 1; season <= 12; season++)
    for (const forecast of ['clear', 'rain', 'snow', 'storm', 'clouds', 'fog']) {
      const s = state('2026-01-31T12:00:00+06:00', { season, forecast });
      assert.equal(s.month, season);
      assert.ok(Number.isFinite(s.cloud));
      assert.ok(Number.isFinite(s.solar.altitude));
    }
});
test('real wind, gusts and weather govern flock routes', () => {
  const day = '2026-07-18T13:00:00+06:00';
  const live = { kind: 'clouds', temp: 22, wind: 6, gust: 9, direction: 90 };
  assert.equal(state(day, {}, live).crosswind, -6);
  assert.equal(state(day, {}, { ...live, direction: 270 }).crosswind, 6);
  assert.ok(state(day, {}, live).birds);
  for (const more of [{ kind: 'storm' }, { kind: 'rain' }, { gust: 20 }, { wind: 14 }])
    assert.ok(!state(day, {}, { ...live, ...more }).birds);
  assert.equal(state(day, { breeze: 0 }, live).gust, 0);
});
test('frozen surface, open water override and hearth schedule', () => {
  const winter = '2026-12-15T13:00:00+06:00';
  const summer = '2026-07-15T13:00:00+06:00';
  assert.ok(state(winter).frozen);
  assert.ok(!state(winter, { lake: 'water' }).frozen);
  assert.ok(state(summer, { lake: 'ice' }).frozen);
  assert.ok(!state(summer).frozen);
  assert.equal(state(summer).smoke, 0);
  assert.ok(state(winter, { hour: 19 }).smoke > state(winter, { hour: 3 }).smoke);
});

test('thermal lake follows sustained weather without changing observations for previews', () => {
  const store = new Map();
  const context = vm.createContext({
    localStorage: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
    },
  });
  for (const name of ['schema', 'calendar', 'state'])
    vm.runInContext(fs.readFileSync(require.resolve('../src/' + (name === 'geomagnetic' ? 'weather/' : 'core/') + name + '.js'), 'utf8'), context);
  const b = vm.runInContext('Bay', context);
  const start = Date.UTC(2026, 6, 15);
  const resolve = (hours, temp, opts = {}, stale = false) =>
    b.resolve(start + hours * 3600000, { ...b.defaults, ...opts }, { kind: 'clear', temp, stale }, 0);
  assert.equal(resolve(0, -6).frozen, true);
  assert.equal(resolve(1, 1).frozen, true);
  const saved = store.get('quiet-bay-thermal-v1');
  assert.equal(resolve(2, 20, { season: 7 }).frozen, false);
  assert.equal(resolve(2, 20, { lake: 'water' }).frozen, false);
  assert.equal(resolve(2, 20, {}, true).frozen, true);
  assert.equal(store.get('quiet-bay-thermal-v1'), saved);
  assert.equal(resolve(5, 15).frozen, false);
  assert.equal(resolve(5, -6, { latitude: 10 }).frozen, true);
  assert.equal(resolve(6, 15).frozen, false);
  for (const hour of [12, 18, 24]) resolve(hour, -6);
  assert.equal(resolve(30, -6).frozen, true);
});
test('sky light, thunderstorm and bedtime control the cabin', () => {
  for (const month of [7, 12]) {
    const t = new Date(2026, month - 1, 15, 13);
    assert.ok(state(t, { forecast: 'clear' }).rooms.every((n) => n === 0));
    assert.ok(state(t, { forecast: 'storm' }).rooms.every((n) => n > 0.8));
  }
  assert.ok(state(new Date(2026, 11, 15, 20)).rooms.every((n) => n > 0.95));
  const late = state(new Date(2026, 11, 15, 2)).rooms;
  assert.ok(late[0] > 0 && late[0] < 0.3 && late.slice(1).every((n) => n === 0));
});

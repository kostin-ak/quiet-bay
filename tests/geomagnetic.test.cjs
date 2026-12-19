const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ctx = vm.createContext({});
for (const name of ['schema', 'calendar', 'state', 'geomagnetic'])
  vm.runInContext(fs.readFileSync(require.resolve('../src/' + (name === 'geomagnetic' ? 'weather/' : 'core/') + name + '.js'), 'utf8'), ctx);
const geo = vm.runInContext('Geomagnetic', ctx);
const bay = vm.runInContext('Bay', ctx);
const now = Date.parse('2026-12-18T17:00:00Z');
const fixture = {
  'Observation Time': '2026-12-18T16:50:00Z',
  'Forecast Time': '2026-12-18T17:30:00Z',
  coordinates: Array.from({ length: 360 * 181 }, (_, i) => {
    const lon = Math.floor(i / 181),
      lat = (i % 181) - 90;
    return [lon, lat, lon === 359 && Math.abs(lat) === 65 ? 60 : 0];
  }),
};
const map = geo.decode(fixture, now);
const reading = geo.index([{ time_tag: '2026-12-18T16:59:00', estimated_kp: 7 }], now);
test('NOAA map wraps west longitude, interpolates and works in both hemispheres', () => {
  assert.equal(geo.sample(map, reading, 65, -0.5, now).local, 30);
  assert.equal(geo.sample(map, null, -65, -1, now).strength, 1);
  assert.ok(geo.sample(map, null, -61, -1, now).strength > 0);
  assert.equal(geo.sample(map, reading, 40, -1, now).strength, 0);
  assert.equal(geo.sample(map, reading, 40, -1, now).kp, 7);
});
test('missing or stale data never produce a synthetic storm', () => {
  assert.throws(() => geo.decode({ ...fixture, coordinates: [] }, now));
  assert.throws(() => geo.decode(fixture, now + 7200000));
  assert.equal(geo.sample(map, reading, 65, -1, now + 7200000).strength, 0);
  assert.equal(geo.sample(null, reading, 65, -1, now).strength, 0);
  assert.equal(geo.index([{ time_tag: '2026-12-18T16:59:00', estimated_kp: 10 }], now), null);
});
test('real mode ignores monthly simulation quota but respects darkness, clouds and master switch', () => {
  const scene = (opts = {}, magnetic = { strength: 0.8 }) =>
    bay.resolve(
      now,
      { ...bay.defaults, auroramode: 'real', auroranights: 0, forecast: 'clear', ...opts },
      null,
      0,
      magnetic,
    );
  assert.equal(scene().lights, true);
  assert.ok(!scene({}, null).lights);
  assert.ok(!scene({ auroramode: 'sim' }).lights);
  assert.ok(!scene({ forecast: 'snow' }).lights);
  assert.ok(!scene({ aurora: false }).lights);
  assert.ok(!scene({ longitude: -75, latitude: 35 }).lights);
});

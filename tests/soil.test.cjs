const test = require('node:test'),
  assert = require('node:assert/strict');
global.window = {};
global.Display = { prefs: {}, preview: false };
global.Journal = { dirty() {} };
require('../content/bay/world/soil.js');
const soil = window.Soil;
const s = { month: 7, climate: 22, night: 0, wind: 2, ground: 0, kind: 'clear', intensity: 0.9 };
test('planting, watering, feeding, weeding, harvest and rest', () => {
  soil.restore();
  let t = Date.now();
  const tend = (action) => {
    assert.equal(soil.stage(s), action);
    soil.apply(action, s, t);
  };
  tend('sow');
  tend('water');
  t += 20 * 60000;
  soil.tick(s, t);
  tend('fertilize');
  for (let i = 0; i < 50 && soil.stage(s) === 'growing'; i++) {
    t += 60000;
    soil.tick(s, t);
  }
  tend('weed');
  const saved = soil.snapshot();
  soil.restore(saved);
  assert.deepEqual(soil.snapshot(), saved);
  for (let i = 0; i < 70 && soil.stage(s) !== 'harvest'; i++) {
    t += 60000;
    soil.tick(s, t);
    if (soil.stage(s) === 'water') tend('water');
    if (soil.stage(s) === 'weed') tend('weed');
  }
  tend('harvest');
  assert.equal(soil.stage(s), 'sleep');
  assert.equal(soil.current.progress, 0);
});
test('rain irrigates the plot, heat dries it, frost suspends growth', () => {
  const t = Date.now();
  soil.restore({ sownAt: t, updated: t });
  soil.tick({ ...s, kind: 'rain' }, t + 600000);
  assert.ok(soil.current.moisture > 0.9);
  assert.ok(soil.current.wateredAt);
  const saved = soil.snapshot();
  soil.tick({ ...s, climate: 34 }, t + 1800000);
  const dry = soil.current.moisture;
  soil.restore(saved);
  soil.tick({ ...s, climate: 9 }, t + 1800000);
  assert.ok(soil.current.moisture > dry);
  soil.restore(saved);
  soil.tick({ ...s, climate: -5 }, t + 1800000);
  assert.equal(soil.current.progress, saved.progress);
  soil.tick({ ...s, month: 12 }, t + 2400000);
  assert.equal(soil.current.sownAt, 0);
});

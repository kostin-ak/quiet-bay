const test = require('node:test'),
  assert = require('node:assert/strict');
global.window = {};
require('../content/bay/world/snowman.js');
const { restore, evolve } = window.Snowman;
const hour = 3600000,
  snow = { climate: -10, night: 0, cloud: 0, kind: 'snow' };
test('Snowman settles in frost, preserves shape across restart, melts with spring warmth', () => {
  const p = restore({}, hour);
  assert.equal(evolve(p, snow, hour + 300), false);
  evolve(p, snow, 25 * hour);
  assert.equal(p.settled, 0.5);
  assert.equal(p.melt, 0);
  const copy = restore(JSON.parse(JSON.stringify(p)), 49 * hour);
  evolve(copy, snow, 49 * hour);
  assert.equal(copy.settled, 1);
  evolve(copy, { ...snow, kind: 'clouds', cloud: 1, climate: 5 }, 55 * hour);
  assert.equal(copy.melt, 0.5);
  evolve(copy, { ...snow, kind: 'rain', climate: 5 }, 59 * hour);
  assert.equal(copy.melt, 1);
});
test('Custom rates, winter thaw and return of frost', () => {
  const p = restore({}, hour);
  evolve(p, { ...snow, night: 1, climate: 5 }, 3 * hour, { settleHours: 10, meltHours: 4 });
  assert.equal(p.settled, 0.2);
  assert.equal(p.melt, 0.5);
  evolve(p, snow, 5 * hour);
  assert.equal(p.melt, 0.5);
});

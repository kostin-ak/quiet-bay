const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const ctx = { window: {}, Path2D: class {} };
vm.runInNewContext(fs.readFileSync(require.resolve('../content/bay/actors/fauna.js'), 'utf8'), ctx);
const { traits, season } = ctx.window.AnimalYear;
const at = (month, day = 15) => ({ month, date: new Date(2026, month - 1, day) });
test('winter coat changes gradually and wraps across New Year', () => {
  const coat = (m, d) => season(at(m, d)).cold;
  assert.equal(coat(1), 1);
  assert.equal(coat(12, 31), coat(1, 1));
  assert.equal(coat(7), 0);
  assert.ok(coat(3) > coat(4) && coat(4) > coat(5));
  assert.ok(Math.abs(coat(10, 31) - coat(11, 1)) < 0.03);
});
test('stag and roe buck have different antler cycles, and manual overrides', () => {
  assert.equal(traits('stag', at(4, 1)).rack.size, 0);
  assert.equal(traits('stag', at(6)).rack.velvet, true);
  assert.equal(traits('stag', at(9)).rack.size, 1);
  assert.equal(traits('deer', at(11, 1)).rack.size, 0);
  assert.equal(traits('deer', at(7)).rack.size, 1);
  assert.equal(traits('stag', at(4), { antlers: 'full' }).rack.size, 1);
  assert.equal(traits('deer', at(6), { antlers: 'off' }).rack.size, 0);
});
test('wary animals notice the pointer sooner and stay alert longer', () => {
  const cautious = traits('stag', at(1)),
    calm = traits('stag', at(1), { temper: 'calm' });
  assert.equal(traits('stag', at(10)).mood, 'bold');
  assert.ok(cautious.radius > calm.radius);
  cautious.watch(0, 1, true);
  calm.watch(0, 1, true);
  assert.ok(cautious.watch(0.4, 0.4, false) > calm.watch(0.4, 0.4, false));
});

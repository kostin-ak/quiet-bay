'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function engine() {
  const canvases = [];
  function canvas() {
    const calls = [];
    const context = { calls, globalAlpha: 1 };
    const stack = [];
    for (const method of ['beginPath', 'rect', 'arc', 'ellipse', 'lineTo', 'moveTo', 'closePath', 'fill', 'stroke', 'clip',
      'translate', 'rotate', 'scale', 'drawImage', 'setTransform', 'resetTransform', 'clearRect']) {
      context[method] = (...args) => calls.push({ method, args, opacity: context.globalAlpha });
    }
    context.save = () => stack.push(context.globalAlpha);
    context.restore = () => { context.globalAlpha = stack.pop(); };
    const surface = { getContext: () => context };
    canvases.push(surface);
    return surface;
  }
  const sandbox = vm.createContext({ document: { createElement: canvas } });
  vm.runInContext('window = globalThis', sandbox);
  for (const file of ['../src/core/host.js', '../src/blocks/expressions.js', '../src/blocks/vector.js',
    '../src/blocks/model.js', '../content/effects/particles.js']) {
    const filename = require.resolve(file);
    vm.runInContext(fs.readFileSync(filename, 'utf8'), sandbox, { filename });
  }
  return { adapter: sandbox.BayEngine.renderers.get('particles'), model: sandbox.BayBlocks,
    expressions: sandbox.BlockVector, canvas, canvases };
}

function manifest(defaults = {}, extra = {}) {
  return { id: 'fx-test', renderer: 'particles', phase: 'motion', bounds: [20, 40, 240, 180],
    defaults: { rate: 0, warmStart: false, burstSize: 4, life: 3, lifeSpread: 0, speed: 10, speedSpread: 0,
      direction: 0, spread: 0, spin: 0, spinSpread: 0, angleSpread: 0, fadeIn: 0, fadeOut: 0, drag: 0, ...defaults },
    nodes: [{ type: 'circle', r: 2, fill: '#fcb678' }], ...extra };
}

const values = () => ({ date: new Date(2026, 11, 25, 16), month: 12, kind: 'clear', crosswind: 4, wind: 5, night: .3 });
const clone = (value) => JSON.parse(JSON.stringify(value));

test('particle spawning is deterministic and repeated draws of one time do not advance it', () => {
  const { adapter, canvas, canvases } = engine();
  const block = manifest({ windInfluence: 2, gravity: 40 });
  const make = () => ({ block, item: { id: 'same-layer' }, values: { ...block.defaults } });
  const a = make(), b = make(), c = canvas().getContext('2d');
  adapter.prepare(a, values());
  adapter.prepare(b, values());
  adapter.draw(c, a, 0, 0);
  assert.equal(a.particles.pool.length, 4);
  const initial = clone(a.particles.pool);
  adapter.draw(c, a, .1, .1);
  const moved = clone(a.particles.pool);
  assert.ok(moved[0].x > initial[0].x);
  assert.ok(moved[0].vy > initial[0].vy);
  adapter.draw(c, a, .1, .1);
  assert.deepEqual(clone(a.particles.pool), moved);
  adapter.draw(c, b, 0, 0);
  adapter.draw(c, b, .1, .1);
  assert.deepEqual(clone(b.particles.pool), moved);
  assert.equal(canvases.length, 2, 'one sprite is shared by every particle and both instances');
  assert.ok(c.calls.some((call) => call.method === 'drawImage'));
  assert.equal(c.globalAlpha, 1);
  const resumed = make();
  adapter.resume(resumed, a);
  adapter.prepare(resumed, values());
  assert.equal(resumed.particles, a.particles);
});

test('particle-specific formulas receive age, seed and velocity while literal sub-repeats can be cached', () => {
  const { adapter, canvas, canvases } = engine();
  const c = canvas().getContext('2d');
  const block = manifest({ burstSize: 2 }, { nodes: [{ type: 'circle', r: '=1 + 4 * progress + seed + velocity / 10' }] });
  const entry = { block, values: { ...block.defaults } };
  adapter.prepare(entry, values());
  adapter.draw(c, entry, 0, 0);
  const marks = c.calls.filter((call) => call.method === 'arc');
  assert.equal(marks.length, 2);
  assert.equal(canvases.length, 1, 'a seed-dependent glyph cannot be cached as a shared sprite');
  assert.ok(marks[0].args[2] >= 2 && marks[0].args[2] <= 3);
  assert.notEqual(marks[0].args[2], marks[1].args[2]);
  const oldRadius = marks[0].args[2];
  c.calls.length = 0;
  adapter.draw(c, entry, .12, .12);
  assert.ok(c.calls.find((call) => call.method === 'arc').args[2] > oldRadius);

  const repeated = manifest({}, { nodes: [{ type: 'repeat', count: 6, children: [
    { type: 'line', x2: 2, transform: { rotation: '=index * 60' } },
  ] }] });
  const other = { block: repeated, values: repeated.defaults };
  adapter.prepare(other, values());
  adapter.draw(c, other, 0, 0);
  assert.equal(canvases.length, 2, 'the repeat index belongs to the vector glyph');
});

test('click events feed a burst edge and weather variants affect the next spawn', () => {
  const { adapter, model, expressions, canvas } = engine();
  const weather = { ...values(), kind: 'storm' };
  const block = manifest({ burstSize: 0 }, {
    variants: [{ when: { weather: ['storm'] }, set: { speed: 35 } }],
    script: { speed: 'speed + wind' },
    events: [{ id: 'click', title: 'Burst', trigger: 'click', source: 'self', duration: .3, actions: [
      { target: 'self', from: { burst: 8 }, to: { burst: 0 }, start: 0, end: .3 },
    ] }],
  });
  model.load({ blocks: [block] });
  const plan = model.build({ layers: [{ id: 'effect', block: block.id }] }, weather);
  const entry = plan.entries[0];
  const errors = [], history = new Map(), c = canvas().getContext('2d');
  const error = (_item, message) => errors.push(message);
  function frame(time, click, initial = false) {
    const env = expressions.scope(weather, time, .1);
    model.trigger(plan, time, env, history, { click, inside: () => true }, error);
    model.update(plan, time, env, error, initial);
    if (initial) adapter.prepare(entry, weather);
    adapter.draw(c, entry, time, .1);
  }
  frame(0, 0, true);
  assert.equal(entry.particles.pool.length, 0);
  frame(.1, 1);
  assert.equal(entry.particles.pool.length, 8);
  assert.ok(entry.particles.pool.every((p) => Math.abs(p.vx - 40) < 1e-8));
  frame(.2, 1);
  assert.equal(entry.particles.pool.length, 8);
  frame(.45, 1);
  frame(.5, 2);
  assert.equal(entry.particles.pool.length, 16);
  assert.deepEqual(errors, []);
});

test('designer values that already ran the manifest script are used once', () => {
  const { adapter, canvas } = engine();
  const block = manifest({ speed: 10, burstSize: 1 }, { script: { speed: 'speed * 2' } });
  const preview = { block, item: { id: 'editor' }, values: { ...block.defaults, speed: 20 }, scriptResolved: true };
  const raw = { block, item: { id: 'raw' }, values: block.defaults };
  const c = canvas().getContext('2d');
  for (const entry of [preview, raw]) {
    adapter.prepare(entry, values());
    adapter.draw(c, entry, 0, 0);
    assert.equal(entry.particles.pool[0].vx, 20);
  }
});

test('untrusted glyph complexity, per-layer capacity and aggregate canvas work are bounded', () => {
  const { adapter, canvas } = engine();
  const c = canvas().getContext('2d');
  const nodes = [{ type: 'repeat', count: '=99', children: [{ type: 'circle', r: 1 }] }];
  assert.match(adapter.validate(manifest({}, { nodes }))[0], /literal integer/);
  const nested = [{ type: 'repeat', count: 8, children: [{ type: 'repeat', count: 8, children: [{ type: 'circle', r: 1 }] }] }];
  assert.match(adapter.validate(manifest({}, { nodes: nested }))[0], /expanded drawing budget/);
  assert.match(adapter.validate(manifest({}, { nodes: [] }))[0], /at least one/);
  assert.match(adapter.validate(manifest({}, { nodes: [{ type: 'circle', r: '=seed.x' }] }))[0], /Unexpected/);

  const block = manifest({ capacity: 10000, rate: 144, burstSize: 10000, life: 22 });
  const entries = Array.from({ length: 10 }, (_, i) => ({ block, base: {}, item: { id: 'layer-' + i }, values: block.defaults }));
  for (const entry of entries) adapter.prepare(entry, values());
  for (let frame = 0; frame < 60; frame++) {
    c.calls.length = 0;
    for (const entry of entries) adapter.draw(c, entry, frame * .1, .1);
    assert.ok(entries.every((e) => e.particles.pool.length <= adapter.limits.particles));
    assert.ok(c.calls.filter((call) => call.method === 'drawImage').length <= adapter.limits.draw);
  }
  assert.ok(entries.reduce((count, entry) => count + entry.particles.pool.length, 0) > adapter.limits.draw);
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function engine(globals = {}) {
  const context = vm.createContext({ window: {}, ...globals });
  for (const file of ['expressions', 'vector']) {
    const path = require.resolve(`../src/blocks/${file}.js`);
    vm.runInContext(fs.readFileSync(path, 'utf8'), context, { filename: path });
  }
  return { expressions: context.window.BlockExpressions, vector: context.window.BlockVector };
}

function canvas() {
  const calls = [];
  const stack = [];
  const ctx = { globalAlpha: 1 };
  for (const method of [
    'beginPath', 'closePath', 'moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'rect', 'roundRect',
    'arc', 'ellipse', 'fill', 'stroke', 'clip', 'fillText', 'strokeText', 'drawImage', 'translate', 'rotate', 'scale',
  ]) {
    ctx[method] = (...args) => calls.push([method, ...args]);
  }
  for (const method of ['createLinearGradient', 'createRadialGradient']) {
    ctx[method] = (...args) => {
      calls.push([method, ...args]);
      return { addColorStop: (...stop) => calls.push(['addColorStop', ...stop]) };
    };
  }
  ctx.save = () => stack.push(ctx.globalAlpha);
  ctx.restore = () => { ctx.globalAlpha = stack.pop(); };
  return { calls, stack, ctx };
}

test('formulas evaluate numeric operators, variables, lazy conditions and math functions', () => {
  const { expressions: { compile } } = engine();
  const source = '(wind > 2 && active) ? mix(10, 30, smoothstep(0, 4, wind)) + fract(-0.75) : unused';
  const formula = compile(source);
  assert.equal(compile(source), formula);
  assert.equal(formula({ wind: 3, active: true }), 27.125);
  assert.equal(compile('2 + 3 * 4 ** 2 / 8 - 1')(), 7);
  assert.equal(compile('2 ** 3 ** 2')(), 512);
  assert.equal(compile('-2 ** 2 + 2 ** -2')(), -3.75);
  assert.equal(compile('0 || 2 && 3')(), 3);
  assert.equal(compile('0 && 1/0')(), 0);
  assert.equal(compile('!false + (1 === 1) + (2 != 2)')(), 2);
  assert.equal(compile('false ? 1/0 : true ? 2 : missing')(), 2);
  assert.equal(compile('floor(max(abs(-3.1), pow(2, 1))) + min(1, .12e2)')(), 4);
  assert.ok(Math.abs(compile('sin(pi / 2) + cos(tau) - 2')()) < 1e-12);
  assert.equal(compile('clamp(7, 0, 4) + mod(-3, 5)')(), 6);
});

test('formulas reject syntax outside the language and bound parsing and evaluation', () => {
  const { expressions: { compile } } = engine();
  for (const source of [
    '', 'time.x', 'params[0]', 'window.alert(1)', 'constructor(1)', 'time = 3', 'x++', '1++2',
    '1;2', 'let x', 'while(1)', 'true(undefined)', 'sin(1, 2)', 'min()', 'max(1,2,3,4,5,6,7,8,9)',
    '`time`', '1e999', '1?2', 'a ?? 2', '1,2', '((1)',
  ]) assert.throws(() => compile(source), undefined, source);
  assert.throws(() => compile(' '.repeat(321)), /320 characters/);
  assert.throws(() => compile('1+'.repeat(81) + '1'), /160 tokens/);
  assert.throws(() => compile('('.repeat(25) + '1' + ')'.repeat(25)), /24 levels/);
  assert.throws(() => compile('1/0')(), /finite number/);
  assert.throws(() => compile('sqrt(-1)')(), /finite number/);
  assert.throws(() => compile('amount + 1')({ amount: '2' }), /finite number/);
  assert.throws(() => compile('amount')(Object.create({ amount: 3 })), /Unknown name amount/);
  const accessors = { get amount() { assert.fail('formula must not execute getters'); } };
  assert.throws(() => compile('amount')(accessors), /finite number/);
});

test('scripts are ordered, isolated between calls and committed atomically', () => {
  const { vector } = engine();
  const env = { speed: 2, time: 3, enabled: true };
  assert.equal(vector.run({ distance: 'speed*time', visible: '=enabled && distance > 0' }, env), env);
  assert.deepEqual(env, { speed: 2, time: 3, enabled: true, distance: 6, visible: 1 });
  vector.run({ distance: 'distance + 1', offset: 'distance / 2' }, env);
  assert.equal(env.distance, 7);
  assert.equal(env.offset, 3.5);
  assert.throws(() => vector.run({ distance: '1', bad: 'missing' }, env), /script\.bad: Unknown name missing/);
  assert.equal(env.distance, 7);
  assert.throws(() => vector.run({ distance: '1', bad: '0 / 0' }, env), /script\.bad/);
  assert.equal(env.distance, 7);
  assert.throws(() => vector.run(JSON.parse('{"__proto__":"7"}'), env), /reserved/);
  assert.throws(() => vector.run({ pi: '1' }, env), /reserved/);
  assert.throws(() => vector.run(Object.fromEntries(Array.from({ length: 49 }, (_, i) => [`x${i}`, '0'])), env), /48/);
  assert.throws(() => vector.run({ fresh: '1', speed: '0' }, Object.seal(env)), /read-only/);
  assert.equal(env.speed, 2);
  assert.equal(vector.run(undefined, env), env);
});

test('scope uses live local seconds and selected preview time with world and pointer flags', () => {
  const live = new Date(2026, 11, 25, 16, 43, 21, 250);
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [live])); }
  }
  const { vector } = engine({ Date: Clock });
  const state = {
    date: new Date(2026, 11, 25, 16, 43), hour: -1, kind: 'storm', night: 0.75, wind: 8, climate: -5,
    frozen: true, solar: { altitude: -12 },
  };
  const pointer = { x: 120, y: 450, active: true };
  const env = vector.scope(state, 68.3, 0.04, pointer);
  assert.deepEqual([env.hour, env.minute, env.second, env.month, env.day, env.weekday], [16, 43, 21.25, 12, 25, 5]);
  assert.deepEqual([env.time, env.dt, env.night, env.wind, env.temperature, env.solarAltitude], [68.3, 0.04, 0.75, 8, -5, -12]);
  assert.deepEqual([env.storm, env.rain, env.frozen, env.pointerX, env.pointerY, env.pointerDown, env.pointerActive], [1, 0, 1, 120, 450, 0, 1]);
  const preview = vector.scope({ ...state, hour: 9.5 }, 68.25, 0);
  assert.deepEqual([preview.hour, preview.minute, preview.second], [9, 30, 8.25]);
});

test('vector nodes draw in order with transforms, clipping, expressions and alpha gradient stops', () => {
  const paths = [];
  class Path2D {
    constructor(data) {
      this.data = data;
      paths.push(data);
    }
  }
  const { vector } = engine({ Path2D });
  const { ctx, calls, stack } = canvas();
  const manifest = { nodes: [{
    type: 'group', opacity: '=night', clip: { type: 'path', d: 'M0 0 H10 V10 H0 Z' }, children: [
      { type: 'path', commands: [['M', 0, 0], ['L', '=distance', 2], ['Q', 1, 2, 0, 0], ['Z']], fill: {
        type: 'linear', x2: '=distance', stops: [[0, '$wall'], ['=night', '#00000000']],
      } },
      { type: 'repeat', count: 3, children: [{
        type: 'line', transform: { x: '=index * 5', rotation: '=ratio * 90' }, x2: 5, y2: -5, stroke: '$wall',
      }] },
      { type: 'text', x: 2, y: 10, text: '$caption', fontFamily: 'Segoe UI, sans-serif', align: 'center' },
    ],
  }] };
  const env = { night: 0.6, distance: 14, wall: '#745329af', caption: 'Бухта' };
  assert.deepEqual(Array.from(vector.validate(manifest)), []);
  assert.equal(paths.length, 0);
  assert.deepEqual(Array.from(vector.draw(ctx, manifest, env)), []);
  assert.equal(paths.length, 1);
  assert.equal(calls[0][0], 'clip');
  assert.deepEqual(calls.filter(([method]) => method === 'addColorStop'), [
    ['addColorStop', 0, '#745329af'], ['addColorStop', 0.6, '#00000000'],
  ]);
  assert.deepEqual(calls.filter(([method]) => method === 'lineTo'), [
    ['lineTo', 14, 2], ['lineTo', 5, -5], ['lineTo', 5, -5], ['lineTo', 5, -5],
  ]);
  assert.deepEqual(calls.filter(([method]) => method === 'rotate'), [['rotate', Math.PI / 4], ['rotate', Math.PI / 2]]);
  assert.deepEqual(calls.at(-1), ['fillText', 'Бухта', 2, 10]);
  assert.equal(env.index, undefined);
  assert.equal(stack.length, 0);
  assert.equal(ctx.globalAlpha, 1);
  vector.draw(ctx, manifest, env);
  assert.equal(paths.length, 1);
});

test('repeated nodes share bindings while nested indices remain local and accessors stay inert', () => {
  const { vector } = engine();
  const { ctx, calls } = canvas();
  const mark = { type: 'line', x2: '=base + index * 10 + ratio' };
  const manifest = { nodes: [{ type: 'repeat', count: 2, children: [
    mark,
    { type: 'repeat', count: '=index + 1', children: [mark] },
    mark,
  ] }, { type: 'repeat', count: 1, children: [mark] }, mark] };
  const env = { base: 2, index: 3, ratio: 0.25, get unused() { assert.fail('repeat must not execute getters'); } };
  assert.deepEqual(Array.from(vector.draw(ctx, manifest, env)), []);
  assert.deepEqual(calls.filter(([method]) => method === 'lineTo').map(([, x]) => x), [2, 2, 2, 13, 2, 13, 13, 2, 32.25]);
});

test('gradients use current inputs and reusable paths stay independent of the paint', () => {
  const registered = [];
  class Path2D { constructor(source) { registered.push(source); } }
  const { vector } = engine({ Path2D });
  const first = canvas();
  const second = canvas();
  const node = { type: 'path', d: 'M0 0 H10 V10 Z', fill: {
    type: 'linear', x2: '=width', stops: [[0, '$shade'], [1, '#ffffff']],
  } };
  const manifest = { nodes: [node, { type: 'path', d: node.d, fill: '#f00' }] };
  const env = { width: 10, shade: '#112233' };
  vector.draw(first.ctx, manifest, env);
  vector.draw(first.ctx, manifest, env);
  env.width = 20;
  vector.draw(first.ctx, manifest, env);
  env.shade = '#334455';
  vector.draw(first.ctx, manifest, env);
  vector.draw(second.ctx, manifest, env);
  env.shade = 'currentColor';
  vector.draw(second.ctx, manifest, env);
  vector.draw(second.ctx, manifest, env);
  assert.deepEqual(registered, [node.d]);
  assert.deepEqual(first.calls.filter(([method]) => method === 'createLinearGradient'), [
    ['createLinearGradient', 0, 0, 10, 0], ['createLinearGradient', 0, 0, 20, 0], ['createLinearGradient', 0, 0, 20, 0],
  ]);
  assert.deepEqual(second.calls.filter(([method, offset]) => method === 'addColorStop' && offset === 0), [
    ['addColorStop', 0, '#334455'], ['addColorStop', 0, 'currentColor'], ['addColorStop', 0, 'currentColor'],
  ]);
});

test('validation and drawing report invalid fields, skip failing nodes and cap repeats', () => {
  const { vector } = engine();
  const { ctx, calls, stack } = canvas();
  const manifest = { nodes: [
    { type: 'rect', width: '=time.x' },
    { type: 'image', asset: 'https://example.test/ghost.svg' },
    { type: 'path', d: 'M0 2 L' },
    { type: 'ellipse', rx: '=missing' },
    { type: 'rect', width: 10, height: 20 },
    { type: 'group', children: [{ type: 'circle', r: 5 }] },
  ] };
  const staticErrors = vector.validate(manifest);
  assert.equal(staticErrors.length, 3);
  assert.match(staticErrors[0], /^nodes\[0\]\.width: Unexpected/);
  assert.match(staticErrors[1], /^nodes\[1\]\.asset: expected a local image/);
  assert.match(staticErrors[2], /^nodes\[2\]\.d: invalid SVG path argument/);
  const drawErrors = vector.draw(ctx, manifest, {});
  assert.equal(drawErrors.length, 4);
  assert.match(drawErrors[3], /^nodes\[3\]\.rx: Unknown name missing/);
  assert.equal(calls.filter(([method]) => method === 'fill').length, 2);
  assert.equal(stack.length, 0);
  const repeated = { nodes: [{ type: 'repeat', count: 64, children: [{
    type: 'repeat', count: 64, children: [{ type: 'circle', r: 1 }],
  }] }] };
  assert.deepEqual(Array.from(vector.validate(repeated)), []);
  assert.match(vector.draw(ctx, repeated, {})[0], /512 node visits/);
  assert.ok(calls.filter(([method]) => method === 'fill').length < 512);
});

test('image assets load once, request redraw and use native dimensions when omitted', () => {
  const loaded = [];
  class Image {
    constructor() {
      this.naturalWidth = 8;
      this.naturalHeight = 17;
      loaded.push(this);
    }
  }
  const { vector } = engine({ Image });
  const { ctx, calls } = canvas();
  let redraws = 0;
  const redraw = () => redraws++;
  const manifest = {
    assets: { 'dial.png': 'data:image/png;base64,ZW5jb2RlZA==' },
    nodes: [{ type: 'image', asset: 'dial.png', x: 3, y: 4 }],
  };
  assert.deepEqual(Array.from(vector.validate(manifest)), []);
  assert.equal(loaded.length, 0);
  assert.deepEqual(Array.from(vector.draw(ctx, manifest, {}, redraw)), []);
  assert.deepEqual(Array.from(vector.draw(ctx, manifest, {}, redraw)), []);
  assert.equal(loaded.length, 1);
  assert.equal(calls.length, 0);
  assert.equal(loaded[0].src, manifest.assets['dial.png']);
  loaded[0].onload();
  assert.equal(redraws, 1);
  vector.draw(ctx, manifest, {}, redraw);
  assert.deepEqual(calls[0], ['drawImage', loaded[0], 3, 4, 8, 17]);
});

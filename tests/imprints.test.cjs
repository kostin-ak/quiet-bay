'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function engine(prefs = {}, storage = new Map()) {
  const surfaces = [];
  let time = Date.UTC(2026, 11, 25, 16, 0);
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [time])); }
    static now() { return time; }
  }
  class Path2D {
    points = [];
    moveTo(...p) { this.points.push(['move', ...p]); }
    lineTo(...p) { this.points.push(['line', ...p]); }
  }
  function canvas() {
    const calls = [], stack = [];
    const c = { globalAlpha: 1, createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) };
    for (const method of ['beginPath', 'ellipse', 'fill', 'stroke', 'moveTo', 'lineTo', 'clearRect', 'fillRect', 'clip', 'translate', 'putImageData', 'drawImage']) {
      c[method] = (...args) => calls.push({ method, args, alpha: c.globalAlpha, fill: c.fillStyle, stroke: c.strokeStyle, width: c.lineWidth });
    }
    c.save = () => stack.push(c.globalAlpha);
    c.restore = () => { c.globalAlpha = stack.pop(); };
    const item = { width: 0, height: 0, calls, context: c, getContext: () => c };
    c.canvas = item;
    surfaces.push(item);
    return item;
  }
  const context = vm.createContext({
    Display: { prefs, preview: false, id: 'test-screen' },
    document: { createElement: canvas, addEventListener() {} }, addEventListener() {},
    Art: { mix: (a, b, t) => t > 0.6 ? b : a }, Shore: { pathHome: new Path2D() },
    Date: Clock, Path2D, console,
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  });
  vm.runInContext('window = globalThis', context);
  for (const script of ['blocks/expressions', 'blocks/vector', 'world/imprints', 'world/trails', 'world/memory']) {
    const relocated = `${__dirname}/../content/bay/${script}.js`;
    const file = fs.existsSync(relocated) ? relocated : require.resolve(`../src/${script}.js`);
    vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
  }
  return {
    Journal: vm.runInContext('Journal', context), Imprints: context.Imprints, Trails: vm.runInContext('Trails', context),
    display: context.Display, storage, surfaces,
    output: canvas().context, advance: (seconds) => { time += seconds * 1000; },
  };
}

const weather = (extra = {}) => ({
  date: new Date(2026, 11, 25, 15), month: 12, forecast: 'auto', season: 0, hour: -1, festival: 'auto',
  snow: -1, latitude: 10, longitude: 20, palette: Array(10).fill('#778899'),
  ground: 1, night: 0, kind: 'clear', intensity: .74, ...extra,
});

const baseKey = 'quiet-bay-world-v1:test-screen:10,20';

test('legacy history restores its marks, grooves, and ice without allocating a full-height buffer', () => {
  const store = new Map([[baseKey, JSON.stringify({
    marks: [[100, 800, 0, 4, 0, 1, 1]], snow: 0, saved: Date.UTC(2026, 11, 25, 15, 59, 55),
    grooves: [[1, [140, 850, 150, 850, 0, 1]]], edges: [[180, 850, 190, 850, 0]],
  })]]);
  const { Journal, Trails, output, surfaces } = engine({}, store);
  const state = weather({ frozen: true });
  assert.equal(Journal.open(state, () => ({})).marks.length, 1);
  assert.equal(Journal.count, 1);
  assert.equal(Trails.grooves, 1);
  assert.equal(Trails.blades, 1);
  Journal.paint(output, state, 1);
  const circle = surfaces[1].calls.find((call) => call.method === 'ellipse');
  assert.deepEqual(circle.args.slice(0, 4), [101.45, 60, 2.45, 1.86]);
  const strokes = surfaces[1].calls.filter((call) => call.method === 'stroke');
  assert.ok(strokes.some((call) => call.width === 3.3 && call.stroke === '#344f75'));
  assert.ok(strokes.some((call) => call.width === 1.9 && call.stroke === '#386488'));
  assert.deepEqual(surfaces.slice(0, 2).map((canvas) => [canvas.width, canvas.height]), [[480, 85], [1920, 340]]);
  assert.equal(output.globalAlpha, 1);
});

test('custom stamp and segment formulas change real geometry and color across the full scene', () => {
  const { Journal, Imprints, output, surfaces } = engine();
  const state = weather({ ground: 0 });
  const block = { imprints: {
    boot: { mode: 'stamp', surface: 'any', parts: [{ type: 'ellipse', x: '=size / 2', rx: '=size * .6', ry: 2, color: '$ownInk' }] },
    groove: { mode: 'segment', surface: 'any', parts: [{ type: 'stroke', width: '=length / 4', offset: 2, color: '#334455', opacity: .8 }] },
  } };
  assert.deepEqual(Array.from(Imprints.validate(block.imprints)), []);
  Journal.configure({ trackArea: 'scene', footSize: 1.5, footStep: 12, ownInk: '#456789' }, block, true);
  Journal.open(state, () => ({}));
  assert.equal(Journal.foot(100, 100, 0, 4, true, 0, 'walker'), true);
  assert.equal(Journal.emit('boot', 106, 100, 0, 4, { source: 'walker' }), false);
  assert.equal(Journal.emit('groove', 80, 160, 0, 20, { fromX: 60, fromY: 160 }), true);
  assert.equal(Journal.emit('groove', 80, 160, 0, 20, { fromX: 80, fromY: 160 }), false);
  Journal.paint(output, state, 1);
  assert.equal(surfaces[1].height, 1080);
  assert.equal(surfaces[0].height, 270);
  const ellipse = surfaces[1].calls.find((call) => call.method === 'ellipse');
  assert.deepEqual(ellipse.args.slice(0, 2), [103, 100]);
  assert.ok(Math.abs(ellipse.args[2] - 3.6) < 1e-10);
  assert.equal(ellipse.args[3], 3);
  assert.equal(ellipse.fill, '#456789');
  const line = surfaces[1].calls.find((call) => call.method === 'stroke');
  assert.equal(line.width, 5);
  assert.equal(line.alpha, .8);
  assert.deepEqual(line.args[0].points, [['move', 60, 162], ['line', 80, 162]]);
  Journal.configure({ trackArea: 'scene' }, block, false);
  assert.equal(Journal.emit('boot', 115, 100, 0, 4), false);
  const painted = output.canvas.calls.length;
  Journal.paint(output, state, 2);
  assert.equal(output.canvas.calls.length, painted);
});

test('snow coverage and rain wash respect configured resistance and leave ordinary dry marks visible', () => {
  const { Journal, output } = engine();
  const state = weather({ kind: 'snow', intensity: .74 });
  const m = { imprints: { boot: { mode: 'stamp', surface: 'any', parts: [{ type: 'ellipse', color: '#756556', rx: 2, ry: 1 }] } } };
  Journal.configure({ snowResistance: 2, rainResistance: .4 }, m);
  Journal.open(state, () => ({}));
  Journal.track(400, 900, 0, 3, true);
  Journal.tick(state, 60, 60);
  Journal.paint(output, state, 60);
  assert.equal(Journal.count, 1);
  Journal.tick({ ...state, stale: true }, 60, 120);
  Journal.paint(output, state, 120);
  assert.equal(Journal.count, 1);
  Journal.tick(state, 60, 180);
  Journal.paint(output, state, 180);
  assert.equal(Journal.count, 0);
  const rain = weather({ kind: 'rain', ground: 0 });
  Journal.track(400, 900, 0, 3, true);
  Journal.tick(rain, 40, 220);
  Journal.paint(output, rain, 220);
  assert.equal(Journal.count, 0);
});

test('world storage keeps the stock key and isolates named projects and preview sandboxes', () => {
  const { Journal, display, storage } = engine();
  const state = weather({ project: { id: 'bay' } });
  const alternative = weather({ project: { id: 'orbit' } });
  Journal.open(state, () => ({}));
  Journal.track(100, 900, 0, 4, true);
  Journal.open(alternative, () => ({}));
  assert.equal(Journal.count, 0);
  Journal.track(480, 905, 0, 4, true);
  Journal.flush();
  assert.deepEqual([...storage.keys()].sort(), [baseKey, `${baseKey}:project:orbit`]);
  assert.equal(JSON.parse(storage.get(baseKey)).marks[0][0], 100);
  assert.equal(JSON.parse(storage.get(`${baseKey}:project:orbit`)).marks[0][0], 480);
  Journal.open(state, () => ({}));
  assert.equal(Journal.count, 1);
  display.preview = true;
  Journal.open(alternative, () => ({}));
  Journal.track(900, 905, 0, 4, true);
  Journal.flush();
  assert.equal(JSON.parse(storage.get(`${baseKey}:project:orbit`)).marks[0][0], 480);
});

test('style validation rejects expressions outside the evaluator and untrusted paint values', () => {
  const { Imprints } = engine();
  const bad = {
    foo: { mode: 'stamp', surface: 'any', parts: [{ type: 'ellipse', rx: '=world.x', color: '#fff' }] },
    bar: { mode: 'segment', surface: 'snow', parts: [{ type: 'stroke', color: 'url(https://example.test/paint)' }] },
    grass: { mode: 'stamp', surface: 'any', parts: [{ type: 'ellipse', color: '#fff' }] },
  };
  assert.equal(Imprints.validate(bad).length, 3);
});

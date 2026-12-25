'use strict';

const path = (d, fill, more = {}) => ({ type: 'path', d, fill, ...more });
const rect = (x, y, width, height, fill, more = {}) => ({ type: 'rect', x, y, width, height, fill, ...more });
const ellipse = (cx, cy, rx, ry, fill, more = {}) => ({ type: 'ellipse', cx, cy, rx, ry, fill, ...more });
const circle = (cx, cy, r, fill, more = {}) => ({ type: 'circle', cx, cy, r, fill, ...more });
const line = (x1, y1, x2, y2, stroke, strokeWidth = 1, more = {}) => ({ type: 'line', x1, y1, x2, y2, stroke, strokeWidth, ...more });
const group = (children, more = {}) => ({ type: 'group', children, ...more });
const repeat = (count, children, more = {}) => ({ type: 'repeat', count, children, ...more });
const label = (x, y, text, fontSize, fill, more = {}) => ({ type: 'text', x, y, text, fontSize, fill, ...more });
const trace = (d, stroke, strokeWidth = 1, more = {}) => path(d, null, { stroke, strokeWidth, lineCap: 'round', lineJoin: 'round', ...more });
const linear = (x1, y1, x2, y2, stops) => ({ type: 'linear', x1, y1, x2, y2, stops });
const vertical = (y1, y2, ...colors) => linear(0, y1, 0, y2, colors.map((color, i) => [i / (colors.length - 1), color]));
const radial = (x1, y1, x2, y2, r2, stops, r1 = 0) => ({ type: 'radial', x1, y1, r1, x2, y2, r2, stops });
function glow(x, y, r, light, more = {}) {
  const fade = /^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(light) ? `${light.slice(0, 7)}00` : '#e5ddd400';
  return circle(x, y, r, radial(x, y, x, y, r, [[0, light], [1, fade]]), more);
}
const transform = (x, y, scaleX = 1, scaleY = scaleX, rotation = 0) => ({ x, y, scaleX, scaleY, rotation });
const color = (key, label) => ({ key, label, type: 'color' });
const slider = (key, label, min = 0, max = 1, step = 0.05) => ({ key, label, type: 'range', min, max, step });
const toggle = (key, label) => ({ key, label, type: 'toggle' });
const variant = (when, set) => ({ when, set });
const atNight = (set) => variant({ time: ['night'] }, set);
const atTwilight = (set) => variant({ time: ['dawn', 'dusk'] }, set);
const inWeather = (set, ...weather) => variant({ weather }, set);
const inSeason = (set, ...season) => variant({ season }, set);

function maker(groupId) {
  return (key, title, description, bounds, nodes, options = {}) => ({
    version: 1,
    id: `${groupId}-${key}`,
    group: groupId,
    title,
    description,
    renderer: 'vector',
    phase: 'land',
    bounds,
    defaults: {},
    controls: [],
    variants: [],
    nodes,
    ...options,
  });
}

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
}

function layer(block, id, options = {}) {
  return { id, block: block.id, name: block.title, ...options };
}

function action(target, start, end, from, to, ease = 'linear') {
  return { target, from, to, start, end, ease };
}

function event(id, title, interval, duration, offset, actions, when = {}) {
  return { id, title, enabled: true, interval, duration, offset, when, actions };
}

module.exports = {
  path, rect, ellipse, circle, line, group, repeat, label, trace, linear, vertical, radial, glow, transform,
  color, slider, toggle, variant, atNight, atTwilight, inWeather, inSeason, maker, random, layer, action, event,
};

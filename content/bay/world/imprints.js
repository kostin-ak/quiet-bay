'use strict';

const Imprints = (() => {
  const TAU = Math.PI * 2;
  const id = /^[a-z][a-z0-9_-]{0,47}$/;
  const parameter = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
  const surfaces = new Set(['snow', 'ice', 'wet', 'any']);
  const builtins = {
    boot: { surface: 'snow', mode: 'stamp', parts: [
      { type: 'ellipse', x: 1.45, rx: 2.45, ry: 1.86, color: '$snowTone', opacity: '=.64 * snowToneDepth' },
      { type: 'ellipse', x: -2.75, rx: 1.15, ry: 1.48, color: '$snowTone', opacity: '=.64 * snowToneDepth' },
    ] },
    oval: { surface: 'snow', mode: 'stamp', parts: [
      { type: 'ellipse', rx: '=size', ry: '=size * .5', color: '$snowTone', opacity: '=.64 * snowToneDepth' },
    ] },
    tread: { surface: 'snow', mode: 'stamp', parts: [
      { type: 'ellipse', x: .5, rx: '=size * 1.05', ry: '=size * .56', color: '$snowTone', opacity: '=.38 * snowToneDepth' },
      { type: 'stroke', x: '=size * .57', y: '=-size * .38', x2: '=size * .57', y2: '=size * .38', width: '=size * .17', color: '$snowTone', opacity: '=.63 * snowToneDepth' },
      { type: 'stroke', x: '=size * .16', y: '=-size * .45', x2: '=size * .16', y2: '=size * .45', width: '=size * .16', color: '$snowTone', opacity: '=.63 * snowToneDepth' },
      { type: 'stroke', x: '=-size * .54', y: '=-size * .33', x2: '=-size * .54', y2: '=size * .33', width: '=size * .24', color: '$snowTone', opacity: '=.63 * snowToneDepth' },
    ] },
    paw: { surface: 'snow', mode: 'stamp', parts: [
      { type: 'ellipse', rx: '=size', ry: '=size * .54', color: '$snowTone', opacity: '=.58 * snowToneDepth' },
    ] },
    pads: { surface: 'snow', mode: 'stamp', parts: [
      { type: 'ellipse', x: '=-size * .25', rx: '=size * .65', ry: '=size * .48', color: '$snowTone', opacity: '=.62 * snowToneDepth' },
      { type: 'ellipse', x: '=size * .48', y: '=-size * .37', rx: '=size * .3', ry: '=size * .24', color: '$snowTone', opacity: '=.57 * snowToneDepth' },
      { type: 'ellipse', x: '=size * .69', rx: '=size * .28', ry: '=size * .22', color: '$snowTone', opacity: '=.57 * snowToneDepth' },
      { type: 'ellipse', x: '=size * .48', y: '=size * .37', rx: '=size * .3', ry: '=size * .24', color: '$snowTone', opacity: '=.57 * snowToneDepth' },
    ] },
    ski: { surface: 'snow', mode: 'segment', parts: [
      { type: 'stroke', width: '$skiWidth', color: '$grooveColor', opacity: '=.44 * grooveGain' },
      { type: 'stroke', screenY: 1.7, width: 1.2, color: '$grooveLight', opacity: '=.44 * grooveGain' },
    ] },
    sled: { surface: 'snow', mode: 'segment', parts: [
      { type: 'stroke', width: '$sledWidth', color: '$grooveColor', opacity: '=.44 * grooveGain' },
      { type: 'stroke', screenY: 1.7, width: 1.2, color: '$grooveLight', opacity: '=.44 * grooveGain' },
    ] },
    skate: { surface: 'ice', mode: 'segment', parts: [
      { type: 'stroke', width: '$skateWidth', color: '$iceColor', opacity: '=.27 * skateDepth' },
      { type: 'stroke', screenY: -1, width: 1, color: '$iceLight', opacity: '=.6 * skateDepth' },
    ] },
    mud: { surface: 'wet', mode: 'stamp', parts: [
      { type: 'ellipse', rx: '=size', ry: '=size * .48', color: '$mudTone', opacity: '=.6 * mudDepth' },
    ] },
  };
  const fields = {
    footSize: [1, .1, 5], footDepth: [1, 0, 3], footStep: [0, 0, 48],
    snowResistance: [1, .05, 8], rainResistance: [1, .05, 8],
    skiWidth: [3.3, .1, 24], sledWidth: [2, .1, 24], skateWidth: [1.9, .1, 24], skateDepth: [1, 0, 3],
    skiStep: [5, .5, 28], sledStep: [5, .5, 28], skateStep: [4, .5, 28], skateCover: [.46, .05, 8],
    trailWidth: [1, .35, 3], trailDepth: [1, 0, 3], mudDepth: [1, 0, 3], traceDepth: [1, 0, 3],
    pathPasses: [0, 0, 32], regrowDays: [0, 0, 30], mudDryMinutes: [-1, -1, 720],
    edgeSeconds: [-1, -1, 1800], edgeLimit: [0, 0, 1200], grooveDepth: [-1, -1, 3],
  };
  const colors = {
    snowColor: '#435772', pathColor: '#ae7e57', mudColor: '#54392c', grooveColor: '#344f75', grooveLight: '#f7fcff',
    iceColor: '#386488', iceLight: '#f4ffff',
  };
  const fieldEntries = Object.entries(fields);
  const colorEntries = Object.entries(colors);
  const localNames = new Set(['size', 'angle', 'length', 'worldX', 'worldY', 'freshness', 'visits']);
  const liveNames = new Set(['time', 'dt', 'second', 'minute', 'hour', 'pointerX', 'pointerY', 'pointerDown', 'pointerActive']);
  const scalar = (v, fallback, low, high) => Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : fallback;
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  const hex = (value, fallback) => {
    if (typeof value !== 'string') return fallback;
    if (/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(value)) return value;
    if (/^#[\da-f]{3}$/i.test(value)) return '#' + [...value.slice(1)].map((c) => c + c).join('');
    return fallback;
  };
  const numericSource = (raw) => typeof raw === 'string' && (raw.startsWith('$') ? raw.slice(1) : raw.startsWith('=') ? raw.slice(1) : false);
  let presets;
  let names;
  let block;
  let style;
  let animated = false;
  let enabled = true;

  function collect(source, dependencies) {
    for (const name of source.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []) dependencies.add(name);
  }

  function number(value, fallback, low, high, dependencies) {
    if (value === undefined || Number.isFinite(value)) {
      const literal = scalar(value, fallback, low, high);
      return () => literal;
    }
    const source = numericSource(value);
    if (!source || (value[0] === '$' && !parameter.test(source))) throw new Error('expected a number, =formula or $parameter');
    const formula = BlockExpressions.compile(source);
    collect(source, dependencies);
    return (env) => {
      try { return scalar(formula(env), fallback, low, high); }
      catch { return fallback; }
    };
  }

  function paint(value, dependencies) {
    if (typeof value === 'string' && value.startsWith('$') && parameter.test(value.slice(1))) {
      const name = value.slice(1);
      dependencies.add(name);
      return (env) => hex(env[name], env.snowTone);
    }
    const literal = hex(value, undefined);
    if (!literal) throw new Error('expected a hex color or $parameter');
    return () => literal;
  }

  function compilePreset(value, dependencies) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('expected an imprint object');
    const { mode, surface, parts } = value;
    if (!surfaces.has(surface) || !['stamp', 'segment'].includes(mode) ||
        !Array.isArray(parts) || !parts.length || parts.length > 8) throw new Error('invalid imprint preset');
    const styleFor = (part) => ({
      color: paint(part.color, dependencies),
      opacity: number(part.opacity, 1, 0, 1, dependencies),
    });
    const getNumber = (part, key, fallback = 0, low = -128, high = 128) => number(part[key], fallback, low, high, dependencies);
    const fixedWeather = value.weather === undefined ? 1 : Number.isFinite(value.weather) ? scalar(value.weather, 1, .05, 8) : undefined;
    return {
      mode, surface,
      step: getNumber(value, 'step', -1, -1, 48),
      size: getNumber(value, 'size', 1, .05, 8),
      weather: getNumber(value, 'weather', 1, .05, 8),
      fixedWeather, weatherMax: fixedWeather ?? 8,
      segmentStable: ![value.size, ...parts.flatMap(Object.values)].some((raw) => {
        const source = numericSource(raw);
        return source && (source.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []).some((name) => localNames.has(name));
      }),
      parts: parts.map((part) => {
        const base = styleFor(part);
        if (mode === 'stamp' && part.type === 'ellipse') {
          return { ...base, type: 'ellipse', x: getNumber(part, 'x'), y: getNumber(part, 'y'),
            rx: getNumber(part, 'rx', 1, 0), ry: getNumber(part, 'ry', 1, 0), angle: getNumber(part, 'angle', 0, -TAU, TAU) };
        }
        if (part.type !== 'stroke') throw new Error('unsupported imprint part');
        const stroke = { ...base, type: 'stroke', width: getNumber(part, 'width', 1, 0, 32) };
        if (mode === 'segment') return { ...stroke, offset: getNumber(part, 'offset'), screenY: getNumber(part, 'screenY') };
        return { ...stroke, x: getNumber(part, 'x'), y: getNumber(part, 'y'), x2: getNumber(part, 'x2'), y2: getNumber(part, 'y2') };
      }),
    };
  }

  function compile(manifest) {
    names = new Set(['snowToneDepth']);
    presets = new Map(Object.entries(builtins).map(([kind, value]) => [kind, compilePreset(value, names)]));
    for (const [kind, value] of Object.entries(manifest?.imprints ?? {}).slice(0, 24)) {
      if (!id.test(kind)) continue;
      try { presets.set(kind, compilePreset(value, names)); }
      catch (error) { console.warn(`imprints.${kind}: ${error.message}`); }
    }
    animated = [...names].some((name) => liveNames.has(name));
  }

  function validate(value) {
    if (value === undefined) return [];
    if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length > 24) return ['imprints: expected up to 24 presets'];
    const errors = [];
    for (const [kind, definition] of Object.entries(value)) {
      try {
        if (!id.test(kind) || kind === 'grass') throw new Error('invalid imprint name');
        compilePreset(definition, new Set());
      } catch (error) { errors.push(`imprints.${kind.slice(0, 64)}: ${error.message}`); }
    }
    return errors;
  }

  function settings(values = {}) {
    const preferences = Display.prefs;
    const data = Object.create(null);
    for (const [name, [fallback, lo, hi]] of fieldEntries) data[name] = scalar(values[name], fallback, lo, hi);
    for (const [name, fallback] of colorEntries) data[name] = hex(values[name], fallback);
    data.areaTop = values.trackArea === 'scene' ? 0 : 740;
    data.footShape = ['sole', 'oval', 'tread'].includes(values.footShape) ? values.footShape : 'sole';
    data.pawShape = values.pawShape === 'pads' ? 'pads' : 'oval';
    data.customTrackColors = Boolean(values.customTrackColors);
    data.autoMud = values.autoMud !== false && values.autoMud !== 0;
    data.pathPasses ||= scalar(preferences.passes, 4, .25, 32);
    data.regrowDays ||= scalar(preferences.regrow, 3, .01, 30);
    if (data.mudDryMinutes < 0) data.mudDryMinutes = scalar(preferences.dryMinutes, 60, 0, 720);
    if (data.edgeSeconds < 0) data.edgeSeconds = scalar(preferences.skateSeconds, 180, 0, 1800);
    data.edgeLimit = Math.floor(data.edgeLimit || scalar(preferences.skateLength, 360, 1, 1200));
    data.grooveGain = data.grooveDepth < 0 ? scalar(preferences.grooveStrength, 75, 0, 100) / 100 : data.grooveDepth;
    data.traceDepth *= scalar(preferences.traceStrength, 100, 0, 100) / 100;
    data.snowToneDepth = scalar(values.snowToneDepth, data.footDepth, 0, 3);
    for (const name of names) {
      if (own(data, name) || localNames.has(name)) continue;
      const value = values[name];
      if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'string') data[name] = value;
    }
    return data;
  }

  function configure(values, manifest, active = true) {
    const definition = block !== manifest || !presets;
    if (definition) { block = manifest; compile(block); }
    const next = settings(values ?? manifest?.defaults);
    const keys = Object.keys(next);
    const changed = definition || enabled !== active || !style || keys.length !== Object.keys(style).length ||
      keys.some((name) => next[name] !== style[name]);
    enabled = active;
    if (changed) style = next;
    return changed;
  }

  function current() {
    if (!style) configure();
    return style;
  }

  function preset(kind) {
    const data = current();
    if (kind === 'boot' && data.footShape !== 'sole') kind = data.footShape;
    if (kind === 'paw' && data.pawShape === 'pads') kind = 'pads';
    return presets.get(kind);
  }

  function context(state, time = 0, dt = 0) {
    const data = current();
    const env = Object.assign(BlockVector.scope(state, time, dt), data);
    const palette = hex(state?.palette?.[6], colors.snowColor);
    env.snowTone = data.customTrackColors ? data.snowColor : palette;
    env.mudTone = data.customTrackColors ? data.mudColor : Art.mix(data.mudColor, palette, .32 + (state?.night || 0) * .43);
    return env;
  }

  function onSurface(def, state, wet = 0) {
    return def.surface === 'any' || (def.surface === 'snow' && state?.ground >= .08) ||
      (def.surface === 'ice' && state?.frozen) || (def.surface === 'wet' && wet > 0);
  }

  function pointEnv(env, x, y, angle, size, freshness = 1, visits = 1) {
    env.worldX = x;
    env.worldY = y;
    env.angle = angle;
    env.size = size;
    env.length = size;
    env.freshness = freshness;
    env.visits = visits;
  }

  function drawStamp(c, def, x, y, angle, size, alpha, visits, env, bounds) {
    pointEnv(env, x, y, angle, size, alpha, visits);
    const scale = env.footSize * def.size(env);
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const cy = y - env.areaTop;
    for (const part of def.parts) {
      const opacity = alpha * part.opacity(env);
      if (!opacity) continue;
      const dx = part.x(env) * scale, dy = part.y(env) * scale;
      const a = x + dx * cos - dy * sin, b = cy + dx * sin + dy * cos;
      c.globalAlpha = opacity;
      c.beginPath();
      if (part.type === 'ellipse') {
        const rx = part.rx(env) * scale, ry = part.ry(env) * scale;
        if (!rx || !ry) continue;
        const r = Math.max(rx, ry) + 1;
        c.fillStyle = part.color(env);
        c.ellipse(a, b, rx, ry, angle + part.angle(env), 0, TAU);
        c.fill();
        bounds(a - r, b + env.areaTop - r, a + r, b + env.areaTop + r);
      } else {
        const u = part.x2(env) * scale, v = part.y2(env) * scale;
        const endX = x + u * cos - v * sin, endY = cy + u * sin + v * cos;
        const width = part.width(env) * scale;
        if (!width) continue;
        c.lineCap = 'round';
        c.lineWidth = width;
        c.strokeStyle = part.color(env);
        c.moveTo(a, b);
        c.lineTo(endX, endY);
        c.stroke();
        bounds(Math.min(a, endX) - width, Math.min(b, endY) + env.areaTop - width,
          Math.max(a, endX) + width, Math.max(b, endY) + env.areaTop + width);
      }
    }
  }

  function collection(c, env, bounds) {
    // Collect authored strokes by style, then paint shadow and highlight in declaration order.
    const layers = Array.from({ length: 8 }, () => new Map());
    const styles = new Map();
    function segmentStyle(def) {
      if (def.segmentStable && styles.has(def)) return styles.get(def);
      const scale = def.size(env);
      const parts = def.parts.map((part) => ({
        width: Math.round(part.width(env) * scale * 20) / 20,
        opacity: part.opacity(env), color: part.color(env), offset: part.offset(env) * scale, screenY: part.screenY(env) * scale,
      }));
      if (def.segmentStable) styles.set(def, parts);
      return parts;
    }
    return {
      add(def, x, y, u, v, alpha, length, angle) {
        if (!length || !alpha) return;
        pointEnv(env, x, y, angle, length, alpha);
        for (const [i, { color, width, opacity: gain, offset, screenY }] of segmentStyle(def).entries()) {
          const opacity = Math.round(gain * alpha * 1000) / 1000;
          if (!width || !opacity) continue;
          const dx = offset * (y - v) / length, dy = screenY + offset * (u - x) / length;
          const key = `${color}/${width}/${opacity}`;
          const layer = layers[i];
          if (!layer.has(key)) {
            if (layer.size >= 96) continue;
            layer.set(key, { path: new Path2D(), color, width, opacity });
          }
          const path = layer.get(key).path;
          path.moveTo(x + dx, y + dy - env.areaTop);
          path.lineTo(u + dx, v + dy - env.areaTop);
          bounds(Math.min(x, u) + dx - width, Math.min(y, v) + dy - width,
            Math.max(x, u) + dx + width, Math.max(y, v) + dy + width);
        }
      },
      draw() {
        c.save();
        c.lineCap = 'round';
        for (const layer of layers) for (const { path, color, width, opacity } of layer.values()) {
          c.globalAlpha = opacity;
          c.lineWidth = width;
          c.strokeStyle = color;
          c.stroke(path);
        }
        c.restore();
      },
    };
  }

  return {
    configure, current, preset, context, onSurface, pointEnv, drawStamp, collection, validate,
    allowed(kind) { return typeof kind === 'string' && id.test(kind); },
    get enabled() { return enabled; },
    get animated() { return animated; },
  };
})();

window.Imprints = Imprints;

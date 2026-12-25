'use strict';

window.BlockVector = (() => {
  const { compile, isName } = window.BlockExpressions;
  const MAX_SCRIPT = 48;
  const MAX_NODES = 256;
  const MAX_LEVELS = 12;
  const MAX_VISITS = 512;
  const MAX_GEOMETRY = 8192;
  const MAX_COORD = 32768;
  const MAX_SEGMENTS = 128;
  const MAX_REPEAT = 64;
  const MAX_CACHED_COLORS = 512;
  const MAX_CACHED_PATHS = 256;
  const MAX_ASSET_SIZE = 4 * Math.ceil(256 * 1024 / 3) + 32;
  const MAX_CACHED_IMAGES = 48;
  const IMAGE_IDLE_MS = 5000;
  const RAD = Math.PI / 180;
  const TAU = Math.PI * 2;
  const paths = new WeakMap();
  const pathData = new Map();
  const colors = new Set();
  const scripts = new WeakMap();
  const images = new Map();
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  const object = (value) => value && typeof value === 'object' && !Array.isArray(value);
  const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
  const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
  const reference = (value) => typeof value === 'string' && (value[0] === '=' || value[0] === '$');
  const assetName = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}\.(?:svg|png|jpg|webp)$/;
  const dataImage = /^data:image\/(svg\+xml|png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  const colorSyntax = /^(?:#[\da-f]{3}(?:[\da-f]|[\da-f]{3}(?:[\da-f]{2})?)?|[a-z][a-z-]{0,40}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([\da-z.%,+\s/-]{1,128}\))$/i;
  const fontSyntax = /^[\p{L}\d _-]+(?:,\s*[\p{L}\d _-]+)*$/u;
  const geometryTypes = new Set(['rect', 'ellipse', 'circle', 'line', 'polygon', 'star', 'path']);
  const commandSize = Object.freeze({ M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 });
  const dynamicMethods = Object.freeze({
    M: 'moveTo', L: 'lineTo', C: 'bezierCurveTo', Q: 'quadraticCurveTo', Z: 'closePath',
  });

  function scope(state, t, dt, pointer) {
    const now = new Date();
    const calendar = new Date(state?.date ?? now);
    const date = Number.isFinite(+calendar) ? calendar : now;
    const time = Math.max(0, finite(t));
    const manual = Number.isFinite(state?.hour) && state.hour >= 0;
    const hour = manual ? Math.floor(state.hour) % 24 : now.getHours();
    const minute = manual ? Math.floor((state.hour % 1) * 60 + 1e-8) : now.getMinutes();
    const second = manual ? time % 60 : now.getSeconds() + now.getMilliseconds() / 1000;
    const weather = state?.kind;
    return Object.assign(Object.create(null), {
      time, dt: Math.max(0, finite(dt)), hour, minute, second,
      month: date.getMonth() + 1, day: date.getDate(), weekday: date.getDay(),
      night: finite(state?.night), dusk: finite(state?.dusk), cloud: finite(state?.cloud),
      wind: finite(state?.wind), gust: finite(state?.gust), direction: finite(state?.direction),
      crosswind: finite(state?.crosswind), temperature: finite(state?.temp, finite(state?.climate)),
      ground: finite(state?.ground), pack: finite(state?.pack), lit: finite(state?.lit),
      awake: finite(state?.awake), smoke: finite(state?.smoke), intensity: finite(state?.intensity),
      frozen: +Boolean(state?.frozen), solarAltitude: finite(state?.solar?.altitude),
      clear: +(weather === 'clear'), clouds: +(weather === 'clouds'), fog: +(weather === 'fog'),
      rain: +(weather === 'rain'), storm: +(weather === 'storm'), snow: +(weather === 'snow'),
      pointerX: finite(pointer?.x), pointerY: finite(pointer?.y),
      pointerDown: +Boolean(pointer?.down), pointerActive: +Boolean(pointer?.active),
    });
  }

  function makeScript(script) {
    if (script === undefined) return { steps: [], errors: [] };
    if (!object(script)) return { steps: [], errors: ['script must be an object of formulas'] };
    const keys = Object.keys(script);
    if (keys.length > MAX_SCRIPT) return { steps: [], errors: [`script exceeds ${MAX_SCRIPT} assignments`] };
    const steps = [];
    const errors = [];
    for (const key of keys) {
      if (!isName(key)) {
        errors.push(`script.${key.slice(0, 64)}: invalid or reserved name`);
        continue;
      }
      const source = script[key];
      try {
        if (typeof source !== 'string' || source.length > 320) throw new Error('expected a formula of at most 320 characters');
        steps.push([key, compile(source.startsWith('=') ? source.slice(1) : source)]);
      } catch (error) {
        errors.push(`script.${key}: ${error.message}`);
      }
    }
    return { steps, errors };
  }

  function copyBindings(env) {
    const values = Object.create(null);
    if (env == null) return values;
    for (const key of Object.keys(env)) {
      const slot = Object.getOwnPropertyDescriptor(env, key);
      if (slot && own(slot, 'value')) values[key] = slot.value;
    }
    return values;
  }

  function run(script, env) {
    if (script === undefined) return env;
    let plan = object(script) && scripts.get(script);
    if (!plan) {
      plan = makeScript(script);
      if (object(script)) scripts.set(script, plan);
    }
    if (plan.errors.length) throw new Error(plan.errors.join('\n'));
    if (!plan.steps.length) return env;
    const pending = copyBindings(env);
    for (const [key, fn] of plan.steps) {
      try {
        pending[key] = fn(pending);
        const slot = Object.getOwnPropertyDescriptor(env, key);
        if (slot ? !slot.writable : !Object.isExtensible(env)) throw new Error('parameter is read-only');
      } catch (error) {
        throw new Error(`script.${key}: ${error.message}`);
      }
    }
    for (const [key] of plan.steps) {
      const value = pending[key];
      Object.defineProperty(env, key, own(env, key) ? { value } : { value, writable: true, enumerable: true, configurable: true });
    }
    return env;
  }

  function read(value, check, label) {
    try {
      if (typeof value === 'string') {
        if (value.startsWith('=')) {
          const fn = compile(value.slice(1));
          return (env) => checkAtDraw(fn, env, check, label);
        }
        if (value.startsWith('$')) {
          const name = value.slice(1);
          if (!isName(name)) throw new Error('invalid parameter reference');
          const fn = (env) => {
            const slot = Object.getOwnPropertyDescriptor(env, name);
            if (!slot || !own(slot, 'value')) throw new Error(`Unknown parameter ${name}`);
            return slot.value;
          };
          return (env) => checkAtDraw(fn, env, check, label);
        }
      }
      const literal = check(value);
      return () => literal;
    } catch (error) {
      throw new Error(`${label}: ${error.message}`);
    }
  }

  function checkAtDraw(fn, env, check, label) {
    try {
      return check(fn(env));
    } catch (error) {
      throw new Error(`${label}: ${error.message}`);
    }
  }

  function coordinate(value) {
    if (typeof value === 'boolean') return +value;
    if (!Number.isFinite(value) || Math.abs(value) > MAX_COORD) {
      throw new Error(`expected a number within ±${MAX_COORD}`);
    }
    return value;
  }

  function nonnegative(value) {
    const n = coordinate(value);
    if (n < 0) throw new Error('expected a nonnegative number');
    return n;
  }

  function text(value) {
    if (typeof value !== 'string' || value.length > 512) throw new Error('expected up to 512 characters of text');
    return value;
  }

  function color(value) {
    if (value === 'none' || value === null) return null;
    if (colors.has(value)) return value;
    if (typeof value !== 'string' || value.length > 160 || !colorSyntax.test(value) ||
        (window.CSS?.supports && !window.CSS.supports('color', value))) throw new Error('expected a CSS color');
    if (colors.size === MAX_CACHED_COLORS) colors.delete(colors.values().next().value);
    colors.add(value);
    return value;
  }

  function choice(...options) {
    return (value) => {
      if (!options.includes(value)) throw new Error(`expected ${options.join(', ')}`);
      return value;
    };
  }

  function valueOf(node, key, fallback) {
    return own(node, key) ? node[key] : fallback;
  }

  function field(node, key, fallback, label, check = coordinate) {
    return read(valueOf(node, key, fallback), check, `${label}.${key}`);
  }

  function fields(node, fallback, label, checks = {}) {
    const entries = Object.entries(fallback);
    const inputs = entries.map(([key, value]) => field(node, key, value, label, valueOf(checks, key, coordinate)));
    if (entries.every(([key]) => !reference(valueOf(node, key)))) {
      const values = inputs.map((input) => input());
      return () => values;
    }
    return (env) => inputs.map((input) => input(env));
  }

  function makeTransform(transform, label) {
    if (transform === undefined) return null;
    if (!object(transform)) throw new Error(`${label}: expected a transform object`);
    const values = fields(transform, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, originX: 0, originY: 0 }, label);
    return (c, env) => {
      const [x, y, angle, scaleX, scaleY, ox, oy] = values(env);
      if (x || y || ox || oy) c.translate(x + ox, y + oy);
      if (angle) c.rotate(angle * RAD);
      if (scaleX !== 1 || scaleY !== 1) c.scale(clamp(scaleX, -16, 16), clamp(scaleY, -16, 16));
      if (ox || oy) c.translate(-ox, -oy);
    };
  }

  function makePaint(value, label) {
    if (!object(value)) {
      const get = read(value, color, label);
      return (_c, env) => get(env);
    }
    const radial = value.type === 'radial';
    if (value.type !== 'linear' && !radial) throw new Error(`${label}: expected a linear or radial gradient`);
    const position = radial
      ? fields(value, { x1: 0, y1: 0, r1: 0, x2: 0, y2: 0, r2: 100 }, label, { r1: nonnegative, r2: nonnegative })
      : fields(value, { x1: 0, y1: 0, x2: 100, y2: 0 }, label);
    if (!Array.isArray(value.stops) || value.stops.length < 2 || value.stops.length > 12) {
      throw new Error(`${label}.stops: expected 2 to 12 gradient stops`);
    }
    const stops = value.stops.map((stop, i) => {
      const stopLabel = `${label}.stops[${i}]`;
      if (!Array.isArray(stop) || stop.length !== 2) throw new Error(`${stopLabel}: expected [position, color]`);
      return [
        read(stop[0], (value) => {
          const n = coordinate(value);
          if (n < 0 || n > 1) throw new Error('expected a position from 0 to 1');
          return n;
        }, `${stopLabel}[0]`),
        read(stop[1], (value) => {
          const paint = color(value);
          if (paint === null) throw new Error('expected a gradient color');
          return paint;
        }, `${stopLabel}[1]`),
      ];
    });
    const gradients = new WeakMap();
    return (c, env) => {
      const points = position(env);
      const values = [];
      let hex = true;
      for (const [at, getColor] of stops) {
        const offset = at(env);
        const color = getColor(env);
        values.push(offset, color);
        hex &&= color[0] === '#';
      }
      const previous = hex && gradients.get(c);
      if (previous && points.every((point, i) => point === previous.points[i]) &&
          values.every((value, i) => value === previous.values[i])) return previous.gradient;
      const gradient = radial ? c.createRadialGradient(...points) : c.createLinearGradient(...points);
      for (let i = 0; i < values.length; i += 2) gradient.addColorStop(values[i], values[i + 1]);
      // Gradients use the drawing transform. Hex stops are independent of CSS context.
      if (hex) gradients.set(c, { points, values, gradient });
      return gradient;
    };
  }

  function literalPath(source, label) {
    if (typeof source !== 'string' || !/^\s*[Mm]/.test(source) || source.length > 4096) {
      throw new Error(`${label}: expected an SVG path beginning with M or m (at most 4096 characters)`);
    }
    const spaces = /[\s,]*/y;
    const number = /[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y;
    const flag = /[01]/y;
    let position = 0;
    let segments = 0;
    let command = '';
    function consume(pattern) {
      pattern.lastIndex = position;
      const match = pattern.exec(source);
      if (match) position = pattern.lastIndex;
      return match?.[0];
    }
    while (position < source.length) {
      consume(spaces);
      if (position === source.length) break;
      const letter = source[position].toUpperCase();
      if (own(commandSize, letter)) {
        command = letter;
        position++;
      }
      if (!command) throw new Error(`${label}: expected an SVG path command at column ${position + 1}`);
      if (++segments > MAX_SEGMENTS) throw new Error(`${label}: SVG path exceeds ${MAX_SEGMENTS} segments`);
      for (let i = 0; i < commandSize[command]; i++) {
        consume(spaces);
        const part = consume(command === 'A' && (i === 3 || i === 4) ? flag : number);
        if (part === undefined || Math.abs(Number(part)) > MAX_COORD || (command === 'A' && i < 2 && Number(part) < 0)) {
          throw new Error(`${label}: invalid SVG path argument at column ${position + 1}`);
        }
      }
      if (command === 'Z') command = '';
    }
    let path;
    return (_c, _env, budget) => {
      spend(budget, segments);
      if (!path) {
        path = pathData.get(source);
        if (!path) {
          path = new Path2D(source);
          if (pathData.size === MAX_CACHED_PATHS) pathData.delete(pathData.keys().next().value);
          pathData.set(source, path);
        }
      }
      return path;
    };
  }

  function dynamicPath(commands, label) {
    if (!Array.isArray(commands) || !commands.length || commands.length > MAX_SEGMENTS || commands[0]?.[0] !== 'M') {
      throw new Error(`${label}: expected 1 to ${MAX_SEGMENTS} path commands beginning with M`);
    }
    const operations = commands.map((command, i) => {
      const at = `${label}[${i}]`;
      if (!Array.isArray(command) || !own(dynamicMethods, command[0]) || command.length !== commandSize[command[0]] + 1) {
        throw new Error(`${at}: expected M x y, L x y, Q cx cy x y, C cx1 cy1 cx2 cy2 x y or Z`);
      }
      return [dynamicMethods[command[0]], command.slice(1).map((value, j) => read(value, coordinate, `${at}[${j + 1}]`))];
    });
    return (c, env, budget) => {
      spend(budget, operations.length);
      c.beginPath();
      for (const [method, args] of operations) c[method](...args.map((get) => get(env)));
    };
  }

  function makeGeometry(node, label) {
    const shape = (defaults, draw, checks) => {
      const args = fields(node, defaults, label, checks);
      return (c, env) => {
        c.beginPath();
        draw(c, ...args(env));
      };
    };
    switch (node.type) {
      case 'rect': return shape({ x: 0, y: 0, width: 0, height: 0, radius: 0 }, (c, x, y, w, h, r) => {
        if (!r) c.rect(x, y, w, h);
        else if (c.roundRect) c.roundRect(x, y, w, h, r);
        else {
          r = Math.min(r, w / 2, h / 2);
          c.moveTo(x + r, y);
          c.arcTo(x + w, y, x + w, y + h, r);
          c.arcTo(x + w, y + h, x, y + h, r);
          c.arcTo(x, y + h, x, y, r);
          c.arcTo(x, y, x + w, y, r);
          c.closePath();
        }
      }, { width: nonnegative, height: nonnegative, radius: nonnegative });
      case 'ellipse': return shape({ cx: 0, cy: 0, rx: 0, ry: 0 }, (c, x, y, rx, ry) => {
        c.ellipse(x, y, rx, ry, 0, 0, TAU);
      }, { rx: nonnegative, ry: nonnegative });
      case 'circle': return shape({ cx: 0, cy: 0, r: 0 }, (c, x, y, r) => c.arc(x, y, r, 0, TAU), { r: nonnegative });
      case 'line': return shape({ x1: 0, y1: 0, x2: 0, y2: 0 }, (c, x1, y1, x2, y2) => {
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
      });
      case 'polygon': {
        if (!Array.isArray(node.points) || node.points.length < 3 || node.points.length > MAX_SEGMENTS) {
          throw new Error(`${label}.points: expected 3 to ${MAX_SEGMENTS} [x, y] points`);
        }
        const points = node.points.map((point, i) => {
          const at = `${label}.points[${i}]`;
          if (!Array.isArray(point) || point.length !== 2) throw new Error(`${at}: expected [x, y]`);
          return [read(point[0], coordinate, `${at}[0]`), read(point[1], coordinate, `${at}[1]`)];
        });
        return (c, env, budget) => {
          spend(budget, points.length);
          c.beginPath();
          const [firstX, firstY] = points[0];
          c.moveTo(firstX(env), firstY(env));
          for (let i = 1; i < points.length; i++) c.lineTo(points[i][0](env), points[i][1](env));
          c.closePath();
        };
      }
      case 'star': {
        const args = fields(node, { cx: 0, cy: 0, r: 0, innerRadius: 0, points: 5, angle: -90 }, label,
          { r: nonnegative, innerRadius: nonnegative });
        return (c, env, budget) => {
          const [cx, cy, outer, inner, rawPoints, degrees] = args(env);
          const count = clamp(Math.floor(rawPoints), 3, 64) * 2;
          const angle = degrees * RAD;
          spend(budget, count);
          c.beginPath();
          c.moveTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
          for (let i = 1; i < count; i++) {
            const turn = angle + (i * TAU) / count;
            const r = i % 2 ? inner : outer;
            c.lineTo(cx + Math.cos(turn) * r, cy + Math.sin(turn) * r);
          }
          c.closePath();
        };
      }
      case 'path': {
        if (own(node, 'd') && own(node, 'commands')) throw new Error(`${label}: use one path representation`);
        return own(node, 'd') ? literalPath(node.d, `${label}.d`) : dynamicPath(node.commands, `${label}.commands`);
      }
      default: throw new Error(`${label}: expected a geometry node`);
    }
  }

  function makeStyle(node, label) {
    const line = node.type === 'line';
    const fill = makePaint(valueOf(node, 'fill', line ? null : '#000'), `${label}.fill`);
    const stroke = makePaint(valueOf(node, 'stroke', line ? '#000' : null), `${label}.stroke`);
    const width = field(node, 'strokeWidth', 1, label, nonnegative);
    const cap = field(node, 'lineCap', 'butt', label, choice('butt', 'round', 'square'));
    const join = field(node, 'lineJoin', 'miter', label, choice('miter', 'round', 'bevel'));
    return (c, env) => {
      const fillStyle = fill(c, env);
      const strokeStyle = stroke(c, env);
      const lineWidth = strokeStyle ? width(env) : 0;
      if (fillStyle) c.fillStyle = fillStyle;
      if (lineWidth) {
        c.strokeStyle = strokeStyle;
        c.lineWidth = lineWidth;
        c.lineCap = cap(env);
        c.lineJoin = join(env);
      }
      return [Boolean(fillStyle), Boolean(lineWidth)];
    };
  }

  function makeText(node, label) {
    const style = makeStyle(node, label);
    const coordinates = fields(node, { x: 0, y: 0, fontSize: 16, maxWidth: 0 }, label,
      { fontSize: nonnegative, maxWidth: nonnegative });
    const content = field(node, 'text', '', label, (value) => Number.isFinite(value) ? String(value) : text(value));
    const family = field(node, 'fontFamily', 'sans-serif', label, (value) => {
      if (typeof value !== 'string' || value.length > 96 || !fontSyntax.test(value.trim())) throw new Error('expected font family names');
      return value;
    });
    const weight = field(node, 'fontWeight', 'normal', label, (value) => {
      if (value === 'normal' || value === 'bold') return value;
      if (!Number.isInteger(value) || value < 100 || value > 900) throw new Error('expected normal, bold or a weight from 100 to 900');
      return value;
    });
    const align = field(node, 'align', 'start', label, choice('start', 'end', 'left', 'center', 'right'));
    const baseline = field(node, 'baseline', 'alphabetic', label,
      choice('top', 'hanging', 'middle', 'alphabetic', 'ideographic', 'bottom'));
    return (c, env) => {
      const [x, y, size, maxWidth] = coordinates(env);
      if (!size) return;
      const [fill, stroke] = style(c, env);
      if (!fill && !stroke) return;
      const value = content(env);
      const args = maxWidth ? [value, x, y, maxWidth] : [value, x, y];
      c.font = `${weight(env)} ${Math.min(size, 512)}px ${family(env)}`;
      c.textAlign = align(env);
      c.textBaseline = baseline(env);
      if (fill) c.fillText(...args);
      if (stroke) c.strokeText(...args);
    };
  }

  function imageSource(assets, name) {
    if (typeof name !== 'string' || !assetName.test(name)) throw new Error('expected a local image asset name');
    if (!object(assets) || !own(assets, name)) throw new Error(`missing image asset ${name}`);
    const source = assets[name];
    const mime = typeof source === 'string' && source.length <= MAX_ASSET_SIZE && dataImage.exec(source)?.[1];
    const extension = name.slice(name.lastIndexOf('.') + 1).toLowerCase();
    const expected = extension === 'svg' ? 'svg+xml' : extension === 'jpg' ? 'jpeg' : extension;
    if (mime !== expected) throw new Error(`invalid image data for ${name}`);
    return source;
  }

  function loadImage(source, redraw) {
    const now = Date.now();
    let record = images.get(source);
    if (!record) {
      if (images.size >= MAX_CACHED_IMAGES) {
        for (const [key, existing] of images) {
          if (existing.status === 'loading' || now - existing.lastUse < IMAGE_IDLE_MS) continue;
          images.delete(key);
          break;
        }
        if (images.size >= MAX_CACHED_IMAGES) throw new Error('image cache capacity reached');
      }
      const image = new Image();
      record = { image, status: 'loading', lastUse: now, listeners: new Set() };
      images.set(source, record);
      const complete = (status) => {
        record.status = status;
        for (const callback of record.listeners) callback();
        record.listeners.clear();
      };
      image.onload = () => complete(image.naturalWidth > 0 && image.naturalHeight > 0 &&
        image.naturalWidth <= 4096 && image.naturalHeight <= 4096 &&
        image.naturalWidth * image.naturalHeight <= 4194304 ? 'ready' : 'error');
      image.onerror = () => complete('error');
      if (typeof redraw === 'function') record.listeners.add(redraw);
      image.src = source;
    }
    record.lastUse = now;
    if (record.status === 'ready') return record.image;
    if (record.status === 'error') throw new Error('image could not be decoded within the size limits');
    if (typeof redraw === 'function' && record.listeners.size < 8) record.listeners.add(redraw);
    return null;
  }

  function makeImage(node, label, assets) {
    let source;
    try {
      source = imageSource(assets, node.asset);
    } catch (error) {
      throw new Error(`${label}.asset: ${error.message}`);
    }
    const values = fields(node, { x: 0, y: 0, width: 0, height: 0 }, label, { width: nonnegative, height: nonnegative });
    return (c, env, budget) => {
      const [x, y, width, height] = values(env);
      const image = loadImage(source, budget.redraw);
      if (image) c.drawImage(image, x, y, width || image.naturalWidth, height || image.naturalHeight);
    };
  }

  function storeError(errors, message) {
    if (errors.size < 48) errors.add(message);
  }

  function spend(budget, amount) {
    budget.geometry -= amount;
    if (budget.geometry < 0) throw new Error(`draw exceeds ${MAX_GEOMETRY} geometry segments`);
  }

  function repeatScope(budget, env) {
    // At each depth, index and ratio are the only bindings that change and
    // each repeat assigns both before visiting any of its children.
    const scopes = budget.scopes ??= new Map();
    let local = scopes.get(env);
    if (!local) {
      local = copyBindings(env);
      scopes.set(env, local);
    }
    return local;
  }

  function render(nodes, c, env, budget) {
    for (const node of nodes) {
      if (budget.visits <= 0 || budget.geometry < 0) return;
      budget.visits--;
      try {
        node.draw(c, env, budget);
      } catch (error) {
        const message = error.message.startsWith(node.label) ? error.message : `${node.label}: ${error.message}`;
        storeError(budget.errors, message);
      }
    }
  }

  function makeNodes(manifest) {
    const errors = new Set();
    let expanded = 0;
    const count = (label, depth) => {
      if (++expanded > MAX_NODES) throw new Error(`nodes exceeds ${MAX_NODES} declarations`);
      if (depth > MAX_LEVELS) throw new Error(`${label}: nodes exceed ${MAX_LEVELS} levels`);
    };

    function batch(input, label, depth) {
      if (!Array.isArray(input)) {
        storeError(errors, `${label}: expected an array of nodes`);
        return [];
      }
      const compiled = [];
      for (let i = 0; i < input.length; i++) {
        const at = `${label}[${i}]`;
        if (expanded >= MAX_NODES) {
          storeError(errors, `nodes exceeds ${MAX_NODES} declarations`);
          break;
        }
        try {
          compiled.push({ label: at, draw: makeNode(input[i], at, depth) });
        } catch (error) {
          storeError(errors, error.message);
        }
      }
      return compiled;
    }

    function makeNode(node, label, depth) {
      count(label, depth);
      if (!object(node)) throw new Error(`${label}: expected a node object`);
      const transform = makeTransform(node.transform, `${label}.transform`);
      const visible = field(node, 'visible', true, label);
      const opacity = field(node, 'opacity', 1, label);
      let geometryClip;
      let clipRule;
      if (node.clip !== undefined) {
        const clip = node.clip;
        count(`${label}.clip`, depth + 1);
        if (!object(clip)) throw new Error(`${label}.clip: expected a geometry node`);
        geometryClip = makeGeometry(clip, `${label}.clip`);
        clipRule = field(clip, 'fillRule', 'nonzero', `${label}.clip`, choice('nonzero', 'evenodd'));
      }
      let body;
      const container = node.type === 'group' || node.type === 'repeat';
      if (container) {
        const children = batch(node.children, `${label}.children`, depth + 1);
        if (node.type === 'group') body = (c, env, budget) => render(children, c, env, budget);
        else {
          const count = field(node, 'count', 0, label);
          body = (c, env, budget) => {
            const n = clamp(Math.floor(count(env)), 0, MAX_REPEAT);
            if (!n || !children.length) return;
            const local = repeatScope(budget, env);
            for (let i = 0; i < n && budget.visits > 0 && budget.geometry >= 0; i++) {
              local.index = i;
              local.ratio = n > 1 ? i / (n - 1) : 0;
              render(children, c, local, budget);
            }
          };
        }
      } else if (node.type === 'text') body = makeText(node, label);
      else if (node.type === 'image') body = makeImage(node, label, manifest.assets);
      else if (geometryTypes.has(node.type)) {
        const geometry = makeGeometry(node, label);
        const style = makeStyle(node, label);
        const rule = field(node, 'fillRule', 'nonzero', label, choice('nonzero', 'evenodd'));
        body = (c, env, budget) => {
          const [fill, stroke] = style(c, env);
          if (!fill && !stroke) return;
          const path = geometry(c, env, budget);
          if (fill) {
            const fillRule = rule(env);
            if (path) c.fill(path, fillRule);
            else c.fill(fillRule);
          }
          if (stroke) {
            if (path) c.stroke(path);
            else c.stroke();
          }
        };
      } else {
        const type = typeof node.type === 'string' ? JSON.stringify(node.type.slice(0, 64)) : '(missing or invalid)';
        throw new Error(`${label}.type: unknown node type ${type}`);
      }
      return (c, env, budget) => {
        if (!visible(env)) return;
        const alpha = clamp(opacity(env), 0, 1);
        if (!alpha) return;
        if (container && alpha === 1 && !transform && !geometryClip) {
          body(c, env, budget);
          return;
        }
        c.save();
        try {
          if (alpha !== 1) c.globalAlpha *= alpha;
          if (transform) transform(c, env);
          if (geometryClip) {
            const path = geometryClip(c, env, budget);
            const rule = clipRule(env);
            if (path) c.clip(path, rule);
            else c.clip(rule);
          }
          body(c, env, budget);
        } finally {
          c.restore();
        }
      };
    }

    const nodes = batch(valueOf(manifest, 'nodes', []), 'nodes', 1);
    return { source: manifest.nodes, assets: manifest.assets, nodes, errors };
  }

  function validate(manifest) {
    if (!object(manifest)) return ['expected a block manifest'];
    const script = makeScript(manifest.script);
    if (object(manifest.script)) scripts.set(manifest.script, script);
    const plan = makeNodes(manifest);
    paths.set(manifest, plan);
    return [...script.errors, ...plan.errors];
  }

  function draw(c, manifest, env, redraw) {
    if (!object(manifest)) return ['expected a block manifest'];
    let plan = paths.get(manifest);
    if (!plan || plan.source !== manifest.nodes || plan.assets !== manifest.assets) {
      plan = makeNodes(manifest);
      paths.set(manifest, plan);
    }
    const budget = { redraw, visits: MAX_VISITS, geometry: MAX_GEOMETRY, scopes: null, errors: new Set(plan.errors) };
    render(plan.nodes, c, env, budget);
    if (!budget.visits) storeError(budget.errors, `draw reached the limit of ${MAX_VISITS} node visits`);
    return [...budget.errors];
  }

  return Object.freeze({ scope, run, draw, validate });
})();

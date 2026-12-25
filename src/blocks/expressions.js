'use strict';

window.BlockExpressions = (() => {
  const MAX_SOURCE = 320;
  const MAX_TOKENS = 160;
  const MAX_DEPTH = 24;
  const CACHE_SIZE = 512;
  const identifier = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
  const blocked = new Set(['__proto__', 'prototype', 'constructor']);
  const constants = Object.freeze({ pi: Math.PI, tau: Math.PI * 2, e: Math.E, true: 1, false: 0 });
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  const number = (value, label) => {
    if (!Number.isFinite(value)) throw new Error(`${label} must be a finite number`);
    return value;
  };
  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const mix = (a, b, t) => a * (1 - t) + b * t;
  const smoothstep = (a, b, x) => {
    if (a === b) return +(x >= a);
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const functions = {
    abs: Math.abs, acos: Math.acos, asin: Math.asin, atan: Math.atan, atan2: Math.atan2,
    ceil: Math.ceil, cos: Math.cos, exp: Math.exp, floor: Math.floor, log: Math.log,
    pow: Math.pow, round: Math.round, sign: Math.sign, sin: Math.sin, sqrt: Math.sqrt,
    tan: Math.tan, trunc: Math.trunc, mix, smoothstep,
    fract: (x) => x - Math.floor(x),
    mod: (x, d) => ((x % d) + d) % d,
    radians: (x) => x * (Math.PI / 180),
    degrees: (x) => x * (180 / Math.PI),
    step: (edge, x) => +(x >= edge),
  };
  const calls = Object.fromEntries(Object.entries(functions).map(([name, fn]) => [name, [fn.length, fn.length, fn]]));
  Object.assign(calls, {
    clamp: [1, 3, clamp], min: [1, 8, Math.min], max: [1, 8, Math.max], hypot: [1, 8, Math.hypot],
  });
  const unary = {
    '!': (a) => +!a, '+': (a) => +a, '-': (a) => -a,
  };
  const binary = {
    '||': [1, (a, b, env) => a(env) || b(env)],
    '&&': [2, (a, b, env) => a(env) && b(env)],
    '==': [3, (a, b, env) => +(a(env) === b(env))],
    '!=': [3, (a, b, env) => +(a(env) !== b(env))],
    '<': [4, (a, b, env) => +(a(env) < b(env))],
    '<=': [4, (a, b, env) => +(a(env) <= b(env))],
    '>': [4, (a, b, env) => +(a(env) > b(env))],
    '>=': [4, (a, b, env) => +(a(env) >= b(env))],
    '+': [5, (a, b, env) => number(a(env) + b(env), 'Sum')],
    '-': [5, (a, b, env) => number(a(env) - b(env), 'Difference')],
    '*': [6, (a, b, env) => number(a(env) * b(env), 'Product')],
    '/': [6, (a, b, env) => number(a(env) / b(env), 'Quotient')],
    '%': [6, (a, b, env) => number(a(env) % b(env), 'Remainder')],
    '**': [7, (a, b, env) => number(a(env) ** b(env), 'Power')],
  };
  binary['==='] = binary['=='];
  binary['!=='] = binary['!='];

  function isName(name) {
    return typeof name === 'string' && identifier.test(name) && !blocked.has(name) && !own(constants, name);
  }

  function tokenize(source) {
    const pattern = /\s+|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z_]\w*|===|!==|\*\*|\+\+|--|<=|>=|==|!=|&&|\|\||[()!+*/%?:,<>=-]/y;
    const tokens = [];
    let offset = 0;
    while (offset < source.length) {
      const match = pattern.exec(source);
      if (!match) throw new Error(`Unexpected ${JSON.stringify(source[offset])} at column ${offset + 1}`);
      if (!/^\s/.test(match[0])) tokens.push({ value: match[0], offset });
      if (tokens.length > MAX_TOKENS) throw new Error(`Expression exceeds ${MAX_TOKENS} tokens`);
      offset = pattern.lastIndex;
    }
    tokens.push({ value: '', offset });
    return tokens;
  }

  function numericBinding(env, name) {
    const slot = env && Object.getOwnPropertyDescriptor(env, name);
    if (!slot) throw new Error(`Unknown name ${name}`);
    const value = slot.value;
    return typeof value === 'boolean' ? +value : number(value, name);
  }

  function invoke(call, args, label) {
    const [a, b, c] = args;
    switch (args.length) {
      case 1: return (env) => number(call(a(env)), label);
      case 2: return (env) => number(call(a(env), b(env)), label);
      case 3: return (env) => number(call(a(env), b(env), c(env)), label);
      default: return (env) => number(call(...args.map((arg) => arg(env))), label);
    }
  }

  function parse(source) {
    const tokens = tokenize(source);
    let position = 0;
    const peek = () => tokens[position].value;
    const fail = (message) => { throw new Error(`${message} at column ${tokens[position].offset + 1}`); };
    const take = (operator) => {
      if (peek() !== operator) return false;
      position++;
      return true;
    };
    const expect = (operator) => { if (!take(operator)) fail(`Expected '${operator}'`); };

    function primary(depth) {
      const value = peek();
      if (own(unary, value)) {
        position++;
        const operation = unary[value];
        const operand = expression(7, depth + 1);
        return (env) => operation(operand(env));
      }
      if (take('(')) {
        const inner = expression(0, depth + 1);
        expect(')');
        return inner;
      }
      if (/^[\d.]/.test(value)) {
        position++;
        const literal = number(Number(value), 'Literal');
        return () => literal;
      }
      const constant = own(constants, value);
      if (!constant && !isName(value)) fail('Expected a number, name or expression');
      position++;
      if (!take('(')) return constant ? () => constants[value] : (env) => numericBinding(env, value);
      if (!own(calls, value)) fail(`Unknown function ${value}`);
      const [min, max, call] = calls[value];
      const args = [];
      if (peek() !== ')') {
        do {
          if (args.length === max) fail(`${value} accepts at most ${max} argument(s)`);
          args.push(expression(0, depth + 1));
        } while (take(','));
      }
      expect(')');
      if (args.length < min) fail(`${value} requires at least ${min} argument(s)`);
      return invoke(call, args, `${value} result`);
    }

    function expression(min, depth) {
      if (depth > MAX_DEPTH) fail(`Expression exceeds ${MAX_DEPTH} levels`);
      let left = primary(depth);
      while (own(binary, peek()) && binary[peek()][0] >= min) {
        const op = peek();
        position++;
        const [priority, operation] = binary[op];
        const before = left;
        const right = expression(priority + (op === '**' ? 0 : 1), depth + 1);
        left = (env) => operation(before, right, env);
      }
      if (!min && take('?')) {
        const condition = left;
        const yes = expression(0, depth + 1);
        expect(':');
        const no = expression(0, depth + 1);
        left = (env) => condition(env) ? yes(env) : no(env);
      }
      return left;
    }

    const result = expression(0, 0);
    if (peek()) fail(`Unexpected '${peek()}'`);
    return result;
  }

  const cache = new Map();

  function compile(source) {
    if (typeof source !== 'string' || source.length > MAX_SOURCE) {
      throw new Error(`Expression must be text with at most ${MAX_SOURCE} characters`);
    }
    const cached = cache.get(source);
    if (cached) return cached;
    const compiled = parse(source);
    if (cache.size === CACHE_SIZE) cache.delete(cache.keys().next().value);
    cache.set(source, compiled);
    return compiled;
  }

  return Object.freeze({ compile, isName });
})();

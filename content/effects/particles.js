'use strict';

(() => {
  const RAD = Math.PI / 180;
  const TAU = Math.PI * 2;
  const limits = Object.freeze({ particles: 96, spawns: 128, steps: 2304, draw: 384, work: 4096,
    glyphNodes: 24, glyphDepth: 6, glyphVisits: 48, glyphWork: 256, sprites: 24 });
  const fields = Object.entries({
    rate: [18, 0, 144], capacity: [64, 1, limits.particles], life: [2, .08, 24], lifeSpread: [.5, 0, 12],
    emitX: [.5, -1, 2], emitY: [.5, -1, 2], areaX: [0, 0, 2], areaY: [0, 0, 2],
    direction: [-90, -3600, 3600], spread: [35, 0, 360], speed: [55, 0, 1200], speedSpread: [12, 0, 800],
    gravity: [0, -1800, 1800], forceX: [0, -1800, 1800], windInfluence: [0, -40, 40], drag: [.15, 0, 12],
    floor: [-1, -1, 2], bounce: [0, 0, 1], sway: [0, 0, 160], swayHz: [1, 0, 12],
    particleSize: [1, .025, 12], sizeSpread: [.35, 0, 1], endScale: [1, 0, 4], glyphSize: [16, 2, 128],
    particleOpacity: [1, 0, 1], fadeIn: [.08, 0, 1], fadeOut: [.35, 0, 1],
    startAngle: [0, -3600, 3600], angleSpread: [180, 0, 360], spin: [0, -1440, 1440], spinSpread: [45, 0, 1440],
    emitterSeed: [1, 0, 2147483647], burst: [0, 0, limits.particles], burstSize: [0, 0, limits.particles],
    burstEvery: [0, 0, 120],
  });
  const localNames = new Set(['progress', 'age', 'life', 'index', 'seed', 'seed2', 'velocity', 'vx', 'vy',
    'particleX', 'particleY', 'particleScale', 'spin', 'heading']);
  const volatileNames = new Set([...localNames, 'time', 'dt', 'second', 'pointerX', 'pointerY', 'pointerDown', 'pointerActive']);
  const vectorPlans = new WeakMap(), canvasBudgets = new WeakMap(), sprites = new Map();
  let planSequence = 0;

  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const number = (value, fallback, low, high) => Number.isFinite(value) ? clamp(value, low, high) : fallback;

  function settings(values, state) {
    const config = Object.create(null);
    for (const [name, [fallback, low, high]] of fields) config[name] = number(values[name], fallback, low, high);
    for (const key of ['capacity', 'burst', 'burstSize', 'emitterSeed']) config[key] = Math.floor(config[key]);
    config.clip = values.clip !== false && values.clip !== 0;
    config.warmStart = values.warmStart !== false && values.warmStart !== 0;
    config.orient = values.orient === 'velocity';
    const crosswind = number(state?.crosswind, 0, -80, 80);
    config.accelerationX = config.forceX + crosswind * config.windInfluence;
    return config;
  }

  function dependencies(value, names, shadow) {
    if (typeof value !== 'string') {
      if (Array.isArray(value)) for (const item of value) dependencies(item, names, shadow);
      else if (value && typeof value === 'object') for (const item of Object.values(value)) dependencies(item, names, shadow);
      return;
    }
    if (value.startsWith('$') && !shadow.has(value.slice(1))) names.add(value.slice(1));
    if (value.startsWith('=')) {
      for (const name of value.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []) {
        if (!shadow.has(name) && !new RegExp(`\\b${name}\\s*\\(`).test(value)) names.add(name);
      }
    }
  }

  function glyphGeometry(node, path) {
    if (node.type === 'path') {
      if (typeof node.d === 'string') {
        if (node.d.length > 1024) throw new Error(`${path}.d: particle paths accept at most 1024 characters`);
        return Math.max(2, Math.ceil(node.d.length / 16));
      }
      if (Array.isArray(node.commands) && node.commands.length > 32) throw new Error(`${path}.commands: at most 32 particle path commands`);
      return node.commands?.length ?? 1;
    }
    if (node.type === 'polygon') {
      if (Array.isArray(node.points) && node.points.length > 32) throw new Error(`${path}.points: at most 32 particle polygon points`);
      return node.points?.length ?? 1;
    }
    if (node.type === 'star') return Number.isFinite(node.points) ? Math.ceil(clamp(node.points, 3, 64)) * 2 : 128;
    return node.type === 'text' || node.type === 'image' ? 8 : 2;
  }

  function analyze(block) {
    const names = new Set();
    let declared = 0, visits = 0, work = 0, hasImage = false;
    function inspect(node, path, depth, copies, shadow) {
      if (++declared > limits.glyphNodes || depth > limits.glyphDepth) throw new Error(`${path}: particle glyph exceeds its node or depth budget`);
      if (!node || typeof node !== 'object' || Array.isArray(node)) throw new Error(`${path}: expected a particle glyph node`);
      visits += copies;
      work += copies * glyphGeometry(node, path);
      if (visits > limits.glyphVisits || work > limits.glyphWork) throw new Error(`${path}: particle glyph exceeds its expanded drawing budget`);
      if (node.type === 'image') hasImage = true;
      for (const [key, value] of Object.entries(node)) {
        if (key !== 'children' && key !== 'clip') dependencies(value, names, shadow);
      }
      if (node.clip !== undefined) inspect(node.clip, `${path}.clip`, depth + 1, copies, shadow);
      if (node.type === 'repeat') {
        if (!Number.isInteger(node.count) || node.count < 0 || node.count > 8) {
          throw new Error(`${path}.count: particle repeats require a literal integer from 0 to 8`);
        }
        copies *= node.count;
        shadow = new Set([...shadow, 'index', 'ratio']);
      }
      if (Array.isArray(node.children)) {
        for (const [i, child] of node.children.entries()) inspect(child, `${path}.children[${i}]`, depth + 1, copies, shadow);
      }
    }

    if (!Array.isArray(block.nodes) || !block.nodes.length) throw new Error('particles: add at least one node for the particle glyph');
    const rootBindings = new Set();
    for (const [i, node] of block.nodes.entries()) inspect(node, `nodes[${i}]`, 1, 1, rootBindings);
    const glyph = { nodes: block.nodes, assets: block.assets };
    const errors = BlockVector.validate(glyph);
    if (errors.length) throw new Error(errors[0]);
    const keys = [...names];
    return { glyph, id: ++planSequence, keys, volatile: hasImage || keys.some((name) => volatileNames.has(name)),
      cost: Math.max(1, visits + Math.ceil(work / 8)) };
  }

  function glyphPlan(block) {
    let plan = vectorPlans.get(block);
    if (!plan || plan.glyph.nodes !== block.nodes || plan.glyph.assets !== block.assets) {
      plan = analyze(block);
      vectorPlans.set(block, plan);
    }
    return plan;
  }

  function validate(block) {
    try { glyphPlan(block); return []; }
    catch (error) { return [error.message]; }
  }

  function hash(seed, id) {
    let n = (seed ^ 0x811c9dc5) >>> 0;
    for (const char of String(id ?? 'particles').slice(0, 96)) n = Math.imul(n ^ char.charCodeAt(0), 0x01000193) >>> 0;
    return n || 1;
  }

  function random(sim) {
    let n = sim.random;
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    sim.random = n >>> 0;
    return sim.random / 4294967296;
  }

  const signed = (sim) => random(sim) * 2 - 1;

  function reset(sim, seed, id) {
    sim.seed = seed;
    sim.random = hash(seed, id);
    sim.pool.length = 0;
    sim.nextIndex = 0;
    sim.credit = 0;
    sim.lastTime = undefined;
    sim.nextBurst = Infinity;
    sim.pendingBurst = 0;
    sim.pulse = false;
    sim.victim = 0;
  }

  function prepare(entry, state) {
    const plan = glyphPlan(entry.block);
    if (entry.particles?.plan === plan) entry.particles.state = state;
    else {
      entry.particles = { state, plan, pool: [] };
      reset(entry.particles, -1, entry.item?.id);
    }
  }

  function resume(entry, prior) {
    if (prior.particles) entry.particles = prior.particles;
  }

  function newBudget(time) {
    return { time, spawns: limits.spawns, steps: limits.steps, count: limits.draw, work: limits.work };
  }

  function frameBudget(c, time) {
    let budget = canvasBudgets.get(c);
    if (!budget || budget.time !== time) {
      budget = newBudget(time);
      canvasBudgets.set(c, budget);
    }
    return budget;
  }

  function spawn(sim, config, width, height, fromAge = 0) {
    const angle = (config.direction + signed(sim) * config.spread * .5) * RAD;
    const speed = Math.max(0, config.speed + signed(sim) * config.speedSpread);
    const life = clamp(config.life + signed(sim) * config.lifeSpread, .08, 24);
    const p = {
      x: (config.emitX + signed(sim) * config.areaX * .5) * width,
      y: (config.emitY + signed(sim) * config.areaY * .5) * height,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      angle: (config.startAngle + signed(sim) * config.angleSpread * .5) * RAD,
      spin: (config.spin + signed(sim) * config.spinSpread) * RAD,
      scale: Math.max(.025, config.particleSize * (1 + signed(sim) * config.sizeSpread)),
      age: Math.min(life * .995, Math.max(0, typeof fromAge === 'function' ? fromAge(life) : fromAge)), life,
      seed: random(sim), seed2: random(sim), index: sim.nextIndex++ % 65536,
    };
    if (p.age) {
      const age = p.age;
      const damping = config.drag;
      const decay = damping ? Math.exp(-damping * age) : 1;
      const speedTime = damping ? (1 - decay) / damping : age;
      const forceTime = damping ? (age - speedTime) / damping : age * age / 2;
      p.x += p.vx * speedTime + config.accelerationX * forceTime;
      p.y += p.vy * speedTime + config.gravity * forceTime;
      p.vx = p.vx * decay + config.accelerationX * speedTime;
      p.vy = p.vy * decay + config.gravity * speedTime;
      collide(p, config, height);
    }
    return p;
  }

  function collide(p, config, height) {
    if (config.floor >= 0 && p.y > config.floor * height && p.vy > 0) {
      p.y = config.floor * height;
      p.vy *= -config.bounce;
    }
  }

  function emit(sim, config, width, height, budget, count, replace = false, age = 0) {
    const room = replace ? config.capacity : config.capacity - sim.pool.length;
    const n = Math.min(room, budget.spawns, count);
    for (let i = 0; i < n; i++) {
      const p = spawn(sim, config, width, height, age);
      if (sim.pool.length < config.capacity) sim.pool.push(p);
      else sim.pool[sim.victim++ % sim.pool.length] = p;
    }
    budget.spawns -= Math.max(0, n);
    return Math.max(0, n);
  }

  function seedPool(sim, config, width, height, budget, time, dt) {
    const lookback = config.warmStart ? config.life + config.lifeSpread : (dt === 0 ? Math.min(time, config.life) : 0);
    const count = Math.round(config.rate * lookback);
    if (count > 0) emit(sim, config, width, height, budget, count, false, (life) => random(sim) * Math.min(life, lookback));
    const burstAge = dt === 0 ? Math.min(time, config.life * .45) : 0;
    if (config.burstSize) sim.pendingBurst = Math.max(0, config.burstSize - emit(sim, config, width, height, budget, config.burstSize, true, burstAge));
    if (config.burstEvery) sim.nextBurst = time + config.burstEvery;
  }

  function advance(sim, config, width, height, budget, time, dt) {
    if (sim.lastTime === undefined) seedPool(sim, config, width, height, budget, time, dt);
    if (sim.pool.length > config.capacity) sim.pool.length = config.capacity;
    const running = sim.lastTime !== undefined && time > sim.lastTime;
    const passed = running ? Math.min(.12, Math.max(0, time - sim.lastTime)) : 0;
    sim.lastTime = time;
    if (passed) {
      const decay = Math.exp(-config.drag * passed);
      let size = 0;
      for (const p of sim.pool) {
        p.age += passed;
        if (p.age >= p.life) continue;
        if (budget.steps > 0) {
          budget.steps--;
          p.vx = (p.vx + config.accelerationX * passed) * decay;
          p.vy = (p.vy + config.gravity * passed) * decay;
          p.x += p.vx * passed;
          p.y += p.vy * passed;
          collide(p, config, height);
        }
        sim.pool[size++] = p;
      }
      sim.pool.length = size;
      sim.credit = Math.min(20, sim.credit + passed * config.rate);
      const due = Math.floor(sim.credit);
      sim.credit -= due;
      emit(sim, config, width, height, budget, due);
    }
    if (config.burstEvery !== sim.period) {
      sim.period = config.burstEvery;
      sim.nextBurst = sim.period ? time + sim.period : Infinity;
    }
    if (sim.period && time >= sim.nextBurst) {
      sim.pendingBurst = Math.min(config.capacity, sim.pendingBurst + config.burstSize);
      sim.nextBurst = time + sim.period;
    }
    if (config.burst && !sim.pulse) sim.pendingBurst = Math.min(config.capacity, sim.pendingBurst + config.burst);
    sim.pulse = config.burst > 0;
    if (sim.pendingBurst) sim.pendingBurst -= emit(sim, config, width, height, budget, sim.pendingBurst, true);
  }

  function sprite(sim, config, env, budget) {
    const { plan } = sim;
    if (plan.volatile) return null;
    const key = JSON.stringify([plan.id, config.glyphSize, ...plan.keys.map((name) => env[name])]);
    let cached = sprites.get(key);
    if (cached && !cached.dirty) {
      sprites.delete(key);
      sprites.set(key, cached);
      sim.spriteKey = key;
      return cached.canvas;
    }
    const unstable = sim.spriteKey !== undefined && sim.spriteKey !== key;
    sim.spriteKey = key;
    if ((!cached && unstable) || budget.work < plan.cost) return null;
    const size = Math.ceil(config.glyphSize * 2);
    if (!cached) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      cached = { canvas, dirty: true };
    }
    const c = cached.canvas.getContext('2d');
    const scale = size / config.glyphSize;
    c.resetTransform();
    c.clearRect(0, 0, size, size);
    c.setTransform(scale, 0, 0, scale, size / 2, size / 2);
    cached.dirty = false;
    budget.work -= plan.cost;
    const errors = BlockVector.draw(c, plan.glyph, env, () => { cached.dirty = true; });
    if (errors.length) throw new Error(errors[0]);
    if (sprites.size >= limits.sprites) sprites.delete(sprites.keys().next().value);
    sprites.set(key, cached);
    return cached.canvas;
  }

  function opacity(p, config) {
    const progress = p.age / p.life;
    const fadeIn = config.fadeIn ? Math.min(1, progress / config.fadeIn) : 1;
    const fadeOut = config.fadeOut ? Math.min(1, (1 - progress) / config.fadeOut) : 1;
    return fadeIn * fadeOut * config.particleOpacity;
  }

  function scope(entry, time, dt) {
    const values = entry.values ?? entry.block.defaults ?? {};
    const env = Object.assign(BlockVector.scope(entry.particles.state, time, dt), values);
    if (entry.block.script && !entry.base && !entry.scriptResolved) BlockVector.run(entry.block.script, env);
    return env;
  }

  function draw(c, entry, time = 0, dt = 0) {
    if (!entry.particles) prepare(entry, {});
    const sim = entry.particles;
    const [left, top, width, height] = entry.block.bounds;
    const env = scope(entry, time, dt);
    const config = settings(env, sim.state);
    time = number(time, 0, 0, Number.MAX_SAFE_INTEGER);
    dt = number(dt, 0, 0, .12);
    if (sim.seed !== config.emitterSeed || (sim.lastTime !== undefined && (time < sim.lastTime || time - sim.lastTime > 1))) {
      reset(sim, config.emitterSeed, entry.item?.id ?? entry.block.id);
    }
    const budget = entry.base ? frameBudget(c, time) : newBudget(time);
    advance(sim, config, width, height, budget, time, dt);
    if (!sim.pool.length || budget.count <= 0 || budget.work <= 0) return;
    const tile = sprite(sim, config, env, budget);
    const cost = tile ? 1 : sim.plan.cost;
    const half = config.glyphSize * .5;
    c.save();
    try {
      c.translate(left, top);
      if (config.clip) {
        c.beginPath();
        c.rect(0, 0, width, height);
        c.clip();
      }
      for (const p of sim.pool) {
        if (budget.count <= 0 || budget.work < cost) break;
        const progress = p.age / p.life;
        const scale = p.scale * (1 + progress * (config.endScale - 1));
        const alpha = opacity(p, config);
        if (scale <= 0 || alpha < .003) continue;
        const x = p.x + config.sway * Math.sin(TAU * (p.seed + config.swayHz * p.age)), y = p.y;
        const radius = scale * half * 1.42;
        if (config.clip && (x + radius < 0 || y + radius < 0 || x - radius > width || y - radius > height)) continue;
        const view = c.bayView;
        if (view && (left + x + radius < view.left || left + x - radius > view.right || top + y + radius < view.top || top + y - radius > view.bottom)) continue;
        budget.count--;
        budget.work -= cost;
        const heading = Math.atan2(p.vy, p.vx);
        c.save();
        try {
          c.translate(x, y);
          c.rotate(p.angle + p.spin * p.age + (config.orient ? heading : 0));
          c.scale(scale, scale);
          c.globalAlpha *= alpha;
          if (tile) c.drawImage(tile, -half, -half, config.glyphSize, config.glyphSize);
          else {
            Object.assign(env, { progress, age: p.age, life: p.life, index: p.index, seed: p.seed, seed2: p.seed2,
              velocity: Math.hypot(p.vx, p.vy), vx: p.vx, vy: p.vy, particleX: x, particleY: y,
              particleScale: scale, spin: p.spin / RAD, heading: heading / RAD });
            c.beginPath();
            c.rect(-half, -half, config.glyphSize, config.glyphSize);
            c.clip();
            const errors = BlockVector.draw(c, sim.plan.glyph, env);
            if (errors.length) throw new Error(errors[0]);
          }
        } finally { c.restore(); }
      }
    } finally { c.restore(); }
  }

  BayEngine.renderer('particles', { animated: true, prepare, draw, resume, validate, limits });
})();

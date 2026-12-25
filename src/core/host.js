'use strict';
// A host for trusted, unpacked modules. Downloaded archives never register
// executable code here. Their expressions run through BlockExpressions.
window.BayEngine = (() => {
  const renderers = new Map(), commands = new Map(), extensions = [];
  const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
  let environment;
  function register(table, keys, value) {
    for (const key of keys.split(' ')) {
      if (!key || table.has(key)) throw Error('Duplicate extension: '+key);
      table.set(key, value);
    }
  }
  function dispatch(hook, ...args) {
    for (const p of extensions) p[hook]?.(...args);
  }
  function transform(hook, value, ...args) {
    for (const p of extensions) value = p[hook]?.(value,...args) ?? value;
    return value;
  }
  return Object.freeze({
    clamp, renderers, commands, dispatch, transform,
    use(extension) { extensions.push(extension); },
    renderer(names, api) {
      if (typeof api?.draw !== 'function') throw Error('A renderer needs draw()');
      register(renderers,names,api);
    },
    command(name, fn) { register(commands,name,fn); },
    connect(provider) { environment=provider; },
    get environment() { return environment; },
  });
})();

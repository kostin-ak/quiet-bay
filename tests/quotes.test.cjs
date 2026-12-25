const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const source = fs.readFileSync(path.resolve(__dirname, '../content/widgets/quotes.js'), 'utf8');

function service(fetch, storage = new Map()) {
  let now = 1800000000000;
  let id = 0;
  const timers = new Map();
  const events = [];
  const calls = [];
  const window = {
    AbortController,
    localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
    fetch: (url, options) => {
      calls.push({ url, options });
      return fetch(url);
    },
    setTimeout: (fn, delay) => {
      const n = ++id;
      timers.set(n, { fn, time: now + delay });
      return n;
    },
    clearTimeout: (n) => timers.delete(n),
  };
  vm.runInNewContext(source, { window, Date: { now: () => now } });
  async function advance(ms) {
    const end = now + ms;
    for (;;) {
      await new Promise(setImmediate);
      const next = [...timers].filter(([, t]) => t.time <= end).sort((a, b) => a[1].time - b[1].time)[0];
      if (!next) break;
      timers.delete(next[0]);
      now = next[1].time;
      next[1].fn();
    }
    now = end;
  }
  return { advance, calls, events, storage, start: () => window.Quotes.start((v) => events.push(v && { ...v })) };
}
function response(url) {
  const base = url.includes('BTC') ? 'BTC' : 'ETH';
  return {
    ok: true,
    json: async () => ({ data: { base, currency: 'USD', amount: base === 'BTC' ? '65000.25' : '3200' } }),
  };
}

test('fetches both USD quotes, caches and refreshes', async () => {
  const client = service(response);
  const stop = client.start();
  await client.advance(0);
  assert.equal(client.calls.length, 2);
  assert.deepEqual(client.events[0], { btc: 65000.25, eth: 3200, stamp: 1800000000000, stale: false });
  await client.advance(300000);
  assert.equal(client.calls.length, 4);
  stop();
  await client.advance(300000);
  assert.equal(client.calls.length, 4);
});

test('retains stale quotes during outage and expires them', async () => {
  let offline = false;
  const client = service((url) => (offline ? { ok: false } : response(url)));
  client.start();
  await client.advance(0);
  offline = true;
  await client.advance(300000);
  assert.equal(client.events[1].stale, true);
  await client.advance(3600000);
  assert.equal(client.events.at(-1), null);
});

test('times out while reading and stops pending requests', async () => {
  const client = service(() => ({ ok: true, json: () => new Promise(() => {}) }));
  const stop = client.start();
  await client.advance(8000);
  assert.deepEqual(client.events, [null]);
  assert.equal(client.calls[0].options.signal.aborted, true);
  stop();
  await client.advance(300000);
  assert.equal(client.calls.length, 2);
});

test('rejects invalid amounts and mismatched currencies', async () => {
  const client = service(() => ({
    ok: true,
    json: async () => ({ data: { base: 'BTC', currency: 'USD', amount: 'NaN' } }),
  }));
  client.start();
  await client.advance(0);
  assert.deepEqual(client.events, [null]);
  assert.equal(client.storage.size, 0);
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.resolve(__dirname, '../content/environment/weather.js'), 'utf8');
const minute = 60_000;
const startTime = Date.UTC(2026, 11, 19);

function service({ fetch, storage = new Map() }) {
  let time = startTime;
  let nextId = 0;
  const timers = new Map();
  const calls = [];
  const events = [];
  const window = {
    AbortController,
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
    fetch(url, options) {
      calls.push({ url: new URL(url), options });
      return fetch(() => time);
    },
    setTimeout(callback, delay) {
      const id = ++nextId;
      timers.set(id, { time: time + delay, callback });
      return id;
    },
    clearTimeout: (id) => timers.delete(id),
  };
  vm.runInNewContext(source, { window, Date: { now: () => time } });

  async function advance(duration) {
    const target = time + duration;
    for (;;) {
      await new Promise(setImmediate);
      const next = [...timers]
        .filter(([, timer]) => timer.time <= target)
        .sort(([, left], [, right]) => left.time - right.time)[0];
      if (!next) break;
      const [id, timer] = next;
      time = timer.time;
      timers.delete(id);
      timer.callback();
    }
    time = target;
  }

  return {
    advance,
    calls,
    events,
    storage,
    start: (lat, lon) => window.Weather.start(lat, lon, (event) => events.push(event && { ...event })),
  };
}

function weather(now, overrides = {}) {
  return {
    ok: true,
    json: async () => ({
      current: {
        time: Math.floor(now() / 1000),
        interval: 900,
        temperature_2m: -8.5,
        wind_speed_10m: 2.7,
        wind_direction_10m: 225,
        wind_gusts_10m: 5.2,
        cloud_cover: 83,
        weather_code: 73,
        precipitation: 0.3,
        snowfall: 0.4,
        snow_depth: 0.09,
        ...overrides,
      },
    }),
  };
}

test('requests the current weather for Omsk and converts weather units', async () => {
  const client = service({ fetch: weather });
  client.start();
  await client.advance(0);
  assert.equal(client.calls.length, 1);
  const { url, options } = client.calls[0];
  assert.equal(url.origin, 'https://api.open-meteo.com');
  assert.equal(url.searchParams.get('latitude'), '54.99');
  assert.equal(url.searchParams.get('longitude'), '73.37');
  assert.equal(url.searchParams.get('wind_speed_unit'), 'ms');
  assert.ok(url.searchParams.get('current').split(',').includes('wind_direction_10m'));
  assert.ok(url.searchParams.get('current').split(',').includes('wind_gusts_10m'));
  assert.equal(url.searchParams.get('timeformat'), 'unixtime');
  assert.equal(options.credentials, 'omit');
  assert.deepEqual(client.events, [
    {
      kind: 'snow',
      temp: -8.5,
      wind: 2.7,
      direction: 225,
      gust: 5.2,
      cloud: 0.83,
      intensity: (0.4 * 4) / 3,
      depth: 9,
      stamp: startTime,
      stale: false,
    },
  ]);
});

test('reuses a fresh persistent cache for the same coordinates only', async () => {
  const client = service({ fetch: weather });
  client.start('55.12345', '-73.5');
  await client.advance(0);
  assert.equal(client.calls[0].url.searchParams.get('latitude'), '55.1234');

  const restarted = service({
    storage: client.storage,
    fetch: (now) => weather(now, { weather_code: 45, snow_depth: null }),
  });
  restarted.start(55.1234, -73.5);
  await restarted.advance(15 * minute - 1);
  assert.deepEqual(restarted.events, client.events);
  assert.equal(restarted.calls.length, 0);
  await restarted.advance(1);
  assert.equal(restarted.events[1].kind, 'fog');
  assert.equal(restarted.events[1].depth, null);

  const moved = service({ storage: client.storage, fetch: weather });
  moved.start();
  await moved.advance(0);
  assert.equal(moved.calls.length, 1);
});

test('retries offline, preserves stale values, and recovers without reloading', async () => {
  let mode = 'ok';
  const client = service({
    fetch(now) {
      if (mode === 'offline') return Promise.reject(new Error('offline'));
      return weather(now, mode === 'ok' ? {} : { weather_code: 95, precipitation: 2 });
    },
  });
  client.start();
  await client.advance(0);
  mode = 'offline';
  await client.advance(15 * minute);
  assert.equal(client.calls.length, 2);
  assert.deepEqual(client.events[1], { ...client.events[0], stale: true });
  await client.advance(2 * minute);
  assert.equal(client.calls.length, 3);
  assert.equal(client.events.length, 2);
  mode = 'storm';
  await client.advance(minute);
  assert.equal(client.calls.length, 4);
  assert.equal(client.events[2].kind, 'storm');
  assert.equal(client.events[2].intensity, 1);
  assert.equal(client.events[2].stale, false);
});

test('drops expired observations during a prolonged outage', async () => {
  let offline = false;
  const client = service({
    fetch: (now) => (offline ? { ok: false, status: 503 } : weather(now)),
  });
  client.start();
  await client.advance(0);
  offline = true;
  await client.advance(6 * 60 * minute + 15 * minute);
  assert.equal(client.events.length, 3);
  assert.equal(client.events[1].stale, true);
  assert.equal(client.events[2], null);
});

test('times out even while reading the response, aborts, and retries', async () => {
  let calls = 0;
  const client = service({
    fetch(now) {
      calls += 1;
      return calls === 1 ? { ok: true, json: () => new Promise(() => {}) } : weather(now);
    },
  });
  client.start();
  await client.advance(7999);
  assert.equal(client.events.length, 0);
  await client.advance(1);
  assert.equal(client.calls[0].options.signal.aborted, true);
  assert.deepEqual(client.events, [null]);
  await client.advance(minute);
  assert.equal(client.events[1].kind, 'snow');
});

test('stops outstanding requests and suppresses subsequent callbacks and retries', async () => {
  let respond;
  const client = service({
    fetch: () =>
      new Promise((resolve) => {
        respond = resolve;
      }),
  });
  const stop = client.start();
  await client.advance(0);
  stop();
  respond(weather(() => startTime));
  await client.advance(30 * minute);
  assert.equal(client.calls[0].options.signal.aborted, true);
  assert.equal(client.calls.length, 1);
  assert.deepEqual(client.events, []);
  assert.equal(client.storage.size, 0);
});

test('validates direction and falls back to sustained wind for invalid gusts', async () => {
  const client = service({
    fetch: (now) =>
      weather(now, {
        wind_direction_10m: 361,
        wind_gusts_10m: null,
      }),
  });
  client.start();
  await client.advance(0);
  assert.equal(client.events[0].direction, null);
  assert.equal(client.events[0].gust, 2.7);
  const north = service({
    fetch: (now) =>
      weather(now, {
        wind_direction_10m: 360,
        wind_gusts_10m: 1,
      }),
  });
  north.start();
  await north.advance(0);
  assert.equal(north.events[0].direction, 0);
  assert.equal(north.events[0].gust, 2.7);
});

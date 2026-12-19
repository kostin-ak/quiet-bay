'use strict';
const Geomagnetic = (() => {
  const minute = 60000;
  const endpoint = 'https://services.swpc.noaa.gov/json/';
  const fresh = (time, now) => time <= now + 5 * minute && time >= now - 120 * minute;
  function decode(data, now) {
    const observed = Date.parse(data['Observation Time']);
    const forecast = Date.parse(data['Forecast Time']);
    if (
      !fresh(observed, now) ||
      !(forecast >= observed && forecast <= now + 100 * minute && forecast >= now - 30 * minute)
    )
      throw Error('Expired OVATION map');
    const grid = new Uint8Array(360 * 181).fill(255);
    if (!Array.isArray(data.coordinates) || data.coordinates.length !== grid.length)
      throw Error('Incomplete map');
    for (const [x, y, v] of data.coordinates) {
      if (!(
        Number.isInteger(x) &&
        x >= 0 &&
        x < 360 &&
        Number.isInteger(y) &&
        Math.abs(y) <= 90 &&
        Number.isFinite(v) &&
        v >= 0 &&
        v <= 100
      ))
        throw Error('Invalid OVATION cell');
      grid[x * 181 + y + 90] = Math.round(v);
    }
    if (grid.includes(255)) throw Error('Missing OVATION cell');
    return { observed, forecast, grid };
  }
  function index(rows, now) {
    const last = rows.at(-1);
    const time = Date.parse(last?.time_tag + 'Z');
    const kp = last?.estimated_kp;
    return fresh(time, now) && Number.isFinite(kp) && kp >= 0 && kp <= 9 ? { time, kp } : null;
  }
  function sample(map, reading, lat, lon, now) {
    const kp = reading && fresh(reading.time, now) ? reading.kp : null;
    if (!map || !fresh(map.observed, now) || map.forecast < now - 30 * minute) return { kp, strength: 0 };
    const x = (lon + 360) % 360;
    function at(y) {
      const row = Math.min(90, Math.max(-90, y)) + 90;
      function column(i) {
        const j = (i % 360) * 181;
        const f = row % 1;
        return (1 - f) * map.grid[j + Math.floor(row)] + f * map.grid[j + Math.ceil(row)];
      }
      return (1 - (x % 1)) * column(Math.floor(x)) + (x % 1) * column(Math.ceil(x));
    }
    // Artistic horizon falloff, not a visibility probability. Kp alone cannot light the sky.
    const pole = lat < 0 ? -1 : 1;
    const local = at(lat);
    const signal = Math.max(local, at(lat + 2 * pole) * 0.65, at(lat + 4 * pole) * 0.32);
    const strength = Math.min(1, (Math.max(0, signal - 5) / 35) * (1 + Math.max(0, (kp ?? 0) - 4) * 0.07));
    return { kp, local, strength, forecast: map.forecast, observed: map.observed };
  }
  let map,
    reading,
    next = 0,
    controller,
    failed = false;
  function poll(enabled, changed) {
    if (!enabled) {
      controller?.abort();
      controller = null;
      return;
    }
    if (controller || Date.now() < next) return;
    const task = (controller = new AbortController());
    const timer = setTimeout(() => task.abort(), 15000);
    async function get(file, parse) {
      const r = await fetch(endpoint + file + '.json', {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: task.signal,
      });
      if (!r.ok) throw Error('NOAA unavailable');
      const data = await r.json();
      return parse(data, Date.now());
    }
    Promise.allSettled([get('ovation_aurora_latest', decode), get('planetary_k_index_1m', index)]).then(
      ([oval, k]) => {
        clearTimeout(timer);
        if (task !== controller) return;
        controller = null;
        failed = !oval.value;
        if (oval.value) map = oval.value;
        if (k.value) reading = k.value;
        next = Date.now() + (failed ? 5 : 15) * minute;
        changed();
      },
    );
  }
  function current(opts, now) {
    return { ...sample(map, reading, opts.latitude, opts.longitude, +now), failed };
  }
  return { poll, current, decode, index, sample };
})();

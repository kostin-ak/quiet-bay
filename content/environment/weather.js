(function (window) {
  'use strict';

  const endpoint = 'https://api.open-meteo.com/v1/forecast';
  const fields =
    'temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover,weather_code,precipitation,snowfall,snow_depth';
  const storageKey = 'live-wallpaper-weather-v2';
  const refreshInterval = 15 * 60 * 1000;
  const maxAge = 6 * 60 * 60 * 1000;
  const requestTimeout = 8000;
  const firstRetry = 60 * 1000;
  const conditions = {
    0: ['clear', 0],
    1: ['clouds', 0],
    2: ['clouds', 0],
    3: ['clouds', 0],
    45: ['fog', 0.45],
    48: ['fog', 0.65],
    51: ['rain', 0.15],
    53: ['rain', 0.25],
    55: ['rain', 0.35],
    56: ['rain', 0.15],
    57: ['rain', 0.35],
    61: ['rain', 0.2],
    63: ['rain', 0.45],
    65: ['rain', 0.75],
    66: ['rain', 0.2],
    67: ['rain', 0.65],
    71: ['snow', 0.2],
    73: ['snow', 0.45],
    75: ['snow', 0.75],
    77: ['snow', 0.25],
    80: ['rain', 0.3],
    81: ['rain', 0.55],
    82: ['rain', 0.85],
    85: ['snow', 0.35],
    86: ['snow', 0.75],
    95: ['storm', 0.65],
    96: ['storm', 0.8],
    99: ['storm', 0.9],
  };
  let memoryCache = null;

  function normalized(value) {
    return Math.min(1, Math.max(0, value));
  }

  function coordinates(value, limit, fallback) {
    const number = typeof value === 'string' && value.trim() ? Number(value) : value;
    return Number.isFinite(number) && Math.abs(number) <= limit ? Number(number.toFixed(4)) : fallback;
  }

  function parseCurrent(current) {
    if (
      !current ||
      ![current.temperature_2m, current.wind_speed_10m, current.cloud_cover, current.time].every(
        Number.isFinite,
      ) ||
      current.time <= 0
    ) {
      throw new Error('Incomplete current weather');
    }

    const cloud = normalized(current.cloud_cover / 100);
    const fallbackKind = cloud < 0.2 ? 'clear' : 'clouds';
    const [kind, minimum] = (Number.isInteger(current.weather_code) && conditions[current.weather_code]) || [
      fallbackKind,
      0,
    ];
    const interval = Number.isFinite(current.interval) && current.interval > 0 ? current.interval : 900;
    let intensity = minimum;

    if (kind === 'rain' || kind === 'storm') {
      intensity = Math.max(minimum, normalized(((current.precipitation || 0) * 3600) / interval / 8));
    } else if (kind === 'snow') {
      intensity = Math.max(minimum, normalized(((current.snowfall || 0) * 3600) / interval / 3));
    }

    return {
      kind,
      temp: current.temperature_2m,
      wind: Math.max(0, current.wind_speed_10m),
      direction:
        Number.isFinite(current.wind_direction_10m) &&
        current.wind_direction_10m >= 0 &&
        current.wind_direction_10m <= 360
          ? current.wind_direction_10m % 360
          : null,
      gust:
        Number.isFinite(current.wind_gusts_10m) && current.wind_gusts_10m >= 0
          ? Math.max(current.wind_speed_10m, current.wind_gusts_10m)
          : Math.max(0, current.wind_speed_10m),
      cloud,
      intensity,
      depth: Number.isFinite(current.snow_depth) ? Math.max(0, current.snow_depth * 100) : null,
      stamp: current.time * 1000,
    };
  }

  function isUsable(entry, location, now) {
    if (
      !entry ||
      entry.location !== location ||
      !Number.isFinite(entry.savedAt) ||
      entry.savedAt > now ||
      now - entry.savedAt >= maxAge ||
      !entry.weather
    ) {
      return false;
    }
    const { kind, temp, wind, direction, gust, cloud, intensity, depth, stamp } = entry.weather;
    return (
      ['clear', 'clouds', 'fog', 'rain', 'storm', 'snow'].includes(kind) &&
      [temp, wind, cloud, intensity, stamp].every(Number.isFinite) &&
      wind >= 0 &&
      (direction === null || (Number.isFinite(direction) && direction >= 0 && direction < 360)) &&
      Number.isFinite(gust) &&
      gust >= wind &&
      cloud >= 0 &&
      cloud <= 1 &&
      intensity >= 0 &&
      intensity <= 1 &&
      (depth === null || (Number.isFinite(depth) && depth >= 0)) &&
      stamp > 0 &&
      stamp <= now + refreshInterval &&
      now - stamp < maxAge
    );
  }

  function loadCache(location, now) {
    if (isUsable(memoryCache, location, now)) return memoryCache;
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey));
      if (isUsable(saved, location, now)) return saved;
    } catch {
      // Storage can be disabled for a file origin.
    }
    return null;
  }

  function saveCache(entry) {
    memoryCache = entry;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(entry));
    } catch {
      // Keep the in-memory cache if storage is unavailable.
    }
  }

  function start(latitude, longitude, callback) {
    const lat = coordinates(latitude, 90, 54.99);
    const lon = coordinates(longitude, 180, 73.37);
    const location = lat + ',' + lon;
    const query =
      '?latitude=' +
      lat +
      '&longitude=' +
      lon +
      '&current=' +
      fields +
      '&temperature_unit=celsius&wind_speed_unit=ms&timeformat=unixtime';
    let cached = loadCache(location, Date.now());
    let stopped = false;
    let wakeup;
    let cancelRequest;
    let retry = firstRetry;
    let lastWeather;
    let lastStale;

    function publish(entry, stale) {
      const weather = entry ? entry.weather : null;
      if (stopped || (lastWeather === weather && lastStale === stale)) return;
      lastWeather = weather;
      lastStale = stale;
      callback(weather ? { ...weather, stale } : null);
    }

    async function requestCurrent() {
      const controller = typeof window.AbortController === 'function' ? new window.AbortController() : null;
      const fetchOptions = { credentials: 'omit', cache: 'no-store' };
      if (controller) fetchOptions.signal = controller.signal;
      let deadline;
      const interrupted = new Promise((resolve, reject) => {
        cancelRequest = () => {
          if (controller) controller.abort();
          reject(new Error('Weather request interrupted'));
        };
        deadline = window.setTimeout(cancelRequest, requestTimeout);
      });

      try {
        const request = (async () => {
          const response = await window.fetch(endpoint + query, fetchOptions);
          if (!response.ok) throw new Error('Weather HTTP ' + response.status);
          return parseCurrent((await response.json()).current);
        })();
        return await Promise.race([request, interrupted]);
      } finally {
        window.clearTimeout(deadline);
        cancelRequest = null;
      }
    }

    async function refresh() {
      let latest;
      try {
        const weather = await requestCurrent();
        const now = Date.now();
        latest = { location, savedAt: now, weather };
        if (!isUsable(latest, location, now)) latest = null;
      } catch {
        latest = null;
      }
      if (stopped) return;

      if (latest) {
        cached = latest;
        saveCache(cached);
        retry = firstRetry;
        wakeup = window.setTimeout(refresh, refreshInterval);
        publish(cached, false);
      } else {
        if (!isUsable(cached, location, Date.now())) cached = null;
        wakeup = window.setTimeout(refresh, retry);
        retry = Math.min(retry * 2, refreshInterval);
        publish(cached, Boolean(cached));
      }
    }

    wakeup = window.setTimeout(() => {
      if (stopped) return;
      if (cached) {
        const remaining = refreshInterval - (Date.now() - cached.savedAt);
        if (remaining > 0) {
          wakeup = window.setTimeout(refresh, remaining);
          publish(cached, false);
          return;
        }
        wakeup = window.setTimeout(refresh, 0);
        publish(cached, true);
      } else {
        refresh();
      }
    }, 0);

    return function stop() {
      stopped = true;
      window.clearTimeout(wakeup);
      if (cancelRequest) cancelRequest();
    };
  }

  window.Weather = { start };
})(window);

(function (window) {
  'use strict';

  const key = 'live-wallpaper-quotes-v1';
  const interval = 5 * 60 * 1000;
  const maxAge = 60 * 60 * 1000;
  let memory = null;

  function valid(value, now) {
    return (
      value &&
      Number.isFinite(value.btc) &&
      value.btc > 0 &&
      Number.isFinite(value.eth) &&
      value.eth > 0 &&
      Number.isFinite(value.stamp) &&
      value.stamp > 0 &&
      value.stamp <= now &&
      now - value.stamp < maxAge
    );
  }

  function load() {
    const now = Date.now();
    if (valid(memory, now)) return memory;
    try {
      const entry = JSON.parse(window.localStorage.getItem(key));
      if (valid(entry, now)) return entry;
    } catch {
      // Storage may be unavailable.
    }
    return null;
  }

  function save(entry) {
    memory = entry;
    try {
      window.localStorage.setItem(key, JSON.stringify(entry));
    } catch {
      // Keep the in-memory copy.
    }
  }

  function start(callback) {
    let cached = load();
    let stopped = false;
    let timer;
    let cancel;
    let previous;
    let previousStale;

    function publish(entry, stale) {
      if (stopped || (previous === entry && previousStale === stale)) return;
      previous = entry;
      previousStale = stale;
      callback(entry ? { ...entry, stale } : null);
    }

    async function refresh() {
      const controller = typeof window.AbortController === 'function' ? new window.AbortController() : null;
      let deadline;
      const interrupted = new Promise((resolve, reject) => {
        cancel = () => {
          if (controller) controller.abort();
          reject(new Error('Quotes request interrupted'));
        };
        deadline = window.setTimeout(cancel, 8000);
      });
      let latest = null;
      try {
        const request = Promise.all(
          ['BTC', 'ETH'].map(async (symbol) => {
            const response = await window.fetch('https://api.coinbase.com/v2/prices/' + symbol + '-USD/spot', {
              credentials: 'omit',
              cache: 'no-store',
              ...(controller ? { signal: controller.signal } : {}),
            });
            if (!response.ok) throw new Error('Quotes HTTP ' + response.status);
            const { data } = await response.json();
            if (
              !data ||
              data.base !== symbol ||
              data.currency !== 'USD' ||
              typeof data.amount !== 'string' ||
              !/^\d+(?:\.\d+)?$/.test(data.amount)
            ) {
              throw new Error('Invalid quote');
            }
            return Number(data.amount);
          }),
        );
        const [btc, eth] = await Promise.race([request, interrupted]);
        const entry = { btc, eth, stamp: Date.now() };
        if (valid(entry, Date.now())) latest = entry;
      } catch {
        if (controller) controller.abort();
      } finally {
        window.clearTimeout(deadline);
        cancel = null;
      }
      if (stopped) return;
      if (latest) {
        cached = latest;
        save(latest);
        publish(latest, false);
      } else {
        if (!valid(cached, Date.now())) cached = null;
        publish(cached, Boolean(cached));
      }
      const remaining = cached ? maxAge - (Date.now() - cached.stamp) : interval;
      timer = window.setTimeout(refresh, Math.min(interval, Math.max(1, remaining)));
    }

    timer = window.setTimeout(() => {
      if (stopped) return;
      if (cached) {
        const remaining = interval - (Date.now() - cached.stamp);
        if (remaining > 0) {
          publish(cached, false);
          timer = window.setTimeout(refresh, remaining);
          return;
        }
        publish(cached, true);
      }
      refresh();
    }, 0);

    return function stop() {
      stopped = true;
      window.clearTimeout(timer);
      if (cancel) cancel();
    };
  }

  window.Quotes = { start };
})(window);

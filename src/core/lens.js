'use strict';
window.BayLens = (() => {
  let first,
    down,
    approved = 0,
    used = 0;
  function confirm(tick) {
    if (Number.isSafeInteger(tick)) approved = tick;
  }
  async function verify(p) {
    // Windows validates the hit independently. Read only after a candidate pair.
    for (const delay of [35, 85, 155]) {
      await new Promise((resolve) => setTimeout(resolve, delay));
      await new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = 'lens.local.js?v=' + Date.now();
        script.onload = script.onerror = () => {
          script.remove();
          resolve();
        };
        document.head.appendChild(script);
      });
      if (approved > used && Math.abs(approved - p.at) <= 160 && Date.now() - p.at < 750) {
        used = approved;
        return true;
      }
    }
    return false;
  }
  function listen(toggle) {
    const close = (p, e) => Math.abs(p.x - e.clientX) <= 5 && Math.abs(p.y - e.clientY) <= 5;
    window.addEventListener('mousedown', (e) => {
      down = null;
      if (e.button !== 0 || document.hidden || document.body.classList.contains('edit')) {
        first = null;
        return;
      }
      down = {
        x: e.clientX,
        y: e.clientY,
        u: e.clientX / innerWidth,
        v: e.clientY / innerHeight,
        at: Date.now(),
      };
    });
    window.addEventListener('mousemove', (e) => {
      if (down && !close(down, e)) down = first = null;
    });
    window.addEventListener('mouseup', async (e) => {
      const p = down;
      down = null;
      if (!p || e.button !== 0 || !close(p, e)) {
        first = null;
        return;
      }
      if (!first || !close(first, e) || p.at - first.at > 1000) {
        first = p;
        return;
      }
      first = null;
      if (await verify(p)) toggle(p.u, p.v);
    });
    document.addEventListener('visibilitychange', () => {
      down = first = null;
    });
  }
  return { listen, confirm };
})();

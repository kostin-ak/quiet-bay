(() => {
  const main = document.querySelector('main');
  const handles = [...document.querySelectorAll('.split')];
  const sizes = {};
  const panel = (h) => h.getAttribute('aria-controls');
  const extent = (id) => document.getElementById(id)[id === 'tray' ? 'offsetHeight' : 'offsetWidth'];
  // Studio uses a different localhost port on every launch. Keep only pixel sizes here.
  const saved = document.cookie.match(/(?:^|; )bayPanels=([\d,]+)/)?.[1].split(',');
  handles.forEach((h, i) => {
    if (+saved?.[i] > 0) sizes[panel(h)] = +saved[i];
  });
  function save() {
    const data = handles.map((h) => sizes[panel(h)] || 0).join(',');
    document.cookie = 'bayPanels=' + data + '; Path=/studio/editor.html; SameSite=Strict; Max-Age=31536000';
  }
  function layout() {
    const w = main.clientWidth;
    const scene = document.body.classList.contains('scene');
    const budget = w - Math.min(540, Math.round(w * 0.46)) - (scene ? 16 : 8);
    const min = { library: 170, side: 280, tray: 76 };
    const max = { library: 540, side: 760, tray: Math.max(110, main.clientHeight - 460) };
    const current = { library: w <= 1220 ? 199 : 236, side: w <= 1220 ? 316 : 338 };
    const clamp = (id) => Math.max(min[id], Math.min(max[id], sizes[id] || current[id]));
    if (scene) max.library = Math.min(max.library, budget - min.side);
    current.library = clamp('library');
    max.side = Math.min(max.side, budget - (scene ? current.library : 0));
    current.side = clamp('side');
    if (scene) max.library = Math.min(max.library, budget - current.side);
    for (const id of ['library', 'side']) main.style.setProperty('--' + id, current[id] + 'px');
    main.style.setProperty('--tray', sizes.tray ? clamp('tray') + 'px' : 'auto');
    for (const h of handles) {
      const id = panel(h);
      h.setAttribute('aria-valuemin', min[id]);
      h.setAttribute('aria-valuemax', max[id]);
      h.setAttribute('aria-valuenow', current[id] ?? extent(id));
    }
  }
  for (const h of handles) {
    const id = panel(h);
    const vertical = id === 'tray';
    const axis = vertical ? 'clientY' : 'clientX';
    const direction = id === 'library' ? 1 : -1;
    let drag;
    h.title =
      h.getAttribute('aria-label') + '. Перетащите границу или нажмите стрелки. Двойной щелчок для сброса';
    function set(value) {
      sizes[id] = Math.round(Math.max(+h.ariaValueMin, Math.min(+h.ariaValueMax, value)));
      layout();
    }
    h.onpointerdown = (e) => {
      if (e.button || !e.isPrimary) return;
      h.setPointerCapture(e.pointerId);
      drag = { start: e[axis], size: extent(id) };
      h.classList.add('dragging');
      document.body.classList.add('sizing');
    };
    h.onpointermove = (e) => {
      if (drag && h.hasPointerCapture(e.pointerId)) set(drag.size + direction * (e[axis] - drag.start));
    };
    h.onlostpointercapture = () => {
      drag = null;
      h.classList.remove('dragging');
      document.body.classList.remove('sizing');
      save();
    };
    h.ondblclick = () => {
      delete sizes[id];
      layout();
      save();
    };
    h.onkeydown = (e) => {
      if (e.key === 'Home' || e.key === 'Enter') return h.ondblclick();
      const delta = (vertical ? { ArrowUp: -1, ArrowDown: 1 } : { ArrowLeft: -1, ArrowRight: 1 })[e.key];
      if (!delta) return;
      e.preventDefault();
      set(extent(id) + delta * direction * (e.shiftKey ? 32 : 8));
      save();
    };
  }
  new ResizeObserver(() => layout()).observe(main);
  new MutationObserver(() => layout()).observe(document.body, {
    attributes: true,
    attributeFilter: ['class'],
  });
  layout();
})();

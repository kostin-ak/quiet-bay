'use strict';
(() => {
  let cleanup = () => {};
  function close() { cleanup(); cleanup = () => {}; }
  function render(root, settings, onChange, iframe) {
    close();
    let values = { ...WidgetDefaults, ...settings };
    let selected = 'time';
    let overlay, handle, timer, drag;
    const doc = root.ownerDocument;
    const make = (tag, text, cls) => {
      const el = doc.createElement(tag);
      if (text != null) el.textContent = text;
      if (cls) el.className = cls;
      return el;
    };
    const pane = make('section', null, 'wp-pane');
    root.replaceChildren(pane);
    pane.append(make('h2', 'Виджеты'), make('p', 'Выберите виджет и переместите рамку в предпросмотре.', 'wp-hint'));
    const list = make('div', null, 'wp-list');
    const controls = make('div', null, 'wp-controls');
    pane.append(list, controls);
    const rows = new Map();
    const send = () => { onChange({ ...values }); updateOverlay(); };
    function change(key, value) { values[key] = value; send(); }
    function field(label, key, type, options = {}) {
      const row = make('label', null, 'wp-field');
      const title = make('span', label);
      const input = make(type === 'select' ? 'select' : 'input');
      if (type !== 'select') input.type = type;
      for (const [k, v] of Object.entries(options)) input.setAttribute(k, v);
      if (type === 'select') for (const [v, label] of WidgetZones) {
        const opt = make('option', label); opt.value = v; input.append(opt);
      }
      input.value = values[key] ?? '';
      const output = make('output', type === 'range' ? input.value + '%' : '');
      input.addEventListener(type === 'range' || type === 'text' ? 'input' : 'change', () => {
        if (type === 'range') output.textContent = input.value + '%';
        change(key, type === 'range' ? +input.value : input.value);
      });
      row.append(title, input);
      if (type === 'range') row.append(output);
      controls.append(row);
    }
    function toggle(label, key) {
      const row = make('label', null, 'wp-toggle');
      const input = make('input'); input.type = 'checkbox'; input.checked = !!values[key];
      input.onchange = () => change(key, input.checked);
      row.append(make('span', label), input);
      controls.append(row);
    }
    function detail() {
      controls.replaceChildren(make('h3', Layout[selected][0]));
      field('Размер', selected + 'size', 'range', { min: 40, max: 220 });
      field('По горизонтали', selected + 'x', 'range', { min: 0, max: 100, step: 0.1 });
      field('По вертикали', selected + 'y', 'range', { min: 0, max: 100, step: 0.1 });
      if (selected === 'time') toggle('Показывать секунды', 'seconds');
      if (selected === 'note') field('Текст', 'caption', 'text', { maxlength: 64 });
      if (selected === 'worldclock') field('Часовой пояс', 'worldzone', 'select');
      if (selected === 'countdown') {
        field('Название события', 'eventtitle', 'text', { maxlength: 64 });
        field('Дата события', 'eventdate', 'date');
      }
      if (selected === 'spectrum') field('Чувствительность', 'gain', 'range', { min: 10, max: 300 });
      const reset = make('button', 'Сбросить виджет', 'wp-button');
      reset.onclick = () => {
        for (const key of [selected, selected + 'x', selected + 'y', selected + 'size'])
          values[key] = WidgetDefaults[key];
        if (selected === 'note') values.caption = WidgetDefaults.caption;
        if (selected === 'time') values.seconds = WidgetDefaults.seconds;
        if (selected === 'spectrum') values.gain = WidgetDefaults.gain;
        if (selected === 'worldclock') values.worldzone = WidgetDefaults.worldzone;
        if (selected === 'countdown') {
          values.eventdate = WidgetDefaults.eventdate; values.eventtitle = WidgetDefaults.eventtitle;
        }
        send(); refresh();
      };
      controls.append(reset);
    }
    function refresh() {
      for (const [id, { button, check }] of rows) {
        button.classList.toggle('active', id === selected);
        check.checked = !!values[id];
      }
      detail(); updateOverlay();
    }
    for (const [id, [label]] of Object.entries(Layout)) {
      const row = make('div', null, 'wp-row');
      const check = make('input'); check.type = 'checkbox'; check.setAttribute('aria-label', label);
      const button = make('button', label);
      button.onclick = () => { selected = id; refresh(); };
      check.onchange = () => { selected = id; change(id, check.checked); refresh(); };
      rows.set(id, { button, check });
      row.append(button, check); list.append(row);
    }
    function attach() {
      overlay?.remove();
      let frameDoc;
      try { frameDoc = iframe.contentDocument; } catch { return; }
      if (!frameDoc?.body) return;
      overlay = frameDoc.createElement('div');
      overlay.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;';
      handle = frameDoc.createElement('div');
      handle.style.cssText = 'position:absolute;box-sizing:border-box;border:2px solid #72dfc4;border-radius:5px;background:#72dfc41a;cursor:move;pointer-events:auto;touch-action:none;';
      overlay.append(handle); frameDoc.body.append(overlay);
      handle.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        const win = iframe.contentWindow;
        drag = { x: e.clientX, y: e.clientY, vx: +values[selected + 'x'], vy: +values[selected + 'y'], w: win.innerWidth, h: win.innerHeight };
        handle.setPointerCapture(e.pointerId); e.preventDefault();
      });
      handle.addEventListener('pointermove', e => {
        if (!drag) return;
        const snap = n => Math.round(Math.max(0, Math.min(100, n)) * 10) / 10;
        values[selected + 'x'] = snap(drag.vx + (e.clientX - drag.x) / drag.w * 100);
        values[selected + 'y'] = snap(drag.vy + (e.clientY - drag.y) / drag.h * 100);
        send();
      });
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
        handle.addEventListener(event, () => { if (drag) { drag = null; detail(); } });
      updateOverlay();
    }
    function updateOverlay() {
      if (!overlay || !handle) return;
      const frameDoc = iframe.contentDocument;
      if (!frameDoc) return;
      const item = frameDoc.getElementById(selected);
      const rect = item && !item.hidden ? item.getBoundingClientRect() : null;
      const win = iframe.contentWindow;
      const w = rect?.width || 90, h = rect?.height || 28;
      const x = rect?.width ? rect.left : win.innerWidth * values[selected + 'x'] / 100 - w / 2;
      const y = rect?.height ? rect.top : win.innerHeight * values[selected + 'y'] / 100 - h / 2;
      Object.assign(handle.style, { left: (x - 5) + 'px', top: (y - 5) + 'px', width: (w + 10) + 'px', height: (h + 10) + 'px' });
    }
    const resetAll = make('button', 'Сбросить все виджеты', 'wp-button');
    resetAll.onclick = () => {
      for (const key of Object.keys(WidgetDefaults)) values[key] = WidgetDefaults[key];
      send(); refresh();
    };
    pane.append(resetAll);
    iframe.addEventListener('load', attach);
    attach(); refresh();
    timer = setInterval(updateOverlay, 200);
    cleanup = () => {
      clearInterval(timer); iframe.removeEventListener('load', attach); overlay?.remove();
      pane.remove(); drag = null;
    };
  }
  window.WidgetPane = { render, close };
})();

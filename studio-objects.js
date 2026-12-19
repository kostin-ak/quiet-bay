'use strict';
(() => {
  const maxObjects = 40;
  let release = () => {};

  function closeObjects() {
    release();
    release = () => {};
  }

  function screenObjects(pane) {
    closeObjects();
    const doc = pane.ownerDocument;
    const iframe = doc.getElementById('view');
    if (!iframe?.parentElement) return;
    const entries = Object.entries(iframe.contentWindow?.Props?.items || {}).filter(
      ([id]) => id !== 'snowman',
    );
    const labels = new Map(entries);
    const make = (tag, text, cls) => {
      const el = doc.createElement(tag);
      if (text) el.textContent = text;
      if (cls) el.className = cls;
      if (tag === 'button') el.type = 'button';
      return el;
    };
    const records = () => {
      const raw = settings().decorations;
      return Array.isArray(raw) ? raw : [];
    };
    const valid = (record) =>
      labels.has(record?.id) && Number.isFinite(record.x) && Number.isFinite(record.y);
    const clamp = (n, max) => Math.max(0, Math.min(max, n));

    const root = make('section', null, 'trackBox');
    const layout = make('div', null, 'row');
    const title = make('strong', 'Предметы в пейзаже');
    const kind = make('select');
    kind.setAttribute('aria-label', 'Тип предмета');
    const placeholder = make('option', 'Выберите предмет');
    placeholder.value = '';
    kind.append(placeholder);
    for (const [id, label] of entries) {
      const option = make('option', label);
      option.value = id;
      kind.append(option);
    }
    const place = make('button', 'Поставить');
    const hint = make('p', null, 'hint');
    hint.setAttribute('aria-live', 'polite');
    const list = make('div');
    layout.append(kind, place);
    root.append(title, layout, hint, list);
    pane.append(root);

    const overlay = make('div');
    overlay.style.cssText = 'position:absolute;inset:0;z-index:2;pointer-events:none;touch-action:none;';
    iframe.parentElement.append(overlay);
    let arm = null;
    let selected = -1;
    let observer;
    let markers = [];

    function positions() {
      for (const { marker, record } of markers) {
        const x = clamp(record.x, 1920);
        const y = clamp(record.y, 1080);
        marker.style.left = `${(100 * (api?.mirror ? 1920 - x : x)) / 1920}%`;
        marker.style.top = `${(100 * y) / 1080}%`;
      }
    }

    function wording(count) {
      overlay.style.pointerEvents = arm ? 'auto' : 'none';
      overlay.style.cursor = arm ? 'crosshair' : '';
      place.disabled = !kind.value || count >= maxObjects;
      place.textContent = arm?.type === 'new' ? 'Отменить' : 'Поставить';
      if (arm?.type === 'new')
        hint.textContent = 'Щёлкните по пейзажу в месте для предмета. Esc отменяет выбор.';
      else if (arm?.type === 'move')
        hint.textContent = 'Щёлкните по пейзажу, чтобы передвинуть предмет. Esc отменяет перенос.';
      else if (!entries.length) hint.textContent = 'Предметы появятся после загрузки предпросмотра.';
      else if (count >= maxObjects)
        hint.textContent = 'Размещено 40 предметов. Уберите один, чтобы добавить новый.';
      else
        hint.textContent = 'Выберите предмет и щёлкните по пейзажу. Один тип можно разместить несколько раз.';
    }

    function renderList() {
      const all = records();
      list.replaceChildren();
      overlay.replaceChildren();
      markers = [];
      for (const [index, record] of all.entries()) {
        if (!valid(record)) continue;
        const label = labels.get(record.id);
        const row = make('div', null, 'row');
        const name = make('span', `${label} · ${Math.round(record.x)}, ${Math.round(record.y)}`, 'grow');
        const move = make('button', 'Передвинуть', selected === index ? 'selected' : '');
        move.setAttribute('aria-label', `Передвинуть: ${label}`);
        move.onclick = () => {
          selected = index;
          arm = { type: 'move', index };
          renderList();
        };
        const remove = make('button', 'Убрать');
        remove.setAttribute('aria-label', `Убрать: ${label}`);
        remove.onclick = () => {
          patch({ decorations: records().filter((_, i) => i !== index) });
          selected = -1;
          arm = null;
          renderList();
        };
        row.append(name, move, remove);
        list.append(row);

        const marker = make('button', String(markers.length + 1));
        marker.title = label;
        marker.setAttribute('aria-label', `Передвинуть: ${label}`);
        marker.style.cssText =
          'position:absolute;width:21px;height:21px;padding:0;border-radius:50%;transform:translate(-50%,-50%);font-size:11px;line-height:1;color:#10202e;border:1px solid #10202e;pointer-events:auto;';
        marker.style.background = selected === index ? '#ffc380' : '#79efd6';
        marker.onclick = (event) => {
          if (arm) return;
          event.stopPropagation();
          selected = index;
          arm = { type: 'move', index };
          renderList();
        };
        markers.push({ marker, record });
        overlay.append(marker);
      }
      positions();
      wording(all.length);
    }

    function setNew() {
      selected = -1;
      arm = labels.has(kind.value) && records().length < maxObjects ? { type: 'new', id: kind.value } : null;
      renderList();
    }
    kind.onchange = setNew;
    place.onclick = () => {
      if (arm?.type !== 'new') return setNew();
      arm = null;
      renderList();
    };

    function land(event) {
      if (!arm || event.button !== 0) return;
      const bounds = overlay.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const fx = clamp((event.clientX - bounds.left) / bounds.width, 1);
      const x = Math.round(1920 * (api?.mirror ? 1 - fx : fx));
      const y = Math.round(1080 * clamp((event.clientY - bounds.top) / bounds.height, 1));
      const all = records().slice();
      if (arm.type === 'new' && all.length < maxObjects) {
        selected = all.length;
        all.push({ id: arm.id, x, y, on: true });
        patch({ decorations: all });
      } else if (arm.type === 'move' && valid(all[arm.index])) {
        const { id, on } = all[arm.index];
        all[arm.index] = { id, x, y, on: on !== false };
        patch({ decorations: all });
      }
      arm = null;
      renderList();
    }
    function escape(event) {
      if (event.key !== 'Escape' || !arm) return;
      arm = null;
      renderList();
      event.preventDefault();
    }
    function attach() {
      observer?.disconnect();
      const landscape = iframe.contentDocument?.getElementById('landscape');
      if (!landscape) return;
      observer = new MutationObserver(positions);
      observer.observe(landscape, { attributes: true, attributeFilter: ['style'] });
      positions();
    }
    overlay.addEventListener('click', land);
    doc.addEventListener('keydown', escape);
    iframe.addEventListener('load', attach);
    attach();
    renderList();
    release = () => {
      doc.removeEventListener('keydown', escape);
      iframe.removeEventListener('load', attach);
      observer?.disconnect();
      overlay.remove();
      root.remove();
    };
  }

  window.screenObjects = screenObjects;
  window.closeObjects = closeObjects;
})();

'use strict';
window.screenPane = function screenPane(pane) {
  const styleId = 'studio-screen-styles';
  if (!$(styleId)) {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .screen-map{position:relative;height:175px;overflow:hidden;border:1px solid #34475a;border-radius:9px;
        background:radial-gradient(circle,#8aa8bb35 1px,transparent 1.4px) 0 0 / 13px 13px,#0e1723;touch-action:none}
      .screen-map:empty{display:grid;place-items:center}.screen-map:empty::after{content:'Нет данных об экранах';color:#a9bbca}
      .screen-map .physical-display{position:absolute;display:grid;align-content:center;justify-items:center;gap:2px;
        padding:1px;border:1px solid #668aa3;border-radius:5px;background:#21384ded;color:#e3edf8;cursor:grab;touch-action:none;
        overflow:hidden;line-height:1.15;font-size:12px;user-select:none}
      .screen-map .physical-display:hover{background:#294d60;border-color:#72dfc4}
      .screen-map .physical-display[aria-pressed=true]{background:#28564f;border-color:#72dfc4;color:#d2fff3;z-index:2}
      .screen-map .physical-display.grabbed{z-index:3;cursor:grabbing;opacity:.87}
      .physical-display small{font-size:9px;color:#afc6d6;font-variant-numeric:tabular-nums}
      .physical-display.compact small{display:none}.physical-display.tiny b{font-size:0}
      .screen-coordinates{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
      .screen-coordinates .field{margin:5px 0 8px}.screen-coordinates input{font-variant-numeric:tabular-nums}
      .screen-reset{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.screen-reset button{font-size:11px;padding:5px 7px}
      .studio-screens h3{margin:14px 0 8px;font-size:14px}.studio-screens input[type=color]{height:37px;padding:4px;cursor:pointer}
    `;
    document.head.append(style);
  }
  const monitors = screenList.filter(
    (screen) =>
      Number.isFinite(screen.width) &&
      Number.isFinite(screen.height) &&
      screen.width > 0 &&
      screen.height > 0,
  );
  const opts = settings();
  const screenLabels = new Map([...$('screen').options].map((option) => [option.value, option.textContent]));
  const label = (item, i) => screenLabels.get(item.id) || 'Экран ' + (i + 1);
  const choices = monitors.map((item, i) => [item.id, label(item, i)]);
  const groups = new Map();
  for (const [id, item] of Object.entries(win.Invitations)) {
    const title = item.trip ? item.theme : 'Встречи и праздники';
    if (!groups.has(title)) groups.set(title, []);
    groups.get(title).push([id, opts.rules?.[id]?.title || item.title]);
  }
  const invitations = Array.from(
    groups,
    ([title, items]) =>
      '<optgroup label="' + esc(title) + '">' + options(items, opts.visitChoice) + '</optgroup>',
  ).join('');
  const suits = (win.Wardrobe?.sets || []).map(([title], i) => [i, title]);
  const selected = monitors.find((item) => item.id === profile);
  const shared = () => db['*']?.screenLayout || {};
  function physical(item) {
    const [x, y] = item.id.split(',').map(Number);
    return { x: Number.isFinite(x) ? x : 0, y: Number.isFinite(y) ? y : 0 };
  }
  function position(item) {
    const custom = shared()[item.id];
    return custom && Number.isFinite(custom.x) && Number.isFinite(custom.y) ? custom : physical(item);
  }
  function activate(id) {
    const input = $('screen');
    if (input.value !== id && [...input.options].some((option) => option.value === id)) {
      input.value = id;
      input.dispatchEvent(new Event('change'));
    }
  }
  function write(item, x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    saveScreenLayout({ ...shared(), [item.id]: { x: Math.round(x), y: Math.round(y) } });
  }
  const dropdown = (id, items, value) => `<select id="${id}">${options(items, value)}</select>`;
  const color =
    typeof opts.cabinColor === 'string' && /^#[\da-f]{6}$/i.test(opts.cabinColor)
      ? opts.cabinColor
      : ['#874538', '#346d6c', '#996937', '#586091', '#7c435f'][Math.max(0, monitors.indexOf(selected)) % 5];
  const neighbours = opts.neighbours !== false;
  const place = selected && position(selected);
  pane.innerHTML =
    `<div class="studio-screens"><h3>Расположение экранов</h3>` +
    '<p class="hint">Перетащите экран на карте или задайте координаты в пикселях. Раскладка общая для всех экранов.</p>' +
    '<div id="physical-screen-map" class="screen-map" role="group" aria-label="Карта экранов"></div>' +
    (place
      ? '<div class="screen-coordinates">' +
        field(
          'Слева (X)',
          `<input id="physical-screen-x" type="number" step="1" value="${Math.round(place.x)}">`,
        ) +
        field(
          'Сверху (Y)',
          `<input id="physical-screen-y" type="number" step="1" value="${Math.round(place.y)}">`,
        ) +
        '</div>'
      : '<p class="hint">Выберите экран на карте для точного ввода.</p>') +
    '<div class="screen-reset">' +
    (place ? btn('physical-screen-reset', 'Сбросить экран') : '') +
    btn('physical-screen-reset-all', 'Сбросить раскладку') +
    '</div><hr><h3>Визиты соседей</h3>' +
    '<div id="bayNeighbours"'+(StudioSlots.supports('quiet-bay','visits')?'':' hidden')+'>' +
    check('physical-neighbours', 'Разрешить визиты соседей', neighbours) +
    '<div id="physical-visit-settings"' +
    (neighbours ? '' : ' hidden') +
    '>' +
    field(
      'Куда может пойти сосед',
      dropdown(
        'physical-neighbour-target',
        [['', 'На любой экран'], ...choices.filter(([id]) => id !== profile)],
        opts.neighbourTarget || '',
      ),
    ) +
    field(
      'Сценарий визита',
      '<select id="physical-visit-choice"><option value="">Автоматически</option>' +
        invitations +
        '</select>',
    ) +
    field(
      'Хозяин дома',
      dropdown(
        'physical-resident-look',
        [['auto', 'По номеру экрана'], ...win.People.adults.map((id) => [id, actors[id]])],
        opts.residentLook || 'auto',
      ),
    ) +
    field(
      'Одежда соседа',
      dropdown(
        'physical-neighbour-suit',
        suits,
        opts.neighbourSuit ?? Math.max(0, monitors.indexOf(selected)) % Math.max(1, suits.length),
      ),
    ) +
    field(
      'Пауза между визитами, мин',
      `<input id="physical-visit-minutes" type="number" min="1" max="180" step="1" value="${Number.isFinite(opts.visitMinutes) ? opts.visitMinutes : 8}">`,
    ) +
    '</div>' +
    field('Цвет домика', `<input id="physical-cabin-color" type="color" value="${color}">`) +
    '</div></div>';

  const map = $('physical-screen-map'),
    tiles = [];
  let size = { factor: 1, left: 0, top: 0 },
    drag = null;
  const updateTile = (tile, item, p) => {
    tile.style.left = size.left + p.x * size.factor + 'px';
    tile.style.top = size.top + p.y * size.factor + 'px';
    tile.style.width = Math.max(4, item.width * size.factor) + 'px';
    tile.style.height = Math.max(4, item.height * size.factor) + 'px';
  };
  function fit() {
    if (drag || !map.isConnected || !tiles.length) return;
    const layouts = tiles.map(({ item }) => position(item));
    const left = Math.min(...layouts.map((p) => p.x));
    const top = Math.min(...layouts.map((p) => p.y));
    const width = Math.max(...tiles.map(({ item }, i) => layouts[i].x + item.width)) - left;
    const height = Math.max(...tiles.map(({ item }, i) => layouts[i].y + item.height)) - top;
    const factor = Math.max(
      0.00001,
      Math.min((map.clientWidth - 24) / width, (map.clientHeight - 24) / height),
    );
    size = {
      factor,
      left: (map.clientWidth - width * factor) / 2 - left * factor,
      top: (map.clientHeight - height * factor) / 2 - top * factor,
    };
    tiles.forEach(({ tile, item }, i) => {
      updateTile(tile, item, layouts[i]);
      tile.classList.toggle('compact', item.width * factor < 67 || item.height * factor < 43);
      tile.classList.toggle('tiny', item.width * factor < 12 || item.height * factor < 14);
    });
  }
  for (const [i, item] of monitors.entries()) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'physical-display';
    tile.setAttribute('aria-pressed', String(item.id === profile));
    const dims = `${item.width} × ${item.height}`;
    tile.title = `${label(item, i)} · ${dims}`;
    tile.setAttribute('aria-label', tile.title);
    const name = document.createElement('b'),
      dimensions = document.createElement('small');
    name.textContent = String(i + 1);
    dimensions.textContent = dims;
    tile.append(name, dimensions);
    map.append(tile);
    tiles.push({ item, tile });
    tile.addEventListener('click', (event) => {
      if (event.detail === 0) activate(item.id);
    });
    tile.addEventListener('keydown', (event) => {
      const vector = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
        event.key
      ];
      if (!vector) return;
      event.preventDefault();
      const { x, y } = position(item);
      const step = event.shiftKey ? 100 : 10;
      write(item, x + vector[0] * step, y + vector[1] * step);
      fit();
      if (profile === item.id && $('physical-screen-x')) {
        $('physical-screen-x').value = position(item).x;
        $('physical-screen-y').value = position(item).y;
      }
    });
    tile.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || drag) return;
      const origin = position(item);
      drag = {
        id: event.pointerId,
        clientX: event.clientX,
        clientY: event.clientY,
        origin,
        next: origin,
        moved: false,
      };
      tile.setPointerCapture(event.pointerId);
    });
    tile.addEventListener('pointermove', (event) => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.clientX,
        dy = event.clientY - drag.clientY;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      drag.next = {
        x: Math.round(drag.origin.x + dx / size.factor),
        y: Math.round(drag.origin.y + dy / size.factor),
      };
      tile.classList.add('grabbed');
      updateTile(tile, item, drag.next);
    });
    function finish(event) {
      if (drag?.id !== event.pointerId) return;
      const session = drag;
      drag = null;
      tile.classList.remove('grabbed');
      if (event.type === 'pointerup') {
        if (session.moved) write(item, session.next.x, session.next.y);
        if (item.id !== profile) {
          activate(item.id);
          return;
        }
        if (session.moved && $('physical-screen-x')) {
          $('physical-screen-x').value = session.next.x;
          $('physical-screen-y').value = session.next.y;
        }
      }
      fit();
    }
    tile.addEventListener('pointerup', finish);
    tile.addEventListener('pointercancel', finish);
    tile.addEventListener('lostpointercapture', finish);
  }
  fit();
  screenPane.observer?.disconnect();
  screenPane.observer = new ResizeObserver(fit);
  screenPane.observer.observe(map);

  if (place) {
    val('physical-screen-x', (x) => {
      write(selected, x, position(selected).y);
      fit();
    });
    val('physical-screen-y', (y) => {
      write(selected, position(selected).x, y);
      fit();
    });
    const reset = $('physical-screen-reset');
    reset.onclick = () => {
      const layout = { ...shared() };
      delete layout[selected.id];
      saveScreenLayout(layout);
      render();
    };
  }
  $('physical-screen-reset-all').onclick = () => {
    saveScreenLayout({});
    render();
  };
  val('physical-neighbours', (enabled) => {
    patch({ neighbours: enabled });

    $('physical-visit-settings').hidden = !enabled;
  });
  val('physical-neighbour-target', (value) => patch({ neighbourTarget: value }));
  val('physical-visit-choice', (value) => patch({ visitChoice: value }));
  val('physical-resident-look', (v) => patch({ residentLook: v }));
  val('physical-neighbour-suit', (value) => patch({ neighbourSuit: Number(value) }));
  val('physical-visit-minutes', (value) => patch({ visitMinutes: value }));
  $('physical-cabin-color').oninput = (event) => patch({ cabinColor: event.target.value }, 'cabinColor');
};

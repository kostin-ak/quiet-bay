'use strict';
const $ = (id) => document.getElementById(id),
  frame = $('view'),
  map = $('map'),
  pane = $('pane');
const token = new URLSearchParams(location.search).get('token');
const copy = structuredClone,
  esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
    );
const months = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
].map((v, i) => [i + 1, v]);
const hours = Array.from({ length: 24 }, (_, i) => [i, String(i).padStart(2, '0') + ':00']);
const weather = Object.entries({
  clear: 'Ясно',
  clouds: 'Облачно',
  snow: 'Снег',
  rain: 'Дождь',
  storm: 'Гроза',
  fog: 'Туман',
});
let screenList = [];
function saveScreenLayout(layout) {
  checkpoint();
  db['*'] = { ...db['*'], screenLayout: layout };
  status();
  render();
  applyPreview();
}
let db = {},
  saved = {},
  profile = '*',
  tab = 'scene',
  selected = '',
  index = 0,
  visible = true,
  paused = false,
  playing = false,
  api,
  catalog = [],
  templates = {},
  win,
  busy = false;
let view = { season: 12, hour: 14, forecast: 'clear' },
  historyBack = [],
  historyNext = [],
  changeTime = 0,
  lastKey = '',
  timer;
const settings = () => {
  const values={...db['*'],...db[profile]};
  return win?.BayBlocks?.appearance(values) ?? values;
};
const rules = () => settings().project?.rules ?? settings().rules ?? {};
const rule = () => rules()[selected] || {};
const custom = () => selected.startsWith('user_');
let lane = 0;
function openDesigner(id) {
  CharacterEditor.open(win, id, async (svg, prior) => {
    const model = win.BayRigs.parse(svg);
    const response = await fetch('/api/character', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Bay-Token': token },
      body: JSON.stringify({ id: model.id, svg, prior }),
    });
    if (response.status === 409)
      throw Error('Копия изменилась в другом окне. Сохраните как нового персонажа.');
    if (!response.ok)
      throw Error(response.status === 404 ? 'Запустите обновлённую Студию' : 'Не удалось сохранить пакет');
    const saved = win.BayRigs.parse((await response.json()).svg);
    win.BayRigs.models.set(saved.id, saved);
    StudioSlots.invoke('actor',saved);
    if (window.BayDownloads) delete window.BayDownloads[saved.id];
    bundleDirty = true;
    status();
    render();
    return saved;
  });
}
$('charactersOpen').onclick = () => {
  if (api && win.BayRigs) openDesigner(StudioSlots.invoke('model') || win.BayRigs.models.keys().next().value);
};
let byId = new Map(),
  tripLeg = '';
const name = (id) => rules()[id]?.title || byId.get(id)?.title || id;
let bundleDirty = false;
const dirty = () => bundleDirty || JSON.stringify(db) !== JSON.stringify(saved);
const snap = () => ({ db: copy(db), profile, selected, index, lane });
const info = (s, error = false) => {
  $('status').textContent = s;
  $('status').classList.toggle('warn', error);
};
function status() {
  $('undo').disabled = !historyBack.length;
  $('redo').disabled = !historyNext.length;
  $('save').disabled = !dirty() || busy;
  info(dirty() ? 'Есть несохранённые изменения' : 'Настройки на диске');
}
function applyPreview(scene,draft) {
  const current = { ...settings(), ...view, tripLeg };
  if (draft) current.project = draft;
  scene=StudioSlots.preview(current,scene);
  api.set(current, scene, +$('speed').value);
  if (tab === 'blocks') {BlockSequence.restore();BlockStudio.preview();}
}
function checkpoint(key = '') {
  if (!key || lastKey !== key || performance.now() - changeTime > 450) {
    historyBack.push(snap());
    if (historyBack.length > 50) historyBack.shift();
  }
  changeTime = performance.now();
  lastKey = key;
  historyNext = [];
}
function patch(delta, key = '') {
  checkpoint(key);
  if (delta.rules && settings().project) {
    const {rules: updates, ...rest} = delta;
    delta = {...rest, project: {...settings().project, rules: updates}};
  }
  const current=settings().project;
  if(current?.appearance && !delta.project) delta=StudioSlots.invoke('patch',current,delta)||delta;
  db[profile] = { ...db[profile], ...delta };
  status();
  clearTimeout(timer);
  timer = setTimeout(() => applyPreview(), key === 'theme' ? 60 : 15);
}
function changeRule(delta, redraw = true) {
  const all = copy(rules());
  all[selected] = { ...rule(), ...delta };
  patch({ rules: all });
  if (redraw) render();
}

function undo(from, to) {
  if (!from.length) return;

  to.push(snap());
  ({ db, profile, selected, index, lane } = from.pop());
  $('screen').value = profile;
  lastKey = '';
  render();
  applyPreview(null);
  stopPlay();
}
function options(list, value) {
  return list
    .map(
      ([k, title]) =>
        '<option value="' +
        esc(k) +
        '" ' +
        (String(k) === String(value) ? 'selected' : '') +
        '>' +
        esc(title) +
        '</option>',
    )
    .join('');
}
function field(title, html) {
  return '<label class="field">' + title + html + '</label>';
}
function select(id, list, v) {
  return '<select id="' + id + '">' + options(list, v) + '</select>';
}
function num(id, val, min, max, step = 1) {
  return (
    '<input type="number" id="' +
    id +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    esc(val) +
    '">'
  );
}

function check(id, title, v) {
  return (
    '<label class="switch"><input type="checkbox" id="' +
    id +
    '" ' +
    (v ? 'checked' : '') +
    '>' +
    title +
    '</label>'
  );
}
function btn(id, text, cls = '') {
  return '<button id="' + id + '" class="' + cls + '">' + text + '</button>';
}
function val(id, fn) {
  $(id).onchange = (e) => {
    const el = e.target;
    if (!el.reportValidity() || (el.type === 'number' && el.value === '')) return;
    fn(el.type === 'checkbox' ? el.checked : el.type === 'number' ? el.valueAsNumber : el.value);
  };
}
const click = (id, fn) => ($(id).onclick = fn);
const bind = (id, k = id, cast = (x) => x) => val(id, (v) => changeRule({ [k]: cast(v) }));
function stopPlay() {
  $('scrub').hidden = true;
  playing = false;
  $('run').textContent = '▶ Показать';
  StudioSlots.invoke('map');
}
function pause(v) {
  paused = v;
  win.wallpaperPropertyListener.setPaused(v);
  $('pause').textContent = v ? '▶' : 'Ⅱ';
  $('pause').title = v ? 'Продолжить' : 'Приостановить';
}
$('seek').oninput = () => {
  if (paused) pause(false);
  StudioSlots.invoke('seek',+$('seek').value);
};
setInterval(() => {
  if (!api || !playing) return;
  const progress=StudioSlots.invoke('progress');
  $('scrub').hidden = !progress?.total;
  if (progress?.total) {
    $('position').textContent = progress.time.toFixed(1) + ' / ' + progress.total.toFixed(1) + ' с';
    $('seek').max = progress.total;
    if (!$('seek').matches(':active')) $('seek').value = progress.time;
  }
}, 120);
function preview() {
  pause(false);
  playing = !playing;
  if (playing) {
    $('run').textContent = '■ Завершить';
    applyPreview(selected);
    StudioSlots.invoke('map');
  } else {
    stopPlay();
    applyPreview(null);
  }
}
function updateView() {
  for (const [id, list, k] of [
    ['month', months, 'season'],
    ['hour', hours, 'hour'],
    ['sky', weather, 'forecast'],
  ]) {
    $(id).innerHTML = options([['', 'По настройкам'], ...list], view[k] ?? '');
    val(id, (v) => {
      delete view.previewAurora;
      if (v === '') delete view[k];
      else view[k] = k === 'forecast' ? v : +v;
      applyPreview(playing ? selected : undefined);
      StudioSlots.onView(tab);
    });
  }
}
const sceneCanvas = $('canvas'),
  sceneStage = sceneCanvas.parentElement;
let zoom = 1,
  offsetX = 0,
  offsetY = 0,
  pan = null;
// Store offsets in unscaled canvas units so resizing either panel preserves the view.
function positionScene(x, y) {
  const edge = (zoom - 1) / 2;
  offsetX = Math.max(-edge, Math.min(edge, x));
  offsetY = Math.max(-edge, Math.min(edge, y));
  api?.camera(zoom, offsetX, offsetY);
  if (tab === 'blocks') BlockSurface.refresh();
  map.style.transform = `translate(${offsetX * 100}%, ${offsetY * 100}%) scale(${zoom})`;
}
function zoomAt(level, x, y) {
  const old = zoom;
  zoom = Math.max(1, Math.min(8, level));
  positionScene(offsetX + (old - zoom) * (x - 0.5), offsetY + (old - zoom) * (y - 0.5));
  $('zoom').textContent = zoom === 1 ? '＋ Масштаб' : '1:1';
  $('zoom').title =
    Math.round(zoom * 100) +
    '% · Колесо меняет масштаб, перетаскивание фона двигает холст. Нажмите для ' +
    (zoom === 1 ? 'увеличения' : 'сброса масштаба');
  sceneStage.classList.toggle('zoomed', zoom > 1);
  StudioSlots.invoke('map');
}
click('zoom', () => {
  const p = (tab === 'blocks' ? BlockSurface.center() : StudioSlots.invoke('point')) || { x: 960, y: 540 };

  zoomAt(zoom === 1 ? 2.5 : 1, (api.mirror ? 1920 - p.x : p.x) / 1920, p.y / 1080);
});
function bindSceneNavigation(surface, embedded = false) {
  surface.addEventListener(
    'wheel',
    (e) => {
      if (!api || !['scene','blocks'].includes(tab) || !e.deltaY) return;
      e.preventDefault();
      if (pan || StudioSlots.invoke('dragging')) return;
      const r = sceneCanvas.getBoundingClientRect();
      const x =
        0.5 +
        ((embedded ? e.clientX / win.innerWidth : (e.clientX - r.left) / r.width) - 0.5 - offsetX) / zoom;
      const y =
        0.5 +
        ((embedded ? e.clientY / win.innerHeight : (e.clientY - r.top) / r.height) - 0.5 - offsetY) / zoom;
      const delta = e.deltaY * (e.deltaMode === 1 ? 35 : e.deltaMode === 2 ? 300 : 1);
      zoomAt(zoom * Math.exp(-Math.max(-300, Math.min(300, delta)) * 0.0025), x, y);
    },
    { passive: false },
  );
  surface.addEventListener('pointerdown', (e) => {
    if (!api || !['scene','blocks'].includes(tab) || pan || StudioSlots.invoke('dragging') || (e.button !== 0 && e.button !== 1)) return;
    e.preventDefault();
    const add = !embedded && e.button === 0 && !map.hidden && map.contains(e.target);
    const r = sceneCanvas.getBoundingClientRect();
    pan = {
      id: e.pointerId,
      x: e.screenX,
      y: e.screenY,
      ox: offsetX,
      oy: offsetY,
      w: r.width,
      h: r.height,
      point: add ? StudioSlots.invoke('coordinates',e) : null,
      moved: false,
    };
    surface.setPointerCapture(e.pointerId);
  });
  function move(e) {
    if (pan?.id !== e.pointerId) return;
    // Screen coordinates remain stable even during a pan across the iframe.
    const dx = e.screenX - pan.x,
      dy = e.screenY - pan.y;
    if (!pan.moved && Math.hypot(dx, dy) < 4) return;
    pan.moved = true;
    sceneStage.classList.add('panning');
    if (embedded) surface.style.cursor = 'grabbing';
    positionScene(pan.ox + dx / pan.w, pan.oy + dy / pan.h);
  }
  function finish(e) {
    if (pan?.id !== e.pointerId) return;
    if (e.type === 'pointerup') move(e);
    const { point, moved } = pan;
    pan = null;
    sceneStage.classList.remove('panning');
    if (embedded) surface.style.removeProperty('cursor');
    if(e.type==='pointerup'&&!moved&&point&&!map.hidden)StudioSlots.invoke('append',point);
  }
  surface.addEventListener('pointermove', move);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    surface.addEventListener(type, finish);
}
bindSceneNavigation(sceneStage);
function render() {
  const pos = pane.parentNode.scrollTop;
  tab=StudioSlots.prepare(tab);
  pane.replaceChildren();

  document.body.classList.toggle('scene', tab === 'scene' || tab === 'blocks');
  document.body.classList.toggle('blocks', tab === 'blocks');
  document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  if (tab === 'blocks') {
    map.hidden=true;map.style.display='none';
    $('castBar').hidden = true;
    StudioSlots.invoke('map');
    BlockStudio.render();
    status();
    pane.parentNode.scrollTop = pos;
    return;
  }
  BlockStudio.close();
  StudioSlots.draw(tab);
  status();
  pane.parentNode.scrollTop = pos;
}
function switchTab(next) {
  zoomAt(1, 0.5, 0.5);
  next=StudioSlots.change(next);
  updateView();
  tab = next;
  pause(false);
  stopPlay();
  applyPreview(null);
  render();
  pane.parentNode.scrollTop = 0;
}

click('fit', () => {
  document.body.classList.toggle('focus');
  $('fit').textContent = document.body.classList.contains('focus') ? 'Свернуть' : 'Развернуть';
});
click('undo', () => undo(historyBack, historyNext));
click('redo', () => undo(historyNext, historyBack));
click('overlay', () => {
  visible = !visible;
  StudioSlots.invoke('map');
});
click('pause', () => pause(!paused));
click('run',preview);
val('speed', (v) => api.rate(+v));
$('category').onchange = () => StudioSlots.invoke('library');
$('search').oninput = () => StudioSlots.invoke('library');
new ResizeObserver(() => {
  if (api) StudioSlots.invoke('map');
}).observe($('canvas'));
async function request(body) {
  const res = await fetch('/api/settings', {
    method: body ? 'POST' : 'GET',
    headers: { 'X-Bay-Token': token || '', 'Content-Type': 'application/json' },

    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok)
    throw Error(res.status === 413 ? 'Размер настроек превышает 1 МБ' : 'Запустите Scene Harbor Studio повторно');
  return res.json();
}
click('save', async () => {
  if (busy) return;
  busy = true;
  status();
  try {
    const current = (await request()).settings;
    if (JSON.stringify(current) !== JSON.stringify(saved))
      throw Error('Настройки изменены в другом окне. Экспортируйте маршрут и обновите страницу.');
    const pending = copy(db),
      result = await request(pending);
    saved = pending;
    bundleDirty = false;
    busy = false;
    status();
    if (!dirty())
      info(
        result.installed
          ? 'Применено. Обои обновятся в течение 5 секунд'
          : 'Сохранено в проекте. Копия Wallpaper Engine не обновлена',

        !result.installed,
      );
  } catch (err) {
    busy = false;
    status();
    info(err.message, true);
  }
});
window.onbeforeunload = (e) => {
  if (dirty()) {
    e.preventDefault();
    e.returnValue = '';
  }
};
async function init() {
  const { settings: stored, monitors, packs } = await request();
  if (!packs) document.body.dataset.oldManager = '1';
  db = stored;
  saved = copy(db);
  const ordered = [...monitors].sort((a, b) => Number(b.id === '0,0') - Number(a.id === '0,0'));
  screenList = ordered;
  $('screen').innerHTML = options(
    [
      ['*', 'Все экраны'],
      ...ordered.map((m, i) => [m.id, 'Экран ' + (i + 1) + ' · ' + m.width + '×' + m.height]),
    ],
    profile,
  );
  await new Promise((resolve) => {
    frame.onload = resolve;
    frame.src = '../index.html?editor=1&forecast=clear&season=12&hour=14';
  });
  win = frame.contentWindow;
  bindSceneNavigation(win.document.documentElement, true);
  api = win.BayEditor;
  StudioSlots.start();
  selected=StudioSlots.invoke('story')||'';
  if(packs>=2) await BlockPacks.init();
  val('screen', (v) => {
    profile = v;
    selected = StudioSlots.invoke('story')||'';
    index = 0;
    view = {};
    updateView();
    switchTab(tab);
  });
  updateView();
  applyPreview(null);
  render();
  setInterval(() => request().catch((e) => info(e.message, true)), 30000);
  setInterval(() => {
    const ids=StudioSlots.invoke('status')||[];
    $('debug').textContent = paused
      ? 'Пауза'
      : playing
        ? 'Демонстрация без проверки условий'
        : ids.length
          ? ids.join(' · ')
          : 'Пейзаж в реальном времени';
  }, 500);
}

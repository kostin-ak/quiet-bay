'use strict';
const $ = (id) => document.getElementById(id),
  frame = $('view'),
  map = $('map'),
  pane = $('pane');
const token = new URLSearchParams(location.search).get('token');
$('panel').href = 'panel.html' + location.search;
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
const holidays = Object.entries({
  none: 'Без праздника',
  winter: 'Зимние украшения',
  newyear: 'Новый год',
  christmas: 'Рождество',
  flowers: '8 марта',
  space: 'День космонавтики',
  labour: 'Первомай',
  knowledge: 'День знаний',
  music: 'День музыки',
  family: 'День семьи',
  easter: 'Пасха',
  hearts: '14 февраля',
  pumpkins: 'Хэллоуин',
  kites: 'День детей',
  fireworks: 'Салют',
});
const nativeIds = new Set();
const human = (id) => win.People.is(id);
const treats = (id) => ['candy_door', 'candy_boo', 'trip_candy'].includes(id);
const actors = { resident: 'Житель', fox: 'Лиса', hare: 'Заяц', wolf: 'Волк' };
const actions = {
  buildSnowman: 'Слепить снеговика',
  walk: 'Ожидание',
  wave: 'Помахать',
  tea: 'Выпить чай',
  lantern: 'Фонарь',
  feed: 'Покормить птиц',
  play: 'Мяч вдвоём',
  ski: 'Пройти на лыжах',
  sledRide: 'Скатиться на санках',
  rake: 'Сгрести листья',
  sow: 'Посеять семена',
  water: 'Полить грядки',
  weed: 'Выполоть сорняки',
  fertilize: 'Внести удобрение',
  harvest: 'Собрать урожай',
  swim: 'Плавать у причала',
  skate: 'Кататься на коньках',
  grill: 'Повернуть шампур',
  look: 'Бинокль',
  paintBay: 'Писать пейзаж',
  shovel: 'Чистить снег',
  stoke: 'Растопить печь',
  habit: 'Повадка из SVG',
  sit: 'Сесть',
  groom: 'Умываться',
  sleep: 'Дремать',
  pounce: 'Игровой прыжок',
  sniff: 'Принюхаться',
  drink: 'Водопой',
  jump: 'Прыжок',
};
const tasks = {
  buildSnowman: [1201, 922, 28, 1],
  swim: [741, 924, 38, -1],
  skate: [741, 924, 42, -1],
  ski: [1550, 832, 34, -1],
  sledRide: [1550, 832, 28, -1],
  rake: [1723, 865, 12, -1],
  sow: [1442, 931, 12, 1],
  water: [1442, 931, 12, 1],
  weed: [1442, 931, 12, 1],
  fertilize: [1442, 931, 12, 1],
  harvest: [1442, 931, 12, 1],
};
const fields = {
  moisture: ['Влажность грунта (0…1)'],
  progress: ['Зрелость урожая (0…1)'],
  weeds: ['Сорняки (0…1)'],
  plotStage: [
    'Огород',
    [
      ['sow', 'Нужен посев'],
      ['water', 'Нужен полив'],
      ['growing', 'Растёт'],
      ['fertilize', 'Нужна подкормка'],
      ['weed', 'Пора полоть'],
      ['harvest', 'Пора собирать'],
      ['sleep', 'Покой'],
    ],
  ],
  rakeReady: [
    'Опавшие листья',
    [
      [true, 'Пора убирать'],
      [false, 'Мало листьев'],
    ],
  ],
  month: ['Месяц', months],
  hour: ['Час', hours],
  kind: ['Погода', weather],
  holiday: ['Праздник', holidays],
  climate: ['Температура, °C'],
  ground: ['Снег на земле (0…1)'],
  pathSnow: ['Снег на дорожке (0…1)'],
  wind: ['Ветер, м/с'],
  gust: ['Порывы, м/с'],
  night: ['Темнота (0…1)'],
  lit: ['Свет в доме (0…1)'],
  cloud: ['Облачность (0…1)'],
  frozen: [
    'Лёд',
    [
      [true, 'Да'],
      [false, 'Нет'],
    ],
  ],
};
const presets = {
  tea: [3, 9],
  seeds: [12, 13],
  lookout: [7, 14],
  lantern: [12, 19],
  shovel: [12, 14, 'snow'],
  firewood: [12, 18],
  ducks: [7, 12],
  fish: [7, 14],
  kite: [6, 13],
  balloon: [7, 11],
};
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
  selected = 'seeds',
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
const settings = () => ({ ...db['*'], ...db[profile] });
const rules = () => settings().rules || {};
const rule = () => rules()[selected] || {};
const custom = () => selected.startsWith('user_');
let lane = 0;
const colors = ['#79efd6', '#ffbd77', '#bcafff', '#ff92b8', '#9fc5ff', '#e7e974', '#9cf28a', '#efa282'];
const tracks = () => win.Director.tracks(selected, rule());
const route = () => tracks()[lane];
const laneName = (spec, i) =>
  i + 1 + ' · ' + (spec.label || (spec.actor === 'cat' && settings().cat?.name) || actors[spec.actor]);
function commitTracks(all, extra = {}) {
  const [route, ...cast] = all;
  changeRule({ route, cast, ...extra });
}
function setTrack(spec) {
  const all = copy(tracks());
  all[lane] = spec;
  commitTracks(all);
}
function pickTrack(i) {
  lane = i;
  index = 0;
  visible = true;
  section = 'route';
  zoomAt(1, 0.5, 0.5);
  render();
  pane.parentNode.scrollTop = 0;
}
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
    actors[saved.id] = saved.name;
    if (window.BayDownloads) delete window.BayDownloads[saved.id];
    bundleDirty = true;
    status();
    render();
    return saved;
  });
}
$('charactersOpen').onclick = () => {
  if (api) openDesigner(route()?.actor || 'cat');
};
function chooseActor() {
  const dialog = document.createElement('dialog');
  dialog.id = 'actorPicker';
  dialog.setAttribute('aria-labelledby', 'actorHeading');
  dialog.innerHTML =
    '<div class="heading"><strong id="actorHeading">Добавить персонажа</strong>' +
    btn('designActor', 'Редактор') +
    btn('closeActors', 'Отмена') +
    '</div><div class="row">' +
    check('svgMode', 'SVG-модели', false) +
    check('skeleton', 'Скелет', false) +
    btn('addSvg', 'Импорт .baychar / SVG') +
    btn('exportRig', 'Скачать пакет') +
    '<input type="file" hidden accept=".svg,.baychar,.zip" id="svgFile"></div>' +
    '<div id="rigMessage" role="status"></div><div class="actor-grid"></div>';
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  $('designActor').onclick = () => {
    dialog.close();
    openDesigner(route()?.actor || 'cat');
  };
  $('closeActors').onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  const rigs = win.BayRigs;
  const note = $('rigMessage');
  note.textContent = rigs.errors.join(' · ');
  if (document.body.dataset.oldManager) {
    $('addSvg').disabled = true;
    note.textContent = 'Для импорта пакетов запустите Студию заново. Скачивание доступно.';
  }
  let exporting = false;
  const post = (path, body) =>
    fetch('/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Bay-Token': token },
      body: JSON.stringify(body),
    });
  $('exportRig').onclick = () => {
    exporting = !exporting;
    $('exportRig').textContent = exporting ? 'Отменить экспорт' : 'Скачать пакет';
    note.textContent = exporting ? 'Нажмите на персонажа, чтобы скачать его пакет.' : '';
  };
  $('addSvg').onclick = () => $('svgFile').click();
  $('svgFile').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    try {
      if (file.size > 262144) throw Error('Максимум 256 КБ');
      let svg;
      if (/\.svg$/i.test(file.name)) svg = await file.text();
      else {
        const bytes = new Uint8Array(await file.arrayBuffer());
        let binary = '';
        for (let i = 0; i < bytes.length; i += 8192)
          binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
        const decoded = await post('unpack', { archive: btoa(binary) });
        if (!decoded.ok) throw Error('Не удалось прочитать пакет .baychar версии 1');
        svg = (await decoded.json()).svg;
      }
      const model = rigs.parse(svg);
      const id = model.id;
      if (Object.hasOwn(actors, id))
        throw Error(
          'Этот data-id уже занят. Для новой модели измените id в manifest.json или data-id в SVG.',
        );
      const res = await post('character', { id, svg });
      if (!res.ok)
        throw Error(res.status === 409 ? 'Файл уже есть в characters' : 'Не удалось сохранить персонажа');
      rigs.add(rigs.parse((await res.json()).svg));
      exporting = false;
      $('exportRig').textContent = 'Скачать пакет';
      actors[id] = model.name;
      bundleDirty = true;
      status();
      if (!dialog.open) return;
      note.textContent =
        model.name + ' добавлен в проект. Выберите его и сохраните настройки для переноса в обои.';
      gallery();
      dialog.lastElementChild.lastElementChild.scrollIntoView({ block: 'nearest' });
    } catch (err) {
      note.textContent = err.message;
    }
  };
  $('svgMode').onchange = () => {
    if (!$('svgMode').checked) $('skeleton').checked = false;
    gallery();
  };
  $('skeleton').onchange = () => {
    if ($('skeleton').checked) $('svgMode').checked = true;
    gallery();
  };
  function gallery() {
    dialog.lastElementChild.replaceChildren();
    const ordered = Object.entries(actors).sort(([a], [b]) => Number(!!human(b)) - Number(!!human(a)));
    for (const [actor, title] of ordered) {
      const model = rigs.models.get(actor);
      const rig = !!model && ($('svgMode').checked || !nativeIds.has(actor));
      const b = document.createElement('button');
      b.dataset.actor = actor;
      b.innerHTML = '<canvas width="240" height="148" aria-hidden="true"></canvas>' + esc(title);
      dialog.lastElementChild.append(b);
      const c = b.firstElementChild.getContext('2d');
      const sample = { ...win.previewState, night: 0, kind: 'clear', pack: 0, ground: 0 };
      const scale =
        !rig && human(actor)
          ? win.People.kids.includes(actor)
            ? 2.02
            : 1.61
          : rig
            ? Math.min(205 / model.width, 119 / model.height) / (model.profile.scale || 1)
            : ({
                stag: 1.01,
                resident: 1.65,
                bear: 1.64,
                boar: 1.91,
                fox: 1.85,
                wolf: 1.15,
                deer: 1.31,
                lynx: 1.85,
                hare: 1.88,
              }[actor] ?? 2.3);
      c.translate(116, 135);
      c.scale(scale, scale);
      const track = {
        actor,
        rig,
        showBones: rig && $('skeleton').checked,
        points: [{ ...newPoint(0, 0), action: human(actor) ? 'wave' : 'look', wait: 4, facing: 1 }],
      };
      win.RouteActors.create(track, sample, { track() {} }).draw(c, sample, 1.2, 0.04);
      b.onclick = async () => {
        if (exporting) {
          if (!model) {
            note.textContent = 'Модель не найдена';
            return;
          }
          try {
            const payload = window.BayDownloads?.[actor];
            let blob;
            if (typeof payload === 'string') {
              const bytes = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0));
              blob = new Blob([bytes], { type: 'application/zip' });
            } else {
              const response = await post('export', { svg: model.svg });
              if (!response.ok)
                throw Error(
                  'Не удалось собрать пакет. Код ' + response.status + '. Запустите Студию заново.',
                );
              blob = await response.blob();
            }
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = actor + '.baychar';
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 5000);
            note.textContent = 'Скачан ' + link.download;
          } catch (err) {
            note.textContent = err.message;
          }
          return;
        }
        dialog.close();
        addTrack(actor, rig);
      };
    }
  }
  gallery();
  dialog.showModal();
}
function addTrack(actor, rig = false) {
  const model = rig ? win.BayRigs.models.get(actor) : null;
  const habit = model?.profile.habits?.[0];
  const all = copy(tracks());
  if (all.length >= 8) return;
  const shift = all.length * 9;
  all.push({
    actor,
    label: '',
    rig,
    speed:
      model?.speed || { resident: 54, stag: 67, bear: 51, boar: 86, hedgehog: 38, fox: 107 }[actor] || 135,
    loop: actor === 'stag',
    delaySec: 1,
    target: 0,
    points:
      actor === 'stag'
        ? copy(win.Director.defaults('wild_stag_drink')[0].points)
        : [
            newPoint(130, 966 + shift),
            {
              ...newPoint(860, 955 + shift),
              action: available({ actor }).some(([key]) => key === habit)
                ? habit
                : human(actor)
                  ? 'wave'
                  : actor === 'hare'
                    ? 'jump'
                    : 'look',
              wait: 1.8,
            },
            newPoint(1780, 969 + shift),
          ],
  });
  lane = all.length - 1;
  index = 0;
  commitTracks(all);
  pickTrack(lane);
}
function trackBar() {
  const all = tracks();
  const top = $('castBar');
  top.hidden = tab !== 'scene' || (!all.length && !fixedScene(selected));
  if (top.hidden) return;
  top.innerHTML =
    all
      .map(
        (spec, i) =>
          '<button class="lane ' +
          (i === lane ? 'active' : '') +
          '" style="--tag:' +
          colors[i] +
          '" data-lane="' +
          i +
          '"><i></i>' +
          esc(laneName(spec, i)) +
          '</button>',
      )
      .join('') +
    btn('addLane', '＋ Персонаж') +
    (all.length ? btn('links', 'Связи и предметы') : '') +
    (human(route()?.actor) ? btn('dress', 'Гардероб', section === 'clothes' ? 'selected' : '') : '');
  if ($('links'))
    click('links', () => {
      section = 'route';
      render();
      $('objectOp').scrollIntoView({ block: 'start' });
    });
  if ($('dress'))
    click('dress', () => {
      section = 'clothes';
      fitting = win.Wardrobe.resolve(win.previewState, { ...route(), variant: lane }).style;
      render();
      pane.parentNode.scrollTop = 0;
    });
  top.querySelectorAll('[data-lane]').forEach((b) => (b.onclick = () => pickTrack(+b.dataset.lane)));
  $('addLane').disabled = all.length >= 8;
  click('addLane', chooseActor);
  top.querySelector('.active')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}
function trackForm(spec) {
  const all = tracks(),
    original = win.Director.defaults(rule().source || selected);
  const native = win.Director.nativeCount(selected, rule());
  const eligible =
    templates[rule().source || selected] && original.every((t, i) => t.actor === all[i]?.actor);
  const canLink = lane >= Math.max(1, native);
  const target = spec.target || 0;
  const leader = all[target] || all[0];
  const link = canLink ? spec.link || 'parallel' : 'parallel';
  let html =
    '<section class="trackBox"><b style="color:' + colors[lane] + '">' + esc(laneName(spec, lane)) + '</b>';
  if (eligible) html += check('nativeMode', 'Родная анимация сцены', !!native);
  if (lane < native)
    html +=
      '<p class="hint">Работает оригинальная постановка. Синхронизацией её основных участников управляет сама сцена.</p>';
  html += field(
    'Подпись дорожки',
    '<input id="trackLabel" maxlength="30" value="' +
      esc(spec.label) +
      '" placeholder="' +
      actors[spec.actor] +
      '">',
  );
  if (lane === 0 || canLink)
    html += field('Задержка старта, с', num('lag', spec.delaySec ?? 0, 0, 600, 0.05));
  if (canLink) {
    html += field(
      'Связь с другой дорожкой',
      select(
        'link',
        Object.entries({
          parallel: 'Одновременный старт',
          signal: 'Старт при достижении точки',
          meet: 'Встретиться в точке',
          follow: 'Идти по следу',
          after: 'Дождаться завершения',
        }),
        link,
      ),
    );
    if (link !== 'parallel')
      html += field(
        'С кем',
        select(
          'target',
          all.slice(0, lane).map((t, i) => [i, laneName(t, i)]),
          target,
        ),
      );
    if (['signal', 'meet'].includes(link))
      html += field(
        'Точка партнёра',
        select(
          'cue',
          leader.points.map((p, i) => [
            i,
            i +
              1 +
              ' · ' +
              (actions[p.action] ||
                win.BayRigs.models.get(leader.actor)?.clips.get(p.action)?.title ||
                p.action),
          ]),
          spec.cue ?? 0,
        ),
      );
    if (['meet', 'follow'].includes(link))
      html += field(
        link === 'follow' ? 'Сдвиг тропы по Y' : 'Сдвиг встречи по X',
        num('gap', spec.gap ?? (link === 'follow' ? 18 : 30), -240, 240),
      );
    if (link === 'follow')
      html +=
        '<p class="hint">В этом режиме действует путь партнёра. Собственные точки сохранены для самостоятельного движения.</p>';
    if (link === 'meet')
      html +=
        '<p class="hint">Последняя точка перемещается к партнёру. Если путь длиннее, увеличьте скорость или время ожидания партнёра.</p>';
  }
  if (all.length < 8) html += btn('cloneLane', 'Копировать дорожку', 'wide');
  if ((all.length > 1 || fixedScene(selected)) && lane >= native && (!byId.get(selected)?.trip || lane >= 2))
    html += btn('removeLane', 'Убрать дорожку', 'wide warn');
  html += '</section>';
  pane.insertAdjacentHTML('beforeend', html);
  if (eligible)
    val('nativeMode', (v) => {
      if (!v) return changeRule({ free: true });
      const tracks = copy(all);
      for (const track of tracks.slice(0, original.length)) track.rig = false;
      commitTracks(tracks, { free: false });
    });
  val('trackLabel', (v) => modify((t) => (t.label = v.trim())));
  for (const [id, k] of [
    ['lag', 'delaySec'],
    ['link', 'link'],
    ['target', 'target'],
    ['cue', 'cue'],
    ['gap', 'gap'],
  ])
    if ($(id))
      val(id, (v) =>
        modify((t) => {
          t[k] = id === 'link' ? v : +v;
          if (id === 'target') t.cue = 0;
        }),
      );
  if ($('cloneLane'))
    click('cloneLane', () => {
      const a = copy(all),
        t = copy(spec);
      t.label = (spec.label || actors[spec.actor]) + ' · копия';
      t.delaySec = Math.min(600, (t.delaySec || 0) + 1.5);
      for (const p of t.points) delete p.event;
      lane = a.length;
      index = 0;
      commitTracks([...a, t]);
      pickTrack(lane);
    });
  if ($('removeLane'))
    click('removeLane', () => {
      const a = copy(all);
      a.splice(lane, 1);
      for (const t of a) {
        if ((t.target || 0) === lane) {
          t.link = 'parallel';

          t.target = 0;
          t.cue = 0;
        } else if (t.target > lane) t.target--;
        for (const p of t.points)
          if (p.event?.op === 'give') {
            if (p.event.to === lane) delete p.event;
            else if (p.event.to > lane) p.event.to--;
          }
      }
      lane = 0;
      index = 0;
      commitTracks(a);
    });
}
function eventForm(p) {
  const op = p.event?.op || '',
    item = p.event?.item || 'basket';

  const other = tracks()
    .map((t, i) => [i, laneName(t, i)])
    .filter(([i]) => i !== lane);
  const ops = {
    '': 'Без изменений',
    carry: 'Взять с собой',
    place: 'Поставить здесь',
    remove: 'Убрать со сцены',
    toggle: 'Зажечь / погасить',
    ...(other.length ? { give: 'Передать персонажу' } : {}),
  };
  let body = field('Предмет в этой точке', select('objectOp', Object.entries(ops), op));
  if (op)
    body += field(
      'Что',
      select(
        'objectItem',
        Object.entries(win.Props.items).filter(
          ([k]) => op !== 'toggle' || ['fire', 'lantern', 'grill'].includes(k),
        ),
        item,
      ),
    );
  if (op === 'give')
    body +=
      field('Кому', select('objectTo', other, p.event.to)) +
      '<p class="hint">Укажите тот же предмет, который несёт герой. Получатель должен быть рядом, в пределах 105 единиц.</p>';
  pane.insertAdjacentHTML('beforeend', body);
  val('objectOp', (v) =>
    modify((t) => {
      const pt = t.points[index];

      if (!v) delete pt.event;
      else pt.event = { op: v, item: v === 'toggle' ? 'lantern' : item, to: other[0]?.[0] ?? 0 };
    }),
  );
  if (op) val('objectItem', (v) => modify((t) => (t.points[index].event.item = v)));
  if (op === 'give') val('objectTo', (v) => modify((t) => (t.points[index].event.to = +v)));
}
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
function applyPreview(scene) {
  const current = { ...settings(), ...view, tripLeg };
  if (scene === 'auroraarc') current.previewAurora = true;
  current.cabinColor ??= ['#874538', '#346d6c', '#996937', '#586091', '#7c435f'][
    Math.max(0, $('screen').selectedIndex - 1) % 5
  ];
  if (current.view === 'auto' || !current.view)
    current.view = $('screen').selectedIndex > 1 && $('screen').selectedIndex % 2 === 0 ? 'mirror' : 'normal';
  if (tab === 'tree') current.festival = 'winter';
  if (tab === 'yard') {
    current.happenings = true;
    if (scene === null) scene = yardScene;
  }
  if (scene) current.happenings = true;
  api.set(current, scene, +$('speed').value);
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
  drawMap();
}
function pause(v) {
  paused = v;
  win.wallpaperPropertyListener.setPaused(v);
  $('pause').textContent = v ? '▶' : 'Ⅱ';
  $('pause').title = v ? 'Продолжить' : 'Приостановить';
}
$('seek').oninput = () => {
  if (paused) pause(false);
  win.World.seek(+$('seek').value);
};
setInterval(() => {
  if (!api || !playing) return;
  const progress = win.World.progress();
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
    drawMap();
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
      if (tab === 'weather') environment();
      if (section === 'clothes' && tab === 'scene') render();
    });
  }
}
function choose(id) {
  tripLeg = '';
  zoomAt(1, 0.5, 0.5);
  selected = id;
  lane = 0;
  index = 0;
  visible = true;
  section = 'route';
  stopPlay();
  pause(false);
  const [season, hour, forecast = 'clear'] = presets[id] || [12, 14];
  view = {
    season,
    hour,
    forecast,
    festival:
      catalog.find((d) => d.id === id)?.festival || (id === 'kite' ? 'kites' : settings().festival || 'auto'),
  };
  updateView();
  applyPreview(null);
  render();
}
let libraryKey = '';
function library() {
  const settingsByScene = rules();
  const key = JSON.stringify([
    profile,
    $('search').value,
    $('category').value,
    $('tripTheme').value,
    Object.entries(settingsByScene).map(([id, r]) => [id, r.title, r.enabled]),
  ]);
  if (key === libraryKey) {
    const list = $('list');
    list.querySelector('.active')?.classList.remove('active');
    list.querySelector('[data-id="' + CSS.escape(selected) + '"]')?.classList.add('active');
    return;
  }
  libraryKey = key;
  const q = $('search').value.toLowerCase();
  const groups = {
    'Мои сценарии': Object.keys(rules()).filter((k) => k.startsWith('user_')),
    Межэкранные: [],
    Соседи: [],
    'Праздники и сезоны': [],
    'Жизнь посёлка': [],
    Панорама: [],
    'Дикая природа': [],
    Истории: [],
    Гости: [],
    'Лесные встречи': [],
    'Дальний план': [],
    Продолжения: [],
    'Домашний кот': [],
    Житель: [],
    Животные: [],
    'Озеро и горы': [],
  };
  for (const d of catalog)
    groups[
      d.id.startsWith('forestlife_') || d.id.startsWith('woodlandfun_')
        ? 'Лесные встречи'
        : d.id.startsWith('animalgame_')
          ? 'Животные'
          : d.id.startsWith('taleslife_')
            ? 'Истории'
            : d.id.startsWith('holidaylife_')
              ? 'Праздники и сезоны'
              : d.id.startsWith('family_') || d.id === 'snowplow'
                ? 'Житель'
                : d.id.startsWith('cat_')
                  ? 'Домашний кот'
                  : d.id.startsWith('petlife_')
                    ? 'Животные'
                    : d.id.startsWith('homelife_')
                      ? 'Житель'
                      : d.trip
                        ? 'Межэкранные'
                        : d.id.startsWith('neighbour_')
                          ? 'Соседи'
                          : d.id.startsWith('town_')
                            ? 'Жизнь посёлка'
                            : d.id.startsWith('wild_')
                              ? 'Дикая природа'
                              : d.id.startsWith('pano_')
                                ? 'Панорама'
                                : d.festival || d.id.startsWith('weather_')
                                  ? 'Праздники и сезоны'
                                  : d.group === 'horizon'
                                    ? 'Дальний план'
                                    : d.id.startsWith('visit_')
                                      ? 'Гости'
                                      : d.id.startsWith('chapter_')
                                        ? 'Продолжения'
                                        : d.story && d.group === 'meadow'
                                          ? 'Лесные встречи'
                                          : d.story
                                            ? 'Истории'
                                            : d.group === 'resident'
                                              ? 'Житель'
                                              : d.group === 'meadow'
                                                ? 'Животные'
                                                : 'Озеро и горы'
    ].push(d.id);
  const category = $('category').value;
  const filter = $('tripTheme');
  filter.hidden = category !== 'Межэкранные';
  if (!filter.options.length) {
    filter.innerHTML = options(
      [
        ['', 'Все темы'],
        ...Array.from(new Set(catalog.filter((d) => d.trip).map((d) => d.theme)), (t) => [t, t]),
      ],
      '',
    );
    filter.onchange = library;
  }
  $('category').innerHTML = options(
    [['', 'Все разделы'], ...Object.entries(groups).map(([k, v]) => [k, k + ' · ' + v.length])],
    category,
  );
  $('list').innerHTML =
    Object.entries(groups)
      .map(([title, ids]) => {
        if (category && category !== title) return '';
        const found = ids.filter(
          (id) =>
            (filter.hidden || !filter.value || byId.get(id)?.theme === filter.value) &&
            name(id).toLowerCase().includes(q),
        );
        return found.length
          ? '<div class="group">' +
              title +
              '</div>' +
              found
                .map(
                  (id) =>
                    '<button data-id="' +
                    esc(id) +
                    '" class="item ' +
                    (selected === id ? 'active ' : '') +
                    (rules()[id]?.enabled === false ? 'off' : '') +
                    '"><i></i><span>' +
                    esc(name(id)) +
                    '</span></button>',
                )
                .join('')
          : '';
      })
      .join('') || '<p class="hint">Нет совпадений</p>';
  $('list').onclick = (e) => {
    const id = e.target.closest('[data-id]')?.dataset.id;
    if (id) choose(id);
  };
}
function create(r) {
  const id = 'user_' + crypto.randomUUID().replaceAll('-', '');
  patch({ rules: { ...rules(), [id]: r } });
  $('search').value = '';
  $('category').value = '';
  choose(id);
  $('title').select();
}
const newPoint = (x, y) => ({ x, y, action: 'walk', wait: 0 });
click('new', () =>
  create({
    title: 'Новая прогулка',
    delay: 5,
    cooldown: 90,
    route: {
      actor: 'resident',
      speed: 42,
      loop: true,
      points: [{ ...newPoint(1417, 804), action: 'wave', wait: 2 }],
    },
  }),
);
function modify(fn) {
  const spec = copy(route());
  fn(spec);
  setTrack(spec);
}
function drawMap() {
  map.hidden = !visible || tab !== 'scene' || playing || !route();
  map.style.display = map.hidden ? 'none' : 'block';
  $('overlay').classList.toggle('selected', visible);
  $('overlay').disabled = !route();
  if (map.hidden) return;
  const points = route().points,
    mirror = api.mirror;
  const xy = (p) => (mirror ? 1920 - p.x : p.x) + ',' + p.y;
  const size = Math.min(40, ((1920 / Math.max(360, map.clientWidth)) * 10) / zoom);
  const path = points.map(xy).join(' ');
  map.innerHTML =
    tracks()
      .map((spec, i) =>
        i === lane
          ? ''
          : '<polyline class="ghost" pointer-events="none" stroke-width="6" stroke-dasharray="9 7" opacity=".8" fill="none" stroke="' +
            colors[i] +
            '" points="' +
            spec.points.map(xy).join(' ') +
            '"/>' +
            spec.points
              .map(
                (p) =>
                  '<circle pointer-events="none" transform="translate(' +
                  xy(p) +
                  ')" r="' +
                  size * 0.61 +
                  '" fill="' +
                  colors[i] +
                  '" stroke="#172532" stroke-width="3"/>',
              )
              .join(''),
      )
      .join('') +
    '<polyline points="' +
    path +
    '" stroke="#0a2435" stroke-opacity=".75" stroke-width="10" fill="none"/><polyline points="' +
    path +
    '" stroke="' +
    colors[lane] +
    '" stroke-width="5" stroke-dasharray="13 8" fill="none"/>' +
    points
      .map(
        (p, i) =>
          '<g transform="translate(' +
          xy(p) +
          ')"><circle data-pt="' +
          i +
          '" r="' +
          size +
          '" fill="' +
          (i === index ? '#ffc380' : colors[lane]) +
          '" stroke="#0d2737" stroke-width="4"/><text text-anchor="middle" dy=".35em" font-size="' +
          size * 1.08 +
          '">' +
          (i + 1) +
          '</text></g>',
      )
      .join('');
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
  drawMap();
}
click('zoom', () => {
  const p = route()?.points[index] || { x: 960, y: 540 };

  zoomAt(zoom === 1 ? 2.5 : 1, (api.mirror ? 1920 - p.x : p.x) / 1920, p.y / 1080);
});
function bindSceneNavigation(surface, embedded = false) {
  surface.addEventListener(
    'wheel',
    (e) => {
      if (!api || tab !== 'scene' || !e.deltaY) return;
      e.preventDefault();
      if (pan || drag) return;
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
    if (!api || tab !== 'scene' || pan || drag || (e.button !== 0 && e.button !== 1)) return;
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
      point: add ? pos(e) : null,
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
    if (e.type !== 'pointerup' || moved || !point || map.hidden || !route()) return;
    if (route().points.length >= 80) return info('Не более 80 точек', true);
    modify((s) => {
      index = s.points.push(newPoint(point.x, point.y)) - 1;
    });
  }
  surface.addEventListener('pointermove', move);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    surface.addEventListener(type, finish);
}
bindSceneNavigation(sceneStage);
function available(spec) {
  const clips = spec.rig || !nativeIds.has(spec.actor) ? win.BayRigs.models.get(spec.actor)?.clips : null;
  return Object.entries(actions)
    .filter(([k]) =>
      k === 'habit'
        ? !!(spec.rig || !nativeIds.has(spec.actor)) &&
          !!win.BayRigs.models.get(spec.actor)?.profile.habits?.length
        : ['sit', 'groom', 'sleep', 'pounce'].includes(k)
          ? spec.actor === 'cat' ||
            (k === 'pounce' && !!win.BayRigs.models.get(spec.actor)?.profile.breeds) ||
            !!win.BayRigs.models.get(spec.actor)?.profile.poses?.[k]
          : k === 'wave' && win.BayRigs.models.get(spec.actor)?.profile.kind === 'person'
            ? true
            : k === 'drink'
              ? spec.actor === 'stag' || win.BayRigs.models.get(spec.actor)?.profile.species === 'stag'
              : human(spec.actor) || ['walk', 'look', 'sniff', 'jump'].includes(k),
    )
    .map(([k, v]) => [k, k === 'look' && !human(spec.actor) ? 'Осмотреться' : v])
    .concat(Array.from(clips || [], ([key, clip]) => [key, clip.title + ' · SVG']));
}
function clause(point, prefix) {
  const c = point.condition;
  return (
    field(
      'Выполнить на этой точке, если',
      select(
        prefix + 'key',

        [['', 'Всегда'], ...Object.entries(fields).map(([k, [v]]) => [k, v])],
        c?.key || '',
      ),
    ) +
    (!c
      ? ''
      : '<div class="row">' +
        select(
          prefix + 'op',
          Object.entries({
            eq: '=',
            ne: '≠',
            ...(!['kind', 'holiday', 'frozen'].includes(c.key)
              ? { gt: '>', lt: '<', gte: '≥', lte: '≤' }
              : {}),
          }),
          c.op,
        ) +
        (fields[c.key][1]
          ? select(prefix + 'value', fields[c.key][1], c.value)
          : num(prefix + 'value', c.value, -100, 300, 0.01)) +
        '</div>')
  );
}
function wireClause(pt, prefix, after = () => {}) {
  val(prefix + 'key', (k) => {
    modify((s) => {
      if (!k) delete s.points[index].condition;
      else s.points[index].condition = { key: k, op: 'eq', value: fields[k][1]?.[0][0] ?? 0 };
    });
    after();
  });
  if (pt.condition) {
    val(prefix + 'op', (v) => {
      modify((s) => (s.points[index].condition.op = v));
      after();
    });
    val(prefix + 'value', (v) => {
      modify(
        (s) =>
          (s.points[index].condition.value =
            fields[pt.condition.key][1]?.find(([k]) => String(k) === v)?.[0] ?? v),
      );
      after();
    });
  }
}
const menu = $('pointMenu');
function popup(x, y) {
  const r = route(),
    p = r.points[index];
  menu.hidden = false;
  menu.innerHTML =
    '<strong>Точка ' +
    (index + 1) +
    '</strong>' +
    field('Действие', select('localAction', available(r), p.action)) +
    field('Секунд', num('localWait', p.wait, 0, 120, 0.1)) +
    clause(p, 'local') +
    btn('done', 'Готово', 'wide primary');

  menu.style.left = Math.max(0, Math.min(x, innerWidth - menu.offsetWidth - 12)) + 'px';
  menu.style.top = Math.max(0, Math.min(y, innerHeight - menu.offsetHeight - 14)) + 'px';
  const refresh = () => popup(x, y);
  val('localAction', (v) => {
    modify((s) => {
      const t = s.points[index];
      t.action = v;
      t.wait =
        win.BayRigs.models.get(s.actor)?.clips.get(v)?.seconds ??
        tasks[v]?.[2] ??
        (v === 'walk' ? 0 : Math.max(2, t.wait));
    });
    refresh();
  });
  val('localWait', (v) => {
    modify((s) => (s.points[index].wait = v));
    refresh();
  });
  wireClause(p, 'local', refresh);
  click('done', () => (menu.hidden = true));
}
map.oncontextmenu = (e) => {
  e.preventDefault();
  const pt = e.target.dataset.pt;
  if (pt !== undefined) {
    index = +pt;

    section = 'route';
    render();

    popup(e.clientX, e.clientY);
  }
};
document.addEventListener('pointerdown', (e) => {
  if (!menu.contains(e.target)) menu.hidden = true;
});

let drag;
function pos(e) {
  const b = map.getBoundingClientRect(),
    x = (e.clientX - b.left) / b.width;
  return {
    x: Math.max(0, Math.min(1920, Math.round(1920 * (api.mirror ? 1 - x : x)))),

    y: Math.max(0, Math.min(1080, Math.round(((e.clientY - b.top) * 1080) / b.height))),
  };
}
map.onpointerdown = (e) => {
  if (pan || drag || e.button !== 0 || e.target.dataset.pt === undefined || !route()) return;
  index = +e.target.dataset.pt;
  drag = { id: e.pointerId, spec: copy(route()), start: pos(e) };
  map.setPointerCapture(e.pointerId);
  drawMap();
};
map.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;

  const p = pos(e);
  if (Math.hypot(p.x - drag.start.x, p.y - drag.start.y) < 3 && !drag.changed) return;
  drag.changed = true;
  Object.assign(drag.spec.points[index], p);
  const pt = map.querySelector('[data-pt="' + index + '"]');
  pt.parentNode.setAttribute('transform', 'translate(' + (api.mirror ? 1920 - p.x : p.x) + ',' + p.y + ')');
  for (const line of map.querySelectorAll('polyline:not(.ghost)'))
    line.setAttribute(
      'points',
      drag.spec.points.map((p) => (api.mirror ? 1920 - p.x : p.x) + ',' + p.y).join(' '),
    );
};
map.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  const d = drag;
  drag = null;
  if (d.changed) setTrack(d.spec);
  else render();
};
map.onpointercancel = map.onlostpointercapture = (e) => {
  if (drag?.id !== e.pointerId) return;
  drag = null;
  render();
};

const isScenery = (id) => byId.get(id)?.group === 'horizon' || id === 'snowplow' || id.startsWith('lake_');
const fixedScene = (id) => isScenery(id) || Object.hasOwn(special, id);
const special = {
  train: ['Число вагонов', 4, 1, 9],
  kite: ['Высота полёта', 410, 150, 680],
  balloon: ['Высота подъёма', 184, 40, 220],
  ducks: ['Число утят', 4, 1, 7],
  fish: ['Положение по горизонтали', 565, 500, 650],
};
let section = 'route';
function scene() {
  const r = rule(),
    spec = route(),
    pt = spec?.points[index],
    d = catalog.find((i) => i.id === selected);
  $('inspector').textContent = 'Свойства сценария';
  pane.innerHTML =
    '<div class="row">' +
    btn('routeTab', 'Действия', section === 'route' ? 'selected' : '') +
    btn('conditionsTab', 'Условия', section === 'rules' ? 'selected' : '') +
    '</div>' +
    field('Название', '<input id="title" maxlength="64" value="' + esc(name(selected)) + '">') +
    check('enabled', 'Сценарий включён', r.enabled !== false);
  if (section === 'clothes' && human(spec?.actor)) wardrobe(spec);
  else if (section !== 'rules') {
    if (d?.trip) {
      const steps = win.Trips.travel(selected, r);
      const choices = Array.from(win.Trips.actions, (k) => [k, actions[k]]);
      pane.insertAdjacentHTML(
        'beforeend',
        '<section class="trackBox"><b>' +
          esc(d.theme) +
          '</b>' +
          field('До выхода из дома', select('before', choices, steps.before)) +
          field('После возвращения', select('homeAction', choices, steps.homeAction)) +
          field(
            'Показать этап',
            select(
              'tripLeg',
              [
                ['before', 'Сборы и выход'],
                ['', 'Встреча'],
                ['homeAction', 'Возвращение'],
              ],
              tripLeg,
            ),
          ) +
          btn('useTrip', 'Выбрать для визитов', 'wide') +
          '</section>',
      );
      for (const k of ['before', 'homeAction']) bind(k);
      val('tripLeg', (v) => {
        tripLeg = v;
        stopPlay();
        preview();
      });
      click('useTrip', () => {
        patch({ visitChoice: selected, neighbours: true });
        info('Поездка выбрана. Нажмите «Применить».');
      });
    }
    pane.insertAdjacentHTML(
      'beforeend',
      field(
        'Темп анимации',
        select(
          'rate',
          [0.5, 0.75, 1, 1.25, 1.5, 2].map((k) => [k, k + '×']),
          r.rate || 1,
        ),
      ),
    );
    if (spec) {
      pane.insertAdjacentHTML(
        'beforeend',
        '<div class="row">' +
          field(
            'Персонаж',
            select(
              'actor',
              treats(selected) && (lane === 1 || lane === 2)
                ? [
                    ...win.People.kids.map((k) => [k, actors[k]]),
                    ...(spec.actor === 'resident' ? [['resident', 'По сценарию']] : []),
                  ]
                : d?.trip && lane < 2
                  ? [['resident', 'Житель']]
                  : Object.entries(actors),
              spec.actor,
            ),
          ) +
          field('Скорость, ед/с', num('velocity', spec.speed, 10, 450)) +
          '</div>' +
          (win.BayRigs.models.has(spec.actor) &&
          nativeIds.has(spec.actor) &&
          !(d?.trip && lane < 2) &&
          !(treats(selected) && lane < 3)
            ? check(
                'rig',
                human(spec.actor) ? 'SVG-модель · специальные действия остаются родными' : 'SVG-модель',
                !!spec.rig,
              )
            : '') +
          (!human(spec.actor)
            ? field(
                'Характер',
                select(
                  'temper',
                  [
                    ['auto', 'По сезону и виду'],
                    ['wary', 'Осторожный'],
                    ['curious', 'Любопытный'],
                    ['calm', 'Спокойный'],
                    ['bold', 'Смелый'],
                  ],
                  spec.temper ?? 'auto',
                ),
              )
            : '') +
          (['deer', 'stag'].includes(spec.actor)
            ? field(
                'Рога',
                select(
                  'antlers',
                  [
                    ['auto', 'По сезону'],
                    ['full', 'Ветвистые'],
                    ['velvet', 'Молодые, в бархате'],
                    ['off', 'Без рогов'],
                  ],
                  spec.antlers ?? 'auto',
                ),
              )
            : '') +
          check('loop', 'Вернуться тем же путём', spec.loop) +
          '<hr><strong>Точка ' +
          (index + 1) +
          '</strong>' +
          '<div class="row">' +
          field('X', num('px', pt.x, 0, 1920)) +
          field('Y', num('py', pt.y, 0, 1080)) +
          '</div>' +
          field('Действие на месте', select('action', available(spec), pt.action)) +
          field('Длительность, сек', num('wait', pt.wait, 0, 120, 0.1)) +
          (tasks[pt.action] ? btn('anchor', 'Поставить в место действия', 'wide') : '') +
          (pt.action === 'drink'
            ? '<p class="hint">У берега слева от причала поставьте точку X 537, Y 959. На льду олень не пьёт.</p>'
            : '') +
          (['swim', 'skate'].includes(pt.action)
            ? '<p class="hint">Точка у левого края причала · X 741, Y 924. Для купания нужна открытая вода, для коньков нужен лёд.</p>'
            : '') +
          (pt.action === 'play'
            ? '<p class="hint">Выберите «Мяч вдвоём» во второй дорожке на то же время. Жители начнут перебрасывать мяч.</p>'
            : '') +
          (human(spec.actor)
            ? field(
                'Куда смотреть',
                select(
                  'facing',
                  [
                    [0, 'По ходу движения'],
                    [-1, 'Влево'],
                    [1, 'Вправо'],
                  ],
                  pt.facing || 0,
                ),
              )
            : '') +
          clause(pt, 'node') +
          '<div class="row">' +
          btn('prev', '←') +
          btn('next', '→') +
          btn('remove', 'Удалить точку', 'warn') +
          '</div>' +
          '<p class="hint">' +
          (r.route
            ? 'Используется ваш маршрут. Координаты заданы на холсте 1920 × 1080.'
            : 'У каждой дорожки свой маршрут. Выберите точку для действия или передачи предмета.') +
          '</p>',
      );
      if ($('anchor'))
        click('anchor', () =>
          modify((t) => {
            const [x, y, , facing] = tasks[pt.action];
            Object.assign(t.points[index], { x, y, facing });
          }),
        );

      if ($('facing')) val('facing', (v) => modify((t) => (t.points[index].facing = +v)));
      wireClause(pt, 'node');
      eventForm(pt);
      trackForm(spec);
      if (lane < win.Director.nativeCount(selected, r)) {
        $('actor').disabled = true;
        $('actor').title = 'Чтобы сменить персонажа, отключите родную анимацию в разделе связей';
      }
      val('actor', (v) =>
        modify((s) => {
          s.actor = v;
          s.rig = !nativeIds.has(v);
          const allowed = new Set(available(s).map(([k]) => k));
          for (const p of s.points) if (!allowed.has(p.action)) p.action = 'walk';
        }),
      );
      if ($('rig'))
        $('rig').onchange = (e) =>
          modify((s) => {
            s.rig = e.target.checked;
          });
      val('velocity', (v) => modify((s) => (s.speed = v)));
      for (const id of ['temper', 'antlers'])
        if ($(id))
          val(id, (v) =>
            modify((s) => {
              s[id] = v;
            }),
          );
      val('loop', (v) => modify((s) => (s.loop = v)));
      for (const [id, k] of [
        ['px', 'x'],
        ['py', 'y'],
        ['wait', 'wait'],
        ['action', 'action'],
      ])
        val(id, (v) =>
          modify((s) => {
            const p = s.points[index];
            p[k] = v;

            if (k === 'action')
              p.wait =
                win.BayRigs.models.get(spec.actor)?.clips.get(v)?.seconds ??
                tasks[v]?.[2] ??
                (v === 'walk' ? 0 : Math.max(2, p.wait));
          }),
        );
      $('remove').disabled = spec.points.length < 2;
      click('remove', () =>
        modify((s) => {
          s.points.splice(index, 1);
          index = Math.max(0, index - 1);
        }),
      );
      for (const [id, k] of [
        ['prev', -1],
        ['next', 1],
      ]) {
        $(id).disabled = !spec.points[index + k];
        click(id, () =>
          modify((s) => {
            const j = index + k;

            [s.points[j], s.points[index]] = [s.points[index], s.points[j]];
            index = j;
          }),
        );
      }
    }
    if (isScenery(selected))
      pane.insertAdjacentHTML(
        'beforeend',
        '<p class="hint">' + esc(d.condition) + ' Можно добавить персонажей и настроить условия показа.</p>',
      );
    if (special[selected]) {
      const [label, v, min, max] = special[selected];
      pane.insertAdjacentHTML(
        'beforeend',
        field(label, num('amount', r.amount ?? v, min, max)) +
          '<p class="hint">Движение привязано к геометрии пейзажа. Изменения видны при следующем запуске.</p>',
      );
      bind('amount');

      if (selected === 'train') trains(r);
    }
  } else {
    const when = r.when || [];
    pane.insertAdjacentHTML(
      'beforeend',
      '<p class="hint">' +
        esc(d?.condition || 'Свободный маршрут') +
        '</p>' +
        (!custom() ? check('replace', 'Заменить исходные условия', r.replace) : '') +
        '<div class="row">' +
        field('Задержка, сек', num('delay', r.delay ?? '', 0, 3600)) +
        field('Перерыв, сек', num('cooldown', r.cooldown ?? '', 0, 86400)) +
        '</div><p class="hint">Пустое поле сохраняет интервал модуля.</p>' +
        field(
          'После какого сценария',
          select(
            'afterScene',
            [
              ['', 'Самостоятельно'],
              ...Array.from(
                new Set([
                  ...catalog.map((d) => d.id),
                  ...Object.keys(rules()).filter((id) => id.startsWith('user_')),
                ]),
              )
                .filter((id) => id !== selected)
                .map((id) => [id, name(id)]),
            ],
            r.afterScene ?? d?.after ?? '',
          ),
        ) +
        field('Вероятность, %', num('chance', r.chance ?? d?.chance ?? 100, 0, 100)) +
        field(
          'Запустить, если',
          select(
            'mode',
            [
              ['all', 'Выполнены все условия'],
              ['any', 'Выполнено хотя бы одно'],
            ],

            r.mode,
          ),
        ) +
        when

          .map(({ key, op, value }, i) => {
            const f = fields[key] || fields.wind;
            return (
              '<div class="rule"><div class="row">' +
              select(
                'k' + i,
                Object.entries(fields).map(([k, [title]]) => [k, title]),
                key,
              ) +
              btn('del' + i, '×', 'remove') +
              '</div><div class="row">' +
              select(
                'op' + i,
                Object.entries({
                  eq: '=',
                  ne: '≠',
                  ...(!['kind', 'holiday', 'frozen'].includes(key)
                    ? { gt: '>', lt: '<', gte: '≥', lte: '≤' }
                    : {}),
                }),
                op,
              ) +
              (f[1] ? select('v' + i, f[1], value) : num('v' + i, value, -100, 300, 0.01)) +
              '</div></div>'
            );
          })
          .join('') +
        btn('condition', '＋ Добавить условие', 'wide') +
        '<p class="hint" id="reason"></p>',
    );
    if (!custom()) bind('replace');
    bind('mode');
    val('afterScene', (v) => {
      const seen = new Set([selected]);
      for (let id = v; id; id = rules()[id]?.afterScene ?? catalog.find((d) => d.id === id)?.after) {
        if (seen.has(id)) {
          info('Сценарии будут ждать друг друга. Выберите другую сцену.', true);
          $('afterScene').value = r.afterScene ?? d?.after ?? '';
          return;
        }
        seen.add(id);
      }
      changeRule({ afterScene: v });
    });
    bind('chance');
    for (const k of ['delay', 'cooldown']) {
      $(k).placeholder = 'Авто';
      $(k).onchange = () => {
        if ($(k).reportValidity()) changeRule({ [k]: $(k).value === '' ? undefined : +$(k).value });
      };
    }
    click('condition', () => changeRule({ when: [...when, { key: 'kind', op: 'eq', value: 'clear' }] }));
    when.forEach(({ key }, i) => {
      const set = (edit) => {
        const a = copy(when);
        edit(a);
        changeRule({ when: a });
      };
      click('del' + i, () => set((a) => a.splice(i, 1)));
      val('k' + i, (k) => set((a) => (a[i] = { key: k, op: 'eq', value: fields[k][1]?.[0][0] ?? 0 })));
      val('op' + i, (op) => set((a) => (a[i].op = op)));
      val('v' + i, (v) =>
        set((a) => (a[i].value = fields[key][1]?.find(([x]) => String(x) === v)?.[0] ?? v)),
      );
    });
  }
  pane.insertAdjacentHTML(
    'beforeend',
    '<hr><div class="row">' +
      (spec && !fixedScene(selected) ? btn('duplicate', 'Копия') : '') +
      btn('reset', custom() ? 'Удалить сценарий' : 'Вернуть исходный', 'warn') +
      '</div>',
  );
  click('routeTab', () => {
    section = 'route';
    scene();
  });
  click('conditionsTab', () => {
    section = 'rules';
    scene();
  });
  val('title', (v) => {
    changeRule({ title: v.trim() || name(selected) }, false);
    library();
    $('caption').textContent = name(selected);
  });
  bind('enabled');
  if (spec && !fixedScene(selected))
    click('duplicate', () => create({ ...copy(r), title: name(selected) + ' · копия', ...exportCast() }));
  click('reset', () => {
    const a = copy(rules());
    delete a[selected];
    patch({ rules: a });
    choose(custom() ? 'seeds' : selected);
  });
}
function tray() {
  const spec = route(),
    box = $('tray');
  if (tab === 'yard') return yardTray(box);
  if (tab !== 'scene') {
    box.innerHTML =
      '<div class="bar"><strong>Быстрый просмотр</strong><div class="grow"></div>' +
      btn('live', 'Сбросить просмотр') +
      '</div><div class="row">' +
      ['Снегопад', 'Цветение', 'Летнее утро', 'Осенний дождь', 'Северное сияние', 'Хэллоуин']
        .map((v, i) => btn('preset' + i, v))
        .join('') +
      '</div><div class="hint">Кнопки и списки под пейзажем меняют только предпросмотр.</div>';
    [
      [12, 15, 'snow'],
      [4, 14, 'clear'],

      [7, 6, 'clear'],
      [10, 16, 'rain'],
      [1, 22, 'clear'],
      [10, 21, 'clear'],
    ].forEach(([season, hour, forecast], i) =>
      click('preset' + i, () => {
        view = { season, hour, forecast };
        if (i === 4) view.previewAurora = true;
        if (i === 5) view.festival = 'pumpkins';
        updateView();
        applyPreview();
      }),
    );
    click('live', () => {
      view = {};
      updateView();
      applyPreview();
    });

    return;
  }
  box.innerHTML =
    '<div class="bar"><strong>' +
    (spec ? 'Маршрут · ' + spec.points.length : 'Анимация') +
    '</strong><div class="grow"></div><span class="hint">' +
    (spec
      ? 'Клик добавляет точку. Правая кнопка на номере открывает действие.'
      : 'Задайте темп и условия в свойствах.') +
    '</span></div>' +
    (spec
      ? '<div id="strip">' +
        spec.points
          .map(
            (p, i) =>
              '<button class="point ' +
              (i === index ? 'selected' : '') +
              '" data-index="' +
              i +
              '">' +
              (i + 1) +
              ' · ' +
              esc(
                actions[p.action] ||
                  win.BayRigs.models.get(route().actor)?.clips.get(p.action)?.title ||
                  p.action,
              ) +
              (p.event ? ' · ' + esc(win.Props.items[p.event.item]) : '') +
              '<small>' +
              p.x +
              ', ' +
              p.y +
              (p.wait ? ' · ' + p.wait + ' с' : '') +
              '</small></button>',
          )
          .join('') +
        '</div>'
      : '<p class="hint">' + esc(catalog.find((d) => d.id === selected)?.condition) + '</p>');
  box.querySelectorAll('[data-index]').forEach(
    (b) =>
      (b.onclick = () => {
        index = +b.dataset.index;
        section = 'route';
        render();
      }),
  );
  box.querySelector('.selected')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function environment() {
  const p = settings();
  pane.innerHTML =
    '<p class="hint">Эти значения применяются к рабочему столу. «Авто» возвращает управление свойствам обоев.</p>';
  for (const [k, title, list] of [
    ['season', 'Месяц', months],
    ['hour', 'Час', hours],
    ['forecast', 'Погода', weather],
    ['festival', 'Праздник', holidays],
    [
      'lake',
      'Озеро',
      [
        ['ice', 'Лёд'],
        ['water', 'Вода'],
      ],
    ],
    [
      'view',
      'Ракурс',
      [
        ['normal', 'Обычный'],
        ['mirror', 'Зеркальный'],
      ],
    ],
  ]) {
    pane.insertAdjacentHTML('beforeend', field(title, select(k + 'Opt', [['', 'Авто'], ...list], p[k])));
    val(k + 'Opt', (v) => {
      const x = v === '' ? ({ season: 0, hour: -1 }[k] ?? 'auto') : ['season', 'hour'].includes(k) ? +v : v;
      patch({ [k]: x });
      delete view[k];
      updateView();
      setTimeout(drawMap, 40);
    });
  }
  pane.insertAdjacentHTML(
    'beforeend',
    '<details id="hallowOptions"><summary>Хэллоуин</summary>' +
      field('Костюмы', select('costume', spookyLooks, p.costume ?? 'auto')) +
      field('Тыквы на участке', num('pumpkincount', p.pumpkincount ?? 20, 0, 20)) +
      check('hallowdecor', 'Дом, пугало и луна', p.hallowdecor !== false) +
      check('haunting', 'Летучие мыши и дух озера', p.haunting !== false) +
      '</details>',
  );
  for (const k of ['costume', 'pumpkincount', 'hallowdecor', 'haunting']) val(k, (v) => patch({ [k]: v }));
  pane.insertAdjacentHTML(
    'beforeend',
    field(
      'Северное сияние',
      select(
        'auroramode',
        [
          ['sim', 'Имитация'],
          ['real', 'Прогноз NOAA · OVATION и Kp'],
        ],
        p.auroramode ?? 'sim',
      ),
    ) +
      '<div id="magneticStatus" class="hint"></div>' +
      '<details id="locationOptions"><summary>Координаты погоды и сияния</summary>' +
      '<p class="hint">Пустые поля используют координаты Wallpaper Engine. В Студии по умолчанию 54.99, 73.37. Координаты влияют также на солнце и погоду Open-Meteo. NOAA получает запрос общей карты без координат.</p>' +
      field('Широта', num('latitude', p.latitude ?? '', -90, 90, 'any')) +
      field('Долгота', num('longitude', p.longitude ?? '', -180, 180, 'any')) +
      '</details>',
  );
  for (const id of ['latitude', 'longitude']) {
    $(id).onchange = () => {
      const input = $(id);
      if (input.reportValidity()) patch({ [id]: input.value === '' ? null : input.valueAsNumber });
    };
  }
  function sourceMode() {
    const real = $('auroramode').value === 'real';
    $('auroranights').disabled = real;
    $('magneticStatus').textContent = real
      ? 'Загрузка прогноза NOAA…'
      : 'С октября по март, только в ясные ночи.';
  }
  val('auroramode', (v) => {
    delete view.previewAurora;
    patch({ auroramode: v });
    sourceMode();
  });
  for (const [k, title, min, max, d] of [
    ['snow', 'Снег, % (−1 для авто)', -1, 100, -1],
    ['breeze', 'Ветер, м/с (−1 для авто)', -1, 35, -1],
    ['passes', 'Плотность для тропинки, проходов', 2, 12, 4],
    ['skateSeconds', 'След коньков, сек (0 выключает)', 0, 1800, 180],
    ['skateLength', 'Длина следа, отрезков', 40, 1000, 360],
    ['dryMinutes', 'Высыхание грязи, мин (0 выключает)', 0, 720, 60],
    ['regrow', 'Восстановление травы, дней', 1, 30, 3],
    ['traceStrength', 'Видимость следов, %', 0, 100, 100],
    ['frequency', 'Частота событий, %', 10, 300, 100],
    ['auroranights', 'Сияние, максимум ночей в месяц', 0, 8, 3],
  ]) {
    pane.insertAdjacentHTML('beforeend', field(title, num(k, p[k] ?? d, min, max)));
    val(k, (v) => patch({ [k]: v }));
  }
  sourceMode();
  for (const [k, label] of Object.entries({
    interactive: 'Отклик на курсор',
    happenings: 'Сценарии',
    wildlife: 'Животные',
    aurora: 'Северное сияние',
    lightning: 'Молнии',
  })) {
    pane.insertAdjacentHTML('beforeend', check(k, label, p[k] !== false));
    val(k, (v) => patch({ [k]: v }));
  }
  pane.insertAdjacentHTML(
    'beforeend',
    '<div class="trackBox"><strong>Освещение в грозу</strong>' +
      field(
        'Разряды',
        select(
          'flashStyle',
          Object.entries({ mixed: 'Чередовать', cloud: 'В облаках', bolt: 'К горам', soft: 'Мягкое зарево' }),
          p.flashStyle || 'mixed',
        ),
      ) +
      field('Яркость, %', num('flashPower', p.flashPower ?? 90, 0, 120)) +
      field('Ветвление, %', num('flashBranches', p.flashBranches ?? 75, 0, 100)) +
      field('Средний интервал, сек', num('flashInterval', p.flashInterval ?? 18, 6, 90)) +
      btn('strike', 'Пробная вспышка', 'wide') +
      '<p class="hint">Временно включает грозу в окне просмотра. Яркость 0 отключает вспышки.</p></div>',
  );
  for (const id of ['flashStyle', 'flashPower', 'flashBranches', 'flashInterval'])
    val(id, (v) => patch({ [id]: v }));
  click('strike', () => {
    view.forecast = 'storm';
    updateView();
    pause(false);
    api.set({ ...settings(), ...view, lightning: true }, null, +$('speed').value);
    win.Lightning.test();
  });
  pane.insertAdjacentHTML('beforeend', btn('clear', 'Стереть следы при применении', 'wide'));

  pane.insertAdjacentHTML('beforeend', btn('clearProps', 'Убрать предметы при применении', 'wide'));
  click('clearProps', () => {
    patch({ clearProps: Date.now() });
    $('clearProps').textContent = 'Сброс предметов запланирован';
  });
  click('clear', () => {
    patch({ clearTracks: Date.now() });
    $('clear').textContent = 'Очистка запланирована';
  });
}

function render() {
  const pos = pane.parentNode.scrollTop;
  closeObjects();
  WidgetPane.close();
  pane.replaceChildren();

  document.body.classList.toggle('scene', tab === 'scene');
  document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  if (!catalog.some((d) => d.id === selected) && !rules()[selected]) selected = 'seeds';
  if (lane >= tracks().length) lane = 0;

  index = Math.max(0, Math.min(index, (route()?.points.length || 1) - 1));
  $('caption').textContent = tab === 'scene' ? name(selected) : 'Живой предпросмотр';
  $('inspector').textContent =
    {
      screens: 'Экраны и соседи',
      cat: 'Домашний кот',
      yard: 'Участок',
      tree: 'Новогодняя ёлка',
      style: 'Палитра пейзажа',
      widgets: 'Виджеты',
      weather: 'Пейзаж и погода',
    }[tab] || '';
  if (tab === 'scene') {
    library();
    if (section === 'clothes' && !human(route()?.actor)) section = 'route';
    scene();
  }
  if (tab === 'style') {
    const sets = settings().palettes || [];
    const holder = document.createElement('div');
    pane.innerHTML =
      '<div class="row"><input placeholder="Название палитры" id="paletteName" maxlength="36">' +
      btn('storePalette', '＋ Сохранить') +
      '</div>' +
      (sets.length
        ? '<div class="row">' +
          select('palettes', [['', 'Мои палитры'], ...sets.map((s, i) => [i, s.title])], '') +
          btn('dropPalette', 'Удалить') +
          '</div>'
        : '');
    click('storePalette', () => {
      const title = $('paletteName').value.trim();
      if (!title) return info('Введите название палитры', true);
      patch({
        palettes: [...sets.filter((s) => s.title !== title), { title, theme: copy(settings().theme || {}) }],
      });
      render();
    });
    if (sets.length) {
      val('palettes', (v) => {
        if (v !== '') {
          patch({ theme: copy(sets[+v].theme) });
          render();
          $('palettes').value = v;
        }
      });
      click('dropPalette', () => {
        const v = $('palettes').value;
        if (v !== '') {
          patch({ palettes: sets.filter((_, i) => i !== +v) });
          render();
        }
      });
    }
    pane.appendChild(holder);
    StylePane.render(holder, settings().theme || {}, (v) => patch({ theme: v }, 'theme'));
  }
  if (tab === 'weather') environment();
  if (tab === 'screens') {
    screenPane(pane);
    screenObjects(pane);
  }
  if (tab === 'tree') treePane();
  if (tab === 'yard') yardPane();
  if (tab === 'cat') {
    CatPane.render(pane, win, settings().cat || {}, (v) => patch({ cat: copy(v) }, 'cat'));
    const scenes = catalog.filter((d) => d.id.startsWith('cat_'));
    if (scenes.length) {
      pane.insertAdjacentHTML(
        'beforeend',
        '<hr><strong>Сценарии с котом · ' +
          scenes.length +
          '</strong>' +
          select(
            'catStory',
            scenes.map((d) => [d.id, name(d.id)]),
            scenes[0].id,
          ) +
          btn('catEdit', 'Открыть сценарий'),
      );
      click('catEdit', () => {
        const id = $('catStory').value;
        switchTab('scene');
        choose(id);
        pickTrack(
          Math.max(
            0,
            tracks().findIndex((t) => t.actor === 'cat'),
          ),
        );
      });
    }
  }
  if (tab === 'widgets')
    WidgetPane.render(pane, settings().widgets || {}, (v) => patch({ widgets: copy(v) }, 'widgets'), frame);
  if (tab !== 'scene') $('inspector').insertAdjacentHTML('beforeend', btn('inherit', 'Наследовать', 'small'));
  if (tab !== 'scene')
    click('inherit', () => {
      checkpoint();
      const obj = db[profile] || {};
      for (const k of tab === 'screens'
        ? [
            'neighbours',
            'visitMinutes',
            'neighbourTarget',
            'residentLook',
            'neighbourSuit',
            'visitChoice',
            'cabinColor',
            'decorations',
          ]
        : tab === 'weather'
          ? [
              'view',
              'hour',
              'forecast',
              'festival',
              'lake',
              'season',
              'breeze',
              'snow',
              'wildlife',
              'interactive',
              'aurora',
              'costume',
              'pumpkincount',
              'hallowdecor',
              'haunting',
              'auroramode',
              'latitude',
              'longitude',
              'auroranights',

              'lightning',
              'passes',
              'flashStyle',
              'flashInterval',
              'flashPower',
              'flashBranches',
              'dryMinutes',
              'regrow',
              'skateSeconds',
              'skateLength',
              'traceStrength',
              'frequency',
              'happenings',
            ]
          : tab === 'yard'
            ? Object.keys(yardDefaults)
            : [tab === 'cat' ? 'cat' : tab === 'tree' ? 'ornaments' : tab === 'style' ? 'theme' : 'widgets'])
        delete obj[k];
      view = {};
      updateView();
      render();
      applyPreview();
    });
  trackBar();
  drawMap();
  tray();
  status();
  pane.parentNode.scrollTop = pos;
}
let priorView;
function switchTab(next) {
  zoomAt(1, 0.5, 0.5);
  if (['tree', 'yard'].includes(tab) && next !== tab && priorView) view = priorView;
  if (next === 'yard' && tab !== next) {
    priorView = view;
    const [season, hour] = presets[yardScene];
    view = { season, hour, forecast: 'clear', festival: 'none' };
  }
  if (next === 'tree' && tab !== 'tree') {
    priorView = view;
    view = { season: 12, hour: 20, forecast: 'snow' };
  }
  updateView();
  tab = next;
  pause(false);
  stopPlay();
  applyPreview(null);
  render();
  pane.parentNode.scrollTop = 0;
}
document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => switchTab(b.dataset.tab)));
click('fit', () => {
  document.body.classList.toggle('focus');
  $('fit').textContent = document.body.classList.contains('focus') ? 'Свернуть' : 'Развернуть';
});
click('undo', () => undo(historyBack, historyNext));
click('redo', () => undo(historyNext, historyBack));
click('overlay', () => {
  visible = !visible;
  drawMap();
});
click('pause', () => pause(!paused));
click('run', preview);
val('speed', (v) => api.rate(+v));
$('category').onchange = library;
$('search').oninput = library;
new ResizeObserver(() => {
  if (api) drawMap();
}).observe($('canvas'));
function exportCast() {
  if (!tracks().length) return {};
  const [route, ...cast] = copy(tracks());
  return { route, cast, source: rule().source || (templates[selected] ? selected : undefined) };
}
function validate(r) {
  for (const key of ['before', 'homeAction'])
    if (r[key] != null && !win.Trips.actions.has(r[key])) throw Error('Неизвестное действие гостя');
  if (r.trains)
    for (const opt of Object.values(r.trains)) {
      if (
        opt.paint &&
        (!Array.isArray(opt.paint) ||
          opt.paint.length !== 4 ||
          !opt.paint.every((c) => /^#[a-f0-9]{6}$/i.test(c)))
      )
        throw Error('Проверьте цвета состава');
    }
  if (
    r.fleet &&
    (!Array.isArray(r.fleet) || !r.fleet.length || r.fleet.some((id) => !Object.hasOwn(fleetNames, id)))
  )
    throw Error('Неверный состав');
  if (r.pace != null && (!Number.isFinite(r.pace) || r.pace < 10 || r.pace > 60))
    throw Error('Скорость поезда вне диапазона');
  if (r.afterScene && (typeof r.afterScene !== 'string' || !/^\w+$/.test(r.afterScene)))
    throw Error('Неверный предшественник');
  if (r.cast !== undefined && (!Array.isArray(r.cast) || r.cast.length > 7))
    throw Error('До 8 дорожек на сцену');
  if (r.source && !Object.hasOwn(templates, r.source)) throw Error('Неизвестная постановка');
  for (const [i, t] of [r.route, ...(r.cast || [])].entries()) {
    if (!t || typeof t !== 'object') throw Error('Нет дорожки');
    if (i) validateOne({ route: t });
    if (t.outfit)
      for (const k of Object.keys(win.Wardrobe.styles)) {
        const opt = t.outfit[k];
        if (opt?.set != null && (!Number.isInteger(opt.set) || !win.Wardrobe.sets[opt.set]))
          throw Error('Неизвестный комплект');
      }
    if (t.delaySec != null && (!Number.isFinite(t.delaySec) || t.delaySec < 0 || t.delaySec > 600))
      throw Error('Ошибка задержки');
    if (
      t.link &&
      t.link !== 'parallel' &&
      (!Number.isInteger(t.target ?? 0) || (t.target ?? 0) >= i || (t.target ?? 0) < 0)
    )
      throw Error('Партнёр должен идти раньше');

    if (t.gap != null && (!Number.isFinite(t.gap) || Math.abs(t.gap) > 240)) throw Error('Неверный сдвиг');

    if (t.cue != null && (!Number.isInteger(t.cue) || t.cue < 0 || t.cue >= 80))
      throw Error('Неверная точка встречи');
    for (const p of t.points || [])
      if (
        p.event &&
        (!Object.hasOwn(win.Props.items, p.event.item) ||
          !['place', 'carry', 'give', 'toggle', 'remove'].includes(p.event.op) ||
          (p.event.op === 'give' &&
            (!Number.isInteger(p.event.to) || p.event.to < 0 || p.event.to > (r.cast?.length || 0))))
      )
        throw Error('Неверная операция с предметом');
  }
  return validateOne(r);
}
function validateOne(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) throw Error('Ожидается сценарий');
  const spec = r.route;
  if (
    !spec ||
    !Object.hasOwn(actors, spec.actor) ||
    !Number.isFinite(spec.speed) ||
    spec.speed < 10 ||
    spec.speed > 450 ||
    !Array.isArray(spec.points) ||
    !spec.points.length ||
    spec.points.length > 80
  )
    throw Error('Неверный маршрут');
  for (const p of spec.points)
    if (
      ![p.x, p.y, p.wait].every(Number.isFinite) ||
      p.x < 0 ||
      p.x > 1920 ||
      p.y < 0 ||
      p.y > 1080 ||
      p.wait < 0 ||
      p.wait > 120 ||
      (!Object.hasOwn(actions, p.action) && !win.BayRigs.models.get(spec.actor)?.clips.has(p.action)) ||
      (p.facing != null && ![-1, 0, 1].includes(p.facing)) ||
      (p.condition && !Object.hasOwn(fields, p.condition.key))
    )
      throw Error('Неверная точка');
  if (
    !Array.isArray(r.when || []) ||
    (r.when || []).some(
      (c) =>
        !Object.hasOwn(fields, c.key) ||
        !['gte', 'gt', 'lt', 'lte', 'eq', 'ne'].includes(c.op) ||
        !['string', 'number', 'boolean'].includes(typeof c.value),
    )
  )
    throw Error('Неверные условия');
  for (const [k, a, b] of [
    ['rate', 0.5, 2],
    ['delay', 0, 3600],
    ['cooldown', 0, 86400],
    ['chance', 0, 100],
  ])
    if (k in r && (!Number.isFinite(r[k]) || r[k] < a || r[k] > b)) throw Error('Неверный параметр ' + k);
  return r;
}
click('export', () => {
  const payload = {
    version: 1,
    id: selected,
    rule: {
      ...rule(),
      title: name(selected),
      afterScene: rule().afterScene ?? catalog.find((d) => d.id === selected)?.after,
      ...exportCast(),
    },
  };

  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  a.download = selected + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});
click('import', () => $('file').click());
$('file').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    if (f.size > 131072) throw Error('Файл больше 128 КБ');
    const data = JSON.parse(await f.text(), (k, v) =>
      ['__proto__', 'constructor', 'prototype'].includes(k) ? undefined : v,
    );
    if (data.version !== 1 || typeof data.rule?.title !== 'string') throw Error('Неизвестный формат');
    if (byId.get(data.id)?.trip) {
      validate(data.rule);
      if (
        data.rule.route.actor !== 'resident' ||
        (data.id === 'trip_candy'
          ? ![0, 1].every((i) => [...win.People.kids, 'resident'].includes(data.rule.cast?.[i]?.actor))
          : data.rule.cast?.[0]?.actor !== 'resident')
      )
        throw Error('Нужны хозяин и гость');
      patch({ rules: { ...rules(), [data.id]: data.rule } });
      choose(data.id);
    } else if (isScenery(data.id)) {
      validate({ ...data.rule, route: data.rule.route || templates.tea });
      patch({ rules: { ...rules(), [data.id]: data.rule } });
      choose(data.id);
    } else if (data.rule.route && !Object.hasOwn(special, data.id)) create(validate(data.rule));
    else if (Object.hasOwn(special, data.id)) {
      const [label, def, min, max] = special[data.id],
        v = data.rule.amount ?? def;
      if (!Number.isInteger(v) || v < min || v > max) throw Error('Неверный параметр ' + label);
      validate({ ...data.rule, route: data.rule.route || templates.tea });
      patch({ rules: { ...rules(), [data.id]: data.rule } });
      choose(data.id);
    } else throw Error('Нет маршрута');
  } catch (err) {
    info('Не удалось импортировать. ' + err.message, true);
  }
};
async function request(body) {
  const res = await fetch('/api/settings', {
    method: body ? 'POST' : 'GET',
    headers: { 'X-Bay-Token': token || '', 'Content-Type': 'application/json' },

    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok)
    throw Error(res.status === 413 ? 'Размер настроек превышает 1 МБ' : 'Запустите «Панель бухты» повторно');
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
  catalog = win.World.catalog();
  byId = new Map(catalog.map((d) => [d.id, d]));
  Object.assign(actors, win.Fauna.names);
  for (const id of [...Object.keys(actors), ...Object.keys(win.People.faces)]) nativeIds.add(id);
  for (const m of win.BayRigs.models.values()) actors[m.id] ??= m.name;
  Object.assign(actions, win.Visitors.actions, win.Pastimes.actions);
  templates = api.templates;
  for (const d of catalog) if (d.sample) presets[d.id] = d.sample;
  for (const [k, title] of Object.entries(win.Props.items))
    fields['has_' + k] = [
      'На сцене · ' + title,

      [
        [true, 'Да'],
        [false, 'Нет'],
      ],
    ];
  val('screen', (v) => {
    profile = v;
    selected = 'seeds';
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
    if ($('magneticStatus') && $('auroramode').value === 'real') {
      const s = win.previewState;
      const m = s?.magnetic;
      const stamp =
        m?.forecast &&
        new Date(m.forecast).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
      const status = !s?.aurora
        ? 'Сияние выключено'
        : s.previewAurora
          ? 'Принудительный предпросмотр'
          : !stamp
            ? m?.failed
              ? 'Нет свежей карты NOAA. Повтор через 5 минут.'
              : 'Загрузка прогноза NOAA…'
            : 'NOAA · прогноз на ' +
              stamp +
              ' · Kp ' +
              (m.kp ?? 'нет данных') +
              ' · ' +
              (m.strength === 0
                ? 'Слабая активность в этой точке'
                : s.lights
                  ? 'Сияние видно'
                  : 'Мешает погода или дневной свет');
      if ($('magneticStatus').textContent !== status) $('magneticStatus').textContent = status;
    }
    const msg = api.check(selected);
    if ($('reason')) $('reason').textContent = msg;
    const ids = win.World.active.map(name);
    $('debug').textContent = paused
      ? 'Пауза'
      : playing
        ? 'Демонстрация без проверки условий'
        : ids.length
          ? ids.join(' · ')
          : 'Пейзаж в реальном времени';
  }, 500);
}
init().catch((e) => {
  console.error(e);
  info(e.message, true);
});

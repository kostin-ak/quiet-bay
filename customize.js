'use strict';
const fleetNames = {
  express: 'Экспресс',
  local: 'Электричка',
  freight: 'Товарный',
  night: 'Ночной поезд',
  steam: 'Паровоз',
};
let trainType = 'express';
function collection(key, value, load, title) {
  const saved = settings()[key] || [];
  pane.insertAdjacentHTML(
    'beforeend',
    '<h4>' +
      title +
      '</h4><div class="row"><input id="setName" maxlength="40" placeholder="Название набора">' +
      btn('saveSet', 'Сохранить') +
      '</div>' +
      (saved.length
        ? '<div class="row">' +
          select('savedSet', [['', 'Наборы'], ...saved.map(({ name }, i) => [i, name])], '') +
          btn('useSet', 'Взять') +
          btn('dropSet', '×', 'warn') +
          '</div>'
        : ''),
  );
  click('saveSet', () => {
    const name = $('setName').value.trim();
    if (!name) return info('Введите название набора', true);
    patch({ [key]: [...saved.filter((item) => item.name !== name), { name, value: copy(value) }] });
    render();
  });
  if (saved.length) {
    click('useSet', () => {
      const item = saved[$('savedSet').value];
      if (item) load(copy(item.value));
    });
    click('dropSet', () => {
      const i = $('savedSet').value;
      if (i !== '') {
        patch({ [key]: saved.filter((_, j) => j !== +i) });
        render();
      }
    });
  }
}
function trains(r) {
  const fleet = r.fleet || Object.keys(fleetNames);
  pane.insertAdjacentHTML(
    'beforeend',
    field(
      'Движение',
      select(
        'traffic',
        Object.entries({
          mixed: 'Иногда встречные',
          random: 'Один из списка',
          pair: 'Два встречных',
          left: 'Только влево',
          right: 'Только вправо',
        }),
        r.traffic || 'mixed',
      ),
    ) +
      field('Скорость, ед/с · пусто для авто', num('pace', r.pace ?? '', 10, 60)) +
      '<h4>Подвижной состав</h4>' +
      Object.entries(fleetNames)
        .map(([id, title]) => check('rail_' + id, title, fleet.includes(id)))
        .join(''),
  );
  const options = r.trains?.[trainType] || {};
  const set = (values) => changeRule({ trains: { ...r.trains, [trainType]: { ...options, ...values } } });
  const paints = options.paint || win.Railway.finishes[trainType];
  pane.insertAdjacentHTML(
    'beforeend',
    (r.traffic && r.traffic !== 'mixed'
      ? ''
      : field('Встречные рейсы, %', num('pairs', r.pairs ?? 44, 0, 100))) +
      '<hr>' +
      field('Настройка модели', select('trainType', Object.entries(fleetNames), trainType)) +
      '<canvas id="trainSample" width="550" height="76"></canvas>' +
      swatches('paint', paints, ['Кузов', 'Полоса', 'Детали', 'Крыша']) +
      '<p class="hint">Кузов · Полоса · Детали · Крыша</p>' +
      '<div class="row">' +
      field('Вагонов', num('cars', options.cars ?? '', 1, 9)) +
      field('Скорость', num('individualPace', options.pace ?? '', 10, 60)) +
      '</div><p class="hint">Пустые поля наследуют общие значения.</p>' +
      btn('trainReset', 'Сбросить модель', 'wide'),
  );
  win.Railway.sample($('trainSample'), win.previewState, trainType, paints);
  if ($('pairs')) bind('pairs');
  val('trainType', (v) => {
    trainType = v;
    render();
  });
  paints.forEach((_, i) =>
    val('paint' + i, (v) => {
      const paint = paints.slice();
      paint[i] = v;
      set({ paint });
    }),
  );
  for (const [k, id] of [
    ['cars', 'cars'],
    ['pace', 'individualPace'],
  ])
    $(id).onchange = (e) => {
      if (e.target.reportValidity()) set({ [k]: e.target.value ? e.target.valueAsNumber : undefined });
    };
  click('trainReset', () => changeRule({ trains: { ...r.trains, [trainType]: {} } }));
  bind('traffic');
  $('pace').onchange = (e) => {
    if (e.target.reportValidity()) changeRule({ pace: e.target.value ? e.target.valueAsNumber : undefined });
  };
  for (const id of Object.keys(fleetNames)) {
    $('rail_' + id).disabled = fleet.length === 1 && fleet.includes(id);
    val('rail_' + id, (on) => changeRule({ fleet: on ? [...fleet, id] : fleet.filter((k) => k !== id) }));
  }
}
function swatches(key, values, titles) {
  return (
    '<div class="swatches">' +
    values
      .map(
        (v, i) =>
          '<input type="color" aria-label="' +
          titles[i] +
          '" title="' +
          titles[i] +
          '" id="' +
          key +
          i +
          '" value="' +
          esc(v) +
          '">',
      )
      .join('') +
    '</div>'
  );
}
let fitting = 'raincoat';
const spookyLooks = [
  ['auto', 'Разные'],
  ['witch', 'Ведьма'],
  ['vampire', 'Вампир'],
  ['cat', 'Чёрный кот'],
  ['pumpkin', 'Тыквоголовый'],
  ['off', 'Без костюма'],
];
function wardrobe(spec) {
  const W = win.Wardrobe,
    o = spec.outfit || {};
  const change = (patch) => modify((s) => (s.outfit = { ...o, ...patch }));
  const s = win.previewState;
  const actual = W.resolve(s, { ...spec, variant: lane });
  const parts = o[fitting] || {};
  const dress = { ...spec, variant: lane, outfit: { ...o, style: fitting } };
  const sample = { ...s, kind: fitting === 'raincoat' ? 'rain' : 'clear', wind: 3, gust: 4, crosswind: 2 };
  const look = W.resolve(sample, dress);
  const styles = Object.entries(W.styles);
  pane.insertAdjacentHTML(
    'beforeend',
    field('Носить на прогулке', select('wear', [['auto', 'По погоде'], ...styles], o.style || 'auto')) +
      field(
        'Костюм на Хэллоуин',
        select('actorCostume', [['', 'Как в пейзаже'], ...spookyLooks], o.costume ?? ''),
      ) +
      '<p class="hint" id="wearNow">В пейзаже сейчас · ' +
      W.styles[actual.style] +
      (actual.umbrella ? ' с зонтом' : '') +
      '</p>' +
      '<div class="fitting">' +
      styles
        .map(
          ([k, title]) =>
            '<button data-look="' +
            k +
            '" class="' +
            (k === fitting ? 'selected' : '') +
            '">' +
            title +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<canvas id="mannequin" width="430" height="315"></canvas>' +
      field(
        'Примерка · ' + W.styles[fitting],
        select(
          'clothSet',
          [['', 'По номеру дорожки'], ...W.sets.map(([name], i) => [i, name])],
          parts.set ?? '',
        ),
      ) +
      swatches(
        'cloth',
        W.keys.map((k) => look[k]),
        ['Одежда', 'Шапка', 'Шарф', 'Зонт', 'Отделка'],
      ) +
      '<p class="hint">Одежда · Шапка · Шарф · Зонт · Отделка</p>' +
      field(
        'Зонт',
        select(
          'umbrella',
          Object.entries({
            auto: 'В дождь при слабом ветре',
            always: 'Всегда, если руки свободны',
            never: 'Без зонта',
          }),
          o.umbrella || 'auto',
        ),
      ) +
      field(
        'Под зонтом в режиме «По погоде»',
        select(
          'rain',
          Object.entries({
            auto: 'Дождевик в прохладу или ветер',
            both: 'Всегда надевать дождевик',
            light: 'Оставить сезонную одежду',
          }),
          o.rain || 'auto',
        ),
      ) +
      field('Сложить зонт при ветре, м/с', num('wind', o.wind ?? 8, 1, 25)) +
      '<div class="row">' +
      field('Пуховик до °C', num('cold', o.cold ?? 3, -30, (o.warm ?? 18) - 1)) +
      field('Летнее от °C', num('warm', o.warm ?? 18, (o.cold ?? 3) + 1, 45)) +
      '</div>' +
      btn('restoreClothes', 'Вернуть гардероб', 'wide'),
  );
  const portable = copy(o);
  for (const style of Object.keys(W.styles)) {
    const look = W.resolve(sample, { ...spec, variant: lane, outfit: { ...o, style } });
    portable[style] = { ...o[style], ...Object.fromEntries(W.keys.map((k) => [k, look[k]])) };
  }
  collection('costumes', portable, (value) => modify((t) => (t.outfit = value)), 'Мои гардеробы');
  W.sample(
    $('mannequin'),
    o.costume && o.costume !== 'off' ? { ...sample, holiday: 'pumpkins' } : sample,
    dress,
  );
  val('actorCostume', (v) => change({ costume: v || undefined }));
  pane.querySelectorAll('[data-look]').forEach(
    (b) =>
      (b.onclick = () => {
        fitting = b.dataset.look;
        render();
      }),
  );
  val('wear', (v) => {
    if (v !== 'auto') fitting = v;
    change({ style: v });
  });
  for (const key of ['rain', 'umbrella', 'wind', 'cold', 'warm']) val(key, (v) => change({ [key]: v }));
  val('clothSet', (v) => change({ [fitting]: v === '' ? {} : { set: +v } }));
  W.keys.forEach((k, i) => val('cloth' + i, (v) => change({ [fitting]: { ...parts, [k]: v } })));
  click('restoreClothes', () => modify((t) => delete t.outfit));
}
const decorSets = [
  [
    'Мандариновая ночь',
    ['#ffe3ad', '#ffc755', '#ff7949', '#fff6d5'],
    ['#df3636', '#ffc04c', '#fff3d4', '#b83251'],
  ],
  [
    'Северное сияние',
    ['#bbfdff', '#3af0ce', '#a185ff', '#f4faff'],
    ['#6ae3e0', '#448fee', '#fafcff', '#9a79e8'],
  ],
  [
    'Сахарная вата',
    ['#ff87ac', '#ffe5b1', '#ffeced', '#ddadff'],
    ['#fd9bb6', '#ffdbbc', '#dc96ff', '#fdfae8'],
  ],
  [
    'Лесная сказка',
    ['#fff5ad', '#a8f789', '#ff7468', '#ffd976'],
    ['#cd4546', '#e6972a', '#93bb53', '#feeeda'],
  ],
];
function treePane() {
  const o = { ...win.Ornaments.defaults, ...settings().ornaments };
  function set(delta) {
    patch({ ornaments: { ...o, ...delta } });
    render();
  }
  pane.innerHTML =
    field(
      'Когда ставить ёлку',
      select(
        'treeMode',
        Object.entries({ auto: 'На зимние праздники', always: 'Круглый год', off: 'Скрыть' }),
        o.mode,
      ),
    ) +
    '<p class="hint">Примерка во вкладке «Ёлка» показывает зимний праздник. Дата на рабочем столе сохранится.</p>' +
    btn('treeZoom', zoom === 1 ? 'Приблизить ёлку' : 'Весь пейзаж', 'wide') +
    '<h4>Палитры</h4>' +
    decorSets
      .map(
        ([name, lights], i) =>
          '<button class="decor" data-decor="' +
          i +
          '">' +
          lights.map((color) => '<i style="background:' + color + '"></i>').join('') +
          name +
          '</button>',
      )
      .join('') +
    '<h4>Гирлянда</h4>' +
    swatches(
      'lights',
      o.lights,
      [1, 2, 3, 4].map((i) => 'Огонёк ' + i),
    ) +
    '<div class="row">' +
    field(
      'Свечение',
      select(
        'glow',
        Object.entries({ steady: 'Ровное', wave: 'Волна', twinkle: 'Мерцание', off: 'Нет' }),
        o.glow,
      ),
    ) +
    field('Яркость, %', num('brightness', o.brightness, 0, 150)) +
    '</div>' +
    '<h4>Шары</h4>' +
    swatches(
      'balls',
      o.balls,
      [1, 2, 3, 4].map((i) => 'Шар ' + i),
    ) +
    '<div class="row">' +
    field('Шаров', num('count', o.count, 0, 30)) +
    field('Подарков', num('gifts', o.gifts, 0, 6)) +
    '</div>' +
    field(
      'Верхушка',
      select(
        'top',
        Object.entries({ star: 'Звезда', snowflake: 'Снежинка', bow: 'Бант', none: 'Без украшения' }),
        o.top,
      ),
    );
  collection('treeSets', o, set, 'Мои ёлки');
  val('treeMode', (mode) => set({ mode }));
  click('treeZoom', () => {
    zoomAt(zoom === 1 ? 2.55 : 1, api.mirror ? 0.29 : 0.71, 0.716);
    render();
  });
  pane.querySelectorAll('[data-decor]').forEach(
    (b) =>
      (b.onclick = () => {
        const [, lights, balls] = decorSets[b.dataset.decor];
        set({ lights, balls });
      }),
  );
  for (const k of ['glow', 'top', 'count', 'gifts', 'brightness']) val(k, (v) => set({ [k]: v }));
  for (const k of ['balls', 'lights'])
    o[k].forEach((_, i) =>
      val(k + i, (v) => {
        const a = o[k].slice();
        a[i] = v;
        set({ [k]: a });
      }),
    );
}

'use strict';
const yardDefaults = {
  meltHours: 12,
  settleHours: 48,
  orchard: true,
  leafRate: 100,
  rakeAt: 55,
  autumnColor: '#df8733',
  plot: true,
  gardenStyle: 'mixed',
  sunflowers: true,
  barrel: true,
  weedRate: 100,
  soilMinutes: 120,
  fertilizer: true,
  cropMinutes: 90,
  slopeSpan: 100,
  skiColor: '#e6a544',
  sledColor: '#b63437',
  grooveStrength: 75,
};
const yardScenes = {
  snowfriend: 'Снеговик',
  raking: 'Уборка листьев',
  sowing: 'Посев',
  watering: 'Полив',
  weeding: 'Прополка',
  feeding: 'Подкормка',
  picking: 'Урожай',
  skiing: 'Лыжи',
  downhill: 'Санки',
};
let yardScene = 'raking';
function yardPane() {
  const p = { ...yardDefaults, ...settings() };
  const slider = (k, label, min, max) =>
    field(
      label + ' <output id="' + k + 'Val">' + p[k] + '</output>',
      '<input type="range" id="' + k + '" min="' + min + '" max="' + max + '" value="' + p[k] + '">',
    );
  pane.innerHTML =
    btn('yardZoom', zoom === 1 ? 'Приблизить участок' : 'Весь пейзаж', 'wide') +
    '<h4>Лиственное дерево</h4>' +
    check('orchard', 'Дерево у дома', p.orchard) +
    slider('leafRate', 'Листопад, %', 0, 250) +
    slider('rakeAt', 'Сгребать при заполнении, %', 5, 100) +
    field('Цвет осенних листьев', swatches('maple', [p.autumnColor], ['Листья'])) +
    '<h4>Огород</h4>' +
    check('plot', 'Грядки у дома', p.plot) +
    field(
      'Культуры',
      select(
        'gardenStyle',
        Object.entries({ mixed: 'Томаты, салат и морковь', greens: 'Салат и томаты', roots: 'Морковь' }),
        p.gardenStyle,
      ),
    ) +
    check('barrel', 'Бочка для воды', p.barrel) +
    check('sunflowers', 'Подсолнухи', p.sunflowers) +
    check('fertilizer', 'Подкормка', p.fertilizer) +
    slider('weedRate', 'Рост сорняков, %', 0, 250) +
    field('Высыхание почвы, мин', num('soilMinutes', p.soilMinutes, 10, 1440)) +
    field('Срок созревания в хорошую погоду, мин', num('cropMinutes', p.cropMinutes, 5, 1440)) +
    '<h4>Снеговик</h4>' +
    field('Оседание на морозе, ч', num('settleHours', p.settleHours, 1, 240)) +
    field('Таяние при +5 °C в тени, ч', num('meltHours', p.meltHours, 1, 120)) +
    '<h4>Зимний склон</h4>' +
    slider('slopeSpan', 'Длина спуска, %', 70, 105) +
    slider('grooveStrength', 'Видимость лыжни и полозьев, %', 0, 100) +
    '<div class="row">' +
    field('Лыжи', swatches('plank', [p.skiColor], ['Лыжи'])) +
    field('Санки', swatches('sledPaint', [p.sledColor], ['Санки'])) +
    '</div>';
  click('yardZoom', () => {
    zoomAt(zoom === 1 ? 2.25 : 1, api.mirror ? 0.06 : 0.94, 0.97);
    render();
  });
  for (const [id, key] of [
    ['maple0', 'autumnColor'],
    ['plank0', 'skiColor'],
    ['sledPaint0', 'sledColor'],
    ['orchard', 'orchard'],
    ['plot', 'plot'],
    ...['settleHours', 'meltHours', 'barrel', 'gardenStyle', 'sunflowers', 'soilMinutes', 'fertilizer'].map(
      (k) => [k, k],
    ),
    ['cropMinutes', 'cropMinutes'],
  ])
    val(id, (v) => patch({ [key]: v }));
  for (const key of ['weedRate', 'leafRate', 'rakeAt', 'slopeSpan', 'grooveStrength']) {
    $(key).oninput = (e) => {
      $(key + 'Val').value = e.target.value;
      patch({ [key]: e.target.valueAsNumber }, key);
    };
  }
}
function yardTray(box) {
  box.innerHTML =
    '<div class="bar"><strong>Примерка сезона</strong><div class="grow"></div>' +
    btn('editYard', 'Открыть сценарий') +
    '</div><div class="row">' +
    Object.entries(yardScenes)
      .map(([id, label]) => btn('show_' + id, label, id === yardScene ? 'selected' : ''))
      .join('') +
    '</div><div class="hint">Выберите занятие для повтора. Состояние участка на рабочем столе сохранится.</div>';
  for (const id of Object.keys(yardScenes))
    click('show_' + id, () => {
      yardScene = id;
      const [season, hour] = presets[id];
      view = { season, hour, forecast: 'clear', festival: 'none' };
      updateView();
      pause(false);
      applyPreview(id);
      render();
    });
  click('editYard', () => {
    switchTab('scene');
    $('search').value = '';
    choose(yardScene);
    $('list')
      .querySelector('[data-id="' + yardScene + '"]')
      ?.scrollIntoView({ block: 'nearest' });
  });
}

'use strict';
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

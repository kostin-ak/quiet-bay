'use strict';
window.CatPane = (() => {
  const channels = { fur: 'Шерсть', stripe: 'Полосы', belly: 'Грудка', eyes: 'Глаза', collar: 'Ошейник' };
  const tempers = {
    auto: 'По сезону',
    wary: 'Осторожный',
    calm: 'Спокойный',
    curious: 'Любопытный',
    bold: 'Смелый',
  };
  const poses = {
    walk: 'Идёт',
    look: 'Наблюдает',
    groom: 'Умывается',
    sit: 'Сидит',
    pounce: 'Прыгает',
    sleep: 'Спит',
  };

  function render(pane, win, value, save) {
    const model = win.BayRigs.models.get('cat');
    const breeds = model?.profile.breeds;
    if (!breeds?.tabby) {
      pane.textContent = 'Не удалось загрузить породы кота. Проверьте профиль cat.svg.';
      return;
    }
    const defaults = {
      name: 'Рыжик',
      breed: 'tabby',
      temper: 'auto',
      activity: 1,
      size: 1,
      ...model.profile.pet,
    };
    const breed = Object.hasOwn(breeds, value.breed) ? value.breed : defaults.breed;
    let current = {
      ...defaults,
      ...value,
      breed,
      colors: { ...breeds[breed].colors, ...value.colors },
    };
    pane.innerHTML = `
      <section class="cat-pane" aria-label="Настройки кота">
        <style>
          .cat-pane canvas {
            display:block; width:100%; height:165px; object-fit:contain; border-radius:12px;
            background:radial-gradient(ellipse at 50% 76%, #afc4c9, #718ba0 55%, #445973);
          }
          .cat-pane .cat-palette { display:grid; gap:4px; grid-template-columns:repeat(5,minmax(0,1fr)) }
          .cat-pane .cat-palette label { text-align:center; font-size:11px; overflow-wrap:anywhere; color:var(--sub) }
          .cat-pane .cat-palette input { display:block; width:100%; height:34px; padding:1px; margin-bottom:4px; cursor:pointer }
          .cat-pane output { float:right; color:var(--mint); font-variant-numeric:tabular-nums }
          .cat-pane .heading { justify-content:space-between; margin:0 0 10px }
          .cat-pane .cat-actions { display:grid; grid-template-columns:repeat(3,1fr); gap:4px; margin:6px 0 14px }
          .cat-pane .cat-actions button { padding:6px 1px; font-size:12px }
          .cat-pane [aria-pressed=true] { color:var(--mint); background:#1b393d; border-color:#469c92 }
        </style>
        <div class="heading"><strong>Домашний кот</strong><button type="button" data-reset>Сбросить</button></div>
        <canvas width="540" height="330" role="img" aria-label="Предпросмотр кота"></canvas>
        <div class="cat-actions" role="group" aria-label="Действие для предпросмотра"></div>
        <label class="field">Кличка<input name="name" maxlength="32" autocomplete="off"></label>
        <label class="field">Порода<select name="breed"></select></label>
        <label class="field" data-coats>Окрас<select name="coat"></select></label>
        <div class="cat-palette"></div>
        <button type="button" class="wide small" data-colors style="margin-top:8px">Вернуть цвета породы</button>
        <label class="field">Характер<select name="temper"></select></label>
        <label class="field"><span>Активность<output></output></span>
          <input name="activity" type="range" min="0.5" max="1.5" step="0.05">
        </label>
        <label class="field"><span>Размер<output></output></span>
          <input name="size" type="range" min="0.7" max="1.35" step="0.05">
        </label>
      </section>`;
    const root = pane.querySelector('.cat-pane');
    const field = (key) => root.querySelector('[name="' + key + '"]');
    const canvas = root.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const resetColors = root.querySelector('[data-colors]');
    let actor,
      action = 'walk',
      time = 0,
      distance = 0,
      last = 0;

    function refresh() {
      for (const key of ['name', 'breed', 'temper', 'size', 'activity']) {
        const control = field(key);
        if (control.value !== String(current[key])) control.value = current[key];
        if (control.type === 'range') {
          const percent = Math.round(control.value * 100) + '%';
          control.parentNode.querySelector('output').value = percent;
          control.setAttribute('aria-valuetext', percent);
        }
      }
      const coats = breeds[current.breed].coats;
      root.querySelector('[data-coats]').style.display = coats ? '' : 'none';
      if (coats) {
        const control = field('coat');
        control.replaceChildren(new Option('Свой окрас', ''));
        for (const [id, coat] of Object.entries(coats))
          control.add(
            new Option(
              coat.name,
              id,
              false,
              Object.keys(channels).every((k) => current.colors[k] === coat.colors[k]),
            ),
          );
      }
      for (const key of Object.keys(channels)) field(key).value = current.colors[key];
      resetColors.disabled = Object.keys(channels).every(
        (k) => current.colors[k] === breeds[current.breed].colors[k],
      );
      actor = win.BayRigs.create(model, { actor: 'cat', pet: current }, win.previewState);
    }
    function change(patch) {
      current = { ...current, ...patch };
      refresh();
      save(current);
    }
    for (const [key, preset] of Object.entries(breeds)) field('breed').add(new Option(preset.name, key));
    for (const [key, name] of Object.entries(tempers)) field('temper').add(new Option(name, key));
    for (const [key, name] of Object.entries(channels)) {
      const label = document.createElement('label');
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.name = key;
      picker.oninput = () => change({ colors: { ...current.colors, [key]: picker.value } });
      label.append(picker, name);
      root.querySelector('.cat-palette').append(label);
    }
    field('breed').onchange = ({ target }) =>
      change({ breed: target.value, colors: { ...breeds[target.value].colors } });
    field('coat').onchange = ({ target }) => {
      if (target.value) change({ colors: { ...breeds[current.breed].coats[target.value].colors } });
    };
    field('name').oninput = ({ target }) => change({ name: target.value });
    field('temper').onchange = ({ target }) => change({ temper: target.value });
    for (const key of ['size', 'activity'])
      field(key).oninput = ({ target }) => change({ [key]: target.valueAsNumber });
    root.querySelector('[data-reset]').onclick = () =>
      change({ ...defaults, colors: { ...breeds[defaults.breed].colors } });
    resetColors.onclick = () => change({ colors: { ...breeds[current.breed].colors } });

    const actions = root.querySelector('.cat-actions');
    for (const [key, name] of Object.entries(poses)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name;
      button.dataset.action = key;
      button.setAttribute('aria-pressed', String(key === action));
      button.onclick = () => {
        action = key;
        time = distance = 0;
        for (const item of actions.children) item.setAttribute('aria-pressed', String(item === button));
      };
      actions.append(button);
    }
    refresh();
    function animate(now) {
      if (!root.isConnected) return;
      requestAnimationFrame(animate);
      if (now - last < 1000 / 30 || !canvas.offsetWidth) return;
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      const walking = action === 'walk' ? 1 : 0;
      time += dt;
      distance += dt * walking * 46 * current.activity;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.translate(275, 286);
      ctx.scale(3.9, 3.9);
      const pose = { x: 0, y: 0, direction: 1, walking, distance, t: time, beat: 1, action };
      actor.draw(ctx, win.previewState, pose, time, dt, {});
      ctx.restore();
    }
    requestAnimationFrame(animate);
  }
  return { render };
})();

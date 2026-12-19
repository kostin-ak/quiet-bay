'use strict';
window.RigClips = (() => {
  const endpoints = () => [
    [0, 0, 0, 0],
    [1, 0, 0, 0],
  ];
  // Match the smoothstep easing used by BayRigs when inserting an in-between pose.
  function poseAt(frames, t) {
    let i = 1;
    while (i < frames.length - 1 && frames[i][0] < t) i++;
    const a = frames[i - 1],
      b = frames[i];
    const u = (t - a[0]) / (b[0] - a[0]);
    const f = u * u * (3 - 2 * u);
    return [t, ...[1, 2, 3].map((j) => +(a[j] + f * (b[j] - a[j])).toFixed(4))];
  }

  function render(holder, ctx) {
    const { profile, state, labels } = ctx;
    const clips = profile.clips || {};
    const keys = Object.keys(clips);
    const key = keys.find((k) => state.action === 'clip_' + k);
    const clip = key && clips[key];
    const bones = [...new Set(['body', ...ctx.bones])];
    const bone = bones.includes(state.bone) ? state.bone : 'body';
    const root = document.createElement('section');
    root.className = 'rigClips';
    holder.replaceChildren(root);
    root.innerHTML = `
      <style>
        .rigClips .row {gap:5px}
        .rigClips .row > * {min-width:0}
        .rigClips button {padding:7px 5px;font-size:12px}
        .rigClips .rcFrames {display:flex;flex-wrap:wrap;gap:4px;max-height:118px;overflow:auto;margin:8px 0}
        .rigClips .rcFrames button {font-variant-numeric:tabular-nums;min-width:48px}
        .rigClips button[aria-pressed=true] {border-color:var(--mint);color:var(--mint);background:#1b393d}
        .rigClips .rcValues input {padding:7px 4px}
        .rigClips h4 {margin:14px 0 6px}
      </style>
      <label class="field">Анимация<select id="rcClip"></select></label>
      <div class="row">
        <button id="rcCreate" type="button" class="primary">+ Создать</button>
        <button id="rcCopy" type="button">Копия</button>
        <button id="rcDelete" type="button">Удалить</button>
      </div>
      <div class="hint" id="rcHint"></div>`;
    const el = (id) => root.querySelector('#rc' + id);
    function update(patch, changed = false) {
      Object.assign(state, { playing: false }, patch);
      if (changed) ctx.commit();
      ctx.refresh();
    }
    function create(copy) {
      let n = 1;
      while (Object.hasOwn(clips, 'take' + n)) n++;
      const id = 'take' + n;
      const next = copy ? structuredClone(clip) : { seconds: 2, bones: { [bone]: endpoints() } };
      next.title = copy ? (clip.title || key).slice(0, 52) + ' · копия' : 'Движение ' + n;
      profile.clips = { ...clips, [id]: next };
      update({ action: 'clip_' + id, progress: copy ? state.progress : 0.5, bone }, true);
      holder.ownerDocument.getElementById('rcTitle')?.select();
    }
    const select = el('Clip');
    if (!clip) select.add(new Option(keys.length ? 'Выберите клип' : 'Нет своих клипов', ''));
    for (const k of keys) select.add(new Option(clips[k].title || k, k));
    select.value = key || '';
    select.disabled = !keys.length;
    select.onchange = () => {
      if (select.value) update({ action: 'clip_' + select.value, progress: 0 });
    };
    el('Create').disabled = keys.length >= 48;
    el('Copy').disabled = !clip || keys.length >= 48;
    el('Delete').disabled = !clip;
    el('Create').onclick = () => create(false);
    el('Copy').onclick = () => create(true);
    el('Delete').onclick = () => {
      delete clips[key];
      const first = Object.keys(clips)[0];
      if (!first) delete profile.clips;
      update({ action: first ? 'clip_' + first : 'walk', progress: 0 }, true);
    };
    if (!clip) {
      el('Hint').textContent = 'Создайте клип, выберите кость и добавьте ключевой кадр на шкале времени.';
      return;
    }
    if (keys.length >= 48) el('Hint').textContent = 'В модели уже 48 клипов.';
    root.insertAdjacentHTML(
      'beforeend',
      `
      <label class="field">Название<input id="rcTitle" maxlength="60" autocomplete="off"></label>
      <div class="row">
        <label class="field">Длина, с<input type="number" min="0.15" max="120" step="any" id="rcSeconds"></label>
        <button type="button" id="rcPreview"></button>
      </div>
      <label class="field">Кость<select id="rcBone"></select></label>
      <h4>Ключевые кадры</h4>
      <div class="rcFrames" aria-label="Переход к кадру" id="rcFrames"></div>
      <div class="row">
        <button type="button" id="rcAdd">+ Кадр здесь</button>
        <button type="button" id="rcRemove">Убрать кадр</button>
      </div>
      <div class="row rcValues">
        <label class="field">Сдвиг X<input type="number" step="any" id="rcX"></label>
        <label class="field">Сдвиг Y<input type="number" step="any" id="rcY"></label>
        <label class="field">Угол, °<input type="number" step="any" id="rcAngle"></label>
      </div>
      <div class="hint" id="rcHelp"></div>`,
    );
    el('Title').value = clip.title;
    el('Title').onchange = (e) => {
      const title = e.target.value.trim() || clip.title || key;
      e.target.value = title;
      if (title !== clip.title) {
        clip.title = title;
        select.selectedOptions[0].text = title;
        ctx.commit();
      }
    };
    function number(id, initial, min, max, change) {
      const input = el(id);
      input.min = min;
      input.max = max;
      input.value = initial;
      input.onchange = () => {
        const n = input.valueAsNumber;
        input.value = Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : initial;
        if (input.valueAsNumber !== initial) {
          initial = input.valueAsNumber;
          change(initial);
        }
      };
    }
    number('Seconds', clip.seconds, 0.15, 120, (seconds) => {
      clip.seconds = seconds;
      ctx.commit();
      frames.forEach(([t], i) => {
        el('Frames').children[i].textContent = +(t * seconds).toFixed(3) + ' с';
      });
    });
    el('Preview').textContent = state.playing ? 'Пауза' : '▶ Просмотр';
    el('Preview').onclick = () =>
      update({
        playing: !state.playing,
        progress: !state.playing && state.progress >= 1 ? 0 : state.progress,
      });
    for (const b of bones) {
      const name = labels[b] || (b === 'body' ? 'Всё тело' : b);
      el('Bone').add(new Option(name + (clip.bones?.[b] ? ' •' : ''), b));
    }
    el('Bone').value = bone;
    el('Bone').onchange = (e) => update({ bone: e.target.value });
    const frames = clip.bones?.[bone] || [];
    const find = (t) => frames.findIndex((f) => Math.abs(f[0] - t) < 1e-7);
    const index = find(state.progress);
    frames.forEach(([t], i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = +(t * clip.seconds).toFixed(3) + ' с';
      button.title = +(t * 100).toFixed(3) + '%';
      button.setAttribute('aria-pressed', String(!state.playing && i === index));
      button.onclick = () => update({ progress: t });
      el('Frames').append(button);
    });
    el('Add').disabled = frames.length >= 128 || (!state.playing && index >= 0);
    el('Add').onclick = () => {
      const t = state.progress;
      if (find(t) >= 0) return update({});
      const channel = frames.length ? frames : endpoints();
      if (t > 0 && t < 1) {
        const i = channel.findIndex((f) => f[0] > t);
        channel.splice(i, 0, poseAt(channel, t));
      }
      (clip.bones ??= {})[bone] = channel;
      update({ bone }, true);
    };
    el('Remove').disabled = state.playing || index <= 0 || index === frames.length - 1;
    el('Remove').onclick = () => {
      frames.splice(index, 1);
      update({ progress: frames[index - 1][0] }, true);
    };
    const frame = frames[index] || poseAt(frames.length ? frames : endpoints(), state.progress);
    for (const [i, id] of ['X', 'Y', 'Angle'].entries()) {
      const limit = i === 2 ? (bone === 'body' ? 90 : 360) : 150;
      number(id, frame[i + 1], -limit, limit, (n) => {
        frame[i + 1] = n;
        ctx.commit();
      });
      el(id).disabled = state.playing || index < 0;
    }
    el('Help').textContent = state.playing
      ? 'Для правки поставьте просмотр на паузу.'
      : frames.length >= 128
        ? 'На этой кости уже 128 кадров.'
        : index < 0
          ? 'Добавьте кадр в текущей точке или выберите время выше.'
          : 'Начальный и конечный кадры обязательны. Для плавного повтора задайте им одинаковые значения.';
  }
  return { render };
})();

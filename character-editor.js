'use strict';
window.CharacterEditor = (() => {
  const labels = {
    head: 'Голова',
    arm: 'Рука',
    farArm: 'Дальняя рука',
    wing: 'Крыло',
    tail: 'Хвост',
    ear: 'Ухо',
    neck: 'Шея',
    frontLeg: 'Передняя лапа',
    backLeg: 'Задняя лапа',
    farFrontLeg: 'Дальняя передняя',
    farBackLeg: 'Дальняя задняя',
    body: 'Корпус',
  };
  const tabs = { bones: 'Скелет', look: 'Окрас', motion: 'Анимация', habits: 'Поведение' };
  const fixed = { idle: 'Покой', walk: 'Ходьба', look: 'Осмотреться', sniff: 'Принюхаться', jump: 'Прыжок' };
  const num = (v) => Math.round(v * 100) / 100;
  const parts = 'path,circle,ellipse,rect';
  function open(win, id, save) {
    if (document.getElementById('designer')) return;
    const rigs = win.BayRigs,
      models = rigs.models;
    const box = document.createElement('dialog');
    box.id = 'designer';
    box.setAttribute('aria-label', 'Редактор персонажей');
    box.innerHTML = `
    <div class="dTop"><strong>Персонажи</strong><select id="dSelect" aria-label="Исходная модель"></select>
    <button id="dUndo" title="Отменить Ctrl+Z">↶</button><button id="dRedo" title="Повторить Ctrl+Y">↷</button>
    <div class="grow"></div><button id="dDownload">Скачать .baychar</button><button id="dClose">Закрыть</button></div>
    <div class="dBody"><div class="dScene">
    <div class="dTools"><select id="dSeason" aria-label="Сезон"></select><select id="dWeather" aria-label="Погода"></select>
    <label class="switch"><input id="dJoints" type="checkbox" checked>Суставы</label>
    <div class="grow"></div><button id="dZoomOut">−</button><button id="dFit" title="Вписать">100%</button><button id="dZoomIn">＋</button></div>
    <div class="dStage"><canvas></canvas><span class="dHint"></span></div>
    <div class="dTime"><button id="dPlay" aria-label="Пуск и пауза"></button>
    <select id="dAction" aria-label="Движение"></select><input id="dSeek" type="range" min="0" max="1" step=".001" aria-label="Позиция"><output></output></div></div>
    <div class="dSide"><div class="dTabs"></div><label class="dName">Имя<input maxlength="48" id="dName"></label><div class="dFields"></div></div></div>
    <div class="dBottom"><span class="dStatus" role="status"></span><button id="dSave" hidden>Обновить</button><button id="dCopy" class="primary">Сохранить копию</button></div>`;
    document.body.append(box);
    const q = (s) => box.querySelector(s),
      by = (id) => q('#d' + id);
    const panel = q('.dFields'),
      canvas = q('canvas'),
      c = canvas.getContext('2d');
    const state = {
      action: 'idle',
      playing: false,
      progress: 0,
      month: 7,
      weather: 'clear',
      part: 0,
      bone: 'head',
    };
    let mode = 'bones',
      source,
      root,
      profile,
      actor,
      model,
      sample,
      baseline,
      undo = [],
      redo = [],
      revision = '',
      dirty = false;
    let zoom = 1,
      panX = 0,
      panY = 0,
      drag = null,
      frame,
      needs = true,
      busy = false;
    const joints = [],
      paths = [];
    const inspect = {
      neutral: true,
      joint(name, m, parent) {
        joints.push({ name, m, parent });
      },
      shape(index, path, m, fill, stroke, width) {
        paths.push({ index, path, m, fill, stroke, width });
      },
    };
    const select = (el, list, v) => {
      el.replaceChildren();
      for (const [k, name] of list) el.add(new Option(name, k, false, String(k) === String(v)));
    };
    const status = (text, error = false) => {
      q('.dStatus').textContent = text;
      q('.dStatus').classList.toggle('bad', error);
    };
    const xml = () => {
      let meta = root.querySelector('metadata');
      if (!meta) {
        meta = root.ownerDocument.createElementNS(root.namespaceURI, 'metadata');
        root.prepend(meta);
      }
      meta.textContent = JSON.stringify(profile);
      return new XMLSerializer().serializeToString(root);
    };
    function read(svg) {
      root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
      profile = JSON.parse(root.querySelector('metadata')?.textContent || '{}');
      by('Name').value = root.getAttribute('data-name');
    }
    const clip = () => profile.clips?.[state.action.slice(5)];
    const seconds = () =>
      clip()?.seconds ||
      (state.action === 'walk'
        ? ((profile.stride || 46) * (profile.scale || 1)) / (profile.speed || 85)
        : profile.period || 3);
    function compile() {
      const svg = xml();
      model = rigs.parse(svg);
      sample = {
        ...win.previewState,
        month: state.month,
        date: new Date(2026, state.month - 1, 15, 12),
        kind: state.weather,
        climate: state.month === 1 ? -9 : state.month === 7 ? 24 : 11,
        wind: 2,
        gust: 3,
        night: 0,
        ground: 0,
        pack: 0,
        frozen: false,
        holiday: 'none',
      };
      actor = rigs.create(
        model,
        { actor: model.id, inspect, pet: { breed: state.breed }, canTrack: false },
        sample,
      );
      needs = true;
      return svg;
    }
    function changed() {
      dirty = baseline !== revision;
      by('Undo').disabled = !undo.length;
      by('Redo').disabled = !redo.length;
      by('Save').hidden = !source.id.startsWith('own_');
      by('Save').disabled = !dirty;
      status(
        dirty
          ? 'Изменения в редакторе ещё не сохранены'
          : by('Save').hidden
            ? 'Оригинал защищён. Сохраните свою версию отдельной копией.'
            : 'Ваша модель · можно обновить или сделать ещё одну копию',
      );
    }
    function commit() {
      try {
        const next = compile();
        if (next !== revision) {
          undo.push(revision);
          if (undo.length > 60) undo.shift();
          redo = [];
          revision = next;
        }
        changed();
      } catch (e) {
        dirty = true;
        status(e.message, true);
      }
    }
    function history(from, to) {
      if (!from.length) return;
      to.push(revision);
      revision = from.pop();
      read(revision);
      if (!profile.breeds?.[state.breed]) state.breed = profile.pet?.breed;
      changed();
      refresh();
    }
    function reset() {
      zoom = 1;
      panX = panY = 0;
      needs = true;
    }
    function load(m) {
      source = m;
      read(m.svg);
      Object.assign(state, {
        action: 'idle',
        progress: 0,
        playing: false,
        part: 0,
        bone: m.bones.has('head') ? 'head' : [...m.bones][0],
        breed: profile.pet?.breed,
      });
      select(
        by('Select'),
        [...models].map(([k, v]) => [k, v.name]),
        m.id,
      );
      undo = [];
      redo = [];
      reset();
      baseline = revision = xml();
      changed();
      refresh();
    }
    const allow = () => !busy && (!dirty || confirm('Закрыть эту версию без сохранения?'));
    function close() {
      if (allow()) box.close();
    }
    box.oncancel = (e) => {
      e.preventDefault();
      close();
    };
    const before = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', before);
    box.onclose = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('beforeunload', before);
      box.remove();
    };
    by('Select').onchange = (e) => {
      if (allow()) load(models.get(e.target.value));
      else e.target.value = source.id;
    };
    by('Undo').onclick = () => history(undo, redo);
    by('Redo').onclick = () => history(redo, undo);
    by('Close').onclick = close;
    by('Name').oninput = (e) => {
      root.setAttribute('data-name', e.target.value.trim());
      commit();
    };
    function candidate(copy) {
      const draft = rigs.parse(xml());
      if (!copy) return draft;
      const clone = root.cloneNode(true);
      clone.setAttribute('data-id', 'own_' + crypto.randomUUID().replaceAll('-', '').slice(0, 16));
      if (draft.name === source.name) clone.setAttribute('data-name', draft.name.slice(0, 39) + ' · копия');
      const meta = clone.querySelector('metadata');
      meta.textContent = JSON.stringify({ ...profile, species: profile.species || source.id });
      return rigs.parse(new XMLSerializer().serializeToString(clone));
    }
    async function persist(copy) {
      if (busy) return;
      busy = true;
      try {
        const m = candidate(copy);
        box.inert = true;
        const result = await save(m.svg, copy ? undefined : source.svg);
        load(result);
        status('Сохранено в галерее. Нажмите «Применить» в Студии для обновления обоев.');
      } catch (e) {
        status(e.message, true);
      } finally {
        box.inert = false;
        busy = false;
      }
    }
    by('Copy').onclick = () => persist(true);
    by('Save').onclick = () => persist(false);
    by('Download').onclick = async () => {
      try {
        const m = candidate(dirty && !source.id.startsWith('own_'));
        const res = await fetch('/api/export', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Bay-Token': new URLSearchParams(location.search).get('token'),
          },
          body: JSON.stringify({ svg: m.svg }),
        });
        if (!res.ok) throw Error('Для экспорта правок откройте новую Студию через ярлык.');
        const link = document.createElement('a');
        link.download = m.id + '.baychar';
        link.href = URL.createObjectURL(await res.blob());
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      } catch (e) {
        status(e.message, true);
      }
    };
    function actions() {
      const a = { ...fixed };
      if (profile.kind === 'person') a.wave = 'Помахать';
      if ((profile.species || source.id) === 'stag') a.drink = 'Водопой';
      for (const k of Object.keys(profile.poses || {}))
        a[k] = { sit: 'Сесть', sleep: 'Спать', groom: 'Умываться' }[k] || k;
      if (profile.breeds) a.pounce = 'Игровой прыжок';
      for (const [key, v] of model.clips) a[key] = v.title;
      return a;
    }
    function bonesPanel() {
      const nodes = Array.from(root.querySelectorAll('[data-bone]'));
      const node = nodes.find((el) => el.dataset.bone === state.bone) || nodes[0];
      state.bone = node.dataset.bone;
      panel.innerHTML =
        '<h3>Центр вращения</h3><select id="dBone"></select><p class="hint">Перетащите точку на рисунке или введите координаты сустава. Начало координат находится под лапами.</p><div class="row"><label class="field">X<input type="number" id="dX" step=".1"></label><label class="field">Y<input type="number" id="dY" step=".1"></label></div><h3>Части тела</h3><div class="dList"></div><button id="dNewJoint">Привязать деталь к новой кости</button><p class="hint">Сначала выберите деталь на вкладке «Окрас». Для новой кости можно создать движение во вкладке «Анимация».</p>';
      const options = [...model.bones].map((k) => [k, labels[k] || k]);
      select(by('Bone'), options, state.bone);
      by('Bone').onchange = (e) => {
        state.bone = e.target.value;
        refresh();
      };
      for (const [k, v] of options) {
        const b = document.createElement('button');
        b.textContent = v;
        b.setAttribute('aria-pressed', k === state.bone);
        b.onclick = () => {
          state.bone = k;
          refresh();
        };
        q('.dList').append(b);
      }
      const [x, y] = node.dataset.pivot.split(/[ ,]+/).map(Number);
      by('X').value = x;
      by('Y').value = y;
      by('X').onchange = by('Y').onchange = () => {
        node.dataset.pivot = [by('X').valueAsNumber, by('Y').valueAsNumber].join(' ');
        commit();
      };
      by('NewJoint').onclick = () => {
        const part = root.querySelectorAll(parts)[state.part];
        if (!part) return;
        let i = 1;
        while (model.bones.has('joint' + i)) i++;
        state.bone = 'joint' + i;
        const g = root.ownerDocument.createElementNS(root.namespaceURI, 'g');
        g.dataset.bone = state.bone;
        g.dataset.pivot = node.dataset.pivot;
        part.before(g);
        g.append(part);
        commit();
        refresh();
      };
    }
    function habitsPanel() {
      panel.innerHTML =
        '<h3>Характер и движение</h3><label class="field">Характер<select id="dTemper"></select></label>';
      select(
        by('Temper'),
        Object.entries({
          auto: 'По сезону',
          wary: 'Осторожный',
          calm: 'Спокойный',
          curious: 'Любопытный',
          bold: 'Смелый',
        }),
        profile.temper || 'auto',
      );
      by('Temper').onchange = (e) => {
        profile.temper = e.target.value;
        delete profile.temperament;
        commit();
      };
      for (const [key, title, min, max, step, start] of [
        ['scale', 'Размер', 0.4, 2, 0.05, 1],
        ['speed', 'Скорость', 10, 300, 1, 85],
        ['stride', 'Длина шага', 8, 160, 1, 46],
        ['swing', 'Размах, °', 0, 70, 1, 24],
        ['lift', 'Подъём', 0, 15, 0.5, 2],
        ['print', 'Размер следа', 0, 7, 0.1, 2.4],
        ['period', 'Цикл покоя, с', 0.4, 10, 0.1, 3],
        ['alertness', 'Чуткость', 0.1, 3, 0.1, 1],
      ]) {
        const field = document.createElement('label');
        field.className = 'field';
        field.innerHTML =
          '<span>' + title + '<output></output></span><input type="range" id="d_' + key + '">';
        const input = field.lastChild;
        Object.assign(input, { min, max, step, value: profile[key] ?? start });
        field.querySelector('output').value = input.value;
        input.oninput = () => {
          profile[key] = input.valueAsNumber;
          field.querySelector('output').value = input.value;
          commit();
        };
        panel.append(field);
      }
      panel.insertAdjacentHTML('beforeend', '<h3>Повадки на остановках</h3>');
      for (const [k, v] of Object.entries(actions())) {
        if (['walk', 'idle', 'jump'].includes(k)) continue;
        const el = document.createElement('label');
        el.className = 'switch';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = profile.habits?.includes(k);
        cb.onchange = () => {
          profile.habits = cb.checked
            ? [...(profile.habits || []), k]
            : profile.habits.filter((x) => x !== k);
          commit();
        };
        el.append(cb, v);
        panel.append(el);
      }
    }
    function refresh() {
      try {
        compile();
      } catch (e) {
        status(e.message, true);
        return;
      }
      const opts = actions();
      if (!Object.hasOwn(opts, state.action)) state.action = 'idle';
      select(by('Action'), Object.entries(opts), state.action);
      const ctx = { root, profile, state, bones: [...model.bones], labels, commit, refresh };
      const top = panel.scrollTop;
      panel.replaceChildren();
      if (mode === 'bones') bonesPanel();
      if (mode === 'look') RigLook.render(panel, ctx);
      if (mode === 'motion') RigClips.render(panel, ctx);
      if (mode === 'habits') habitsPanel();
      panel.scrollTop = top;
      for (const b of q('.dTabs').children) b.setAttribute('aria-pressed', mode === b.dataset.mode);
      q('.dHint').textContent = {
        bones: 'Потяните сустав для правки · фон для перемещения',
        look: 'Нажмите на деталь, чтобы изменить цвет',
        motion: 'Потяните сустав, чтобы записать позу в текущий кадр',
        habits: 'Сравнивайте движения при разной скорости',
      }[mode];
      by('Play').textContent = state.playing ? 'Ⅱ' : '▶';
      needs = true;
    }
    for (const [k, v] of Object.entries(tabs)) {
      const b = document.createElement('button');
      b.textContent = v;
      b.dataset.mode = k;
      b.onclick = () => {
        mode = k;
        panel.scrollTop = 0;
        by('Joints').checked = k === 'bones' || k === 'motion';
        if (k === 'bones' || k === 'look') {
          state.action = 'idle';
          state.playing = false;
        }
        if (k === 'motion') {
          state.action = model.clips.keys().next().value || 'idle';
          state.playing = false;
          state.progress = 0.5;
        }
        if (k === 'habits') {
          state.action = 'walk';
          state.playing = true;
        }
        refresh();
      };
      q('.dTabs').append(b);
    }
    select(
      by('Season'),
      [
        [1, 'Зима'],
        [4, 'Весна'],
        [7, 'Лето'],
        [10, 'Осень'],
      ],
      state.month,
    );
    select(
      by('Weather'),
      [
        ['clear', 'Ясно'],
        ['rain', 'Дождь'],
        ['snow', 'Снег'],
        ['storm', 'Гроза'],
      ],
      state.weather,
    );
    by('Season').onchange = (e) => {
      state.month = +e.target.value;
      refresh();
    };
    by('Weather').onchange = (e) => {
      state.weather = e.target.value;
      refresh();
    };
    by('Action').onchange = (e) => {
      state.action = e.target.value;
      state.progress = 0;
      state.playing = true;
      refresh();
    };
    by('Joints').onchange = () => (needs = true);
    by('Play').onclick = () => {
      state.playing = !state.playing;
      refresh();
    };
    by('Seek').oninput = (e) => {
      state.progress = e.target.valueAsNumber;
      state.playing = false;
      needs = true;
      by('Play').textContent = '▶';
    };
    by('Seek').onchange = refresh;
    function scaleAt(f, x = canvas.clientWidth / 2, y = canvas.clientHeight / 2) {
      const z = Math.max(0.35, Math.min(12, zoom * f));
      panX = (x - canvas.clientWidth / 2) * (1 - z / zoom) + (panX * z) / zoom;
      panY = (y - canvas.clientHeight / 2) * (1 - z / zoom) + (panY * z) / zoom;
      zoom = z;
      needs = true;
    }
    by('Fit').onclick = reset;
    by('ZoomIn').onclick = () => scaleAt(1.25);
    by('ZoomOut').onclick = () => scaleAt(0.8);
    canvas.onwheel = (e) => {
      e.preventDefault();
      scaleAt(
        Math.exp(-Math.sign(e.deltaY) * Math.min(0.5, Math.abs(e.deltaY) * (e.deltaMode ? 0.07 : 0.0018))),
        e.offsetX,
        e.offsetY,
      );
    };
    const point = (e, m) =>
      new DOMPoint(
        (e.offsetX * canvas.width) / canvas.clientWidth,
        (e.offsetY * canvas.height) / canvas.clientHeight,
      ).matrixTransform(m.inverse());
    const hit = (e) =>
      joints.find(
        (j) =>
          Math.hypot(
            j.m.e - (e.offsetX * canvas.width) / canvas.clientWidth,
            j.m.f - (e.offsetY * canvas.height) / canvas.clientHeight,
          ) <
          (14 * canvas.width) / canvas.clientWidth,
      );
    canvas.onpointerdown = (e) => {
      if (e.button > 1) return;
      canvas.setPointerCapture(e.pointerId);
      const j = e.button === 0 && by('Joints').checked && hit(e);
      drag = { x: e.clientX, y: e.clientY, panX, panY };
      if (j) {
        state.bone = j.name;
        state.playing = false;
        if (mode === 'motion' && clip()) {
          drag.channel = j.name;
          drag.m = j.parent;
          drag.origin = point(e, j.parent);
        }
        if (mode === 'bones') {
          const node = [...root.querySelectorAll('[data-bone]')].find((n) => n.dataset.bone === j.name);
          Object.assign(drag, {
            node,
            m: j.m,
            pivot: node.dataset.pivot.split(/[ ,]+/).map(Number),
            origin: point(e, j.m),
          });
        }
        refresh();
      } else if (mode === 'look' && e.button === 0) {
        for (const part of paths.slice().reverse()) {
          const p = point(e, part.m);
          c.lineWidth = part.width || 1;
          if (
            (part.fill && c.isPointInPath(part.path, p.x, p.y)) ||
            (part.stroke && c.isPointInStroke(part.path, p.x, p.y))
          ) {
            drag.part = part.index;
            break;
          }
        }
      }
    };
    canvas.onpointermove = (e) => {
      canvas.style.cursor = drag
        ? 'grabbing'
        : by('Joints').checked && hit(e)
          ? 'move'
          : mode === 'look'
            ? 'crosshair'
            : 'grab';
      if (!drag) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) < 3 && !drag.moved) return;
      drag.moved = true;
      if (drag.channel) {
        const data = clip();
        if (!data) return;
        if (!drag.keyframe) {
          const rows = ((data.bones ??= {})[drag.channel] ??= [
            [0, 0, 0, 0],
            [1, 0, 0, 0],
          ]);
          const t = state.progress;
          let row = rows.find((r) => Math.abs(r[0] - t) < 1e-7);
          if (!row) {
            if (rows.length >= 128) return status('Достигнут предел в 128 кадров на кость', true);
            const i = rows.findIndex((r) => r[0] > t),
              a = rows[i - 1],
              b = rows[i];
            const u = (t - a[0]) / (b[0] - a[0]),
              f = u * u * (3 - 2 * u);
            row = [t, ...[1, 2, 3].map((k) => num(a[k] + (b[k] - a[k]) * f))];
            rows.splice(i, 0, row);
          }
          drag.keyframe = row;
          drag.start = row.slice();
        }
        const local = point(e, drag.m);
        drag.keyframe[1] = num(Math.max(-150, Math.min(150, drag.start[1] + local.x - drag.origin.x)));
        drag.keyframe[2] = num(Math.max(-150, Math.min(150, drag.start[2] + local.y - drag.origin.y)));
        compile();
      } else if (drag.node) {
        const p = point(e, drag.m);
        const x = num(drag.pivot[0] + p.x - drag.origin.x),
          y = num(drag.pivot[1] + p.y - drag.origin.y);
        drag.node.dataset.pivot = x + ' ' + y;
        by('X').value = x;
        by('Y').value = y;
        compile();
      } else {
        panX = drag.panX + dx;
        panY = drag.panY + dy;
      }
      needs = true;
    };
    canvas.onlostpointercapture = () => {
      if (drag?.node && drag.moved) commit();
      if (drag?.keyframe) {
        commit();
        refresh();
      }
      if (drag?.part != null && !drag.moved) {
        state.part = drag.part;
        refresh();
      }
      drag = null;
    };
    box.onkeydown = (e) => {
      if (e.ctrlKey && e.code === 'KeyS') {
        e.preventDefault();
        persist(!source.id.startsWith('own_'));
        return;
      }
      if (e.target.closest('input,select,textarea')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        by('Play').click();
      }
      if (e.ctrlKey && ['KeyZ', 'KeyY'].includes(e.code)) {
        e.preventDefault();
        by(e.code === 'KeyY' || e.shiftKey ? 'Redo' : 'Undo').click();
      }
    };
    let last = 0;
    function draw(now) {
      if (!box.open) return;
      frame = requestAnimationFrame(draw);
      const w = canvas.clientWidth,
        h = canvas.clientHeight,
        dpr = Math.min(2, devicePixelRatio);
      if (!w || !h || !actor) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        needs = true;
      }
      if (!needs && (!state.playing || now - last < 30)) {
        if (!state.playing) last = now;
        return;
      }
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      needs = false;
      const duration = seconds();
      if (state.playing) state.progress = (state.progress + dt / duration) % 1;
      const t = state.progress * duration;
      by('Seek').value = state.progress;
      q('.dTime output').value = t.toFixed(2) + ' / ' + duration.toFixed(2) + ' с';
      by('Fit').textContent = Math.round(zoom * 100) + '%';
      const scale = zoom * Math.min((w * 0.77) / model.width, (h * 0.73) / model.height);
      const x = w / 2 + panX,
        y = h / 2 + panY + (model.height * scale) / 2;
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.save();
      c.scale(dpr, dpr);
      const spacing = scale * 10 * 2 ** Math.ceil(Math.log2(32 / (scale * 10)));
      c.strokeStyle = '#e1f6ff12';
      c.beginPath();
      for (let i = x % spacing; i < w; i += spacing) {
        c.moveTo(i, 0);
        c.lineTo(i, h);
      }
      for (let i = y % spacing; i < h; i += spacing) {
        c.moveTo(0, i);
        c.lineTo(w, i);
      }
      c.stroke();
      c.strokeStyle = '#9fd5dd66';
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.stroke();
      c.translate(x, y);
      c.scale(scale, scale);
      joints.length = paths.length = 0;
      inspect.neutral = state.action === 'idle' && !state.playing;
      actor.draw(
        c,
        sample,
        {
          x: 0,
          y: 0,
          action: state.action,
          walking: +(state.action === 'walk'),
          distance: t * (profile.speed || 85),
          jump: state.action === 'jump' ? 12 * Math.sin(Math.PI * state.progress) : 0,
          age: t,
          beat: 1,
        },
        t,
        dt,
        {},
      );
      c.restore();
      if (mode === 'look') {
        const part = paths.find((p) => p.index === state.part);
        if (part) {
          c.save();
          c.setTransform(part.m);
          c.strokeStyle = '#7fffe2';
          c.lineWidth = (2 * dpr) / Math.hypot(part.m.a, part.m.b);
          c.stroke(part.path);
          c.restore();
        }
      }
      if (by('Joints').checked) {
        const anchor = { e: x * dpr, f: (y - model.height * 0.37 * scale) * dpr };
        c.lineWidth = 1.7 * dpr;
        c.strokeStyle = '#86f9e4c0';
        for (const { name, m } of joints) {
          const parent =
            joints.find((j) => j.name === (name === 'ear' ? 'head' : name === 'head' ? 'neck' : ''))?.m ||
            anchor;
          c.beginPath();
          c.moveTo(parent.e, parent.f);
          c.lineTo(m.e, m.f);
          c.stroke();
        }
        for (const { name, m } of joints) {
          c.beginPath();
          c.arc(m.e, m.f, (state.bone === name ? 8 : 6) * dpr, 0, Math.PI * 2);
          c.fillStyle = state.bone === name ? '#ffc881' : '#82fbe2';
          c.fill();
          c.strokeStyle = '#162c3f';
          c.lineWidth = 2 * dpr;
          c.stroke();
        }
      }
    }
    box.showModal();
    load(models.get(id) || models.values().next().value);
    frame = requestAnimationFrame(draw);
  }
  return { open };
})();

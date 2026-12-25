'use strict';
(() => {
  const get = (id) => document.getElementById(id);
  const frame = get('preview');
  const token = new URLSearchParams(location.search).get('token');
  const inherit = Symbol('inherit');
  const inheritedOption = '__inherit__';
  const changes = new Map();
  let stored = {}, monitors = [], screenId = '*', scenario = '', demo = '', catalog = [], catalogLoaded = false;
  let connected = false, busy = false, requestVersion = 0, feedback = '', feedbackError = false, previewTimer;

  const months = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const monthOptions = months.map((label, i) => [i + 1, label]);
  const weather = [['clear', 'Ясно'], ['clouds', 'Облачно'], ['fog', 'Туман'], ['rain', 'Дождь'], ['snow', 'Снег'], ['storm', 'Гроза']];
  const holidays = [['none', 'Без праздника'], ['winter', 'Новый год и Рождество'], ['easter', 'Пасха'], ['hearts', 'День влюблённых'],
    ['kites', 'День воздушных змеев'], ['pumpkins', 'Хэллоуин'], ['fireworks', 'Вечерний салют']];
  const enabled = [[true, 'Включены'], [false, 'Выключены']];
  const yesNo = [[true, 'Да'], [false, 'Нет']];
  const hours = Array.from({ length: 24 }, (_, hour) => [hour, String(hour).padStart(2, '0') + ':00']);
  const fields = {
    season: ['Месяц', 0, [[0, 'По календарю'], ...monthOptions]],
    forecast: ['Погода', 'auto', [['auto', 'По местной погоде'], ...weather]],
    hour: ['Освещение', -1, [[-1, 'По местному времени'], ...hours]],
    festival: ['Праздник', 'auto', [['auto', 'По календарю'], ...holidays]],
    view: ['Вид', 'auto', [['auto', 'Автоматически'], ['normal', 'Обычный'], ['mirror', 'Зеркальный']]],
    frequency: ['Частота сценариев', 100],
    interactive: ['Реакции на курсор', true, enabled],
    happenings: ['Сценарии', true, enabled],
  };
  const defaults = Object.fromEntries(Object.entries(fields).map(([key, [, value]]) => [key, value]));
  const numericOps = [['eq', '='], ['ne', '≠'], ['lt', '<'], ['gt', '>'], ['lte', '≤'], ['gte', '≥']];
  const categoryOps = [['eq', 'Совпадает'], ['ne', 'Отличается']];
  const conditionFields = {
    month: { label: 'Месяц', values: monthOptions, default: 1, numeric: true },
    hour: { label: 'Час', values: hours, default: 12, numeric: true },
    kind: { label: 'Погода', values: weather, default: 'clear' },
    wind: { label: 'Ветер, м/с', min: 0, default: 5, step: 'any', numeric: true },
    night: { label: 'Темнота', min: 0, max: 1, default: 0.5, step: 'any', numeric: true },
    ground: { label: 'Снег на земле', min: 0, max: 1, default: 0.5, step: 'any', numeric: true },
    climate: { label: 'Температура, °C', default: 0, step: 'any', numeric: true },
    holiday: { label: 'Праздник', values: holidays, default: 'winter' },
    frozen: { label: 'Озеро замёрзло', values: yesNo, default: true },
  };
  const demos = {
    shovel: { season: 12, hour: 14, forecast: 'snow' },
    seeds: { season: 12, hour: 13 }, tea: { season: 3, hour: 9 },
    lookout: { season: 7, hour: 14 }, lantern: { season: 12, hour: 19 },
    firewood: { season: 12, hour: 18, forecast: 'clouds' },
    fox: { season: 12, hour: 15 },
    hare: { season: 3, hour: 10 },
    chase: { season: 12, hour: 15 },
    train: { season: 12, hour: 17 },
    ducks: { season: 7, hour: 14 },
    fish: { season: 7, hour: 15 },
    balloon: { season: 7, hour: 11 },
    kite: { season: 6, hour: 14, festival: 'kites' },
  };
  const control = Object.create(null);

  function object(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  }
  const equality = (a, b) => a === b || (a !== inherit && b !== inherit && JSON.stringify(a) === JSON.stringify(b));
  function property(source, key) { return Object.hasOwn(source, key) ? source[key] : inherit; }
  function profile(base, id, ops) {
    const edit = ops.get(id);
    const result = { ...object(base[id]) };
    if (edit?.reset) for (const key of Object.keys(fields)) delete result[key];
    for (const [key, v] of edit?.fields || []) {
      const project = result.project ?? (id !== '*' && base['*']?.project);
      if (key === 'rules' && project) {
        result.project = { ...project };
        if (v === inherit) delete result.project.rules;
        else result.project.rules = v;
      } else if (v === inherit) delete result[key];
      else result[key] = v;
    }
    return result;
  }
  function payload(base, ops) {
    const settings = { ...base };
    for (const id of ops.keys()) {
      const result = profile(base, id, ops);
      if (id !== '*' && Object.keys(result).length === 0) delete settings[id];
      else settings[id] = result;
    }
    settings['*'] ??= {};
    return settings;
  }
  const localProfile = () => profile(stored, screenId, changes);
  const allProfile = () => ({ ...defaults, ...profile(stored, '*', changes) });
  const effective = () => {
    const merged = { ...allProfile(), ...(screenId === '*' ? {} : localProfile()) };
    if (merged.project?.rules) merged.rules = merged.project.rules;
    return merged;
  };

  function stage(key, value) {
    const pending = changes.get(screenId);
    const edit = { reset: !!pending?.reset, fields: new Map(pending?.fields) };
    const saved = edit.reset ? inherit : key==='rules' && stored[screenId]?.project
      ? property(stored[screenId].project, key) : property(object(stored[screenId]), key);
    if (equality(value, saved)) edit.fields.delete(key);
    else edit.fields.set(key, value);
    if (edit.reset || edit.fields.size) changes.set(screenId, edit);
    else changes.delete(screenId);
    feedback = '';
  }
  function setStatus(state, text) {
    const badge = get('connection');
    badge.dataset.state = state;
    badge.querySelector('span').textContent = text;
  }
  function actions() {
    get('save').disabled = busy || !connected || changes.size === 0;
    get('discard').disabled = busy || changes.size === 0;
    get('clear-tracks').disabled = busy || !connected;
    get('reset').disabled = busy;
    get('message').dataset.error = String(!!feedback && feedbackError);
    get('message').textContent = busy ? 'Сохранение…' : feedback || (changes.size ? 'Есть несохранённые изменения' : '');
  }
  function optionList(select, pairs) {
    select.replaceChildren(...pairs.map(([value, label]) => new Option(label, value)));
    return select;
  }
  function syncMonitors() {
    const entries = [['*', 'Все экраны'], ...monitors.map(({ id, label }) => [id, label || `Экран ${id}`])];
    if (!entries.some(([id]) => id === screenId)) entries.push([screenId, `Экран ${screenId} · отключён`]);
    optionList(get('monitor'), entries).value = screenId;
    get('profile-note').textContent = screenId === '*'
      ? 'Общие настройки для всех экранов'
      : 'Поля «Как для всех» наследуют общие настройки';
  }

  for (const [key, [label, , values]] of Object.entries(fields)) {
    const field = document.createElement('label');
    field.className = 'field';
    field.textContent = label;
    const input = document.createElement(values ? 'select' : 'input');
    const row = { input };
    control[key] = row;
    if (values) {
      input.addEventListener('change', () => {
        demo = '';
        if (input.value === inheritedOption) stage(key, inherit);
        else stage(key, values.find(([v]) => String(v) === input.value)?.[0] ?? defaults[key]);
        render(false);
      });
      field.append(input);
      get('fields').append(field);
    } else {
      input.type = 'range';
      input.min = '25';
      input.max = '200';
      const output = document.createElement('output');
      output.className = 'range-value';
      const rangeRow = document.createElement('span');
      rangeRow.className = 'range-row';
      rangeRow.append(input, output);
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'quiet field-inherit';
      reset.textContent = 'Как для всех';
      reset.addEventListener('click', () => { demo = ''; stage(key, inherit); render(false); });
      input.addEventListener('input', () => {
        demo = '';
        stage(key, input.valueAsNumber);
        output.textContent = `${input.value}%`;
        reset.disabled = false;
        actions();
        refreshPreview();
      });
      Object.assign(row, { output, reset });
      const group = document.createElement('div');
      field.append(rangeRow);
      group.append(field, reset);
      get('fields').append(group);
    }
  }

  function renderFields() {
    const own = localProfile(), common = allProfile(), settings = effective();
    for (const [key, [, , values]] of Object.entries(fields)) {
      const { input, output, reset } = control[key];
      const useCommon = !Object.hasOwn(own, key);
      if (values) {
        const commonText = values.find(([v]) => String(v) === String(common[key]))?.[1] || 'По умолчанию';
        const options = screenId === '*' ? values : [[inheritedOption, `Как для всех · ${commonText}`], ...values];
        const value = values.some(([v]) => String(v) === String(settings[key])) ? settings[key] : defaults[key];
        optionList(input, options).value = screenId !== '*' && useCommon ? inheritedOption : value;
      } else {
        input.value = settings[key];
        output.textContent = `${input.value}%`;
        reset.hidden = screenId === '*';
        reset.disabled = useCommon;
      }
    }
    const month = Number(settings.season);
    const season = month === 0 ? 0 : month === 12 ? 1 : 1 + Math.floor(month / 3) * 3;
    for (const button of document.querySelectorAll('[data-month]')) button.setAttribute('aria-pressed', String(Number(button.dataset.month) === season));
  }

  function refreshPreview(replay = false) {
    const settings = effective();
    const hasStories=!settings.project || settings.project.layers?.some(layer=>layer.block==='stories');
    if (!hasStories) {
      demo='';
      tabs('land');
    }
    get('rules-tab').disabled=!hasStories;
    document.querySelector('.demos').hidden=!hasStories;
    const sample=demo?{season:Number(settings.season)||new Date().getMonth()+1,hour:13,
      forecast:'clear',festival:'none',...demos[demo],happenings:true}:{};
    clearTimeout(previewTimer);
    previewTimer=setTimeout(()=>{
      const view=frame.contentWindow?.BayEditor;
      if (view) view.set({...settings,...sample},demo||null);
    },replay?0:100);
    get('preview-note').textContent = demo ? `Демонстрация · ${catalog.find(({ id }) => id === demo)?.title || demo}` : 'Текущая обстановка';
    get('end-demo').hidden = !demo;
    for (const button of get('demo-list').children) button.setAttribute('aria-pressed', String(button.dataset.scene === demo));
  }

  function tabs(id) {
    if (get('rules-tab').disabled) id='land';
    for (const key of ['land', 'rules']) {
      const selected = key === id;
      get(`${key}-tab`).setAttribute('aria-selected', String(selected));
      get(`${key}-tab`).tabIndex = selected ? 0 : -1;
      get(`${key}-settings`).hidden = !selected;
    }
  }
  for (const key of ['land', 'rules']) {
    get(`${key}-tab`).addEventListener('click', () => tabs(key));
    get(`${key}-tab`).addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const next = event.key === 'Home' ? 'land' : event.key === 'End' ? 'rules' : key === 'land' ? 'rules' : 'land';
      event.preventDefault();
      tabs(next);
      get(`${next}-tab`).focus();
    });
  }

  function startDemo(id) {
    if (!id) return;
    demo = id;
    scenario = id;
    tabs('rules');
    renderRules();
    refreshPreview(true);
  }
  function readCatalog() {
    let latest;
    try { latest = frame.contentWindow.World?.catalog?.(); } catch { return; }
    if (!Array.isArray(latest) || (catalogLoaded && equality(catalog, latest))) return;
    catalogLoaded = true;
    catalog = latest.filter((entry) => typeof entry.id === 'string');
    if (!catalog.some(({ id }) => id === scenario)) scenario = catalog[0]?.id || '';
    get('catalog-note').hidden = catalog.length > 0;
    get('catalog-note').textContent = 'В пейзаже пока нет доступных сценариев.';
    optionList(get('scenario'), catalog.length ? catalog.map(({ id, title }) => [id, title || id]) : [['', 'Нет сценариев']]);
    get('scenario').disabled = !catalog.length;
    get('demo-list').replaceChildren(...catalog.map(({ id, title }) => {
      const button = document.createElement('button');
      button.className = 'demo';
      button.type = 'button';
      button.dataset.scene = id;
      button.textContent = title || id;
      button.setAttribute('aria-pressed', String(id === demo));
      button.addEventListener('click', () => startDemo(id));
      return button;
    }));
    renderRules();
  }
  frame.addEventListener('load', () => {readCatalog();refreshPreview(true);});

  function currentRule() {
    return { enabled: true, when: [], mode: 'all', cooldown: 0, ...object(object(effective().rules)[scenario]) };
  }
  function setRule(key, value) {
    const rules = { ...object(effective().rules), [scenario]: { ...currentRule(), [key]: value } };
    stage('rules', rules);
    renderRules();
    actions();
    refreshPreview();
  }
  function conditionControl(pairs, value, label) {
    const select = optionList(document.createElement('select'), pairs);
    select.value = String(value);
    select.setAttribute('aria-label', label);
    return select;
  }
  function conditionRow(condition, index, list) {
    const row = document.createElement('div');
    row.className = 'condition-row';
    const { key, op, value } = condition;
    const selectedKey = Object.hasOwn(conditionFields, key) ? key : 'month';
    const spec = conditionFields[selectedKey];
    const operators = spec.numeric ? numericOps : categoryOps;
    const labels = (label) => `${label}, условие ${index + 1}`;
    const keyControl = conditionControl(Object.entries(conditionFields).map(([name, type]) => [name, type.label]), selectedKey, labels('Параметр'));
    const opControl = conditionControl(operators, operators.some(([name]) => name === op) ? op : 'eq', labels('Сравнение'));
    const valueControl = spec.values ? conditionControl(spec.values, value, labels('Значение')) : document.createElement('input');
    if (!spec.values) {
      valueControl.type = 'number';
      valueControl.value = Number.isFinite(value) ? value : spec.default;
      valueControl.step = spec.step;
      valueControl.required = true;
      if (spec.min !== undefined) valueControl.min = spec.min;
      if (spec.max !== undefined) valueControl.max = spec.max;
      valueControl.setAttribute('aria-label', labels('Значение'));
    }
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', labels('Удалить'));
    const update = (entry) => setRule('when', list.map((item, i) => i === index ? entry : item));
    keyControl.addEventListener('change', () => update({ key: keyControl.value, op: 'eq', value: conditionFields[keyControl.value].default }));
    opControl.addEventListener('change', () => update({ ...condition, op: opControl.value }));
    valueControl.addEventListener('change', () => {
      if (!valueControl.checkValidity()) {
        valueControl.setAttribute('aria-invalid', 'true');
        valueControl.reportValidity();
      } else {
        const newValue = spec.values
          ? spec.values.find(([v]) => String(v) === valueControl.value)?.[0] ?? spec.default
          : valueControl.valueAsNumber;
        update({ key: selectedKey, op: opControl.value, value: newValue });
      }
    });
    remove.addEventListener('click', () => setRule('when', list.filter((_, i) => i !== index)));
    row.append(keyControl, opControl, valueControl, remove);
    return row;
  }
  function renderRules() {
    const meta = catalog.find(({ id }) => id === scenario);
    get('start-demo').disabled = !meta;
    get('rules').hidden = !meta;
    if (!meta) return;
    get('scenario').value = scenario;
    const condition = typeof meta.condition === 'string' ? meta.condition : '';
    get('scenario-condition').hidden = !condition;
    get('scenario-condition').textContent = condition;
    const rule = currentRule();
    const list = Array.isArray(rule.when) ? rule.when : [];
    get('rule-enabled').checked = rule.enabled !== false;
    get('rule-cooldown').value = rule.cooldown || '';
    get('rule-mode').value = rule.mode === 'any' ? 'any' : 'all';
    get('no-conditions').hidden = list.length !== 0;
    get('conditions').replaceChildren(...list.map((item, i) => conditionRow(object(item), i, list)));
    get('reset-rule').disabled = !Object.hasOwn(object(effective().rules), scenario);
    const local=localProfile();
    get('inherit-rules').hidden = screenId === '*' || !Object.hasOwn(local.project || local, 'rules');
  }

  function render(full = true) {
    if (full) syncMonitors();
    renderFields();
    renderRules();
    actions();
    refreshPreview();
  }

  async function request(method = 'GET', settings) {
    const headers = { 'X-Bay-Token': token };
    if (method === 'POST') headers['Content-Type'] = 'application/json';
    const response = await fetch('/api/settings', { method, headers, cache: 'no-store',
      body: settings === undefined ? undefined : JSON.stringify(settings) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }
  function accept(result) {
    stored = object(result.settings);
    monitors = Array.isArray(result.monitors) ? result.monitors.filter(({ id }) => typeof id === 'string' && id !== '*') : [];
    connected = true;
    setStatus('ready', 'Менеджер на связи');
  }
  async function refresh() {
    if (busy || !token) return;
    const version = requestVersion;
    try {
      const result = await request();
      if (version !== requestVersion) return;
      const repaint = !connected || !equality(stored, result.settings) || !equality(monitors, result.monitors);
      accept(result);
      if (repaint && !get('rules').contains(document.activeElement)) render();
      else actions();
    } catch {
      if (version !== requestVersion) return;
      connected = false;
      setStatus('error', 'Менеджер недоступен');
      actions();
    }
  }
  async function commit(ops, clearDraft) {
    if (busy || !connected) return;
    const patch = new Map(ops);
    busy = true;
    requestVersion++;
    actions();
    try {
      const latest = await request();
      accept(latest);
      if (!clearDraft && patch.get('*')?.fields.has('clearTracks')) {
        for (const [id, prefs] of Object.entries(stored)) {
          if (id !== '*' && Object.hasOwn(object(prefs), 'clearTracks'))
            patch.set(id, { reset: false, fields: new Map([['clearTracks', inherit]]) });
        }
      }
      const body = payload(stored, patch);
      const result = await request('POST', body);
      if (!result.ok) throw new Error('Settings not accepted');
      stored = body;
      if (clearDraft) for (const [id, edit] of patch) if (changes.get(id) === edit) changes.delete(id);
      feedback = result.installed ? (clearDraft ? 'Настройки применены' : 'Следы стёрты') : 'Сохранено. Обои пока не установлены.';
      feedbackError = false;
    } catch {
      feedback = 'Не удалось сохранить. Попробуйте ещё раз.';
      feedbackError = true;
    } finally {
      busy = false;
      render();
    }
  }

  get('monitor').addEventListener('change', () => { screenId = get('monitor').value; demo = ''; feedback = ''; render(); });
  for (const button of document.querySelectorAll('[data-month]')) button.addEventListener('click', () => {
    demo = '';
    stage('season', Number(button.dataset.month));
    render(false);
  });
  get('end-demo').addEventListener('click', () => { demo = ''; refreshPreview(); });
  get('scenario').addEventListener('change', () => { scenario = get('scenario').value; renderRules(); });
  get('start-demo').addEventListener('click', () => startDemo(scenario));
  get('rule-enabled').addEventListener('change', (event) => setRule('enabled', event.target.checked));
  get('rule-mode').addEventListener('change', (event) => setRule('mode', event.target.value));
  get('rule-cooldown').addEventListener('change', (event) => {
    if (event.target.checkValidity()) setRule('cooldown', event.target.valueAsNumber || 0);
    else event.target.reportValidity();
  });
  get('add-condition').addEventListener('click', () => {
    const list = currentRule().when;
    setRule('when', [...(Array.isArray(list) ? list : []), { key: 'month', op: 'eq', value: 1 }]);
    get('conditions').lastElementChild.firstElementChild.focus();
  });
  get('reset-rule').addEventListener('click', () => {
    const rules = { ...object(effective().rules) };
    delete rules[scenario];
    stage('rules', rules);
    render(false);
  });
  get('inherit-rules').addEventListener('click', () => { stage('rules', inherit); render(false); });
  get('reset').addEventListener('click', () => {
    if (busy) return;
    if (Object.keys(object(stored[screenId])).length) changes.set(screenId, { reset: true, fields: new Map() });
    else changes.delete(screenId);
    demo = '';
    feedback = '';
    render(false);
  });
  get('discard').addEventListener('click', () => { changes.clear(); demo = ''; feedback = ''; render(); });
  get('clear-tracks').addEventListener('click', () => {
    const ops = new Map([[screenId, { reset: false, fields: new Map([['clearTracks', Date.now()]]) }]]);
    commit(ops, false);
  });
  get('save').addEventListener('click', () => {
    const invalid = get('rules').querySelector('input:invalid');
    if (invalid) {
      tabs('rules');
      invalid.reportValidity();
      return;
    }
    commit(changes, true);
  });

  readCatalog();
  render();
  if (token) { refresh(); setInterval(refresh, 30000); }
  else setStatus('error', 'Только предпросмотр');
})();

'use strict';
const Widgets = (() => {
  const get = (id) => document.getElementById(id);
  const panel = document.createElement('section');
  panel.id = 'panel';
  panel.hidden = true;
  panel.innerHTML =
    '<header>Виджеты<button id="side" title="Переместить панель">⇄</button></header>' +
    '<p id="profile"></p><p>Перетащите виджет по экрану. Галочка управляет видимостью.</p><div id="list"></div>' +
    '<label>Размер <input id="size" type="range" min="40" max="220"><output id="percent"></output></label>' +
    '<div id="worldsettings" hidden><label>Часовой пояс <select id="zone"></select></label></div>' +
    '<div id="eventsettings" hidden><label>Событие <input id="eventname" type="text" maxlength="64"></label>' +
    '<label>Дата события <input id="eventday" type="date"></label></div>' +
    '<footer><button id="reset">Сбросить</button><button id="done">Готово</button></footer><p hidden id="storage">Нет доступа к сохранению. Используйте свойства Wallpaper Engine.</p>';
  document.body.append(panel);
  for (const [zone, label] of WidgetZones) get('zone').append(new Option(label, zone));
  const ids = Object.keys(Layout),
    items = {},
    buttons = {},
    checks = {};
  const pad = (n) => String(n).padStart(2, '0'),
    hm = (d) => (d ? pad(d.getHours()) + ':' + pad(d.getMinutes()) : '··:··');
  const format = new Intl.DateTimeFormat('ru', { weekday: 'long', day: 'numeric', month: 'long' });
  const timestamp = new Intl.DateTimeFormat('ru', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  const usd = new Intl.NumberFormat('ru', { maximumFractionDigits: 2 });
  const dayPlural = new Intl.PluralRules('ru');
  const dayUnit = { one: 'день', few: 'дня', many: 'дней' };
  const zoneLabels = new Map(WidgetZones);
  const icons = {
    clear: 'M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
    clouds: 'M6 18a4 4 0 1 1 0-8 6 6 0 0 1 12 0 4 4 0 1 1 0 8Z',
    snow: 'M12 1v22M3 6l18 12M3 18 21 6M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4M18 19l-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1',
    rain: 'M6 14a4 4 0 1 1 0-8 6 6 0 0 1 12 0 4 4 0 1 1 0 8ZM8 17l-2 4m7-4-2 4m7-4-2 4',
    storm: 'M14 1 4 14h7l-1 9 10-14h-7Z',
    fog: 'M3 6h18M1 12h19M4 18h18',
    moon: 'M19 17A9 9 0 0 1 9 4a9 9 0 1 0 10 13Z',
  };
  let firstNative = true;
  let selected = 'time',
    drag = null,
    editing = false,
    opts = WidgetDefaults,
    overrides = {},
    storage = '',
    state,
    now,
    track = '',
    sunKey = '',
    sunTimes;
  const memory = new Map();
  function layout(profile) {
    const prefix = 'quiet-bay-layout-v2-';
    if (['1', '2', '3', '4'].includes(String(profile)))
      return { key: prefix + 'profile-' + profile, label: 'Профиль ' + profile };
    const hasScreenOrigin = Number.isFinite(screen.availLeft) && Number.isFinite(screen.availTop);
    const x = hasScreenOrigin ? screen.availLeft : window.screenX || 0;
    const y = hasScreenOrigin ? screen.availTop : window.screenY || 0;
    const size = screen.width + 'x' + screen.height;
    return {
      key: prefix + 'screen-' + x + ',' + y + '-' + size,
      legacy: 'quiet-bay-layout-v1-' + size,
      label: `По монитору · ${screen.width} × ${screen.height} · (${x}, ${y})`,
    };
  }
  function readOverrides(raw) {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  }
  function setLayout(profile) {
    const { key, legacy, label } = layout(profile);
    if (storage === key) return false;
    release();
    storage = key;
    overrides = memory.get(storage) || {};
    get('profile').textContent = label;
    try {
      const saved = localStorage.getItem(storage);
      const prior = saved === null && legacy ? localStorage.getItem(legacy) : null;
      if (saved !== null || prior !== null) overrides = readOverrides(saved ?? prior);
      if (prior !== null) save();
      else get('storage').hidden = true;
    } catch {
      get('storage').hidden = false;
    }
    return true;
  }
  function value(key) {
    if (opts.blockLayout && Object.hasOwn(opts,key) && (Object.hasOwn(Layout,key) || /(?:x|y|size)$/.test(key))) return opts[key];
    if (Object.prototype.hasOwnProperty.call(Display.prefs.widgets || {}, key)) return opts[key];
    const entry = overrides[key];
    return entry && entry.base === opts[key] ? entry.value : opts[key];
  }
  function put(k, v) {
    overrides[k] = { base: opts[k], value: v };
  }
  function save() {
    memory.set(storage, overrides);
    try {
      localStorage.setItem(storage, JSON.stringify(overrides));
      get('storage').hidden = true;
    } catch {
      get('storage').hidden = false;
    }
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== storage || drag) return;
    try {
      overrides = readOverrides(event.newValue);
      render(true);
    } catch {}
  });
  function position(id) {
    const el = items[id],
      scale = value(id + 'size') / 100;
    el.style.setProperty('--scale', scale);
    const block = opts.blockLayout?.[id];
    el.style.opacity = block ? String(block.opacity * opts.opacity / 100) : '';
    el.style.rotate = block?.angle ? block.angle + 'rad' : '';
    const dx = Math.min(50, (el.offsetWidth * scale * 50) / innerWidth + 1),
      dy = Math.min(50, (el.offsetHeight * scale * 50) / innerHeight + 1);
    el.style.left = Bay.clamp(value(id + 'x'), dx, 100 - dx) + '%';
    el.style.top = Bay.clamp(value(id + 'y'), dy, 100 - dy) + '%';
  }
  function select(id) {
    selected = id;
    for (const key of ids) {
      buttons[key].classList.toggle('on', key === id);
      items[key].classList.toggle('selected', key === id);
      checks[key].checked = value(key);
    }
    get('size').value = value(id + 'size');
    get('percent').textContent = get('size').value + '%';
    get('worldsettings').hidden = id !== 'worldclock';
    get('eventsettings').hidden = id !== 'countdown';
    if (document.activeElement !== get('zone')) get('zone').value = value('worldzone');
    if (document.activeElement !== get('eventname')) get('eventname').value = value('eventtitle');
    if (document.activeElement !== get('eventday')) get('eventday').value = value('eventdate');
  }
  for (const id of ids) {
    const el = (items[id] = document.createElement('div'));
    el.className = 'widget';
    el.id = id;
    document.body.append(el);
    const row = document.createElement('div');
    row.className = 'row';
    const check = (checks[id] = document.createElement('input'));
    check.type = 'checkbox';
    check.setAttribute('aria-label', 'Показывать: ' + Layout[id][0]);
    check.title = Layout[id][0];
    check.onchange = () => {
      put(id, check.checked);
      select(id);
      save();
      render(true);
    };
    const button = (buttons[id] = document.createElement('button'));
    button.textContent = Layout[id][0];
    button.onclick = () => select(id);
    row.append(check, button);
    get('list').append(row);
    el.onpointerdown = (e) => {
      if (!editing || e.button !== 0) return;
      select(id);
      const r = el.getBoundingClientRect();
      drag = { id, x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
    };
  }
  document.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const snap = (v) => (Math.abs(v - 50) < 0.6 ? 50 : Math.round(Bay.clamp(v, 0, 100) * 10) / 10);
    put(drag.id + 'x', snap(((e.clientX - drag.x) * 100) / innerWidth));
    put(drag.id + 'y', snap(((e.clientY - drag.y) * 100) / innerHeight));
    position(drag.id);
  });
  function release() {
    if (drag) {
      drag = null;
      save();
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, release);
  get('side').onclick = () => panel.classList.toggle('left');
  for (const [id, key] of [
    ['zone', 'worldzone'],
    ['eventname', 'eventtitle'],
    ['eventday', 'eventdate'],
  ]) {
    get(id).onchange = (event) => {
      put(key, event.target.value);
      save();
      render(true);
    };
  }
  get('size').oninput = () => {
    put(selected + 'size', +get('size').value);
    position(selected);
    get('percent').textContent = get('size').value + '%';
    save();
  };
  get('reset').onclick = () => {
    overrides = {};
    save();
    select(selected);
    render(true);
  };
  get('done').onclick = () => edit(false);
  function edit(on) {
    editing = on;
    panel.hidden = !on;
    document.body.classList.toggle('edit', on);
    select(selected);
    render(true);
  }
  const bars = Array.from({ length: 32 }, () => items.spectrum.appendChild(document.createElement('i')));
  const bands = new Float32Array(32),
    levels = new Float32Array(32);
  let lastSound = -Infinity,
    volume = 0.04;
  function audio(samples) {
    if (!value('spectrum') || !samples || samples.length < 128) return;
    let peak = 0;
    for (let i = 0; i < 32; i++) {
      const j = i * 2;
      const a = Math.max(0, (samples[j] + samples[j + 1] + samples[j + 64] + samples[j + 65]) * 0.25) || 0;
      bands[i] = a;
      peak = Math.max(peak, a);
    }
    volume = Math.max(0.035, peak, volume * 0.984);
    if (peak > 0.001) lastSound = performance.now();
  }
  function spectrum(ms, dt) {
    if (!value('spectrum')) return;
    const age = ms - lastSound;
    const hide = !editing && age > 1700;
    if (items.spectrum.hidden !== hide) {
      items.spectrum.hidden = hide;
      if (!hide) position('spectrum');
    }
    if (hide) return;
    for (let i = 0; i < bars.length; i++) {
      const target = age > 210 ? 0 : Math.min(1, (Math.sqrt(bands[i] / volume) * opts.gain) / 100);
      levels[i] += (target - levels[i]) * (1 - Math.exp(-dt * (target > levels[i] ? 21 : 6)));
      bars[i].style.transform = 'scaleY(' + (0.055 + 0.945 * levels[i]).toFixed(3) + ')';
    }
  }
  window.wallpaperRegisterAudioListener?.(audio);
  window.wallpaperRegisterMediaPropertiesListener?.((event) => {
    track = [event.artist, event.title].filter(Boolean).join(' • ');
    render(true);
  });
  window.wallpaperRegisterMediaStatusListener?.((event) => {
    if (!event.enabled) {
      track = '';
      render(true);
    }
  });
  function show(id, text, force, html = false) {
    const el = items[id],
      visible = value(id) && (!!text || editing);
    if (!visible) {
      el.hidden = true;
      return;
    }
    const label = text || Layout[id][0];
    if (force || el.hidden || el.dataset.label !== label) {
      el.hidden = false;
      el.dataset.label = label;
      if (html && text) el.innerHTML = label;
      else el.textContent = label;
      if (force || id !== 'time') position(id);
    }
  }
  let worldZone, worldFormat;
  function worldTime() {
    if (!value('worldclock')) return '';
    const chosen = value('worldzone');
    const zone = zoneLabels.has(chosen) ? chosen : WidgetDefaults.worldzone;
    if (worldZone !== zone) {
      worldZone = zone;
      worldFormat = new Intl.DateTimeFormat('ru', {
        timeZone: zone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      });
    }
    return (
      '<span class="world-time">' + worldFormat.format(now) + '</span> <small>' + zoneLabels.get(zone) + '</small>'
    );
  }
  function countdown() {
    const raw = value('eventdate');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return 'Укажите дату события';
    const target = new Date(raw + 'T00:00:00Z');
    if (!Number.isFinite(+target) || target.toISOString().slice(0, 10) !== raw) return 'Укажите дату события';
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const days = (+target - today) / 86400000;
    const title =
      String(value('eventtitle') || '')
        .trim()
        .slice(0, 64) || WidgetDefaults.eventtitle;
    const units = dayUnit[dayPlural.select(Math.abs(days))];
    return `${title} · ${days === 0 ? 'сегодня' : `${Math.abs(days)} ${units}${days < 0 ? ' назад' : ''}`}`;
  }
  function wind(s) {
    const compass = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'];
    const speed = Math.round(s.wind);
    const bearing =
      Number.isFinite(s.direction) && speed > 0 ? compass[((Math.round(s.direction / 45) % 8) + 8) % 8] + ' ' : '';
    const gusts = Number.isFinite(s.gust) ? ` · порывы ${Math.round(s.gust)} м/с` : '';
    return `Ветер ${bearing}${speed} м/с${gusts} · облачность ${Math.round(s.cloud * 100)}%`;
  }
  let quotes, quoteSubscription;
  function renderQuotes(force) {
    if (!value('quotes')) {
      const subscription = quoteSubscription;
      quoteSubscription = undefined;
      quotes = undefined;
      subscription?.stop?.();
      show('quotes', '', force);
      return;
    }
    if (!quoteSubscription && typeof Quotes !== 'undefined') {
      const subscription = {};
      quoteSubscription = subscription;
      subscription.stop = Quotes.start((update) => {
        if (quoteSubscription !== subscription) return;
        quotes = update;
        renderQuotes(true);
      });
    }
    const available =
      Number.isFinite(quotes?.btc) && Number.isFinite(quotes?.eth) && Number.isFinite(+new Date(quotes.stamp));
    if (!available) {
      show(
        'quotes',
        quoteSubscription && quotes === undefined ? 'Загрузка котировок…' : 'Котировки недоступны',
        force,
      );
      return;
    }
    show(
      'quotes',
      `BTC ${usd.format(quotes.btc)} · ETH ${usd.format(quotes.eth)} USD` +
        `<small>${quotes.stale ? 'Кэш · ' : ''}${timestamp.format(quotes.stamp)}</small>`,
      force,
      true,
    );
  }
  function render(force) {
    if (!state) return;
    const s = state;
    show('time', hm(now) + (opts.seconds ? ':' + pad(now.getSeconds()) : ''), force);
    show('worldclock', worldTime(), force, true);
    if (!force) return;
    show('date', format.format(now), true);
    const icon = s.kind === 'clear' && s.night > 0.5 ? 'moon' : s.kind;
    const weather =
      s.temp == null
        ? ''
        : '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round"><path d="' +
          icons[icon] +
          '"/></svg>' +
          (s.stale ? '≈ ' : '') +
          Math.round(s.temp) +
          '°C';
    show('weather', weather, true, true);
    show('wind', wind(s), true);
    show('countdown', value('countdown') ? countdown() : '', true);
    renderQuotes(true);
    show('note', opts.caption, true);
    show('track', track, true);
    const key = now.toDateString() + opts.latitude + ',' + opts.longitude;
    if (value('sun') && key !== sunKey) {
      sunKey = key;
      sunTimes = Almanac.daylight(now, opts.latitude, opts.longitude);
    }
    show('sun', sunTimes ? '↑ ' + hm(sunTimes.rise) + '   ·   ↓ ' + hm(sunTimes.set) : '', true);
    const moon = Almanac.moon(now);
    show(
      'moon',
      [
        'Новолуние',
        'Растущий серп',
        'Первая четверть',
        'Растущая луна',
        'Полнолуние',
        'Убывающая луна',
        'Последняя четверть',
        'Убывающий серп',
      ][Math.round(moon * 8) % 8] +
        '  ·  ' +
        Math.round(50 - 50 * Math.cos(moon * Math.PI * 2)) +
        '%',
      true,
    );
    const year = now.getFullYear(),
      start = new Date(year, 0, 1),
      progress = ((now - start) / (new Date(year + 1, 0, 1) - start)) * 100;
    show(
      'year',
      year + '   ·   ' + progress.toFixed(1) + '%<div><b style="width:' + progress + '%"></b></div>',
      true,
      true,
    );
    items.spectrum.hidden = !value('spectrum') || (!editing && performance.now() - lastSound > 1700);
    position('spectrum');
    if (editing) select(selected);
  }
  function update(s, date, options, force = false) {
    const changed = force || s !== state,
      was = opts.edit;
    state = s;
    now = date;
    const layoutChanged = setLayout(options.layoutprofile);
    opts = { ...options };
    if (changed) {
      document.body.style.setProperty('--opacity', opts.opacity / 100);
      if (was !== opts.edit) edit(opts.edit);
    }
    render(changed || layoutChanged);
  }
  function nativeChange(values) {
    const selectedProfile = values.layoutprofile?.value ?? values.layoutprofile ?? opts.layoutprofile;
    if (!firstNative && layout(selectedProfile).key === storage) {
      let changed = false;
      for (const k of Object.keys(values)) {
        if (overrides[k] && String(values[k]?.value ?? values[k]) !== String(opts[k])) {
          delete overrides[k];
          changed = true;
        }
      }
      if (changed) save();
    }
    firstNative = false;
  }
  return { update, spectrum, edit, nativeChange };
})();

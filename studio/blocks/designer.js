'use strict';

window.BlockDesigner = (() => {
  const labels = {
    rect: 'Прямоугольник', circle: 'Круг', ellipse: 'Эллипс', line: 'Линия', polygon: 'Многоугольник',
    star: 'Звезда', path: 'Контур', text: 'Текст', image: 'Изображение', group: 'Группа', repeat: 'Повтор',
  };
  const shapeFields = {
    rect: { x: 'X', y: 'Y', width: 'Ширина', height: 'Высота', radius: 'Скругление' },
    circle: { cx: 'Центр X', cy: 'Центр Y', r: 'Радиус' },
    ellipse: { cx: 'Центр X', cy: 'Центр Y', rx: 'Радиус X', ry: 'Радиус Y' },
    line: { x1: 'Начало X', y1: 'Начало Y', x2: 'Конец X', y2: 'Конец Y' },
    star: { cx: 'Центр X', cy: 'Центр Y', r: 'Радиус', innerRadius: 'Внутренний радиус', points: 'Лучи', angle: 'Угол' },
    text: { x: 'X', y: 'Y', text: 'Текст', fontSize: 'Кегль', maxWidth: 'Макс. ширина', fontFamily: 'Шрифт' },
    image: { x: 'X', y: 'Y', width: 'Ширина', height: 'Высота', asset: 'Ресурс' },
    repeat: { count: 'Число копий' },
  };
  const transformFields = { x: 'Сдвиг X', y: 'Сдвиг Y', rotation: 'Поворот, °', scaleX: 'Масштаб X', scaleY: 'Масштаб Y', originX: 'Опорная X', originY: 'Опорная Y' };
  const types = { '': 'Без настройки', color: 'Цвет', range: 'Ползунок', toggle: 'Переключатель', text: 'Текст', select: 'Список' };
  const phases = { land: 'Пейзаж', motion: 'Анимация', front: 'Передний план', hud: 'Интерфейс' };
  const phasesSafe = new Set(Object.keys(phases));
  const maxBytes = 256 * 1024;
  const maxBlockContent = 768 * 1024;
  const maxAssets = 12;
  const mime = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
  const invalidKeys = new Set(['constructor', 'prototype', '__proto__']);
  const mutableNative = new Set(['stories', 'tracks', 'visits', 'orchard', 'garden', 'path-snow', 'objects', 'lightning', 'flash', 'drifts', 'ripples']);
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  const record = (value) => value && typeof value === 'object' && !Array.isArray(value);
  const clone = (value) => structuredClone(value);
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const round = (n) => Math.round(n * 100) / 100;
  const pathKey = (path) => path?.join('.') ?? '';
  const idSyntax = /^[a-z][a-z0-9_-]{0,63}$/;
  const reservedId = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i;
  const fieldSyntax = /^[A-Za-z_][A-Za-z0-9_-]{0,63}$/;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(text, title, action) {
    const node = element('button', text);
    node.type = 'button';
    if (title) node.title = title;
    if (action) node.addEventListener('click', action);
    return node;
  }

  function valuesSelect(options, value) {
    const select = element('select');
    const choices = { ...options };
    if (value !== undefined && !own(choices, value)) choices[value] = value;
    for (const [key, name] of Object.entries(choices)) {
      const option = element('option', name);
      option.value = key;
      select.append(option);
    }
    select.value = value ?? '';
    return select;
  }

  function part(block, path) {
    let node;
    let siblings = block.nodes;
    for (const index of path ?? []) {
      node = siblings?.[index];
      siblings = node?.children;
    }
    return node;
  }

  function siblings(block, path) {
    return path.length === 1 ? block.nodes : part(block, path.slice(0, -1)).children;
  }

  function assetBase(name) {
    return name.normalize('NFKD').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^[^a-zA-Z0-9]+|[-_]+$/g, '').slice(0, 52) || 'image';
  }

  function newId(id, records) {
    if (id?.startsWith('own_') && idSyntax.test(id) && !records?.has(id)) return id;
    const slug = String(id ?? 'block').replace(/[^a-z0-9_-]/gi, '-').toLowerCase().replace(/^own_/, '').slice(0, 50) || 'block';
    const base = `own_${slug}`;
    let candidate = base;
    let suffix = 2;
    while (records?.has(candidate)) candidate = `${base}_${suffix++}`;
    return candidate;
  }

  function manifestErrors(block, prior) {
    if (!record(block) || block.version !== 1) return ['Версия блока должна быть 1'];
    const issues = [];
    if (typeof block.id !== 'string' || !idSyntax.test(block.id) || reservedId.test(block.id)) issues.push('ID содержит недопустимые символы');
    if (prior ? prior.id !== block.id : !String(block.id).startsWith('own_')) {
      issues.push(prior ? 'ID установленного блока должен совпадать с исходным' : 'ID новой копии должен начинаться с own_');
    }
    if (typeof block.title !== 'string' || !block.title.trim() || block.title.length > 160) issues.push('Укажите название до 160 символов');
    for (const key of ['group', 'renderer']) {
      if (typeof block[key] !== 'string' || !idSyntax.test(block[key]) || reservedId.test(block[key])) issues.push(`Поле ${key} содержит недопустимое значение`);
    }
    if (!Array.isArray(block.bounds) || block.bounds.length !== 4 ||
        !block.bounds.every((n) => Number.isFinite(n) && Math.abs(n) <= 100000) || block.bounds[2] <= 0 || block.bounds[3] <= 0) {
      issues.push('Границы блока должны содержать X, Y, положительные ширину и высоту');
    }
    if (block.phase !== undefined && !phasesSafe.has(block.phase)) issues.push('Выберите этап отрисовки');
    for (const key of ['nodes', 'controls', 'variants']) if (block[key] !== undefined && !Array.isArray(block[key])) issues.push(`Поле ${key} должно быть массивом`);
    for (const key of ['defaults', 'assets', 'script']) if (block[key] !== undefined && !record(block[key])) issues.push(`Поле ${key} должно быть объектом`);
    if (Array.isArray(block.controls) && block.controls.some((control) => !record(control) || typeof control.key !== 'string')) issues.push('Параметры управления должны содержать ключи');
    if (Array.isArray(block.variants) && block.variants.some((variant) => !record(variant) || !record(variant.when) || !record(variant.set) ||
        ['time', 'weather', 'season'].some((key) => own(variant.when, key) && !Array.isArray(variant.when[key])))) issues.push('Условия должны содержать объекты when и set');
    if (block.controls?.length > 64 || block.variants?.length > 64) issues.push('Допустимо не больше 64 параметров управления и 64 условий');
    if (record(block.assets) && Object.keys(block.assets).length > maxAssets) issues.push('В блоке поместится не более 12 ресурсов');
    if (Array.isArray(block.nodes) && !nodeTreeFits(block.nodes)) issues.push('Рисунок должен содержать не более 256 элементов и 12 уровней');
    return issues;
  }

  function nodeTreeFits(nodes) {
    const pending = [[nodes, 1]];
    let remaining = 256;
    while (pending.length) {
      const [list, depth] = pending.pop();
      remaining -= list.length;
      if (remaining < 0 || depth > 12) return false;
      for (const node of list) {
        if (node?.clip && --remaining < 0) return false;
        if (Array.isArray(node?.children) && node.children.length) pending.push([node.children, depth + 1]);
      }
    }
    return true;
  }

  function contentSize(block) {
    const { assets, ...manifest } = block;
    const manifestBytes = new TextEncoder().encode(JSON.stringify(manifest)).length;
    if (manifestBytes > 128 * 1024) throw new Error('Манифест блока превышает 128 КБ');
    return Object.values(assets ?? {}).reduce((size, data) => {
      if (typeof data !== 'string') throw new Error('Данные ресурса должны быть строкой Base64');
      const length = data.length - data.indexOf(',') - 1;
      return size + Math.floor(length * .75) - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0);
    }, manifestBytes);
  }

  function checkTree(value, depth = 0) {
    if (depth > 48 || (typeof value === 'number' && !Number.isFinite(value))) throw new Error('В JSON есть слишком глубокая вложенность или недопустимое число');
    if (!value || typeof value !== 'object') return value;
    for (const key of Object.keys(value)) {
      if (invalidKeys.has(key)) throw new Error(`Недопустимый ключ JSON «${key}»`);
      checkTree(value[key], depth + 1);
    }
    return value;
  }

  function checkSvg(bytes) {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (/<!DOCTYPE|<!ENTITY|<\?(?!xml\s)/i.test(text)) throw new Error('В SVG обнаружена недопустимая инструкция');
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    const root = doc.documentElement;
    if (root.localName !== 'svg') throw new Error('Файл должен содержать SVG');
    const tags = new Set('svg g defs title desc path rect circle ellipse line polyline polygon linearGradient radialGradient stop clipPath'.split(' '));
    const attrs = new Set(('id version viewBox width height preserveAspectRatio x y x1 y1 x2 y2 cx cy fx fy r rx ry d points transform ' +
      'fill fill-rule fill-opacity stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset ' +
      'stroke-opacity opacity color clip-path clip-rule clipPathUnits gradientUnits gradientTransform spreadMethod offset stop-color stop-opacity').split(' '));
    const nodes = [[root, 1]];
    let count = 0;
    while (nodes.length) {
      const [node, depth] = nodes.pop();
      if (++count > 512 || depth > 25) throw new Error('В SVG слишком много элементов или уровней вложенности');
      if (!tags.has(node.localName) || (node.namespaceURI && node.namespaceURI !== 'http://www.w3.org/2000/svg')) throw new Error(`Недопустимый элемент SVG «${node.localName}»`);
      for (const item of node.attributes) {
        if (item.namespaceURI === 'http://www.w3.org/2000/xmlns/') continue;
        const { name, value } = item;
        if (!attrs.has(name) || value.length > 16384 || /[\\;]|\/\*/.test(value)) throw new Error(`Недопустимый атрибут SVG «${name}»`);
        if (/url\s*\(/i.test(value) && (!['fill', 'stroke', 'clip-path'].includes(name) || !/^url\(\s*#[A-Za-z_][\w.-]{0,63}\s*\)$/.test(value))) {
          throw new Error('В SVG допустимы только ссылки на его внутренние элементы');
        }
      }
      for (const child of node.children) nodes.push([child, depth + 1]);
    }
    for (const key of ['width', 'height']) {
      if (!root.hasAttribute(key)) continue;
      const size = root.getAttribute(key).match(/^(\d+(?:\.\d+)?)(px|%)?$/);
      if (!size || +size[1] <= 0 || +size[1] > 4096) throw new Error('Недопустимый размер SVG');
    }
  }

  function rasterHeader(bytes, kind) {
    const view = new DataView(bytes.buffer);
    if (kind === 'png') {
      if (bytes.length < 45 || view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a || view.getUint32(12) !== 0x49484452) throw new Error('Повреждён заголовок PNG');
      const width = view.getUint32(16), height = view.getUint32(20);
      if (!width || !height || width > 4096 || height > 4096 || width * height > 4194304) throw new Error('Размер изображения превышает лимит');
      for (let i = 8; i + 12 <= bytes.length; i += view.getUint32(i) + 12) {
        if (view.getUint32(i + 4) === 0x6163544c) throw new Error('Выберите PNG без анимации');
      }
    } else if (kind === 'jpg') {
      if (bytes.length < 16 || view.getUint16(0) !== 0xffd8 || view.getUint16(bytes.length - 2) !== 0xffd9) throw new Error('Повреждён заголовок JPEG');
    } else {
      if (bytes.length < 20 || view.getUint32(0) !== 0x52494646 || view.getUint32(8) !== 0x57454250) throw new Error('Повреждён заголовок WebP');
      if (view.getUint32(12) === 0x56503858 && (bytes[20] & 2)) throw new Error('Выберите WebP без анимации');
    }
  }

  async function asset(file) {
    const match = /^(.*)\.(svg|png|jpe?g|webp)$/i.exec(file.name);
    if (!match) throw new Error('Допустимые форматы: SVG, PNG, JPG и WebP');
    const kind = match[2].toLowerCase().replace('jpeg', 'jpg');
    if (!file.size || file.size > maxBytes) throw new Error('Размер одного изображения должен быть от 1 байта до 256 КБ');
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (kind === 'svg') checkSvg(bytes);
    else rasterHeader(bytes, kind);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    const data = `data:${mime[kind]};base64,${btoa(binary)}`;
    const image = new Image();
    image.src = data;
    try { await image.decode(); } catch { throw new Error('Изображение не удалось прочитать'); }
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height || width > 4096 || height > 4096 || width * height > 4194304) throw new Error('Размер изображения превышает лимит');
    const name = assetBase(match[1]);
    return { name: reservedId.test(name) ? `image-${name}` : name, kind, data, width, height };
  }

  function checkAssets(assets) {
    const seen = new Set();
    for (const [name, data] of Object.entries(assets ?? {})) {
      const match = /^([a-z0-9][a-z0-9_-]{0,63})\.(svg|png|jpg|webp)$/i.exec(name);
      const prefix = match ? `data:${mime[match[2]]};base64,` : '';
      if (!match || reservedId.test(match[1]) || seen.has(name.toLowerCase()) || !mime[match[2]] ||
          typeof data !== 'string' || !data.startsWith(prefix) || data.length > prefix.length + 4 * Math.ceil(maxBytes / 3)) {
        throw new Error(`Недопустимый ресурс «${name}»`);
      }
      const binary = atob(data.slice(prefix.length));
      if (!binary.length || binary.length > maxBytes) throw new Error(`Недопустимый размер ресурса «${name}»`);
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      if (match[2] === 'svg') checkSvg(bytes);
      else rasterHeader(bytes, match[2]);
      seen.add(name.toLowerCase());
    }
  }

  function shape(type, w, h, assetName) {
    const size = clamp(Math.min(w, h) * .28, 4, 240);
    const x = round(w / 2), y = round(h / 2), r = round(size / 2);
    const fill = '#76bdba';
    const shapes = {
      rect: { x: x - r, y: y - r, width: r * 2, height: r * 2, radius: r / 6, fill },
      circle: { cx: x, cy: y, r, fill }, ellipse: { cx: x, cy: y, rx: r, ry: r * .65, fill },
      line: { x1: x - r, y1: y + r, x2: x + r, y2: y - r, stroke: '#c2eadf', strokeWidth: 3 },
      polygon: { points: [[x, y - r], [x + r, y + r], [x - r, y + r]], fill },
      star: { cx: x, cy: y, r, innerRadius: r / 2, points: 5, fill: '#e5c181' },
      path: { d: `M${x - r} ${y} Q${x} ${y - r * 2} ${x + r} ${y} Q${x} ${y + r * 2} ${x - r} ${y} Z`, fill },
      text: { x, y, text: 'Текст', fontSize: Math.max(12, r / 2), align: 'center', baseline: 'middle', fill: '#e3ecec' },
      image: { x: x - r, y: y - r, width: size, height: size, asset: assetName },
      group: { children: [] }, repeat: { count: 3, children: [] },
    };
    return { type, ...shapes[type] };
  }

  function open({ block, api, prior, save, download, capture }) {
    const existing = document.getElementById('blockDesigner');
    if (existing) { existing.focus(); return existing; }
    let original = prior ? clone(prior) : undefined;
    let draft = clone(block);
    if (!original) draft.id = newId(draft.id, api?.BayBlocks?.records);
    draft.nodes ??= [];
    let saved = draft;
    let selected = draft.nodes.length ? [draft.nodes.length - 1] : null;
    let mode = 'drawing', busy = false, playing = true, zoom = 1, elapsed = 0, request = 0, last = 0, dirty = true;
    let staticErrors = [], runtimeMessage = '', drag = null, draggedPath = null, paintInfo, previousNative;
    let jsonValue = '', captured, captureVersion = 0, captureDraft;
    const changes = [], undone = [];
    const sizeCache = new Map();
    const pointer = { x: 0, y: 0, active: false, down: false };
    const redrawImage = () => { dirty = true; };
    const dialog = element('dialog', undefined, 'bay-block-designer');
    dialog.id = 'blockDesigner';
    dialog.setAttribute('aria-labelledby', 'bd-title');
    dialog.innerHTML = `
      <div class="bd-head">
        <div><h2 id="bd-title">Редактор блока</h2><div class="bd-identity"></div></div>
        <button type="button" data-action="undo" title="Отменить Ctrl+Z" aria-label="Отменить">↶</button>
        <button type="button" data-action="redo" title="Повторить Ctrl+Shift+Z" aria-label="Повторить">↷</button>
        <button type="button" data-action="close">Закрыть</button>
      </div>
      <div class="bd-tabs" role="tablist" aria-label="Свойства блока">
        <button type="button" role="tab" data-tab="drawing">Рисунок</button>
        <button type="button" role="tab" data-tab="block">Блок</button>
        <button type="button" role="tab" data-tab="script">Формулы</button>
        <button type="button" role="tab" data-tab="json">JSON</button>
      </div>
      <div class="bd-work">
        <div class="bd-drawing" role="tabpanel" data-panel="drawing">
          <aside class="bd-stack">
            <strong>Элементы</strong><div class="bd-tree"></div>
            <div class="bd-actions">
              <button type="button" data-action="front" title="Выше" aria-label="Выше">↑</button>
              <button type="button" data-action="back" title="Ниже" aria-label="Ниже">↓</button>
              <button type="button" data-action="clone" title="Дублировать" aria-label="Дублировать">⧉</button>
              <button type="button" data-action="delete" title="Удалить" aria-label="Удалить">×</button>
            </div>
            <div class="bd-assets"></div>
          </aside>
          <div class="bd-stage-panel">
            <div class="bd-tools">
              <select data-add-type aria-label="Тип элемента"></select>
              <button type="button" data-action="add">Добавить</button>
              <button type="button" data-action="asset">Файл…</button>
              <button type="button" data-action="play" aria-label="Приостановить анимацию">Ⅱ</button>
              <button type="button" data-action="zoom-out" aria-label="Уменьшить масштаб">−</button>
              <button type="button" data-action="fit" aria-label="Вписать рисунок">100%</button>
              <button type="button" data-action="zoom-in" aria-label="Увеличить масштаб">+</button>
              <input type="file" accept=".svg,.png,.jpg,.jpeg,.webp" multiple hidden>
            </div>
            <div class="bd-stage"><canvas tabindex="0" aria-label="Предпросмотр рисунка"></canvas></div>
            <output class="bd-stage-detail"></output>
          </div>
          <aside class="bd-inspector"></aside>
        </div>
        <div class="bd-scroll" role="tabpanel" data-panel="block" hidden></div>
        <div class="bd-scroll bd-script" role="tabpanel" data-panel="script" hidden></div>
        <div class="bd-scroll bd-json" role="tabpanel" data-panel="json" hidden>
          <textarea aria-label="JSON блока" spellcheck="false" maxlength="1800000"></textarea>
          <div class="bd-actions">
            <button type="button" data-action="apply-json">Применить JSON</button>
            <button type="button" data-action="reset-json">Вернуть черновик</button>
            <output></output>
          </div>
        </div>
      </div>
      <div class="bd-tail">
        <output role="status"></output>
        <button type="button" data-action="download">Скачать .bayblock</button>
        <button type="button" data-action="save">Сохранить блок</button>
      </div>`;
    document.body.append(dialog);
    const get = (selector) => dialog.querySelector(selector);
    const action = (name) => get(`[data-action="${name}"]`);
    const pane = (name) => get(`[data-panel="${name}"]`);
    const status = get('.bd-tail output'), inspector = get('.bd-inspector'), tree = get('.bd-tree');
    const stage = get('.bd-stage'), canvas = get('canvas'), c = canvas.getContext('2d');
    const detail = get('.bd-stage-detail'), fileInput = get('input[type="file"]');
    const json = get('.bd-json textarea'), jsonStatus = get('.bd-json output');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const svgPath = document.createElementNS(svg.namespaceURI, 'path');
    svg.setAttribute('aria-hidden', 'true');
    svg.append(svgPath);
    stage.append(svg);

    for (const [key, label] of Object.entries(labels)) {
      const item = element('option', label);
      item.value = key;
      get('[data-add-type]').append(item);
    }

    function message(text = '', error = false) {
      status.textContent = text;
      status.dataset.error = String(error);
    }

    function renderValidation() {
      staticErrors = [...manifestErrors(draft, original), ...(api?.BlockVector?.validate(draft) ?? [])];
    }

    function syncButtons() {
      action('undo').disabled = busy || !changes.length;
      action('redo').disabled = busy || !undone.length;
      action('save').disabled = busy || typeof save !== 'function';
      action('download').disabled = busy || typeof download !== 'function';
      action('close').disabled = busy;
      action('save').textContent = original ? 'Сохранить блок' : 'Сохранить копию';
      dialog.setAttribute('aria-busy', String(busy));
      get('.bd-work').inert = busy;
      get('.bd-tabs').inert = busy;
      get('.bd-identity').textContent = `${draft.title || 'Блок'}  ·  ${draft.id}${draft !== saved ? '  •' : ''}`;
    }

    function recordHistory(snapshot) {
      changes.push(snapshot);
      if (changes.length > 35) changes.shift();
      undone.length = 0;
    }

    function updateView() {
      renderValidation();
      syncButtons();
      if (mode === 'drawing') drawPanels();
      if (mode === 'block') blockPanel();
      if (mode === 'script') scriptPanel();
      if (mode === 'json') setJson();
      dirty = true;
    }

    function edit(mutator, path = selected, rebuild = true) {
      if (busy) return;
      try {
        const next = clone(draft);
        if (mutator(next) === false) return;
        recordHistory({ draft, selected });
        draft = next;
        selected = path;
        message();
        if (rebuild) updateView();
        else {
          renderValidation();
          syncButtons();
          dirty = true;
        }
      } catch (error) { message(error.message, true); }
    }

    function history(source, destination) {
      if (busy || !source.length) return;
      destination.push({ draft, selected });
      ({ draft, selected } = source.pop());
      message();
      updateView();
    }

    function setJson() {
      json.value = jsonValue = JSON.stringify(draft, null, 2);
      jsonStatus.textContent = '';
      jsonStatus.dataset.error = 'false';
    }

    function applyJson() {
      if (json.value === jsonValue) return true;
      try {
        const value = checkTree(JSON.parse(json.value));
        const issues = manifestErrors(value, original);
        if (issues.length) throw new Error(issues[0]);
        if (contentSize(value) > maxBlockContent) throw new Error('Манифест и ресурсы вместе превышают 768 КБ');
        if (JSON.stringify(value.assets) !== JSON.stringify(draft.assets)) checkAssets(value.assets);
        value.nodes ??= [];
        recordHistory({ draft, selected });
        draft = value;
        selected = null;
        updateView();
        jsonStatus.dataset.error = String(Boolean(staticErrors.length));
        jsonStatus.textContent = staticErrors[0] ?? 'JSON применён';
        return true;
      } catch (error) {
        jsonStatus.textContent = error.message;
        jsonStatus.dataset.error = 'true';
        return false;
      }
    }

    function tab(name) {
      if (busy || (mode === 'json' && name !== mode && !applyJson())) return;
      mode = name;
      for (const item of dialog.querySelectorAll('[data-tab]')) item.setAttribute('aria-selected', String(item.dataset.tab === mode));
      for (const item of dialog.querySelectorAll('[data-panel]')) item.hidden = item.dataset.panel !== mode;
      updateView();
    }

    function field(parent, name, key, value, onChange, options = {}) {
      const label = element('label', undefined, `bd-field${options.wide ? ' bd-wide' : ''}`);
      label.append(element('span', name));
      const input = options.choices ? valuesSelect(options.choices, value) : element(options.area ? 'textarea' : 'input');
      input.dataset.field = key;
      if (!options.choices) {
        if (!options.area) input.type = options.type || 'text';
        if (options.type === 'checkbox') input.checked = value !== false;
        else input.value = value ?? '';
        if (options.max) input.maxLength = options.max;
        if (options.area) input.rows = options.rows ?? 2;
        if (options.readonly) input.readOnly = true;
        if (options.placeholder) input.placeholder = options.placeholder;
      }
      if (options.title) input.title = options.title;
      input.addEventListener('change', () => {
        try { onChange(options.type === 'checkbox' ? input.checked : input.value); }
        catch (error) { message(error.message, true); input.setAttribute('aria-invalid', 'true'); }
      });
      label.append(input);
      parent.append(label);
      return input;
    }

    function colorField(parent, name, key, color, callback) {
      const input = field(parent, name, key, color === null ? 'none' : record(color) ? JSON.stringify(color) : color,
        (value) => callback(value.startsWith('{') ? checkTree(JSON.parse(value)) : value || undefined), { wide: true });
      const pair = element('span', undefined, 'bd-color');
      input.after(pair);
      pair.append(input);
      const swatch = element('input');
      swatch.type = 'color';
      swatch.setAttribute('aria-label', `${name}, выбор цвета`);
      const hex = typeof color === 'string' && color.match(/^(#[\da-f]{6})([\da-f]{2})?$/i);
      swatch.value = hex ? hex[1] : '#76bdba';
      swatch.onchange = () => {
        const alpha = input.value.match(/^#[\da-f]{6}([\da-f]{2})$/i)?.[1] || '';
        input.value = swatch.value + alpha;
        callback(input.value);
      };
      input.addEventListener('change', () => {
        const rgb = input.value.match(/^(#[\da-f]{6})(?:[\da-f]{2})?$/i)?.[1];
        if (rgb) swatch.value = rgb;
      });
      pair.append(swatch);
    }

    function numeric(value) {
      const input = value.trim();
      if (!input) return undefined;
      if (input.startsWith('=') || input.startsWith('$')) return input;
      const number = Number(input);
      if (!Number.isFinite(number)) throw new Error('Введите число либо формулу с = или $');
      return number;
    }

    function scalar(input) {
      const value = input.trim();
      if (/^(true|false|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?|".*")$/i.test(value)) {
        try {
          const parsed = JSON.parse(value);
          if (typeof parsed !== 'number' || Number.isFinite(parsed)) return parsed;
        } catch { /* Leave plain text as the author typed it. */ }
      }
      return input;
    }

    function setField(target, key, value) {
      if (value === undefined) delete target[key];
      else target[key] = value;
    }

    function setNode(key, value, transform = false) {
      edit((next) => {
        const node = part(next, selected);
        const target = transform ? (node.transform ??= {}) : node;
        if (target[key] === value) return false;
        setField(target, key, value);
      }, selected, false);
    }

    function drawSelection(path) {
      selected = path;
      drawPanels();
      dirty = true;
    }

    function drawPanels() {
      const vector = draft.renderer === 'vector';
      tree.replaceChildren();
      action('add').disabled = !vector;
      get('[data-add-type]').disabled = !vector;
      function list(nodes, path = []) {
        for (let i = nodes.length - 1; i >= 0; i--) {
          const node = nodes[i];
          if (!record(node)) continue;
          const key = [...path, i];
          const row = element('div', undefined, 'bd-tree-row');
          row.style.setProperty('--depth', String(Math.min(path.length, 6)));
          const text = node.type === 'text' && typeof node.text === 'string' ? node.text : node.asset || labels[node.type] || node.type || 'Элемент';
          const item = button(text, text, () => drawSelection(key));
          item.dataset.node = pathKey(key);
          item.setAttribute('aria-pressed', String(pathKey(key) === pathKey(selected)));
          row.dataset.muted = String(node.visible === false);
          row.append(item);
          row.draggable = true;
          row.ondragstart = (event) => {
            draggedPath = key;
            event.dataTransfer.setData('text/plain', pathKey(key));
            event.dataTransfer.effectAllowed = 'move';
          };
          row.ondragend = () => { draggedPath = null; row.dataset.over = 'false'; };
          row.ondragover = (event) => {
            if (!draggedPath || pathKey(draggedPath.slice(0, -1)) !== pathKey(path)) return;
            event.preventDefault();
            row.dataset.over = 'true';
          };
          row.ondragleave = () => { row.dataset.over = 'false'; };
          row.ondrop = (event) => {
            row.dataset.over = 'false';
            if (!draggedPath || pathKey(draggedPath.slice(0, -1)) !== pathKey(path)) return;
            event.preventDefault();
            event.stopPropagation();
            moveNode(draggedPath, i);
            draggedPath = null;
          };
          tree.append(row);
          if (Array.isArray(node.children)) list(node.children, key);
        }
      }
      if (vector && Array.isArray(draft.nodes)) list(draft.nodes);
      if (!tree.childElementCount) tree.append(element('div', vector ? 'Элементов пока нет' : 'Встроенная кисть', 'bd-muted'));
      const node = vector && part(draft, selected);
      const index = selected?.at(-1);
      action('front').disabled = !node || index >= siblings(draft, selected).length - 1;
      action('back').disabled = !node || index <= 0;
      action('clone').disabled = !node;
      action('delete').disabled = !node;
      const assetList = get('.bd-assets');
      assetList.replaceChildren();
      const keys = Object.keys(draft.assets ?? {});
      if (keys.length) assetList.append(element('strong', 'Ресурсы'));
      for (const key of keys) {
        const row = element('div');
        const text = element('span', key);
        text.title = key;
        row.append(text, button('×', `Удалить ресурс ${key}`, () => removeAsset(key)));
        assetList.append(row);
      }
      inspectNode(node);
    }

    function inspectNode(node) {
      inspector.replaceChildren();
      if (draft.renderer !== 'vector') {
        inspector.append(element('h3', 'Встроенная кисть'), element('p', 'Свойства кисти можно изменить на вкладках «Блок» и «Формулы».', 'bd-muted'));
        return;
      }
      if (!node) { inspector.append(element('p', 'Выберите элемент на рисунке или в списке.', 'bd-muted')); return; }
      inspector.append(element('h3', labels[node.type] || 'Элемент'));
      const geometry = element('div', undefined, 'bd-field-grid');
      inspector.append(geometry);
      for (const [key, label] of Object.entries(shapeFields[node.type] ?? {})) {
        if (key === 'asset') {
          const choices = Object.fromEntries(Object.keys(draft.assets ?? {}).map((name) => [name, name]));
          field(geometry, label, key, node.asset, (value) => setNode(key, value), { wide: true, choices });
        } else if (key === 'text' || key === 'fontFamily') {
          field(geometry, label, key, node[key], (value) => setNode(key, value), { wide: true, max: key === 'text' ? 512 : 96 });
        } else field(geometry, label, key, node[key], (value) => setNode(key, numeric(value)));
      }
      if (node.type === 'polygon') field(geometry, 'Точки', 'points', JSON.stringify(node.points), (value) => setNode('points', checkTree(JSON.parse(value))), { wide: true, area: true });
      if (node.type === 'path') {
        const key = own(node, 'commands') ? 'commands' : 'd';
        field(geometry, key === 'd' ? 'Путь SVG' : 'Команды', key,
          key === 'd' ? node.d : JSON.stringify(node.commands),
          (value) => setNode(key, key === 'd' ? value : checkTree(JSON.parse(value))), { wide: true, area: true });
      }
      if (!['image', 'group', 'repeat'].includes(node.type)) {
        colorField(geometry, 'Заливка', 'fill', node.fill ?? (node.fill === null || node.type === 'line' ? null : '#000000'), (value) => setNode('fill', value));
        colorField(geometry, 'Обводка', 'stroke', node.stroke ?? (node.stroke === null || node.type !== 'line' ? null : '#000000'), (value) => setNode('stroke', value));
        field(geometry, 'Толщина', 'strokeWidth', node.strokeWidth ?? 1, (value) => setNode('strokeWidth', numeric(value)));
      }
      field(geometry, 'Прозрачность', 'opacity', node.opacity ?? 1, (value) => setNode('opacity', numeric(value)));
      field(geometry, 'Видимость', 'visible', node.visible ?? true, (value) => setNode('visible', /^(true|false)$/.test(value) ? value === 'true' : numeric(value)));
      inspector.append(element('h4', 'Положение и масштаб'));
      const transform = element('div', undefined, 'bd-field-grid');
      inspector.append(transform);
      for (const [key, label] of Object.entries(transformFields)) {
        field(transform, label, `transform.${key}`, node.transform?.[key] ?? (key.startsWith('scale') ? 1 : 0),
          (value) => setNode(key, numeric(value), true));
      }
    }

    function moveNode(path, index) {
      const old = path.at(-1);
      if (index === old || index < 0 || index >= siblings(draft, path).length) return;
      edit((next) => {
        const list = siblings(next, path);
        list.splice(index, 0, list.splice(old, 1)[0]);
      }, [...path.slice(0, -1), index]);
    }

    function deleteNode() {
      if (!part(draft, selected)) return;
      const list = siblings(draft, selected);
      const index = selected.at(-1), parent = selected.slice(0, -1);
      edit((next) => { siblings(next, selected).splice(index, 1); }, list.length > 1 ? [...parent, Math.min(index, list.length - 2)] : parent.length ? parent : null);
    }

    function duplicateNode() {
      if (!part(draft, selected)) return;
      const index = selected.at(-1) + 1;
      edit((next) => { siblings(next, selected).splice(index, 0, clone(part(next, selected))); }, [...selected.slice(0, -1), index]);
    }

    function addNode(type) {
      if (draft.renderer !== 'vector') return;
      if (!nodeTreeFits([...draft.nodes, {}])) { message('Достигнут предел числа элементов', true); return; }
      const [,, width, height] = draft.bounds;
      const parent = Array.isArray(part(draft, selected)?.children) ? selected : selected?.slice(0, -1) ?? [];
      const list = parent.length ? part(draft, parent).children : draft.nodes;
      let resource;
      if (type === 'image') {
        const resources = Object.keys(draft.assets ?? {});
        if (!resources.length) { fileInput.click(); return; }
        resource = resources[0];
      }
      edit((next) => {
        const nodes = parent.length ? part(next, parent).children : next.nodes;
        nodes.push(shape(type, width, height, resource));
      }, [...parent, list.length]);
    }

    function removeAsset(name) {
      const pending = [...draft.nodes];
      while (pending.length) {
        const node = pending.pop();
        if (node?.type === 'image' && node.asset === name) { message('Этот ресурс используется на рисунке', true); return; }
        if (Array.isArray(node?.children)) pending.push(...node.children);
      }
      edit((next) => { delete next.assets[name]; });
    }

    async function addAssets(files) {
      if (busy || !files.length) return;
      busy = true;
      syncButtons();
      const entries = [];
      const errors = [];
      const used = new Set(Object.keys(draft.assets ?? {}).map((name) => name.toLowerCase()));
      let total;
      try { total = contentSize(draft); }
      catch (error) { busy = false; syncButtons(); message(error.message, true); return; }
      for (const file of files) {
        if (used.size >= maxAssets) { errors.push('В блоке поместится не более 12 ресурсов'); break; }
        if (total + file.size > maxBlockContent) { errors.push('Манифест и ресурсы вместе превышают 768 КБ'); break; }
        try {
          const item = await asset(file);
          let name = `${item.name}.${item.kind}`, i = 2;
          while (used.has(name.toLowerCase())) name = `${item.name}-${i++}.${item.kind}`;
          used.add(name.toLowerCase());
          entries.push({ ...item, name });
          total += file.size;
        } catch (error) { errors.push(`${file.name}: ${error.message}`); }
      }
      busy = false;
      syncButtons();
      if (!dialog.open) return;
      if (entries.length) {
        const lastIndex = draft.nodes.length + entries.length - 1;
        edit((next) => {
          const [,, width, height] = next.bounds;
          next.assets ??= {};
          for (const item of entries) {
            next.assets[item.name] = item.data;
            if (next.renderer !== 'vector' || !nodeTreeFits([...next.nodes, {}])) continue;
            const fit = Math.min(1, width * .65 / item.width, height * .65 / item.height);
            const w = Math.max(.01, round(item.width * fit)), h = Math.max(.01, round(item.height * fit));
            next.nodes.push({ type: 'image', asset: item.name, x: round((width - w) / 2), y: round((height - h) / 2), width: w, height: h });
          }
        }, draft.renderer === 'vector' ? [lastIndex] : selected);
      }
      if (errors.length) message(errors.join(' · '), true);
      else if (entries.length) message(`Добавлено ресурсов: ${entries.length}`);
    }

    function section(parent, title, actionName, callback) {
      const box = element('section', undefined, 'bd-section');
      const heading = element('div', undefined, 'bd-section-top');
      heading.append(element('h3', title));
      if (callback) heading.append(button(actionName, '', callback));
      box.append(heading);
      parent.append(box);
      return box;
    }

    function property(key, value) {
      edit((next) => {
        if (next[key] === value) return false;
        next[key] = value;
      }, selected, key === 'renderer');
    }

    function blockPanel() {
      const panel = pane('block');
      panel.replaceChildren();
      const layout = element('div', undefined, 'bd-block-layout');
      panel.append(layout);
      const info = section(layout, 'Свойства блока');
      const fields = element('div', undefined, 'bd-field-grid');
      info.append(fields);
      field(fields, 'Название', 'block.title', draft.title, (v) => property('title', v), { wide: true, max: 160 });
      field(fields, 'ID', 'block.id', draft.id, (v) => property('id', v), { wide: true, max: 64, readonly: Boolean(original) });
      field(fields, 'Группа', 'block.group', draft.group, (v) => property('group', v), { max: 64 });
      field(fields, 'Этап отрисовки', 'block.phase', draft.phase || 'land', (v) => property('phase', v), { choices: phases });
      const known = new Set(['vector', draft.renderer, ...(api?.BayEngine?.renderers?.keys() ?? api?.BayNative?.painters?.keys() ?? []), 'widget']);
      field(fields, 'Кисть', 'block.renderer', draft.renderer, (v) => property('renderer', v), { wide: true,
        choices: Object.fromEntries([...known].filter(Boolean).map((key) => [key, key === 'vector' ? 'Векторный рисунок' : key])) });
      for (const [i, label] of ['Позиция X', 'Позиция Y', 'Ширина', 'Высота'].entries()) {
        field(fields, label, `bounds.${i}`, draft.bounds[i], (value) => {
          const number = numeric(value);
          if (!Number.isFinite(number) || Math.abs(number) > 100000 || (i >= 2 && number <= 0)) throw new Error('Введите допустимое число для границы');
          edit((next) => { next.bounds[i] = number; }, selected, false);
        });
      }
      field(fields, 'Описание', 'block.description', draft.description, (v) => property('description', v), { wide: true, area: true, max: 4096 });

      const panels = element('div', undefined, 'bd-cards');
      layout.append(panels);
      const params = section(panels, 'Параметры', 'Добавить параметр', () => edit((next) => {
        next.defaults ??= {};
        let i = 1;
        while (own(next.defaults, `param${i}`) || next.controls?.some((control) => control.key === `param${i}`)) i++;
        next.defaults[`param${i}`] = 0;
      }));
      const defaults = draft.defaults ?? {}, controls = draft.controls ?? [];
      for (const key of new Set([...Object.keys(defaults), ...controls.map((control) => control.key)])) {
        const control = controls.find((option) => option.key === key);
        const row = element('div', undefined, 'bd-card');
        const grid = element('div', undefined, 'bd-field-grid');
        row.append(grid);
        const updateControl = (callback) => edit((next) => callback(next.controls.find((item) => item.key === key)));
        field(grid, 'Ключ', `defaults.${key}.key`, key, (value) => edit((next) => {
          const name = value.trim();
          if (name === key) return false;
          if (!fieldSyntax.test(name) || invalidKeys.has(name) || own(defaults, name) || controls.some((entry) => entry.key === name)) throw new Error('Введите уникальный ключ параметра');
          if (own(defaults, key)) {
            next.defaults[name] = next.defaults[key];
            delete next.defaults[key];
          }
          const changed = next.controls?.find((entry) => entry.key === key);
          if (changed) changed.key = name;
        }), { max: 64 });
        const value = defaults[key];
        if (control?.type === 'color') colorField(grid, 'Начальное значение', `defaults.${key}`, value, (input) => edit((next) => {
          next.defaults ??= {};
          setField(next.defaults, key, input);
        }));
        else field(grid, 'Начальное значение', `defaults.${key}`, typeof value === 'string' && scalar(value) !== value ? JSON.stringify(value) : value,
          (input) => edit((next) => { (next.defaults ??= {})[key] = scalar(input); }));
        field(grid, 'Настройка', `controls.${key}.type`, control?.type || '', (type) => edit((next) => {
          const list = next.controls ??= [];
          const index = list.findIndex((entry) => entry.key === key);
          if (!type) { if (index >= 0) list.splice(index, 1); return; }
          const entry = { key, label: control?.label || key, type };
          if (type === 'range') Object.assign(entry, { min: 0, max: 1, step: .05 });
          if (type === 'select') entry.options = [[defaults[key] ?? '', 'Значение']];
          if (index >= 0) list[index] = entry;
          else list.push(entry);
        }), { choices: types });
        if (control) field(grid, 'Подпись', `controls.${key}.label`, control.label, (v) => updateControl((entry) => { entry.label = v; }), { max: 160 });
        if (control?.type === 'range') {
          for (const [limit, label] of Object.entries({ min: 'Минимум', max: 'Максимум', step: 'Шаг' })) {
            field(grid, label, `controls.${key}.${limit}`, control[limit], (v) => {
              const n = numeric(v);
              if (!Number.isFinite(n)) throw new Error('Введите число');
              updateControl((entry) => { entry[limit] = n; });
            });
          }
        }
        if (control?.type === 'select') field(grid, 'Варианты [значение, подпись]', `controls.${key}.options`, JSON.stringify(control.options),
          (v) => updateControl((entry) => { entry.options = checkTree(JSON.parse(v)); }), { area: true, wide: true });
        row.append(button('Удалить параметр', '', () => edit((next) => {
          if (next.defaults) delete next.defaults[key];
          if (next.controls) next.controls = next.controls.filter((entry) => entry.key !== key);
        })));
        params.append(row);
      }

      const variants = section(panels, 'Условия', 'Добавить условие', () => edit((next) => {
        (next.variants ??= []).push({ when: { time: ['night'] }, set: { opacity: .8 } });
      }));
      for (const [i, variant] of (draft.variants ?? []).entries()) {
        const row = element('div', undefined, 'bd-card');
        const grid = element('div', undefined, 'bd-field-grid');
        row.append(grid);
        for (const [axis, label, allowed] of [
          ['time', 'Время суток', ['dawn', 'day', 'dusk', 'night']],
          ['weather', 'Погода', ['clear', 'clouds', 'fog', 'rain', 'storm', 'snow']],
          ['season', 'Сезон', ['winter', 'spring', 'summer', 'autumn']],
        ]) {
          field(grid, label, `variants.${i}.when.${axis}`, variant.when?.[axis]?.join(', '), (input) => {
            const values = input.split(',').map((v) => v.trim()).filter(Boolean);
            if (values.some((v) => !allowed.includes(v))) throw new Error(`Допустимые значения: ${allowed.join(', ')}`);
            edit((next) => setField(next.variants[i].when, axis, values.length ? [...new Set(values)] : undefined));
          }, { title: allowed.join(', '), placeholder: allowed.join(', ') });
        }
        const other = { ...variant.when };
        for (const axis of ['time', 'weather', 'season']) delete other[axis];
        field(grid, 'Другие условия', `variants.${i}.when`, JSON.stringify(other), (input) => {
          const value = checkTree(JSON.parse(input));
          if (!record(value)) throw new Error('Введите объект JSON');
          edit((next) => {
            const src = next.variants[i].when;
            next.variants[i].when = Object.assign({}, ...['time', 'weather', 'season'].filter((axis) => own(src, axis)).map((axis) => ({ [axis]: src[axis] })), value);
          });
        }, { area: true, wide: true });
        field(grid, 'Новые значения', `variants.${i}.set`, JSON.stringify(variant.set), (input) => {
          const value = checkTree(JSON.parse(input));
          if (!record(value)) throw new Error('Введите объект JSON');
          edit((next) => { next.variants[i].set = value; });
        }, { area: true, wide: true });
        row.append(button('Удалить условие', '', () => edit((next) => { next.variants.splice(i, 1); })));
        variants.append(row);
      }
    }

    function previewState() {
      const date = new Date();
      return api?.previewState ?? { date, month: date.getMonth() + 1, hour: -1, kind: 'clear', night: 0, dusk: 0, wind: 3 };
    }

    function scope(state, dt) {
      const vector = api?.BlockVector;
      const model = api?.BayBlocks;
      const base = model ? model.resolve(draft, {}, model.climate(state)) : draft.defaults;
      return Object.assign(vector?.scope(state, elapsed, dt, pointer) ?? Object.create(null), base);
    }

    function scriptPanel() {
      const panel = pane('script');
      panel.replaceChildren();
      const sectionBox = section(panel, 'Формулы параметров', 'Добавить формулу', () => edit((next) => {
        const script = next.script ??= {};
        let i = 1;
        while (own(script, `value${i}`)) i++;
        script[`value${i}`] = '0';
      }));
      sectionBox.append(element('div', 'Формулы выполняются сверху вниз. В поле элемента используйте $имя или =выражение.', 'bd-muted'));
      for (const [key, formula] of Object.entries(draft.script ?? {})) {
        const row = element('div', undefined, 'bd-formula');
        field(row, 'Параметр', `script.${key}.key`, key, (value) => edit((next) => {
          const name = value.trim();
          if (name === key) return false;
          if (!api?.BlockExpressions?.isName(name) || own(next.script, name)) throw new Error('Введите уникальное имя переменной');
          next.script = Object.fromEntries(Object.entries(next.script).map(([k, f]) => [k === key ? name : k, f]));
        }), { max: 64 });
        const expression = field(row, 'Выражение', `script.${key}.formula`, formula, (value) => {
          edit((next) => { next.script[key] = value; }, selected, false);
          updateScriptDiagnostics(sectionBox);
        }, { max: 320 });
        expression.addEventListener('input', () => {
          let message = '';
          try { api?.BlockExpressions?.compile(expression.value.replace(/^=/, '')); }
          catch (error) { message = `script.${key}: ${error.message}`; }
          expression.setAttribute('aria-invalid', String(Boolean(message)));
          updateScriptDiagnostics(sectionBox, message);
        });
        row.append(button('Удалить', '', () => edit((next) => { delete next.script[key]; })));
        sectionBox.append(row);
      }
      updateScriptDiagnostics(sectionBox);
    }

    function updateScriptDiagnostics(sectionBox, pending) {
      const issues = pending === undefined ? [...staticErrors] : [pending].filter(Boolean);
      if (pending === undefined && !issues.length) {
        try { api?.BlockVector?.run(draft.script, scope(previewState(), 0)); }
        catch (error) { issues.push(error.message); }
      }
      const diagnostics = sectionBox.querySelector('output') ?? element('output');
      diagnostics.textContent = issues.join('\n');
      diagnostics.dataset.error = 'true';
      diagnostics.hidden = !issues.length;
      sectionBox.append(diagnostics);
    }

    function value(raw, env, fallback = 0) {
      let n = raw;
      try {
        if (typeof raw === 'string' && raw.startsWith('=')) n = api.BlockExpressions.compile(raw.slice(1))(env);
        else if (typeof raw === 'string' && raw.startsWith('$')) n = env[raw.slice(1)];
      } catch { return fallback; }
      return typeof n === 'boolean' ? +n : Number.isFinite(n) ? n : fallback;
    }

    function nodeTransform(node, env) {
      const tr = node.transform ?? {};
      const x = value(tr.originX, env), y = value(tr.originY, env);
      return new DOMMatrix().translate(value(tr.x, env) + x, value(tr.y, env) + y).rotate(value(tr.rotation, env))
        .scale(clamp(value(tr.scaleX, env, 1), -16, 16), clamp(value(tr.scaleY, env, 1), -16, 16)).translate(-x, -y);
    }

    function bounds(points) {
      if (!points.length) return null;
      const xs = points.map((point) => point[0]), ys = points.map((point) => point[1]);
      const x = Math.min(...xs), y = Math.min(...ys);
      return [x, y, Math.max(...xs) - x, Math.max(...ys) - y];
    }

    function geometry(node, env) {
      const n = (key, fallback = 0) => value(node[key], env, fallback);
      switch (node.type) {
        case 'rect': case 'image': return [n('x'), n('y'), n('width', 24), n('height', 24)];
        case 'ellipse': return [n('cx') - n('rx'), n('cy') - n('ry'), n('rx') * 2, n('ry') * 2];
        case 'circle': case 'star': return [n('cx') - n('r'), n('cy') - n('r'), n('r') * 2, n('r') * 2];
        case 'line': return bounds([[n('x1'), n('y1')], [n('x2'), n('y2')]]);
        case 'polygon': return bounds((node.points ?? []).slice(0, 128).map((pair) => [value(pair?.[0], env), value(pair?.[1], env)]));
        case 'text': {
          const size = n('fontSize', 16);
          const content = typeof node.text === 'string' && node.text.startsWith('$') ? env[node.text.slice(1)] : node.text;
          const width = Math.min(n('maxWidth', Infinity) || Infinity, Math.max(12, String(content ?? '').length * size * .62));
          const x = n('x') - ({ center: width / 2, right: width, end: width }[node.align] || 0);
          return [x, n('y') - (node.baseline === 'middle' ? size / 2 : node.baseline === 'top' ? 0 : size), width, size];
        }
        case 'path': {
          if (typeof node.d === 'string' && node.d.length <= 4096) {
            if (sizeCache.has(node.d)) return sizeCache.get(node.d);
            svgPath.setAttribute('d', node.d);
            const box = svgPath.getBBox();
            const result = [box.x, box.y, box.width, box.height];
            if (sizeCache.size > 256) sizeCache.clear();
            sizeCache.set(node.d, result);
            return result;
          }
          const points = [];
          for (const command of (node.commands ?? []).slice(0, 128)) {
            if (!Array.isArray(command)) continue;
            for (let i = 1; i < command.length; i += 2) points.push([value(command[i], env), value(command[i + 1], env)]);
          }
          return bounds(points);
        }
        default: return null;
      }
    }

    function outline(matrix, [x, y, w, h]) {
      return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([x, y]) => matrix.transformPoint({ x, y }));
    }

    function findItems(env) {
      const items = [];
      let remaining = 512;
      function visit(nodes, parent, env, path = []) {
        const out = [];
        for (let i = 0; i < nodes.length && remaining > 0; i++) {
          --remaining;
          const node = nodes[i];
          if (!record(node)) continue;
          const key = [...path, i];
          const m = parent.multiply(nodeTransform(node, env));
          const item = { key, parent, matrix: m, env, area: null, visible: Boolean(value(node.visible, env, 1)) };
          items.push(item);
          if (Array.isArray(node.children)) {
            const points = [];
            const count = node.type === 'repeat' ? clamp(Math.floor(value(node.count, env)), 0, 64) : 1;
            for (let j = 0; j < count && remaining > 0; j++) {
              const local = node.type === 'repeat' ? { ...env, index: j, ratio: count > 1 ? j / (count - 1) : 0 } : env;
              points.push(...visit(node.children, m, local, key));
            }
            item.area = bounds(points.map(({ x, y }) => [x, y]));
            if (item.area) item.edge = outline(new DOMMatrix(), item.area);
          } else {
            try { item.area = geometry(node, env); } catch { /* Invalid geometry is reported by the renderer. */ }
            if (item.area) item.edge = outline(m, item.area);
          }
          if (item.edge) out.push(...item.edge);
        }
        return out;
      }
      visit(draft.nodes, new DOMMatrix(), env);
      return items;
    }

    function nativePaint(state, env, dt) {
      if (typeof capture === 'function') {
        if (draft !== captureDraft) {
          captureDraft = draft;
          const version = ++captureVersion;
          Promise.resolve().then(() => capture(clone(draft))).then((image) => {
            if (dialog.open && captureVersion === version) { captured = image; dirty = true; }
          }).catch((error) => { if (captureVersion === version) { runtimeMessage = error.message; dirty = true; } });
        }
        if (captured) {
          c.drawImage(captured, 0, 0, draft.bounds[2], draft.bounds[3]);
          return '';
        }
      }
      const adapter = api?.BayEngine?.renderers?.get(draft.renderer);
      if(adapter?.animated) {
        if(draft !== previousNative?.block || state !== previousNative?.root){
          previousNative = {block:draft,item:{id:draft.id},root:state,values:env,scriptResolved:true};
          adapter.prepare?.(previousNative,state);
        }
        previousNative.values=env;
        c.translate(-draft.bounds[0],-draft.bounds[1]);
        adapter.draw(c,previousNative,elapsed,dt,()=>{});
        return '';
      }
      const native = api?.BayNative;
      if (!native?.painters?.has(draft.renderer) || mutableNative.has(draft.renderer)) return 'Эта кисть отображается в составе сцены';
      if (draft !== previousNative?.block || state !== previousNative?.root) {
        previousNative = { block: draft, item: { id: draft.id }, root: state, values: env };
        native.prepare(previousNative, state);
      }
      previousNative.values = env;
      c.translate(-draft.bounds[0], -draft.bounds[1]);
      native.paint(c, previousNative, elapsed, dt, () => {});
      return '';
    }

    function paint(dt) {
      const width = stage.clientWidth, height = stage.clientHeight;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      if (!width || !height) return;
      const pixelsX = Math.max(1, Math.round(width * ratio)), pixelsY = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== pixelsX) canvas.width = pixelsX;
      if (canvas.height !== pixelsY) canvas.height = pixelsY;
      const [left, top, w, h] = draft.bounds;
      const scale = Math.max(.001, Math.min((width - 30) / w, (height - 30) / h) * zoom);
      const x = (width - w * scale) / 2, y = (height - h * scale) / 2;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, width, height);
      c.fillStyle = '#172535';
      c.fillRect(x, y, w * scale, h * scale);
      c.save();
      let env = {}, errorText = '';
      try {
        const state = previewState();
        env = scope(state, dt);
        try { api?.BlockVector?.run(draft.script, env); } catch (error) { errorText = error.message; }
        c.beginPath();
        c.rect(x, y, w * scale, h * scale);
        c.clip();
        c.translate(x, y);
        c.scale(scale, scale);
        if (env.visible !== false && env.visible !== 0) {
          c.globalAlpha = clamp(Number.isFinite(env.opacity) ? env.opacity : 1, 0, 1);
          if (draft.renderer === 'vector') {
            const errors = api?.BlockVector?.draw(c, draft, env, redrawImage);
            errorText ||= errors?.[0] ?? (api?.BlockVector ? '' : 'Предпросмотр ещё загружается');
          } else {
            const nativeError = nativePaint(state, env, dt);
            errorText ||= nativeError;
          }
        }
      } catch (error) { errorText ||= error.message; }
      finally { c.restore(); }
      paintInfo = { x, y, scale, env, left, top };
      c.strokeStyle = '#425a71';
      c.strokeRect(x, y, w * scale, h * scale);
      if (selected && draft.renderer === 'vector') {
        const item = findItems(env).find((candidate) => pathKey(candidate.key) === pathKey(selected) && candidate.edge);
        if (item) {
          c.beginPath();
          for (const [i, point] of item.edge.entries()) c[i ? 'lineTo' : 'moveTo'](x + point.x * scale, y + point.y * scale);
          c.closePath();
          c.lineWidth = 3;
          c.strokeStyle = '#0d1925a8';
          c.stroke();
          c.lineWidth = 1;
          c.setLineDash([5, 3]);
          c.strokeStyle = '#b7faeb';
          c.stroke();
          c.setLineDash([]);
          const handle = item.edge[2];
          c.fillStyle = '#14252c';
          c.fillRect(x + handle.x * scale - 4, y + handle.y * scale - 4, 8, 8);
          c.strokeRect(x + handle.x * scale - 4, y + handle.y * scale - 4, 8, 8);
        }
      }
      const text = errorText || runtimeMessage || staticErrors[0] || `${w} × ${h}  ·  ${draft.renderer === 'vector' ? 'Перетащите элемент или потяните за угол рамки' : draft.renderer}`;
      if (detail.textContent !== text) detail.textContent = text;
      detail.dataset.error = String(Boolean(errorText || runtimeMessage || staticErrors.length));
    }

    function frame(ms) {
      request = requestAnimationFrame(frame);
      if (mode !== 'drawing' || (ms - last < 33 && !dirty)) return;
      if (!dirty && !playing) return;
      const dt = last ? Math.min(.12, (ms - last) / 1000) : 0;
      last = ms;
      if (playing) elapsed += dt;
      dirty = false;
      paint(playing ? dt : 0);
    }

    function local(event) {
      if (!paintInfo) return null;
      const box = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - box.left - paintInfo.x) / paintInfo.scale,
        y: (event.clientY - box.top - paintInfo.y) / paintInfo.scale,
      };
    }

    function aim(event) {
      const point = local(event);
      if (point) Object.assign(pointer, { x: point.x + draft.bounds[0], y: point.y + draft.bounds[1], active: true });
      return point;
    }

    function contains(item, point, margin) {
      if (!item.area || !item.visible) return false;
      const p = item.edge && Array.isArray(part(draft, item.key)?.children) ? point : item.matrix.inverse().transformPoint(point);
      const [x, y, width, height] = item.area;
      return p.x >= x - margin && p.x <= x + width + margin && p.y >= y - margin && p.y <= y + height + margin;
    }

    function offset(raw, shift) {
      const step = round(shift);
      if (!step) return raw;
      if (typeof raw === 'string' && /^[=$]/.test(raw)) {
        const formula = `=(${raw.slice(1)}) + (${step})`;
        if (formula.length > 321) throw new Error('Формула сдвига превышает 320 символов');
        return formula;
      }
      return round((Number.isFinite(raw) ? raw : 0) + step);
    }

    function shiftNode(block, path, source, dx, dy) {
      if (!dx && !dy) return;
      const x = offset(source.x, dx), y = offset(source.y, dy);
      const tr = part(block, path).transform ??= {};
      setField(tr, 'x', x);
      setField(tr, 'y', y);
    }

    function scaleValue(raw, factor) {
      const multiplier = round(factor);
      if (multiplier === 1) return raw;
      if (typeof raw === 'string' && /^[=$]/.test(raw)) {
        const formula = `=(${raw.slice(1)}) * ${multiplier}`;
        if (formula.length > 321) throw new Error('Формула масштаба превышает 320 символов');
        return formula;
      }
      return clamp(round((Number.isFinite(raw) ? raw : 1) * multiplier), -16, 16);
    }

    canvas.onpointerdown = (event) => {
      if (event.button !== 0 || busy || draft.renderer !== 'vector') return;
      pointer.down = true;
      const point = aim(event);
      if (!point) return;
      canvas.focus({ preventScroll: true });
      const items = findItems(paintInfo.env);
      const active = selected && items.find((item) => pathKey(item.key) === pathKey(selected) && item.edge);
      const handle = active?.edge[2];
      const resize = handle && Math.hypot(point.x - handle.x, point.y - handle.y) * paintInfo.scale <= 10;
      const item = resize ? active : items.reverse().find((item) => contains(item, point, 5 / paintInfo.scale));
      if (!item) { drawSelection(null); return; }
      drawSelection(item.key);
      const inverse = (resize ? item.matrix : item.parent).inverse();
      const origin = inverse.transformPoint(point);
      if (!Number.isFinite(origin.x) || !Number.isFinite(origin.y)) return;
      const source = { ...part(draft, selected).transform };
      const pivot = resize ? { x: value(source.originX, item.env), y: value(source.originY, item.env) } : null;
      drag = { id: event.pointerId, original: draft, selected, inverse, origin, source, pivot };
      canvas.setPointerCapture(event.pointerId);
    };

    canvas.onpointermove = (event) => {
      const point = aim(event);
      if (!point) return;
      dirty = true;
      if (!drag || drag.id !== event.pointerId) return;
      const position = drag.inverse.transformPoint(point);
      const dx = round(position.x - drag.origin.x), dy = round(position.y - drag.origin.y);
      if (!dx && !dy && !drag.working) return;
      try {
        drag.working ??= clone(drag.original);
        const transform = part(drag.working, selected).transform = { ...drag.source };
        if (drag.pivot) {
          const width = drag.origin.x - drag.pivot.x, height = drag.origin.y - drag.pivot.y;
          const factorX = Math.abs(width) > .001 ? clamp(1 + dx / width, .06, 16) : 1;
          const factorY = Math.abs(height) > .001 ? clamp(1 + dy / height, .06, 16) : 1;
          setField(transform, 'scaleX', scaleValue(transform.scaleX, factorX));
          setField(transform, 'scaleY', scaleValue(transform.scaleY, factorY));
        } else shiftNode(drag.working, selected, drag.source, dx, dy);
        drag.changed = Boolean(dx || dy);
        draft = drag.changed ? { ...drag.working } : drag.original;
      } catch (error) { message(error.message, true); }
    };

    function stopDrag(event, commit) {
      pointer.down = false;
      if (!drag || drag.id !== event.pointerId) return;
      if (commit && drag.changed) recordHistory({ draft: drag.original, selected: drag.selected });
      else draft = drag.original;
      drag = null;
      updateView();
    }

    canvas.onpointerup = (event) => stopDrag(event, true);
    canvas.onpointercancel = (event) => stopDrag(event, false);
    canvas.onlostpointercapture = (event) => stopDrag(event, false);
    canvas.onpointerleave = () => {
      if (!drag) Object.assign(pointer, { active: false, down: false });
    };

    async function send(saving) {
      if (busy || (mode === 'json' && !applyJson())) return;
      const callback = saving ? save : download;
      if (typeof callback !== 'function') return;
      renderValidation();
      if (staticErrors.length) { message(staticErrors[0], true); return; }
      const snapshot = draft;
      busy = true;
      syncButtons();
      message(saving ? 'Сохранение блока…' : 'Подготовка архива…');
      try {
        const result = saving ? await callback(clone(snapshot), original && clone(original)) : await callback(clone(snapshot));
        if (saving) {
          original = clone(result?.block ?? snapshot);
          saved = snapshot;
          const id = get('[data-field="block.id"]');
          if (id) id.readOnly = true;
          message('Блок сохранён');
        } else message('Архив подготовлен');
      } catch (error) { message(error.message || String(error), true); }
      finally { busy = false; syncButtons(); }
    }

    function close() {
      if (busy) return;
      if ((draft !== saved || (mode === 'json' && json.value !== jsonValue)) && !confirm('Закрыть редактор без сохранения изменений?')) return;
      dialog.close();
    }

    function changeZoom(factor) {
      zoom = factor ? clamp(zoom * factor, .35, 4) : 1;
      action('fit').textContent = `${Math.round(zoom * 100)}%`;
      dirty = true;
    }

    action('close').onclick = close;
    action('undo').onclick = () => history(changes, undone);
    action('redo').onclick = () => history(undone, changes);
    action('add').onclick = () => addNode(get('[data-add-type]').value);
    action('delete').onclick = deleteNode;
    action('clone').onclick = duplicateNode;
    action('front').onclick = () => { if (selected) moveNode(selected, selected.at(-1) + 1); };
    action('back').onclick = () => { if (selected) moveNode(selected, selected.at(-1) - 1); };
    action('asset').onclick = () => fileInput.click();
    action('save').onclick = () => send(true);
    action('download').onclick = () => send(false);
    action('apply-json').onclick = applyJson;
    action('reset-json').onclick = setJson;
    action('play').onclick = () => {
      playing = !playing;
      action('play').textContent = playing ? 'Ⅱ' : '▶';
      action('play').setAttribute('aria-label', playing ? 'Приостановить анимацию' : 'Запустить анимацию');
      dirty = true;
    };
    action('fit').onclick = () => changeZoom(0);
    action('zoom-in').onclick = () => changeZoom(1.25);
    action('zoom-out').onclick = () => changeZoom(.8);
    fileInput.onchange = () => { addAssets(Array.from(fileInput.files)); fileInput.value = ''; };
    stage.ondragover = (event) => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault();
      stage.dataset.drop = 'true';
      event.dataTransfer.dropEffect = 'copy';
    };
    stage.ondragleave = () => { stage.dataset.drop = 'false'; };
    stage.ondrop = (event) => {
      stage.dataset.drop = 'false';
      if (!event.dataTransfer.files.length) return;
      event.preventDefault();
      addAssets(Array.from(event.dataTransfer.files));
    };
    for (const item of dialog.querySelectorAll('[data-tab]')) item.onclick = () => tab(item.dataset.tab);
    dialog.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.isComposing || busy) return;
      const text = event.target.closest('input,textarea,select');
      const control = event.ctrlKey || event.metaKey;
      if (control && event.code === 'KeyS') { event.preventDefault(); text?.blur(); send(true); return; }
      if (control && !text && (event.code === 'KeyZ' || event.code === 'KeyY')) {
        event.preventDefault();
        if (event.code === 'KeyY' || event.shiftKey) history(undone, changes);
        else history(changes, undone);
        return;
      }
      if (text || mode !== 'drawing' || !part(draft, selected)) return;
      if (event.key === 'Delete') { event.preventDefault(); deleteNode(); return; }
      const offsets = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (!own(offsets, event.key)) return;
      const step = event.shiftKey ? 10 : 1;
      const [x, y] = offsets[event.key];
      event.preventDefault();
      edit((next) => shiftNode(next, selected, part(draft, selected).transform ?? {}, x * step, y * step));
    });
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
    const observer = new ResizeObserver(() => { dirty = true; });
    observer.observe(stage);
    dialog.addEventListener('close', () => {
      cancelAnimationFrame(request);
      observer.disconnect();
      dialog.remove();
    }, { once: true });
    tab('drawing');
    dialog.showModal();
    request = requestAnimationFrame(frame);
    return dialog;
  }

  return Object.freeze({ open });
})();

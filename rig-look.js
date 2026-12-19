'use strict';
window.RigLook = (() => {
  const labels = {
    fur: 'Шерсть',
    stripe: 'Полосы',
    belly: 'Живот',
    eyes: 'Глаза',
    collar: 'Ошейник',
    coat: 'Куртка',
    hat: 'Шапка',
    scarf: 'Шарф',
    canopy: 'Зонт',
    trim: 'Отделка',
  };
  const styles = { winter: 'Пуховик', jacket: 'Куртка', summer: 'Летний костюм', raincoat: 'Дождевик' };
  const seasons = { base: 'Весь год', winter: 'Зима', spring: 'Весна', summer: 'Лето', autumn: 'Осень' };
  const safeKey = (k) => /^[a-zA-Z][\w-]{0,47}$/.test(k) && !(k in Object.prototype);
  function hex(value) {
    if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
    if (/^#[0-9a-f]{3}$/i.test(value)) return value.replace(/[^#]/g, (c) => c + c).toLowerCase();
    return null;
  }
  function read(el, name) {
    for (let n = el; n; n = n.parentElement) {
      if (n.hasAttribute(name)) return n.getAttribute(name);
      if ((name === 'data-slot' || name === 'data-winter') && n.hasAttribute('fill')) return null;
    }
    return null;
  }
  function node(tag, text, cls) {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  function action(text, fn) {
    const b = node('button', text);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  function select(parent, title, pairs, value, fn) {
    const field = node('label', title, 'field');
    const list = node('select');
    for (const [key, name] of pairs) list.add(new Option(name, key));
    list.value = value;
    list.onchange = () => fn(list.value);
    field.append(list);
    parent.append(field);
  }
  function swatch(parent, title, value, fn, reset, resetTitle = 'Сбросить') {
    const row = node('div', null, 'row');
    const label = node('label', title);
    label.style.cssText = 'overflow-wrap:anywhere;cursor:pointer;font-size:12px';
    const color = node('input');
    color.type = 'color';
    color.value = hex(value) || '#fafafa';
    color.title = title;
    color.setAttribute('aria-label', title);
    color.style.cssText = 'flex:0 0 46px;height:32px;padding:1px 3px;cursor:pointer';
    const code = node('input');
    code.type = 'text';
    code.maxLength = 7;
    code.placeholder = 'нет';
    code.value = hex(value) || '';
    code.setAttribute('aria-label', title + ' HEX');
    code.style.cssText = 'flex:0 0 76px;padding:7px 4px;text-align:center;font:12px monospace';
    label.onclick = () => color.click();
    color.oninput = () => {
      code.value = color.value;
    };
    color.onchange = () => fn(color.value);
    code.onchange = () => {
      const v = hex('#' + code.value.trim().replace(/^#/, ''));
      if (v) fn(v);
      else code.value = hex(value) || '';
    };
    code.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        code.blur();
      }
    };
    row.append(label, color, code);
    if (reset) {
      const clear = action('↺', reset);
      clear.title = resetTitle;
      clear.setAttribute('aria-label', resetTitle + ' · ' + title);
      clear.style.cssText = 'flex:0 0 28px;padding:6px 0';
      row.append(clear);
    }
    parent.append(row);
  }
  function render(holder, ctx) {
    const { root, state, profile: p } = ctx;
    const update = () => {
      ctx.commit();
      ctx.refresh();
    };
    const shapes = Array.from(root.querySelectorAll('path,circle,ellipse,rect'));
    const part = shapes[state.part];
    const person = p.kind === 'person' || root.getAttribute('data-id') === 'resident';
    const breeds = Object.keys(p.breeds || {}).filter(safeKey);
    const breed = [state.breed, p.pet?.breed, 'tabby', breeds[0]].find((b) => breeds.includes(b));
    const slots = [...new Set(shapes.map((s) => read(s, 'data-slot')).filter((k) => k && safeKey(k)))];
    const current = ['winter', 'spring', 'summer', 'autumn'][Math.floor((state.month % 12) / 3)] || 'winter';
    const hint = (text) => holder.append(node('div', text, 'hint'));
    const addHeader = (title) => holder.append(node('strong', title));
    holder.replaceChildren();
    if (breed) {
      select(
        holder,
        'Порода для просмотра',
        breeds.map((b) => [b, p.breeds[b].name || b]),
        breed,
        (b) => {
          state.breed = b;
          state.part = -1;
          ctx.refresh();
        },
      );
      const primary = action('Выбрать по умолчанию', () => {
        (p.pet ??= {}).breed = breed;
        update();
      });
      primary.disabled = breed === (p.pet?.breed || 'tabby');
      if (primary.disabled) primary.textContent = 'Порода по умолчанию';
      holder.append(primary, node('hr'));
    }
    const style = p.outfit?.style;
    if (person) {
      select(holder, 'Одежда', [['auto', 'По погоде'], ...Object.entries(styles)], style || 'auto', (key) => {
        if (key === 'auto') {
          if (p.outfit) delete p.outfit.style;
        } else (p.outfit ??= {}).style = key;
        update();
      });
    }
    // Override resolution mirrors the draw order in BayRigs.compile.
    const garment = Object.hasOwn(styles, style)
      ? style
      : current === 'winter'
        ? 'winter'
        : current === 'summer'
          ? 'summer'
          : 'jacket';
    const clothes = person ? p.outfit?.[garment] : null;
    function resolved(slot) {
      return (
        p.pet?.colors?.[slot] ||
        p.breeds?.[breed]?.colors?.[slot] ||
        clothes?.[slot] ||
        p.palette?.[current]?.[slot] ||
        p.palette?.base?.[slot]
      );
    }
    if (part) {
      const bone = part.closest('[data-bone]')?.getAttribute('data-bone');
      addHeader('Деталь ' + (Number(state.part) + 1) + (bone ? ' · ' + bone : ''));
      const slot = read(part, 'data-slot');
      const fill = hex(read(part, 'fill'));
      if (slots.length) {
        select(
          holder,
          'Связать с цветом',
          [['', 'Свой цвет'], ...slots.map((k) => [k, labels[k] || k])],
          slot || '',
          (key) => {
            if (key) part.setAttribute('data-slot', key);
            else {
              part.setAttribute('fill', hex(resolved(slot)) || fill || 'none');
              part.removeAttribute('data-slot');
            }
            update();
          },
        );
      }
      if (slot) hint('Смена заливки или зимнего цвета отделит эту деталь от общей палитры.');
      function localPaint(attr, value) {
        if (attr !== 'stroke') {
          if (slot) part.setAttribute('fill', hex(resolved(slot)) || fill || '#000000');
          part.removeAttribute('data-slot');
        }
        if (value == null) part.removeAttribute(attr);
        else part.setAttribute(attr, value);
        update();
      }
      swatch(
        holder,
        'Заливка',
        resolved(slot) || fill,
        (v) => localPaint('fill', v),
        () => localPaint('fill', 'none'),
        'Убрать заливку',
      );
      swatch(
        holder,
        'Контур',
        read(part, 'stroke'),
        (v) => localPaint('stroke', v),
        () => localPaint('stroke', 'none'),
        'Убрать контур',
      );
      if (hex(read(part, 'stroke'))) {
        const width = node('input');
        width.type = 'number';
        width.min = '0.1';
        width.max = '32';
        width.step = '0.1';
        width.value = read(part, 'stroke-width') || '1';
        const field = node('label', 'Толщина контура', 'field');
        width.onchange = () => {
          if (!Number.isFinite(width.valueAsNumber)) return;
          part.setAttribute('stroke-width', String(Math.max(0.1, Math.min(32, width.valueAsNumber))));
          update();
        };
        field.append(width);
        holder.append(field);
      }
      swatch(
        holder,
        'Зимой',
        read(part, 'data-winter'),
        (v) => localPaint('data-winter', v),
        part.hasAttribute('data-winter')
          ? () => {
              part.removeAttribute('data-winter');
              update();
            }
          : null,
        'Вернуть обычный цвет',
      );
      holder.append(node('hr'));
    } else hint('Нажмите на рисунок, чтобы настроить цвет отдельной детали.');
    if (slots.length) {
      addHeader(breed ? 'Палитра породы' : person ? 'Цвета одежды' : 'Общие цвета');
      if (person && !Object.hasOwn(styles, style)) {
        hint('Для настройки комплекта выберите одежду выше. Затем можно вернуть смену по погоде.');
      }
      const season = Object.hasOwn(seasons, state.lookSeason) ? state.lookSeason : 'base';
      if (!person && !breed) {
        select(holder, 'Сезон палитры', Object.entries(seasons), season, (k) => {
          state.lookSeason = k;
          if (k !== 'base') state.month = { winter: 1, spring: 4, summer: 7, autumn: 10 }[k];
          ctx.refresh();
        });
      }
      for (const k of slots) {
        const clothing = person && ['coat', 'hat', 'scarf', 'canopy', 'trim'].includes(k);
        if (clothing && !Object.hasOwn(styles, style)) continue;
        const target = (create) => {
          if (breed) return create ? (p.breeds[breed].colors ??= {}) : p.breeds[breed].colors;
          if (clothing) return create ? (p.outfit[style] ??= {}) : clothes;
          return create ? ((p.palette ??= {})[season] ??= {}) : p.palette?.[season];
        };
        const fallback = read(
          shapes.find((el) => read(el, 'data-slot') === k),
          'fill',
        );
        const value = (breed && p.pet?.colors?.[k]) || target(false)?.[k] || p.palette?.base?.[k] || fallback;
        swatch(
          holder,
          labels[k] || k,
          value,
          (v) => {
            if (breed && p.pet?.colors) delete p.pet.colors[k];
            target(true)[k] = v;
            update();
          },
          target(false)?.[k] && !breed
            ? () => {
                delete target(false)[k];
                update();
              }
            : null,
        );
      }
      holder.append(node('hr'));
    }
    const groups = new Map();
    for (const shape of shapes) {
      if (read(shape, 'data-slot')) continue;
      const color = hex(read(shape, 'fill'));
      if (!color) continue;
      if (!groups.has(color)) groups.set(color, []);
      groups.get(color).push(shape);
    }
    if (groups.size) {
      addHeader('Замена по образцу');
      hint('Меняет все детали одного цвета без привязки к палитре, включая скрытые слои.');
      for (const [color, group] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
        swatch(holder, 'Деталей ' + group.length, color, (v) => {
          for (const e of group) e.setAttribute('fill', v);
          update();
        });
      }
    }
  }
  return { render };
})();

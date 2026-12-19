'use strict';
(() => {
  const help = $('keysDialog');
  const press = (id) => () => $(id)?.click();
  const commands = new Map();
  const lines = [];
  function group(title) {
    const block = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = title;
    block.append(heading);
    help.querySelector('.keyGroups').append(block);
    lines.push(block);
  }
  function bind(keys, label, title, run, repeat = false) {
    const row = document.createElement('div');
    const key = document.createElement('kbd');
    key.textContent = label;
    row.append(title, key);
    lines.at(-1).append(row);
    for (const code of keys.split(' ')) commands.set(code, { run, repeat });
  }
  function toggle() {
    if (help.open) help.close();
    else help.showModal();
  }
  $('keyHelp').onclick = toggle;
  $('closeKeys').onclick = toggle;
  help.onclick = (e) => {
    if (e.target === help) help.close();
  };
  group('Студия');
  bind('F1 Shift+Slash', 'F1 / ?', 'Горячие клавиши', toggle);
  bind('Ctrl+KeyS', 'Ctrl + S', 'Применить', press('save'));
  bind('Ctrl+KeyZ', 'Ctrl + Z', 'Отменить', press('undo'));
  bind('Ctrl+Shift+KeyZ Ctrl+KeyY', 'Ctrl + Y', 'Повторить', press('redo'));
  bind('Ctrl+KeyF', 'Ctrl + F', 'Найти сценарий', () => {
    if (tab !== 'scene') switchTab('scene');
    if (document.body.classList.contains('focus')) $('fit').click();
    $('search').focus();
    $('search').select();
  });
  const tabs = [...document.querySelectorAll('[data-tab]')];
  bind(
    tabs.map((_, i) => 'Alt+Digit' + (i + 1)).join(' '),
    'Alt + 1…' + tabs.length,
    'Вкладки по порядку',
    (e) => tabs[+e.code.at(-1) - 1].click(),
  );
  group('Предпросмотр');
  bind('Space', 'Пробел', 'Пауза или продолжение', press('pause'));
  bind('Ctrl+Enter', 'Ctrl + Enter', 'Запуск или остановка', press('run'));
  bind('KeyF', 'F', 'Развернуть или свернуть', press('fit'));
  bind('KeyM', 'M', 'Видимость маршрута', press('overlay'));
  bind('KeyZ', 'Z', 'Масштаб у точки', press('zoom'));
  bind('Escape', 'Esc', 'Закрыть меню, выйти из режима', () => {
    if (!menu.hidden) menu.hidden = true;
    else if (document.body.classList.contains('focus')) $('fit').click();
    else if (playing) preview();
    else if (zoom !== 1) zoomAt(1, 0.5, 0.5);
    else document.activeElement?.blur();
  });
  group('Персонажи');
  const scene = (fn) => () => {
    if (tab === 'scene' && !playing) fn();
  };
  bind('KeyA', 'A', 'Добавить персонажа', scene(press('addLane')));
  bind('KeyL', 'L', 'Связи и предметы', scene(press('links')));
  bind('KeyC', 'C', 'Настроить кота', () => switchTab('cat'));
  bind('Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8', '1…8', 'Выбрать дорожку', (e) => {
    const i = +e.code.at(-1) - 1;
    if (tab === 'scene' && tracks()[i] && !playing) pickTrack(i);
  });
  group('Точки маршрута');
  const point = (fn) => (e) => {
    if (tab === 'scene' && !playing && section === 'route' && route()?.points[index]) fn(e);
  };
  bind(
    'BracketLeft BracketRight',
    '[  /  ]',
    'Предыдущая или следующая',
    point((e) => {
      index = Math.max(0, Math.min(route().points.length - 1, index + (e.code === 'BracketLeft' ? -1 : 1)));
      render();
    }),
    true,
  );
  const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  for (const scale of [1, 10])
    bind(
      Object.keys(delta)
        .map((k) => (scale === 1 ? '' : 'Shift+') + k)
        .join(' '),
      scale === 1 ? '← ↑ ↓ →' : 'Shift + стрелки',
      'Сдвинуть на ' + scale + ' ед.',
      point((e) => {
        const [dx, dy] = delta[e.code];
        modify((spec) => {
          const p = spec.points[index];
          p.x = Math.max(0, Math.min(1920, p.x + dx * scale * (api.mirror ? -1 : 1)));
          p.y = Math.max(0, Math.min(1080, p.y + dy * scale));
        });
      }),
      true,
    );
  bind(
    'Ctrl+KeyD',
    'Ctrl + D',
    'Дублировать точку',
    point(() => {
      if (route().points.length >= 80) return;
      modify((spec) => {
        const p = copy(spec.points[index]);
        p.x += p.x <= 1900 ? 20 : -20;
        spec.points.splice(++index, 0, p);
      });
    }),
  );
  bind('Delete', 'Del', 'Удалить точку', point(press('remove')));
  function handle(e) {
    if (!api || e.defaultPrevented || e.isComposing || e.getModifierState('AltGraph')) return;
    const code =
      (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') +
      (e.altKey ? 'Alt+' : '') +
      (e.shiftKey ? 'Shift+' : '') +
      e.code;
    const command = commands.get(code);
    if (!command || $('actorPicker')?.open || (help.open && code !== 'F1')) return;
    if (document.querySelector('dialog[open]') && !help.open) return;
    const editable = e.target.closest?.('input,textarea,select,[contenteditable=true],[role=separator]');
    if (editable && !['Ctrl+KeyS', 'Ctrl+KeyF', 'F1', 'Escape'].includes(code)) return;
    if (editable && code === 'Escape') {
      e.target.blur();
      return;
    }
    e.preventDefault();
    if (e.repeat && !command.repeat) return;
    if (code === 'Ctrl+KeyS' && editable) e.target.blur();
    command.run(e);
  }
  window.addEventListener('keydown', handle);
  $('view').addEventListener('load', () => {
    $('view').contentWindow.addEventListener('keydown', handle);
  });
})();

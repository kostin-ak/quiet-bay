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
    for (const code of keys.split(' ').filter(Boolean)) commands.set(code, { run, repeat });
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
    if (!document.querySelector('#tabs [data-tab="scene"]:not([hidden])')) {
      if(tab!=='blocks')switchTab('blocks');
      $('blockSearch')?.focus();return;
    }
    if (tab !== 'scene') switchTab('scene');
    if (document.body.classList.contains('focus')) $('fit').click();
    $('search').focus();
    $('search').select();
  });
  bind('KeyB', 'B', 'Конструктор обоев', () => switchTab('blocks'));
  const tabs = [...document.querySelectorAll('[data-tab]:not([data-tab="blocks"])')];
  if(tabs.length) bind(
    tabs.map((_, i) => 'Alt+Digit' + (i + 1)).join(' '),
    'Alt + 1…' + tabs.length,
    'Вкладки по порядку',
    (e) => tabs.filter(t=>!t.hidden)[+e.code.at(-1) - 1]?.click(),
  );
  group('Предпросмотр');
  bind('Space', 'Пробел', 'Пауза или продолжение', press('pause'));
  bind('Ctrl+Enter', 'Ctrl + Enter', 'Запуск или остановка', press('run'));
  bind('KeyF', 'F', 'Развернуть или свернуть', press('fit'));
  bind('KeyM', 'M', 'Видимость маршрута', press('overlay'));
  bind('KeyZ', 'Z', 'Масштаб у точки', press('zoom'));
  bind('Escape', 'Esc', 'Закрыть меню, выйти из режима', () => {
    if (!$('pointMenu').hidden) $('pointMenu').hidden = true;
    else if (document.body.classList.contains('focus')) $('fit').click();
    else if (playing) preview();
    else if (zoom !== 1) zoomAt(1, 0.5, 0.5);
    else document.activeElement?.blur();
  });
  group('Конструктор');
  const label=(keys,description)=>bind('',keys,description,()=>{});
  label('G','Сетка и привязка');
  label('M','Проверить реакции сцены');
  label('Ctrl + C / V / D','Копировать, вставить, дублировать');
  label('[  /  ]','Изменить порядок слоёв');
  label('Del','Удалить слой');
  label('Стрелки / Shift','Сдвинуть слой на 1 или 10');
  StudioSlots.invoke('shortcuts',{group,bind,press});
  function handle(e) {
    if (!api || e.defaultPrevented || e.isComposing || e.getModifierState('AltGraph')) return;
    const code =
      (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') +
      (e.altKey ? 'Alt+' : '') +
      (e.shiftKey ? 'Shift+' : '') +
      e.code;
    const command = commands.get(code);
    if ((!command && tab !== 'blocks') || $('actorPicker')?.open || (help.open && code !== 'F1')) return;
    if (document.querySelector('dialog[open]') && !help.open) return;
    const editable = e.target.closest?.('input,textarea,select,[contenteditable=true],[role=separator]');
    if (editable && !['Ctrl+KeyS', 'Ctrl+KeyF', 'F1', 'Escape'].includes(code)) return;
    if (tab === 'blocks' && !editable && BlockStudio.key(code,e)) {
      e.preventDefault();
      return;
    }
    if (editable && code === 'Escape') {
      e.target.blur();
      return;
    }
    if (!command) return;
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

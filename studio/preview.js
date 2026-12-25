'use strict';

(() => {
  const world = document.getElementById('world');
  const frame = document.getElementById('scene-frame');
  const title = document.getElementById('scene-title');
  const fullscreen = document.getElementById('fullscreen');
  const demos = document.getElementById('demos');
  const bay = 'bay';
  const templates = window.BayBlocks?.templates;
  world.add(new Option(templates?.get(bay)?.title || 'Тихая бухта', bay));
  for (const [id, project] of templates || []) {
    if (id !== bay) world.add(new Option(project.title || id, id));
  }

  let selectedDemo;
  function show(id, settings, button) {
    const params = new URLSearchParams({
      template: id, forecast: 'clear', time: 'false', weather: 'false',
      date: 'false', spectrum: 'false', quotes: 'false',
    });
    for (const [key, value] of new URLSearchParams(settings)) params.set(key, value);
    selectedDemo?.setAttribute('aria-pressed', 'false');
    selectedDemo = button;
    selectedDemo?.setAttribute('aria-pressed', 'true');
    world.value = id;
    const name = world.selectedOptions[0].textContent;
    title.textContent = frame.title = button ? name + ' · ' + button.textContent : name;
    frame.src = '../index.html?' + params;
  }

  for (const [name, presets] of window.QuietBayPreviews || []) {
    const heading = document.createElement('h3');
    heading.textContent = name;
    const buttons = document.createElement('div');
    buttons.className = 'preview-buttons';
    for (const [label, settings] of presets) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => show(bay, settings, button));
      buttons.append(button);
    }
    demos.append(heading, buttons);
  }
  world.addEventListener('change', () => show(world.value, 'season=7&hour=15'));
  if (document.fullscreenEnabled) {
    fullscreen.hidden = false;
    fullscreen.addEventListener('click', () => frame.requestFullscreen().catch(() => {}));
  }
  const first = demos.querySelector('button');
  if (first) first.click();
  else show(bay, '');
})();

'use strict';
window.StylePane = (() => {
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function landscape(palette) {
    const thumb = element('span', 'style-thumb');
    thumb.setAttribute('aria-hidden', 'true');
    for (const [key] of Theme.colors) thumb.style.setProperty(`--style-${key}`, palette[key]);
    for (const part of ['mountains', 'snow', 'water', 'forest']) thumb.append(element('i', `style-thumb-${part}`));
    return thumb;
  }
  function section(title) {
    const details = element('details', 'style-section');
    details.open = true;
    const summary = element('summary', '', title);
    const body = element('div', 'style-section-body');
    details.append(summary, body);
    return { details, body };
  }

  function render(root, theme, onChange) {
    let value = Theme.normalize(theme);
    const pane = element('section', 'style-pane');
    pane.setAttribute('aria-label', 'Стиль пейзажа');
    const heading = element('div', 'style-pane-title');
    const title = element('h2', '', 'Стиль пейзажа');
    const reset = element('button', 'style-reset', 'Восстановить');
    reset.type = 'button';
    reset.title = 'Восстановить выбранную палитру';
    heading.append(title, reset);

    const gallery = element('div', 'style-gallery');
    gallery.setAttribute('aria-label', 'Готовые палитры');
    const buttons = new Map();
    const updates = [];
    function currentPreset() { return Theme.presets.find(({ id }) => id === value.preset); }
    function update() {
      for (const [id, button] of buttons) button.setAttribute('aria-pressed', String(id === value.preset));
      for (const sync of updates) sync();
      reset.disabled = Object.entries(currentPreset().settings).every(([key, setting]) => value[key] === setting);
    }
    function select(preset) {
      value = { ...preset.settings };
      update();
      onChange({ ...value });
    }
    function set(key, next) {
      if (value[key] === next) return;
      value = { ...value, [key]: next };
      update();
      onChange({ ...value });
    }
    for (const preset of Theme.presets) {
      const button = element('button', 'style-card');
      button.type = 'button';
      button.append(landscape(preset.settings), element('span', 'style-card-label', preset.label));
      button.addEventListener('click', () => select(preset));
      buttons.set(preset.id, button);
      gallery.append(button);
    }
    reset.addEventListener('click', () => select(currentPreset()));

    const palette = section('Цвета пейзажа');
    for (const [key, label] of Theme.colors) {
      const row = element('div', 'style-color-row');
      const colorLabel = element('label', 'style-label', label);
      const picker = element('input', 'style-picker');
      picker.type = 'color';
      colorLabel.append(picker);
      const hex = element('input', 'style-hex');
      hex.type = 'text';
      hex.autocomplete = 'off';
      hex.spellcheck = false;
      hex.maxLength = 7;
      hex.setAttribute('aria-label', `${label}, HEX`);
      picker.addEventListener('input', () => set(key, picker.value));
      hex.addEventListener('input', () => {
        const color = Theme.hex(hex.value);
        hex.setAttribute('aria-invalid', String(!color));
        if (color) set(key, color);
      });
      hex.addEventListener('blur', () => {
        hex.value = value[key];
        hex.removeAttribute('aria-invalid');
      });
      updates.push(() => {
        picker.value = value[key];
        if (document.activeElement !== hex) {
          hex.value = value[key];
          hex.removeAttribute('aria-invalid');
        }
      });
      row.append(colorLabel, hex);
      palette.body.append(row);
    }

    const atmosphere = section('Свет и атмосфера');
    for (const [key, label, min, max] of Theme.sliders) {
      const row = element('label', 'style-range-row');
      const caption = element('span', 'style-range-caption');
      const name = element('span', '', label);
      const output = element('output');
      caption.append(name, output);
      const slider = element('input');
      slider.type = 'range';
      slider.min = String(min);
      slider.max = String(max);
      slider.step = '1';
      slider.setAttribute('aria-label', label);
      slider.addEventListener('input', () => set(key, slider.valueAsNumber));
      updates.push(() => {
        const adjustment = value[key];
        slider.value = String(adjustment);
        output.value = key === 'saturation' ? `${adjustment}%` : adjustment > 0 ? `+${adjustment}` : String(adjustment);
      });
      row.append(caption, slider);
      atmosphere.body.append(row);
    }
    pane.append(heading, gallery, palette.details, atmosphere.details);
    root.replaceChildren(pane);
    update();
  }

  return { render };
})();

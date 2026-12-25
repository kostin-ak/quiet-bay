'use strict';

const select = document.querySelector('#palette');
const percent = document.querySelector('#percent');
const copper = document.querySelector('#copper');
const status = document.querySelector('#status');
const paletteLabels = new Map(Array.from(select.options, option => [option.value, option.text]));

SceneHarbor.bind('palette', select);
SceneHarbor.bind('mix', '#mix');

copper.addEventListener('click', () => SceneHarbor.patch({ palette: 'copper', mix: 1 }));

SceneHarbor.onChange(({ palette, mix }) => {
  const ready = SceneHarbor.has('palette') && SceneHarbor.has('mix');
  copper.disabled = !ready;
  percent.value = ready ? `${Math.round(mix * 100)}%` : '';
  status.textContent = ready ? paletteLabels.get(palette) : 'Добавьте или разблокируйте слой «Небосвод».';
});

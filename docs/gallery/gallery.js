'use strict';
const ru = new URLSearchParams(location.search).get('lang') === 'ru';
const local = (pair) => pair[ru ? 1 : 0];
const $ = (id) => document.getElementById(id);
document.documentElement.lang = ru ? 'ru' : 'en';
document
  .querySelector('header nav a[lang="' + document.documentElement.lang + '"]')
  .setAttribute('aria-current', 'page');
if (ru) {
  document.title = 'Тихая бухта · Галерея';
  document.querySelector('header nav').ariaLabel = 'Язык';
  $('title').textContent = 'Год у озера';
  $('intro').textContent =
    'Сравните один и тот же вид в разные сезоны или проследите, как меняется свет от рассвета до ночи.';
  $('events').textContent = 'Погода и праздники';
  $('hint').textContent = 'Листайте стрелками на клавиатуре';
  $('download').textContent = 'Скачать «Тихую бухту» ↓';
  $('chapters').ariaLabel = 'Разделы галереи';
}
$('exit').ariaLabel = ru ? 'Закрыть' : 'Close';
$('prev').ariaLabel = ru ? 'Предыдущий вид' : 'Previous view';
$('next').ariaLabel = ru ? 'Следующий вид' : 'Next view';
const pictures = [];
const dialog = document.querySelector('dialog');
let selected = 0;
function show(index) {
  selected = (index + pictures.length) % pictures.length;
  const img = pictures[selected];
  $('large').src = img.src;
  $('large').alt = $('caption').textContent = img.alt;
  $('counter').textContent = selected + 1 + ' / ' + pictures.length;
  if (!dialog.open) dialog.showModal();
}
function block(type, cls, parent, text = '') {
  const el = document.createElement(type);
  el.className = cls;
  el.textContent = text;
  parent.append(el);
  return el;
}
function tile(parent, file, label, title = label) {
  const button = block('button', 'tile', parent);
  button.title = button.ariaLabel = title;
  const img = block('img', '', block('span', 'picture', button));
  img.loading = 'lazy';
  img.decoding = 'async';
  img.alt = title;
  img.src = 'images/' + file + '.jpg';
  block('span', 'label', button, label);
  const id = pictures.push(img) - 1;
  button.onclick = () => show(id);
}
const chapters = $('chapters');
const links = [];
function shortcut(id, title) {
  const link = block('a', '', chapters, title);
  link.href = '#' + id;
  links.push(link);
}
shortcut('seasons', ru ? 'Сезоны' : 'Seasons');
const seasons = ru ? ['Весна', 'Лето', 'Осень', 'Зима'] : ['Spring', 'Summer', 'Autumn', 'Winter'];
const times = ru ? ['Рассвет', 'День', 'Сумерки', 'Ночь'] : ['Dawn', 'Day', 'Dusk', 'Night'];
const specials = ru
  ? ['Гроза', 'Хэллоуин', 'Северное сияние', 'Рождество']
  : ['Thunderstorm', 'Halloween', 'Northern lights', 'Christmas'];
const paths = [
  'M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 8V2m-3 3 3-3 3 3M3 9l2 2m16-2-2 2',
  'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M7 12a5 5 0 1 1 10 0 5 5 0 1 1-10 0',
  'M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 2v6m-3-3 3 3 3-3M3 9l2 2m16-2-2 2',
  'M10 3A9 9 0 1 0 21 14 9 9 0 0 1 10 3ZM18 3v5m-2.5-2.5h5',
];
const labels = block('div', 'row labels', $('seasons'));
times.forEach((time, i) =>
  block('span', 'label', labels, time).insertAdjacentHTML(
    'afterbegin',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[i] + '"/></svg>',
  ),
);
['spring', 'summer', 'autumn', 'winter'].forEach((season, i) => {
  const row = block('div', 'row', $('seasons'));
  block('h3', '', row, seasons[i]);
  ['dawn', 'day', 'dusk', 'night'].forEach((time, j) =>
    tile(row, season + '-' + time, times[j], seasons[i] + ' · ' + times[j]),
  );
});
['storm', 'halloween', 'aurora', 'christmas'].forEach((event, i) =>
  tile($('special'), 'special-' + event, specials[i]),
);
const names = {
  weather: ['Weather', 'Погода'],
  holidays: ['Holidays', 'Праздники'],
  stories: ['Stories', 'Истории'],
  wildlife: ['Wildlife', 'Животные'],
  details: ['House cat', 'Кот'],
};
for (const { id, title, columns, rows } of window.matrices || []) {
  shortcut(id, local(names[id] || title));
  const section = block('section', 'matrix', document.querySelector('main'));
  section.id = id;
  const h = block('h2', '', section, local(title));
  h.id = id + '-title';
  section.setAttribute('aria-labelledby', h.id);
  const headings = block('div', 'row labels', section);
  columns.forEach((c) => block('span', 'label', headings, local(c)));
  for (const entry of rows) {
    const row = block('div', 'row', section),
      name = local(entry.label);
    block('h3', '', row, name);
    entry.cells.forEach(({ file, label }) => {
      const caption = local(label);
      tile(row, file, caption, id === 'weather' ? caption : name + ' · ' + caption);
    });
  }
}
const back = block('a', 'top', chapters, '↑');
back.href = '#top';
back.title = back.ariaLabel = ru ? 'Наверх' : 'Back to top';
let last;
function markSection() {
  const top = chapters.offsetHeight + 58;
  const active = links.filter((a) => $(a.hash.slice(1)).getBoundingClientRect().top <= top).pop() || links[0];
  if (active === last) return;
  last?.removeAttribute('aria-current');
  active.setAttribute('aria-current', 'location');
  for (const link of document.querySelectorAll('header nav a'))
    link.hash = last || window.scrollY ? active.hash : '';
  last = active;
}
window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('resize', markSection);
markSection();
$('exit').onclick = () => dialog.close();
$('prev').onclick = () => show(selected - 1);
$('next').onclick = () => show(selected + 1);
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
dialog.onkeydown = (e) => {
  if (e.key === 'ArrowLeft') show(selected - 1);
  if (e.key === 'ArrowRight') show(selected + 1);
};
let start;
$('large').onpointerdown = (e) => {
  start = e.clientX;
};
$('large').onpointerup = (e) => {
  if (Math.abs(start - e.clientX) > 42) show(selected + Math.sign(start - e.clientX));
  start = undefined;
};
$('large').onpointercancel = () => {
  start = undefined;
};

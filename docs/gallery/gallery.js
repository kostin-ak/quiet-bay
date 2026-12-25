'use strict';
const ru = new URLSearchParams(location.search).get('lang') === 'ru';
const local = (pair) => Array.isArray(pair) ? pair[ru ? 1 : 0] ?? pair[0] ?? '' : pair ?? '';
const $ = (id) => document.getElementById(id);
document.documentElement.lang = ru ? 'ru' : 'en';
document
  .querySelector('.language-nav a[lang="' + document.documentElement.lang + '"]')
  .setAttribute('aria-current', 'page');
if (ru) {
  const description = 'Живые обои, собранные в Scene Harbor Studio. «Тихая бухта», железная дорога у фьорда и другие миры.';
  const canonical = document.querySelector('link[rel="alternate"][hreflang="ru"]').href;
  document.title = 'Scene Harbor · Галерея живых обоев';
  document.querySelector('meta[name="description"]').content = description;
  document.querySelector('meta[property="og:title"]').content = document.title;
  document.querySelector('meta[property="og:description"]').content = description;
  document.querySelector('meta[property="og:url"]').content = canonical;
  document.querySelector('meta[property="og:image:alt"]').content = 'Планета с кольцами над горизонтом на живых обоях Scene Harbor';
  document.querySelector('meta[property="og:locale"]').content = 'ru_RU';
  document.querySelector('meta[property="og:locale:alternate"]').content = 'en_US';
  document.querySelector('link[rel="canonical"]').href = canonical;
  document.querySelector('.language-nav').ariaLabel = 'Язык';
  document.querySelector('.site-links').ariaLabel = 'Разделы сайта';
  $('skip').textContent = 'Перейти к мирам';
  $('nav-worlds').textContent = 'Миры';
  $('nav-bay').textContent = 'Тихая бухта';
  $('nav-studio').textContent = 'Студия';
  $('opening-title').textContent = 'Галерея живых обоев';
  $('opening-intro').textContent =
    'Рассмотрите миры, собранные в Scene Harbor Studio, и сравните, как их меняют освещение, погода и события.';
  $('browse').firstChild.textContent = 'Смотреть миры ';
  $('make-link').firstChild.textContent = 'Собрать обои ';
  $('builder-title').textContent = 'Миры и сцены';
  $('title').textContent = 'Тихая бухта в разные сезоны';
  $('intro').textContent =
    'Сравните один и тот же вид в разные сезоны или проследите, как меняется свет от рассвета до ночи.';
  $('events').textContent = 'Погода и праздники';
  $('hint').textContent = 'Листайте стрелками на клавиатуре';
  $('studio-title').textContent = 'Соберите обои в Scene Harbor Studio';
  $('studio-intro').textContent =
    'Скачайте выпуск для Windows и откройте Scene Harbor Studio. Возьмите за основу мир из библиотеки или разместите блоки на пустом холсте. Настройте погоду и время суток, добавьте события и экспортируйте сцену в Wallpaper Engine.';
  $('studio-download').firstChild.textContent = 'Скачать Scene Harbor ';
  $('studio-guide').firstChild.textContent = 'Руководство по Студии ';
  $('studio-guide').href = 'https://github.com/kostin-ak/scene-harbor/blob/main/docs/guide.ru.md';
  $('download').firstChild.textContent = 'Выпуски Scene Harbor ';
  $('chapters').ariaLabel = 'Разделы галереи';
}
$('exit').ariaLabel = ru ? 'Закрыть' : 'Close';
$('prev').ariaLabel = ru ? 'Предыдущий вид' : 'Previous view';
$('next').ariaLabel = ru ? 'Следующий вид' : 'Next view';
const pictures = [];
const dialog = $('still-dialog');
let selected = 0;
let opener;
function show(index) {
  selected = (index + pictures.length) % pictures.length;
  const { src, title, detail, live } = pictures[selected];
  $('view-live').hidden=!live;
  $('hint').hidden=!!live;
  $('large').src = src;
  $('large').alt = $('caption').textContent = title;
  $('caption-detail').textContent = detail;
  $('caption-detail').hidden = !detail;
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
const addLivePreview = (() => {
  const scenes = {
    orbit: [['Leviathan Orbit', 'Орбита Левиафана'], ['Click the dome to call a courier.', 'Нажмите на купол, чтобы вызвать курьера.']],
    dunes: [['The Copper Dunes', 'Медные дюны'], ['Click the palm to startle the birds. At dusk, click the village to turn on its lights.', 'Нажмите на пальму, чтобы вспорхнули птицы. В сумерках нажмите на посёлок, чтобы зажечь свет.']],
    town: [['Clock Tower Square', 'Площадь у часовой башни'], ['Click the clock to reveal its gears or the fountain to make it spray higher. Move the pointer over the pigeons to scatter them.', 'Нажмите на часы, чтобы увидеть шестерни, или на фонтан, чтобы струя стала выше. Наведите указатель на голубей, и они вспорхнут.']],
    bay: [['Quiet Bay', 'Тихая бухта'], ['Click the tower or the bridge to trigger an event.', 'Нажмите на башню или мост, чтобы запустить событие.']],
    rail: [['Fjord Station', 'Полустанок у фьорда'], ['Click the signal to dispatch an express train or the station to light its windows.', 'Нажмите на светофор, чтобы отправить экспресс, или на вокзал, чтобы зажечь свет в окнах.']],
    reef: [['Lantern Reef', 'Фонарный риф'], ['Click the large jellyfish to make it glow or click the fish to scatter them. Move the pointer over the crayfish to make it hide.', 'Нажмите на большую медузу, чтобы она засияла, или на рыбок, чтобы они расступились. Наведите указатель на рака, и он спрячется.']],
    attic: [['The Attic', 'Мансарда'], ['Click the turntable or the lamp. Click the cat to wake it up.', 'Нажмите на проигрыватель или лампу. Чтобы разбудить кота, нажмите на него.']],
  };
  const studies=window.builderGallery.find(row=>row.id==='mixes').groups.flatMap(row=>row.shots);
  const studyIds=new Set();
  for(const shot of studies)if(shot.live?.world){
    studyIds.add(shot.live.world);
    scenes[shot.live.world]=[shot.title,shot.detail];
  }
  const gallery = id => studyIds.has(id)?'mixes':id === 'rail' ? 'fjord' : id;
  const modal = $('live-dialog');
  const stage = $('live-stage');
  const close = $('live-close');
  const world = $('live-world');
  const light = $('live-light');
  const weather = $('live-weather');
  const title = ru ? 'Живой просмотр' : 'Live preview';
  let frame;
  let trigger;

  function setOptions(select, options) {
    for (const [value, labels] of options) select.add(new Option(local(labels), value));
  }
  setOptions(world, Object.entries(scenes).map(([id, [name]]) => [id, studyIds.has(id)?name:window.builderGallery?.find(item => item.id === gallery(id))?.title ?? name]));
  setOptions(light, [
    ['dawn', ['Dawn', 'Рассвет']], ['day', ['Day', 'День']],
    ['dusk', ['Dusk', 'Сумерки']], ['night', ['Night', 'Ночь']],
  ]);
  setOptions(weather, [
    ['clear', ['Clear', 'Ясно']], ['clouds', ['Cloudy', 'Облачно']], ['rain', ['Rain', 'Дождь']],
    ['storm', ['Thunderstorm', 'Гроза']], ['fog', ['Fog', 'Туман']], ['snow', ['Snow', 'Снег']],
  ]);
  if (ru) {
    $('live-title').textContent = title;
    close.ariaLabel = 'Закрыть живой просмотр';
    $('live-world-label').textContent = 'Мир';
    $('live-light-label').textContent = 'Время суток';
    $('live-weather-label').textContent = 'Погода';
    $('live-keyboard').textContent = 'Чтобы закрыть окно, нажмите Esc.';
  }
  const season=$('live-season'),episode=$('live-episode'),focus=$('live-focus');
  const replay=$('live-replay'),pause=$('live-pause'),share=$('live-share'),url=$('live-url'),restore=$('live-restore');
  $('view-live').textContent=local(['Open live scene','Оживить сцену']);
  const labelShare=local(['Copy link','Ссылка']);
  const views=()=>window.harborEpisodes[world.value];
  const preset=()=>views()[episode.value];
  let paused=false,focused=false;
  setOptions(season,[
    ['auto',['By weather','По погоде']],['spring',['Spring','Весна']],
    ['summer',['Summer','Лето']],['autumn',['Autumn','Осень']],['winter',['Winter','Зима']],
  ]);
  if(ru){
    $('live-episode-label').textContent='Сценарий';
    $('live-season-label').textContent='Время года';
    url.ariaLabel='Ссылка на сценарий';
    replay.textContent='Повторить';
  }
  function populate(){
    episode.replaceChildren();
    episode.add(new Option(local(['Free play','Свободный просмотр']),''));
    const groups=new Map();
    for(const [key,story] of Object.entries(views())){
      const title=local(story.category);
      if(title&&!groups.has(title)) {
        const group=document.createElement('optgroup');
        group.label=title;
        groups.set(title,group);
        episode.append(group);
      }
      (groups.get(title)||episode).append(new Option(local(story.name),key));
    }
  }
  function labels(){
    pause.textContent=paused?local(['Resume','Продолжить']):local(['Pause','Пауза']);
    focus.hidden=!preset()?.focus;
    focus.textContent=focused?local(['Full scene','Общий план']):local(['Close-up','Приблизить']);
  }
  function link(){
    const params=new URLSearchParams({world:world.value,lang:ru?'ru':'en',light:light.value,weather:weather.value});
    if(season.value!=='auto')params.set('season',season.value);
    if(episode.value)params.set('episode',episode.value);
    return params;
  }
  function load() {
    paused=false;focused=!!preset()?.focus;labels();
    url.hidden=restore.hidden=true;
    share.textContent=labelShare;
    $('live-hint').textContent = local(scenes[world.value][1]);
    frame.title = title + ' · ' + world.selectedOptions[0].textContent;
    pause.disabled=focus.disabled=true;
    frame.onload=()=>{pause.disabled=focus.disabled=false;};
    frame.src = 'player/index.html?' + link();
  }
  function start(button,id,params=new URLSearchParams()){
    trigger=button;
    world.value=id;
    populate();
    const requested=params.get('episode');
    const base=Object.hasOwn(views(),requested)?views()[requested]:null;
    for(const [key,control,fallback] of [['light',light,base?.light||'day'],['weather',weather,base?.weather||'clear'],['season',season,base?.season||(base?'summer':'auto')],['episode',episode,'']]){
      control.value=params.get(key)||fallback;
      if(control.selectedIndex===-1)control.value=fallback;
    }
    frame=document.createElement('iframe');
    load();
    stage.append(frame);
    modal.showModal();
    modal.scrollTop=0;
    close.focus();
  }
  function play(control) {
    frame.contentWindow.postMessage('scene-harbor:'+control,location.protocol==='file:'?'*':location.origin);
  }
  world.onchange=()=>{populate();load();};
  episode.onchange=()=>{
    const story=preset();
    if(story){
      light.value=story.light||'day';
      weather.value=story.weather||'clear';
      season.value=story.season||'summer';
    }
    load();
  };
  for (const select of [light, weather,season]) select.addEventListener('change', load);
  restore.textContent=local(['Restore story conditions','Вернуть условия сценария']);
  restore.onclick=()=>episode.onchange();
  $('view-live').onclick=()=>{
    const live=pictures[selected].live;
    if(!live||!Object.hasOwn(scenes,live.world))return;
    dialog.close();
    start(opener,live.world,new URLSearchParams(live));
  };
  pause.onclick=()=>{paused=!paused;play(paused?'pause':'resume');labels();};
  focus.onclick=()=>{focused=!focused;play('focus');labels();};
  replay.onclick=load;
  share.onclick=async()=>{
    const target=new URL(location.protocol==='file:'?'https://kostin-ak.github.io/scene-harbor/':location.href);
    target.search=link();
    target.hash='world-'+gallery(world.value);
    try{
      await navigator.clipboard.writeText(target.href);
      share.textContent=local(['Copied','Скопировано']);
    }catch{
      url.value=target.href;url.hidden=false;url.focus();url.select();
    }
  };
  close.addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener('close', () => {
    frame?.remove();
    frame = null;
    trigger?.focus({ preventScroll: true });
  });
  window.addEventListener('message', event => {
    const localOrigin = event.origin === location.origin || (location.protocol === 'file:' && event.origin === 'null');
    if (!modal.open || !localOrigin || event.source!==frame?.contentWindow)return;
    if (event.data==='scene-harbor:close') modal.close();
    if (event.data==='scene-harbor:unavailable') {
      restore.hidden=false;
      $('live-hint').textContent=local(['This story needs different light or weather. The scene is still running.',
        'Для этого сценария нужно другое освещение или погода. Мир продолжает жить.']);
    }
  });
  return (parent, category) => {
    const id = category === 'mixes'?'oasismoon':category === 'fjord' ? 'rail' : category;
    if (!Object.hasOwn(scenes, id)) return;
    const button = block('button', 'live-launch', parent, title);
    button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => start(button,id,new URLSearchParams(category==='mixes'?studies[0].live:{})));
    const query=new URLSearchParams(location.search);
    const target=query.get('world');
    if(target===id || (category==='mixes' && studyIds.has(target)))queueMicrotask(()=>start(button,target,query));
  };
})();
function tile(parent, file, label, title = label, detail = '', live) {
  const button = block('button', 'tile', parent);
  button.ariaLabel = title;
  const img = block('img', '', block('span', 'picture', button));
  img.loading = 'lazy';
  img.decoding = 'async';
  img.width = 960;
  img.height = 540;
  img.alt = title;
  const src = 'images/' + file + '.jpg';
  img.src = file.startsWith('builder/') ? 'images/' + file + '-thumb.jpg' : src;
  block('span', 'label', button, label);
  if (detail) {
    const description = block('span', 'tile-detail', button, detail);
    description.id = 'tile-detail-' + pictures.length;
    button.setAttribute('aria-describedby', description.id);
  }
  const id = pictures.push({ src, title, detail, live }) - 1;
  button.onclick = () => {
    opener = button;
    show(id);
  };
}
const chapters = $('chapters');
const chapterLinks = block('div', 'chapter-links', chapters);
const links = [];
function shortcut(id, title) {
  const link = block('a', '', chapterLinks, title);
  link.href = '#' + id;
  links.push(link);
}
function renderBuilder() {
  const data = window.builderGallery;
  if (!Array.isArray(data)) return;
  if (data.some(({ id, groups }) => id === 'fjord' && groups.some(({ shots }) => shots.length))) {
    $('opening-intro').textContent = ru
      ? 'Семь миров в Scene Harbor Studio. Отправьте экспресс со станции у фьорда, загляните внутрь башенных часов или разбудите кота в мансарде.'
      : 'Explore seven worlds built in Scene Harbor Studio. Dispatch an express at Fjord Station, look inside the clock tower or wake the cat in the attic.';
  }
  const root = $('builder');
  shortcut('builder', ru ? 'Миры' : 'Worlds');
  for (const { id, title, summary, groups } of data) {
    const cover = groups.find((group) => group.shots.length)?.shots[0];
    if (!cover) continue;
    const link = block('a', 'world-link world-' + id, $('world-links'));
    link.href = '#world-' + id;
    const card = block('img', '', link);
    card.src = 'images/builder/' + cover.file + '-thumb.jpg';
    card.width = 480;
    card.height = 270;
    card.loading = 'lazy';
    card.decoding = 'async';
    card.alt = '';
    block('span', '', link, local(title));

    const section = block('section', 'world world-' + id, root);
    section.id = 'world-' + id;
    const heading = block('div', 'world-heading', section);
    const h = block('h3', 'world-title', heading, local(title));
    h.id = section.id + '-title';
    section.setAttribute('aria-labelledby', h.id);
    const actions=block('div','world-actions',heading);
    addLivePreview(actions, id);
    const asset=id==='mixes'?'studies.baypack':id==='fjord'?'rail.bayscene':id+'.bayscene';
    if (id==='mixes'||Object.hasOwn(window.harborEpisodes,asset.split('.')[0])){
      const isPack=id==='mixes';
      const link=block('a','scene-source',actions,local(isPack?['↓ Get all four · .baypack','↓ Все четыре · .baypack']:['↓ Edit in Studio','↓ В Студию']));
      link.download=asset;
      link.href='player/downloads/'+asset;
      link.title=local(['Download for Scene Harbor Studio','Скачать для Scene Harbor Studio'])+' · '+asset;
    }
    block('p', 'world-summary', section, local(summary));
    for (const { title: groupTitle, shots } of groups) {
      const group = block('div', 'shot-group', section);
      block('h4', '', group, local(groupTitle));
      const grid = block('div', 'shot-grid', group);
      for (const shot of shots) {
        const name = local(shot.title);
        tile(grid, 'builder/' + shot.file, name, local(title) + ' · ' + name, local(shot.detail),shot.live);
      }
    }
  }
}
renderBuilder();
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
    tile(row, season + '-' + time, times[j], seasons[i] + ' · ' + times[j], '',{world:'bay',light:time,season}),
  );
});
['storm', 'halloween', 'aurora', 'christmas'].forEach((event, i) =>
  tile($('special'), 'special-' + event, specials[i],specials[i],'',{
    world:'bay',episode:['','pumpkins','aurora','winter'][i],light:'night',
    weather:['storm','clear','clear','snow'][i],season:['summer','autumn','winter','winter'][i]
  }),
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
  const section = block('section', 'matrix', $('bay-matrices'));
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
    entry.cells.forEach(({ file, label, live }) => {
      const caption = local(label);
      tile(row, file, caption, id === 'weather' ? caption : name + ' · ' + caption,'',live);
    });
  }
}
shortcut('studio', ru ? 'Студия' : 'Studio');
const actions = block('div', 'chapter-actions', chapters);
const language = block('a', 'chapter-language', actions, ru ? 'EN' : 'RU');
language.href = ru ? '?lang=en' : '?lang=ru';
language.lang = language.hreflang = ru ? 'en' : 'ru';
language.ariaLabel = ru ? 'English' : 'Русский';
const back = block('a', 'top', actions, '↑');
back.href = '#top';
back.title = back.ariaLabel = ru ? 'Наверх' : 'Back to top';
const languageLinks = [...document.querySelectorAll('.language-nav a'), language];
const worldSections = [...document.querySelectorAll('.world')];
let last;
function markSection() {
  const top = chapters.offsetHeight + 58;
  const atEnd = window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  const active = atEnd ? links.at(-1) :
    links.filter((a) => $(a.hash.slice(1)).getBoundingClientRect().top <= top).pop() || links[0];
  if (active !== last) {
    last?.removeAttribute('aria-current');
    active.setAttribute('aria-current', 'location');
    last = active;
  }
  const world = active.hash === '#builder' &&
    worldSections.filter((section) => section.getBoundingClientRect().top <= top).pop();
  const requested = $(location.hash.slice(1));
  const anchorTop = requested?.getBoundingClientRect().top;
  const exact = requested && requested.id !== 'top' && anchorTop >= -20 && anchorTop <= top;
  const hash = exact ? requested.id : world ? world.id : window.scrollY ? active.hash : '';
  for (const link of languageLinks) link.hash = hash;
}
window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('resize', markSection);
window.addEventListener('hashchange', markSection);
window.addEventListener('load', markSection);
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--chapter-height', chapters.offsetHeight + 'px');
  markSection();
}).observe(chapters);
markSection();
$('exit').onclick = () => dialog.close();
$('prev').onclick = () => show(selected - 1);
$('next').onclick = () => show(selected + 1);
dialog.addEventListener('close', () => {if(!$('live-dialog').open)opener?.focus({ preventScroll: true });});
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
dialog.onkeydown = (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  show(selected + (e.key === 'ArrowLeft' ? -1 : 1));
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

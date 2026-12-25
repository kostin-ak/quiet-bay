'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'docs/gallery');
const images = path.join(output, 'images/builder');

const shot = (file, title, detail, settings = {}) => ({ file, title, detail, settings });
const group = (title, ...shots) => ({ title, shots });
const daylight = ['Time of day', 'Время суток'];
const climate = ['Seasons and weather', 'Сезоны и погода'];
const stories = ['Objects and scenarios', 'Объекты и сценарии'];
const interaction = ['Interactive details', 'Интерактивные детали'];
const gallery = [
  {
    id: 'orbit',
    title: ['Leviathan Orbit', 'Орбита Левиафана'],
    summary: [
      'A ringed gas giant hangs over the Meridian station. At ground level, the relay dish, solar farm and runway lights keep the outpost running.',
      'Станция «Меридиан» стоит под кольцами газового гиганта. Рядом с куполом обсерватории работают антенна, солнечные панели и огни посадочной полосы.',
    ],
    groups: [
      group(daylight,
        shot('orbit-blue-hour', ['Leviathan at dusk', 'Левиафан в сумерках'], ['The station and a waiting shuttle beneath the pale inner ring.', 'Станция и челнок под светлой кромкой внутреннего кольца.'], { light: 'dusk' }),
        shot('orbit-morning', ['First light', 'Первый свет'], ['A cool dawn palette picks out the basalt shelf and the rings.', 'Холодное рассветное небо подчёркивает базальтовое плато и кольца планеты.'], {
          light: 'dawn', params: { sky: { zenith: '#132945', mid: '#395e79', horizon: '#d3ac95', scattered: '#89e2e494' } },
        }),
        shot('orbit-noon', ['Sunlit plateau', 'Плато днём'], ['Daylight brings out the layered rock below the station.', 'Днём хорошо видны слои породы под станцией.']),
        shot('orbit-midnight', ['On the night shift', 'Ночная смена'], ['Stars, runway markers and the station windows light the dark plateau.', 'В темноте видны звёзды, огни полосы и окна станции.'], { light: 'night' }),
      ),
      group(climate,
        shot('orbit-spring', ['Spring haze', 'Весенняя дымка'], ['A thin haze gathers over the distant hills.', 'Над дальними горами собирается тонкая дымка.'], { season: 4, light: 'dusk', forecast: 'fog', frame: [1185, 654, 1.24] }),
        shot('orbit-summer', ['Summer cloud', 'Летняя облачность'], ['Cloud cover softens the glare around the rings.', 'Облачность приглушает сияние вокруг колец.'], { season: 8, light: 'dusk', forecast: 'clouds', frame: [1390, 360, 1.56] }),
        shot('orbit-autumn', ['Autumn squall', 'Осенний шквал'], ['Dust sweeps across the basin as the station’s power drops.', 'Пыль идёт над низиной, а окна станции тускнеют.'], { season: 10, forecast: 'storm', event: 'squall', age: 4 }),
        shot('orbit-winter', ['Winter light', 'Зимний свет'], ['The cold light catches the lower ring above the station.', 'Холодный свет ложится на нижнее кольцо над станцией.'], { season: 1, light: 'dusk', forecast: 'snow', frame: [733, 637, 1.42] }),
      ),
      group(stories,
        shot('orbit-dish', ['Meridian relay dish', 'Антенна «Меридиана»'], ['The parabolic antenna turns beside the station’s ribbed dome.', 'Параболическая антенна поворачивается рядом с ребристым куполом.'], { frame: [370, 744, 3.2], seconds: 16 }),
        shot('orbit-solar', ['Photovoltaic array', 'Солнечная ферма'], ['A close view of the cell grid, panel frames and runway markers.', 'Крупный план ячеек панелей, опор и сигнальных стоек.'], { frame: [752, 837, 4], light: 'dusk' }),
        shot('orbit-approach', ['Ibis begins its descent', '«Ибис» заходит на посадку'], ['The shuttle banks over the plateau as the engines throttle down.', 'Челнок кренится над плато и сбрасывает тягу.'], { frame: [1504, 717, 3.1], event: 'approach', age: 33.6, light: 'dusk' }),
        shot('orbit-meteor', ['A meteor crosses the star field', 'Метеор среди звёзд'], ['A bright trail appears between the small moon and the gas giant.', 'Светлый след проходит между спутником и газовым гигантом.'], { frame: [707, 270, 2.2], light: 'night', event: 'meteor-trail', age: 1.05 }),
      ),
    ],
  },
  {
    id: 'dunes',
    title: ['The Copper Dunes', 'Медные дюны'],
    summary: [
      'A caravan follows the crest of a dune down to an emerald spring and a fortified mud-brick village.',
      'Караван идёт по гребню дюны к изумрудному источнику и глинобитному укреплённому посёлку.',
    ],
    groups: [
      group(daylight,
        shot('dunes-day', ['At the oasis', 'У оазиса'], ['The caravan’s silhouettes follow the ridge above the spring.', 'Караван идёт по гребню над источником.']),
        shot('dunes-dawn', ['Sunrise over the erg', 'Рассвет над песками'], ['Early light warms the eastern slopes in front of the Atlas foothills.', 'Ранний свет ложится на восточные склоны у отрогов Атласа.'], {
          light: 'dawn', params: { celestial: { x: 990, y: 120, haloPower: 0.68 }, sky: { zenith: '#4e6885', middle: '#9a99ae', horizon: '#efb792', halo: '#dba1b38c' } },
        }),
        shot('dunes-dusk', ['Copper dusk', 'Медные сумерки'], ['In the evening the dune face turns pink above the clean edge of the water.', 'Вечером склон розовеет, а над водой проступает чёткая линия берега.'], { light: 'dusk' }),
        shot('dunes-night', ['Moon over the ksar', 'Луна над ксаром'], ['The settlement and date palms stand below the stars and the moon.', 'При лунном свете видны посёлок и финиковые пальмы.'], { light: 'night' }),
      ),
      group(climate,
        shot('dunes-spring', ['Spring showers', 'Весенний дождь'], ['Overcast light dulls the sand near the bright agave.', 'В пасмурном свете песок тускнеет, и на его фоне выделяется агава.'], { season: 4, forecast: 'rain', frame: [770, 606, 1.2] }),
        shot('dunes-summer', ['Summer glare', 'Летнее марево'], ['Evening sun separates the overlapping folds of hot sand.', 'Под вечерним солнцем проступают перекрывающиеся гребни дюн.'], { season: 8, light: 'dusk', frame: [936, 632, 1.3] }),
        shot('dunes-autumn', ['Autumn dust gust', 'Осенний порыв ветра'], ['Drifting sand follows the crest and the palm fronds bend.', 'Песок несёт вдоль гребня, а листья пальм гнутся от ветра.'], { season: 10, forecast: 'fog', event: 'dust-gust', age: 4.8 }),
        shot('dunes-winter', ['Winter sand', 'Зимние пески'], ['Cold light changes the colour of the sand and the distant mountains.', 'Холодный свет меняет оттенок песка и дальних гор.'], { season: 1, light: 'dusk', forecast: 'snow', frame: [1310, 760, 1.5] }),
      ),
      group(stories,
        shot('dunes-caravan', ['Caravan on the move', 'Караван в пути'], ['The camels and their guide start down the slope together.', 'Верблюды и проводник вместе начинают спуск по склону.'], { event: 'caravan', age: 12, frame: [978, 688, 2.6], light: 'dusk' }),
        shot('dunes-reflection', ['Reflection in the spring', 'Отражение в источнике'], ['Ripples cross the water beneath the walls and the date palms.', 'Под стенами и пальмами по воде расходится рябь.'], { frame: [1445, 872, 2.5], seconds: 10 }),
        shot('dunes-agave', ['Agave and layered stone', 'Агава среди камней'], ['A close view of the waxy leaves, dry stalks and cracks in the stone.', 'Крупный план плотных листьев, сухих стеблей и трещин в камне.'], { frame: [236, 942, 4.8], season: 4 }),
        shot('dunes-lamplight', ['Lamplight at the gate', 'Свет в воротах'], ['A click lights the gateways of the ksar at night.', 'По щелчку в арках ксара загорается свет.'], { hit: 'ksar', event: 'lamplight', age: 1.4, light: 'night', frame: [1495, 710, 2.75] }),
      ),
    ],
  },
  {
    id: 'town',
    title: ['Clock Tower Square', 'Площадь у часовой башни'],
    summary: [
      'Cobbled streets lead to a clock tower, a market and a fountain. The square changes with the hour, and several objects respond to the pointer.',
      'Мощёные улицы сходятся на площади с часовой башней, рынком и фонтаном. С течением дня меняется свет, а на некоторые объекты можно нажать или навести курсор.',
    ],
    groups: [
      group(daylight,
        shot('town-day', ['Market square', 'Рыночная площадь'], ['The clock tower looks over tiled roofs, market awnings and the stone fountain.', 'Перед часовой башней видны черепичные крыши, торговые навесы и каменный фонтан.']),
        shot('town-dawn', ['Before the shops open', 'До открытия лавок'], ['A cool dawn sky sits above the soft colour of the cobbles.', 'Тёплые оттенки брусчатки выделяются на фоне прохладного утреннего неба.'], {
          light: 'dawn', params: { sky: { upper: '#587f9f', center: '#9db7c7', lower: '#f0d7b4', sunlight: '#ffcf9c9b' } },
        }),
        shot('town-dusk', ['Under the evening lanterns', 'При вечерних фонарях'], ['Warm windows and lanterns appear along the edge of the square.', 'По краям площади загораются окна и фонари.'], { light: 'dusk' }),
        shot('town-night', ['The square after dark', 'Площадь ночью'], ['The clock face and bakery windows glow against the blue roofs.', 'На фоне синих крыш светятся циферблат и окна пекарни.'], { light: 'night' }),
      ),
      group(climate,
        shot('town-spring', ['Spring planting', 'Весенние цветы'], ['Spring colours return to the planters and the linden tree.', 'На клумбах распускаются цветы, липа зеленеет.'], { season: 4, forecast: 'clouds', frame: [494, 738, 1.65] }),
        shot('town-summer', ['A summer market visit', 'Летний день на рынке'], ['A shopper crosses the square towards the striped awnings.', 'Покупатель идёт через площадь к полосатым навесам.'], { season: 8, event: 'market-visit', age: 13, frame: [1290, 832, 1.65] }),
        shot('town-autumn', ['Autumn rain', 'Осенний дождь'], ['Rain darkens the cobbles and warms the colour of the windows.', 'Под дождём брусчатка темнеет и свет окон кажется теплее.'], { season: 10, forecast: 'rain', light: 'dusk' }),
        shot('town-winter', ['Snow on the square', 'Снег на площади'], ['Snow caps the roofs, awnings and the covered well.', 'Снег лежит на кровлях, навесах и крыше колодца.'], { season: 1, forecast: 'snow' }),
      ),
      group(stories,
        shot('town-clock-face', ['The clock face', 'Циферблат башни'], ['Roman numerals surround the hands, which show the scene’s current time.', 'Стрелки над римскими цифрами показывают текущее время в сцене.'], { hour: 21.3, frame: [587, 578, 4.65], seconds: 31 }),
        shot('town-bell', ['The tower bell', 'Колокол в башне'], ['The bell swings behind the arch on the hour.', 'В начале часа колокол качается за аркой.'], { hour: 21, frame: [582, 488, 6], seconds: 0.19 }),
        shot('town-mill', ['Windmill sails', 'Лопасти мельницы'], ['The sails turn faster when the wind picks up.', 'Когда ветер усиливается, лопасти вращаются быстрее.'], { frame: [1178, 460, 4.9], forecast: 'clouds', seconds: 17 }),
        shot('town-well', ['The covered well', 'Крытый колодец'], ['A suspended bucket sways above the stone rim.', 'Ведро покачивается на верёвке над каменным краем.'], { frame: [1297, 781, 4.9], seconds: 15 }),
      ),
      group(interaction,
        shot('town-fountain', ['High fountain jets', 'Высокие струи фонтана'], ['Clicking the fountain raises the jets over the bronze bowl.', 'По щелчку струи воды поднимаются выше бронзовой чаши.'], { hit: 'fountain', event: 'fountain/high-jet', age: 1.05, frame: [976, 842, 3.45] }),
        shot('town-clockwork', ['Inside the clock', 'Механизм часов'], ['Clicking the clock reveals the wheel train behind the dial.', 'По щелчку по циферблату становятся видны работающие шестерни.'], { hit: 'clock-tower', event: 'show-clockwork', age: 1.45, light: 'dusk', frame: [566, 568, 6.4] }),
        shot('town-cat', ['A cat looks up', 'Кошка поднимает голову'], ['Clicking the cat interrupts its rest for a moment.', 'По щелчку кошка на несколько секунд поднимает голову.'], { hit: 'cat', event: 'cat/look', age: 1.15, frame: [1548, 970, 6.5] }),
        shot('town-birds', ['Pigeons take flight', 'Голуби вспархивают'], ['The birds rise above the cobbles when the pointer gets close.', 'Если навести курсор, голуби вспорхнут над брусчаткой.'], { hover: 'pigeons', event: 'pigeons/flutter', age: 0.85, frame: [1221, 909, 4] }),
        shot('town-bakery', ['The bakery lights up', 'В пекарне загорается свет'], ['Click the bakery after dark to brighten the windows.', 'По щелчку окна пекарни начинают светить ярче.'], { hit: 'bakery', event: 'bakehouse-light', age: 1.1, light: 'night', frame: [1686, 607, 2.15] }),
      ),
    ],
  },
  ...require('./gallery-worlds.cjs')({group, shot, daylight, climate, stories, interaction}),
  {
    id: 'bay',
    title: ['Quiet Bay', 'Тихая бухта'],
    summary: [
      'The original mountain lake is also a Studio template. Its house, shoreline, trees and small happenings can each be used in a different composition.',
      'Пейзаж с горным озером доступен и как шаблон Studio. Дом, берега, деревья и отдельные события можно использовать в других композициях.',
    ],
    groups: [
      group(daylight,
        shot('bay-day', ['The lake and foothills', 'Озеро и предгорья'], ['The nearer trees frame the water and the lodge across the bay.', 'За деревьями видны вода и домик на противоположном берегу.'], { frame: [1040, 480, 1.35] }),
        shot('bay-dawn', ['Mist at the headland', 'Туман у мыса'], ['Fog softens the headland and the line of wooded hills.', 'Туман размывает очертания мыса и лесистых холмов.'], { frame: [1331, 623, 1.5], light: 'dawn', forecast: 'fog' }),
        shot('bay-dusk', ['Last light over the pier', 'Последний свет над причалом'], ['Evening colour holds in the water around the pier.', 'В воде у причала ещё держатся вечерние краски.'], { frame: [909, 774, 1.6], light: 'dusk' }),
        shot('bay-night', ['Moon above the ridge', 'Луна над хребтом'], ['Moonlight reveals the rock faces above the tree line.', 'В лунном свете проступают скалы над линией леса.'], { frame: [928, 375, 1.38], light: 'night', season: 10 }),
      ),
      group(climate,
        shot('bay-spring', ['Spring at the cottage', 'Весна у домика'], ['The path and fresh grass come back into view around the cottage.', 'Вокруг домика снова видны тропа и свежая трава.'], { season: 5, frame: [1410, 813, 1.8] }),
        shot('bay-summer', ['Rain over the landing', 'Дождь над пристанью'], ['Rain reaches the pier and rings spread across the water.', 'Дождь идёт над причалом, по воде расходятся круги.'], { season: 8, forecast: 'rain', frame: [1022, 806, 1.6], run: 650 }),
        shot('bay-autumn', ['Autumn hillside', 'Осенний склон'], ['Rust-coloured ferns appear beneath the evergreens.', 'Под хвойными деревьями рыжеет папоротник.'], { season: 10, forecast: 'clouds', frame: [377, 620, 1.5] }),
        shot('bay-winter', ['A snowy basin', 'Заснеженная бухта'], ['Snow gathers around the cabin and the lake freezes over.', 'Вокруг домика лежит снег, озеро покрыто льдом.'], { season: 1, forecast: 'snow', frame: [896, 837, 1.45], light: 'dusk', run: 650 }),
      ),
      group(stories,
        shot('bay-pier', ['Light at the end of the pier', 'Фонарь на причале'], ['The pier lamp lights the boards and water at the end of the jetty.', 'Фонарь освещает доски причала и воду рядом.'], { frame: [774, 899, 3.8], light: 'dusk' }),
        shot('bay-observatory', ['Observatory under the stars', 'Обсерватория под звёздами'], ['The mountain observatory opens its dome in a night scenario.', 'В ночном сценарии открывается купол горной обсерватории.'], { scene: 'observatory', season: 1, light: 'night', frame: [274, 430, 7], worldTime: 6 }),
        shot('bay-cablecar', ['The cable car climbs', 'Кабинка поднимается в горы'], ['Two cable cars pass on the mountainside.', 'Две кабинки канатной дороги движутся навстречу друг другу.'], { scene: 'cablecar', frame: [445, 516, 5.8], worldTime: 19 }),
        shot('bay-winter-fir', ['Holiday fir', 'Праздничная ель'], ['Lights and ornaments mark the path to the cabin.', 'Гирлянды и украшения видны у тропы к домику.'], { season: 12, forecast: 'snow', festival: 'winter', frame: [1245, 793, 2.65], light: 'dusk' }),
      ),
    ],
  },
  ...require('./gallery-vignettes.cjs')({group, shot}),
  {
    id: 'mixes',
    title: ['Block compositions', 'Композиции из блоков'],
    summary: [
      'Four examples assembled from blocks shared across the templates. Each was rendered by the same wallpaper engine as the scenes above.',
      'Четыре примера из блоков разных шаблонов. Их рисует тот же движок обоев, что и сцены выше.',
    ],
    groups: [
      group(['Compositions from multiple templates', 'Композиции из разных шаблонов'],
        shot('mix-desert-moon', ['The ring above the oasis', 'Кольца над оазисом'], ['Orbit’s gas giant and nebula hang over the palm grove and the caravan road.', 'Газовый гигант и туманность из «Орбиты» видны над пальмами и караванной тропой.'], { mix: 'oasismoon', base: 'dunes', light: 'night' }),
        shot('mix-lake-station', ['A station above the lake', 'Станция над озером'], ['Meridian’s dome and antenna share a shore with the Quiet Bay forest.', 'Купол и антенна «Меридиана» стоят рядом с лесом Тихой бухты.'], { mix: 'lakestation', base: 'bay', light: 'dusk' }),
        shot('mix-oasis-market', ['The market comes to the spring', 'Рынок у источника'], ['The square’s striped stalls and lanterns reappear next to the desert well.', 'Полосатые прилавки и городские фонари стоят рядом с источником в пустыне.'], { mix: 'oasismarket', base: 'dunes', light: 'dusk', frame: [1410, 812, 1.42] }),
        shot('mix-square-night', ['A planet over the rooftops', 'Планета над черепичными крышами'], ['An alien sky rises above the clock tower while the windows stay warm.', 'Над часовой башней восходит чужая планета, а в окнах горит тёплый свет.'], { mix: 'squareorbit', base: 'town', light: 'night' }),
      ),
    ],
  },
];

// Each recipe changes the same layer objects that Studio edits and then renders
// the resulting scene with the actual compositor.
const mixtures = require('../content/worlds/mixes.json');

async function setup(page) {
  // Only serve the checked-in rendering assets and replace private settings
  // before the browser reads them.
  const url = pathToFileURL(root + path.sep).href;
  await page.route('**/*', (route) => {
    const request = route.request().url();
    if (new URL(request).pathname.endsWith('/settings.local.js'))
      return route.fulfill({ contentType: 'application/javascript', body: 'window.BaySettings({});' });
    if (request.startsWith(url)) return route.continue();
    return route.abort();
  });
  await page.addInitScript(() => {
    let seed = 14;
    window.resetGallerySeed = () => { seed = 14; };
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  });
  await page.goto(url + 'index.html?editor=1&forecast=clear&festival=none');
  await page.addStyleTag({ content: '.widget { display: none !important }' });
  await page.evaluate(() => wallpaperPropertyListener.setPaused(true));
}

async function capture(page, id, settings) {
  const { season = 7, forecast = 'clear', light = 'day', festival = 'none', base, mix, hour, params,
    frame, seconds = 2.4, event, hit, hover, age = 0, scene, worldTime, run } = settings;

  const stamp = await page.evaluate(({ season, light }) => {
    const date = new Date(2026, season - 1, 15, light === 'night' ? 1 : 13, 30);
    if (light === 'dawn' || light === 'dusk') {
      const start = light === 'dawn' ? 0 : 12;
      const target = light === 'dawn' ? 2 : -4.25;
      let closest = Infinity;
      let best = +date;
      for (let minute = 0; minute < 720; minute += 2) {
        date.setHours(start, minute);
        const distance = Math.abs(Almanac.sun(date, Bay.defaults.latitude, Bay.defaults.longitude).altitude - target);
        if (distance < closest) {
          closest = distance;
          best = +date;
        }
      }
      return best;
    }
    return +date;
  }, { season, light });
  await page.clock.setFixedTime(new Date(stamp));
  await page.mouse.move(0, 0);

  await page.evaluate(async (opts) => {
    const template = BayBlocks.templates.get(opts.base || opts.id);
    if (!template) throw Error('Missing template: ' + (opts.base || opts.id));
    const project = structuredClone(template);
    project.layers = project.layers.filter(({ id }) => !id.startsWith('hud-'));
    for (const [layerId, overrides] of Object.entries(opts.params || {})) {
      const layer = project.layers.find(({ id }) => id === layerId);
      if (!layer) throw Error('Missing layer: ' + layerId);
      layer.params = { ...layer.params, ...overrides };
    }
    if (opts.recipe) {
      const { remove = [], sky = [], front = [] } = opts.recipe;
      const layer = (entry, i, position) => ({ id: 'preview-' + position + '-' + i, ...entry });
      const available = project.layers.filter(({ id, parent }) => !remove.includes(id) && !remove.includes(parent));
      const active = new Set(available.map(l=>l.id));
      for(const row of available)
        if(row.parent && !active.has(row.parent)) delete row.parent;
      project.events = (project.events||[]).filter(event => (!event.source || event.trigger==='scenario' || active.has(event.source)) &&
        event.actions.every(action=>active.has(action.target)));
      project.layers = [...sky.map((e, i) => layer(e, i, 'sky')), ...available,
        ...front.map((e, i) => layer(e, i, 'front'))];
    }
    window.resetGallerySeed();
    BayEditor.set({
      project, widgets: {}, view: 'normal', forecast: opts.forecast, season: opts.season,
      hour: opts.hour ?? -1, festival: opts.festival, interactive: true, happenings: (opts.base || opts.id) === 'bay' || !!opts.scene,
    }, opts.scene || null);
    const [x,y,z] = opts.frame || [960,540,1];
    BayEditor.camera(z, (0.5 - x / 1920) * z, (0.5 - y / 1080) * z);
    await new Promise(requestAnimationFrame);
    BayEditor.time(opts.seconds);
  }, { id, base, recipe: mixtures[mix], season, forecast, hour, festival, frame, scene, seconds, params });

  if (event) {
    const { offset, point } = await page.evaluate(({ event, source }) => {
      const signal = BayComposer.plan.signals.find((s) => s.event.id === event);
      if (!signal) throw Error('Unavailable event: ' + event + ' ' + JSON.stringify(BayComposer.plan.env));
      if (!source) return { offset: signal.event.offset };
      const entry = BayComposer.plan.items.get(source);
      if (!entry?.visible) throw Error('Inactive object: ' + source);
      const [x,y,w,h] = entry.block.bounds;
      const [px,py] = BayBlocks.point(entry.matrix, x + w / 2, y + h / 2);
      const view = document.querySelector('#land').getContext('2d').bayView;
      const point = [(px - (view?.left || 0)) / 1920 * innerWidth * (view?.zoom || 1),
                     (py - (view?.top || 0)) / 1080 * innerHeight * (view?.zoom || 1)];
      if (point[0] < 0 || point[0] >= innerWidth || point[1] < 0 || point[1] >= innerHeight)
        throw Error('Object is outside preview frame: ' + source + ' ' + point);
      return { offset: signal.event.offset, point };
    }, { event, source: hit || hover });
    if (hit) await page.mouse.click(...point);
    if (hover) await page.mouse.move(...point);
    await page.evaluate(({ event, source, seconds, age }) => {
      if (!source) BayComposer.play(event);
      BayEditor.time(seconds);
      const signal = BayComposer.plan.signals.find((s) => s.event.id === event);
      if (!signal?.active || Math.abs(signal.start - seconds) > 0.01)
        throw Error('Event was not triggered: ' + event);
      BayEditor.time(seconds + age);
    }, { event, source: hit || hover, seconds, age: age + ((hit || hover) ? offset || 0 : 0) });
  }

  if (run) {
    await page.evaluate(() => wallpaperPropertyListener.setPaused(false));
    await page.waitForTimeout(run);
    await page.evaluate(() => wallpaperPropertyListener.setPaused(true));
  }
  if (scene) {
    await page.evaluate(({ scene, worldTime }) => {
      const context = document.createElement('canvas').getContext('2d');
      context.canvas.width = 480;
      context.canvas.height = 270;
      context.scale(0.25, 0.25);
      for (let i = 0; i < worldTime * 8; i++) {
        World.update(previewState, 0.125);
        context.clearRect(0, 0, 1920, 1080);
        World.paint(context, previewState, 0.125);
      }
      if (!World.active.includes(scene)) throw Error('Inactive bay scenario: ' + scene);
      BayEditor.time(BayComposer.time);
    }, { scene, worldTime });
  }
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const issues = await page.evaluate(() => BayComposer.diagnostics.issues);
  if (issues.length) throw Error(issues.join('\n'));
  return page.screenshot({ type: 'jpeg', quality: 90 });
}

async function makeThumbnail(page, source) {
  const data = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = 'data:image/jpeg;base64,' + base64;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 270;
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.82).split(',')[1];
  }, source.toString('base64'));
  return Buffer.from(data, 'base64');
}

// Only portable public selectors belong in the site data. Do not copy
// arbitrary rendering options (for example a profile or camera history).
function preview(group, file, settings) {
  if(settings.mix)return {live:{world:settings.mix,light:settings.light||'day',weather:settings.forecast||'clear',season:'summer'}};
  const {base=group,forecast='clear',light='day',season=7,scene,event,festival}=settings;
  const lane = ['winter','spring','summer','autumn'][Math.floor(season%12/3)];
  const linked = {
    'fjord-steam':'steam-passage','fjord-goods':'freight-passage','fjord-express':'green-signal',
    'story-green':'green-signal','story-move':'green-signal','story-gone':'green-signal',
    'bay-winter-fir':'winter',
  };
  return {live:{world:base,light,weather:forecast,season:lane,
    episode: linked[file] || scene || event || festival || ''}};
}

const publicGallery = gallery.map(({ groups, ...panel }) => ({
  ...panel,
  groups: groups.map(({ shots, ...section }) => ({
    ...section,
    shots: shots.map(({ file, title, detail, settings }) => ({ file, title, detail, ...preview(panel.id,file,settings) })),
  })),
}));
const all = gallery.flatMap(({ id, groups }) =>
  groups.flatMap(({ shots }) => shots.map((entry) => ({ ...entry, id }))),
);

async function main() {
  const requested = process.argv.slice(2);
  const shots = requested.length
    ? all.filter(({ id, file }) => requested.includes(id) || requested.includes(file))
    : all;
  for (const arg of requested)
    assert(shots.some(({ id, file }) => arg === id || arg === file), 'Unknown scene or frame: ' + arg);
  assert.equal(new Set(all.map(({ file }) => file)).size, all.length, 'Frame names must be unique');
  for (const { title, detail, file } of all) {
    assert(title.length === 2 && detail.length === 2 && detail.every(Boolean), 'Incomplete captions: ' + file);
  }
  await fs.mkdir(images, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const errors = [];
    const page = await browser.newPage({ viewport: { width: 960, height: 540 }, timezoneId: 'Asia/Omsk',
      serviceWorkers: 'block' });
    page.on('pageerror', (e) => errors.push(e.message));
    await setup(page);
    const thumbnails = await browser.newPage({ serviceWorkers: 'block' });
    for (const { id, file, settings } of shots) {
      try {
        const full = await capture(page, id, settings);
        if (errors.length) throw Error(errors.join('\n'));
        const thumb = await makeThumbnail(thumbnails, full);
        await Promise.all([
          fs.writeFile(path.join(images, file + '.jpg'), full),
          fs.writeFile(path.join(images, file + '-thumb.jpg'), thumb),
        ]);
        console.log('Captured', file);
      } catch (error) {
        throw Error(file + ': ' + error.message, { cause: error });
      }
    }
    await fs.writeFile(path.join(output, 'builder-data.js'),
      '// Generated by node tools/gallery-builder.cjs.\nwindow.builderGallery = ' +
      JSON.stringify(publicGallery, null, 2) + ';\n');
  } finally {
    await browser.close();
  }
}

if (require.main === module) main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

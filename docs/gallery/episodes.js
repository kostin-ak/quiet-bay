'use strict';
// A single catalogue for both the gallery and its isolated player. Only the
// short IDs travel in links. View settings are defaults the visitor can change.
window.harborEpisodes = {
  orbit: {
    'call-courier': {name:['Call the courier','Вызвать курьера'], light:'dusk', event:true},
    approach: {name:['Shuttle landing','Посадка челнока'], at:6, light:'dawn'},
    crossing: {name:['Over the station','Над станцией'], at:33},
    'meteor-trail': {name:['Meteor shower','Метеоры над плато'], at:39, light:'night'},
    squall: {name:['A gust of dust','Пыльный порыв'], at:12, light:'day',weather:'storm'},
  },
  dunes: {
    rustle: {name:['A rustle in the palms','Шорох в пальмах'],event:true,light:'dawn'},
    caravan: {name:['Caravan at the oasis','Караван у оазиса'],at:10,light:'dusk'},
    flock: {name:['Birds circle the oasis','Птицы над оазисом'],at:29},
    'dust-gust': {name:['Sand in the wind','Песок на ветру'],at:18.5},
    lamplight: {name:['Light the gate','Огни у ворот'],event:true,light:'dusk'},
  },
  town: {
    'fountain/high-jet':{name:['Fountain spray','Брызги фонтана'],event:true,focus:[1050,867,2.1]},
    'cat/look':{name:['A cat in the square','Кот на площади'],event:true,focus:[1330,902,2]},
    'pigeons/flutter':{name:['Startle the pigeons','Спугнуть голубей'],event:true,focus:[1080,873,2.2]},
    'show-clockwork': {name:['Inside the clock','Механизм часов'],event:true,focus:[979,370,1.52]},
    'market-visit': {name:['An errand at the market','За покупками'],at:9},
    'alley-crossing': {name:['In the alley','В переулке'],at:16,season:'autumn'},
    'bakehouse-light': {name:['Bakery windows','Окна пекарни'],event:true,light:'dusk'},
    'hour-light': {name:['The chimes','Бой часов'],event:true,light:'night'},
  },
  rail: {
    'green-signal': {name:['Dispatch the express','Отправить экспресс'],event:true,light:'dusk',focus:[1390,771,1.72]},
    'steam-passage': {name:['Steam on track two','Паровоз на втором пути'],at:55,season:'winter',weather:'snow'},
    'freight-passage': {name:['Freight along the coast','Товарный у берега'],at:96,light:'dawn'},
    'station-lights': {name:['Station lights','Окна вокзала'],event:true,light:'night'},
  },
  reef: {
    flare: {name:['Jellyfish exchange signals','Перекличка медуз'],event:true,light:'night'},
    'shoal-break': {name:['Part the shoal','Врассыпную'],event:true},
    hide: {name:['A shell for shelter','Спрятаться в раковине'],event:true,focus:[873,974,3.8]},
    'whale-song': {name:['Humpback passage','Горбач у рифа'],at:12},
    'shell-walk': {name:['Along the seabed','Прогулка по дну'],at:5,focus:[910,966,2.4]},
  },
  attic: {
    'cat-wakes': {name:['Wake the cat','Разбудить кота'],event:true,light:'dusk',focus:[1536,878,2.6]},
    'play-record': {name:['Lower the stylus','Опустить иглу'],event:true,light:'dusk',focus:[911,762,2.3]},
    lampshade: {name:['A reading light','Лампа для чтения'],event:true,light:'night'},
    'window-squall': {name:['Rain on the window','Дождь за стеклом'],at:24,weather:'rain',light:'dusk'},
    'across-the-street': {name:['Lights across the street','Свет в доме напротив'],at:41,light:'night'},
  },
  bay: {
    aurora:{name:['Northern lights','Северное сияние'],aurora:true,season:'winter',light:'night'},
    family_breakfast:{name:['Breakfast on the steps','Завтрак на крыльце'],story:true,focus:[1510,812,4.6]},
    family_compass:{name:['A map lesson','Урок ориентирования'],story:true,season:'spring',focus:[1216,894,4]},
    family_portraits:{name:['A family portrait','Семейный портрет'],story:true,focus:[1261,884,4]},
    family_rain:{name:['Meeting in the rain','Встреча под дождём'],story:true,weather:'rain',focus:[1643,874,4.1]},
    family_scarf:{name:['Trying on a scarf','Новый шарф'],story:true,season:'autumn',focus:[1515,806,4.5]},
    family_bikes:{name:['Before the bike ride','Перед велопрогулкой'],story:true,season:'spring',focus:[1547,822,4.5]},
    family_race:{name:['The relay','Эстафета'],story:true,focus:[1265,882,3.8]},
    family_stars:{name:['Looking for Polaris','Ищем Полярную звезду'],story:true,season:'autumn',light:'night',focus:[1278,869,4.2]},
    shovel:{name:['Shovel the path','Расчистить дорожку'],story:true,season:'winter',weather:'snow',focus:[1420,875,2.7]},
    train:{name:['Train on the viaduct','Поезд на виадуке'],story:true,season:'winter',light:'dusk',focus:[929,610,2.7]},
    observatory:{name:['Open the dome','Купол обсерватории'],story:true,light:'night',focus:[274,430,4.9]},
    cablecar:{name:['Cable car crossing','Встреча кабинок'],story:true,focus:[445,516,4.3]},
    'bell-touch':{name:['Beacon in the village','Сигнал с башни'],event:true,light:'dusk',focus:[1116,659,5.3]},
    winter:{name:['Christmas lights','Новогодние огни'],festival:'winter',season:'winter',weather:'snow',light:'night'},
    pumpkins:{name:['Halloween at the cabin','Хэллоуин у дома'],festival:'pumpkins',season:'autumn',light:'night'},
    easter:{name:['Easter by the lake','Пасха у озера'],festival:'easter',season:'spring'},
    fireworks:{name:['Fireworks over the lake','Салют над озером'],festival:'fireworks',light:'night'},
  },
};

// The short clips in the Quiet Bay matrices are also playable from the story selector.
for (const matrix of window.matrices||[]) for (const row of matrix.rows) for (const cell of row.cells) {
  if (!cell.preset) continue;
  const {season,light,weather}=cell.live;
  window.harborEpisodes.bay[cell.file]={category:matrix.title,name:cell.label,season,light,weather,story:true,...cell.preset};
}

const extras = window.harborEpisodes;
extras.oasismoon = extras.dunes;
extras.oasismarket = extras.dunes;
extras.squareorbit = extras.town;
extras.lakestation = Object.fromEntries(['bell-touch', 'train', 'aurora'].map(key=>[key,extras.bay[key]]));

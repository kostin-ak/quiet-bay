'use strict';
module.exports=({group,shot})=>{
  const frame=(base,id,caption,detail,settings)=>shot('story-'+id,caption.split('|'),detail.split('|'),{base,...settings});
  const depart=(id,caption,detail,age)=>frame('rail',id,caption,detail,{
    light:'dusk',frame:[1401,773,1.82],seconds:2,...(age==null?{}:{event:'green-signal',hit:'signal',age})
  });
  const family=(id,caption,detail,season,hour,worldTime,x,y,zoom,forecast='clear')=>
    frame('bay',id,caption,detail,{season,hour,worldTime,scene:'family_'+id,frame:[x,y,zoom],forecast});
  return [{
    id:'vignettes',title:['Little stories','Маленькие истории'],
    summary:[
      'Follow an express from signal to departure. Meet the people at the lake and try the same gestures in other worlds.',
      'Проследите за отправлением экспресса, познакомьтесь с семьёй у озера и попробуйте запустить события в других мирах.'
    ],
    groups:[
      group(['Send the express on its way','Отправление экспресса'],
        depart('halt','01 · At a stop|01 · Стоянка','The red signal holds the express at the platform.|Перед красным сигналом экспресс стоит у платформы.'),
        depart('green','02 · Clear to go|02 · Путь свободен','Click the signal to give the driver the all clear.|Нажмите на светофор, чтобы дать машинисту разрешение на выезд.',1.1),
        depart('move','03 · Pulling out|03 · Набираем ход','As the train accelerates, its carriages follow the curve.|Экспресс разгоняется, и вагоны один за другим входят в поворот.',4.72),
        depart('gone','04 · The last carriage|04 · Последний вагон','The express passes the signal and the line goes back to red.|Состав проходит мимо светофора, и тот снова загорается красным.',8.08)),
      group(['A family by the lake','Семья у озера'],
        family('breakfast','Breakfast on the steps|Завтрак на крыльце','Mira brings bread and the family gathers for tea.|Мира приносит хлеб, и семья собирается за чаем.',7,9,10,1510,812,6.8),
        family('compass','A map lesson|Урок ориентирования','Lev shows Max the way to the pier.|Лев показывает Максу на карте дорогу к причалу.',5,11,8.5,1216,894,6.5),
        family('portraits','Changing places|Поменяться местами','Anya and Max pose for Mira by the shore.|На берегу Аня и Макс позируют Мире.',6,14,9,1261,884,6.7),
        family('rain','Meeting at the gate|Встреча у калитки','The host goes out to meet two visitors in a downpour.|Хозяин выходит под дождь встречать гостей.',6,17,5.8,1643,874,6.65,'rain')),
      group(['Out on the path','Возле тропинки'],
        family('scarf','Ready for the cold|Готовимся к холодам','Vera brings a new scarf for Anya to try on.|Вера примеряет Ане новый шарф.',11,15,8,1515,806,7.1),
        family('bikes','A final check|Последняя проверка','Timur and Max check their equipment before a bike ride.|Тимур и Макс проверяют снаряжение перед велопрогулкой.',5,12,8,1547,822,6.9),
        family('race','Ready, steady…|На старт, внимание…','Timur starts a relay race on the path below the house.|Тимур даёт старт эстафете на дорожке у домика.',8,16,6.32,1265,882,5.3),
        family('stars','The North Star|Полярная звезда','On a clear evening the family looks for Polaris together.|Ясным вечером семья вместе ищет Полярную звезду.',9,21,13,1278,869,6.12)),
      group(['Try a different gesture','Попробуйте сами'],
        frame('orbit','relay','Order a pickup|Вызвать курьера','Click the dome to turn the relay dish towards the approaching courier.|Щёлкните по куполу, чтобы антенна повернулась к летящему курьеру.',{hit:'station',event:'call-courier',age:3.37,light:'dusk',frame:[524,627,1.71]}),
        frame('dunes','rustle','A rustle in the palms|Шорох в пальмах','Click the palm to startle the birds above the village.|Щелчок по пальме вспугнёт птиц над посёлком.',{hit:'palm-front',event:'rustle',age:2.41,frame:[1220,547,1.28]}),
        frame('town','chimes','Under the hands|За стрелками','Click the dial to watch the gear train turning inside the tower.|Нажмите на циферблат, чтобы увидеть ход шестерён в башне.',{hit:'clock-tower',event:'show-clockwork',age:2.88,light:'night',frame:[602,556,4.14]}),
        frame('bay','belfry','Across the lake|На том берегу','Click the bell tower to send three short flashes across the water.|Щелчок по колокольне зажигает на том берегу три коротких огонька.',{hit:'belfry',event:'bell-touch',age:1.28,light:'dusk',frame:[1116,659,8]})),
    ],
  }];
};

'use strict';

// Each shot uses a shipped scene, the same timeline and actual pointer input.
module.exports = ({group, shot, daylight, climate, interaction}) => {
  function series(name, base = name) {
    return (file, title, detail, settings = {}) => shot(name + '-' + file, title.split('|'), detail.split('|'), {base, ...settings});
  }
  const station = series('fjord', 'rail'), reef = series('reef'), attic = series('attic');
  return [
    {
      id:'fjord', title:['Fjord Station','Полустанок у фьорда'],
      summary:[
        'Two curved tracks run past the station at North Cape. Watch the red express pull away, meet a steam engine on the second line or send a train off yourself.',
        'На Северном мысе два пути огибают берег. Здесь можно проводить красный экспресс, встретить паровоз на втором пути или самому дать сигнал к отправлению.'
      ],
      groups:[
        group(daylight,
          station('dusk','North Cape at sunset|Закат на Северном мысе','The last sunlight reaches the ridge beyond the waiting room.|За залом ожидания ещё светятся вершины.',{light:'dusk'}),
          station('dawn','First connection|Утренняя пересадка','Two passengers wait on the platform below the clock.|Первые пассажиры ждут под навесом рядом с часами.',{light:'dawn',frame:[822,595,1.58]}),
          station('noon','The cape light|Маяк на мысе','The striped lighthouse overlooks the inlet behind the platform.|За перроном, над узким заливом, стоит полосатый маяк.',{frame:[1630,484,3.08]}),
          station('night','The overnight line|Ночной рейс','A blue train stands under the lights on the far track.|У освещённой платформы на дальнем пути стоит синий поезд.',{light:'night',frame:[1250,678,1.42]})),
        group(climate,
          station('mist','Spring sea mist|Весенний туман','Sea mist closes in on the headland and the far shore.|Мыс и дальний берег скрываются в морском тумане.',{forecast:'fog',season:4,frame:[1145,441,1.3]}),
          station('gulls','A clear crossing|Чистое небо','Gulls cross the gap between the mountain slopes.|Между склонами летит стая чаек.',{frame:[930,430,2.52],seconds:6}),
          station('storm','Autumn rain|Осенний ливень','The station canopy shelters the travellers as rain crosses the tracks.|Пассажиры прячутся под навесом от косого дождя.',{season:10,forecast:'storm',frame:[1062,684,1.75]}),
          station('snow','Snow at the points|Снег на путях','The red express stands out against the first snow of the evening.|За окнами красного экспресса кружится первый вечерний снег.',{season:1,forecast:'snow',light:'dusk'})),
        group(['On the timetable','По расписанию'],
          station('express','At the platform|У платформы','A close look at the express locomotive before departure.|Красный локомотив перед отправлением крупным планом.',{frame:[1208,852,3.03]}),
          station('steam','Steam on the second line|Паровоз на втором пути','A steam engine passes behind the red express.|За красным экспрессом проходит паровоз.',{seconds:70.92,frame:[1022,743,1.79],light:'dusk'}),
          station('goods','The freight train|Товарный поезд','Freight wagons take the near track after the passenger train has left.|Когда пассажирский состав уходит, ближний путь занимают товарные вагоны.',{seconds:114.6,frame:[930,791,1.76]}),
          station('windows','The waiting room|Зал ожидания','Click the station to light the windows and the platform canopy.|Щелчок по вокзалу зажигает свет в окнах и под навесом.',{hit:'station',event:'station-lights',age:3.75,light:'night',frame:[535,631,2.3]})),
      ],
    },
    {
      id:'reef', title:['Lantern Reef','Фонарный риф'],
      summary:[
        'A whale glides above two submerged arches. Follow a hermit crab among the stones, scatter a shoal or touch the largest jellyfish to pass a flash of light across the reef.',
        'Над затопленными арками проходит горбач. Между камнями пробирается рак-отшельник. Коснитесь большой медузы, и по рифу пробежит волна света.'
      ],
      groups:[
        group(daylight,
          reef('sunlit','Beneath the surface|Под поверхностью','Sunbeams cross the whale’s back and reach the old gates.|Лучи солнца скользят по спине кита и ложатся на старые ворота.',{seconds:1}),
          reef('early','The morning shoal|Утренний косяк','The fish gather in the narrow channel between the arches.|Между арками собираются золотые рыбки.',{light:'dawn',seconds:10,frame:[891,645,1.54]}),
          reef('dusk','The evening current|Вечернее течение','Three jellyfish drift to different depths as the light fades.|В сумерках три медузы расходятся по разным глубинам.',{light:'dusk',seconds:19}),
          reef('night','In the blue|Ночное свечение','Pale bells illuminate the water above the old stonework.|Светлые купола подсвечивают воду над старой кладкой.',{light:'night',seconds:42})),
        group(['Along the sea floor','На морском дне'],
          reef('arch','Stone and coral|Камень и коралл','The sunken arch frames the lavender jellyfish.|Сиреневая медуза плывёт у разрушенной арки.',{season:4,seconds:4,frame:[437,614,2.08]}),
          reef('tubes','A cluster of sponges|Губки на скалах','Tube sponges, red coral and kelp grow on the eastern ledge.|На восточном уступе растут трубчатые губки, коралл и водоросли.',{frame:[1600,862,2.48],seconds:20}),
          reef('storm','A storm overhead|Шторм наверху','The surface darkens above the whale when rough weather moves in.|Над горбачом темнеет вода, на поверхности начинается шторм.',{season:10,forecast:'storm',seconds:7,frame:[770,281,1.82]}),
          reef('crab','A borrowed home|Домик на спине','A hermit crab carries its spiral shell across the sand.|Рак-отшельник тащит по песку спиральную раковину.',{seconds:3,frame:[884,985,5.08]})),
        group(interaction,
          reef('hiding','Under cover|Под защитой','Move the pointer near the crab and it retreats into its shell.|Если навести курсор на рака, он спрячется в раковине.',{seconds:3,hover:'crab',event:'hide',age:1.04,frame:[884,985,5.08]}),
          reef('scatter','Make way|Врассыпную','Click the shoal to see the fish dart away from one another.|При нажатии на стаю рыбки бросаются в разные стороны.',{seconds:3,hit:'fish',event:'shoal-break',age:1.92,frame:[860,609,1.96]}),
          reef('pulse','The first glow|Первая вспышка','The large jellyfish turns gold when touched.|От прикосновения большая медуза становится золотой.',{hit:'lantern',event:'flare',age:1.79,light:'night',frame:[1216,483,1.54]}),
          reef('echo','Echoes of light|Световое эхо','A moment later the smaller jellyfish answer on both sides of the reef.|Через мгновение с двух сторон рифа отвечают маленькие медузы.',{hit:'lantern',event:'flare',age:2.61,light:'night',seconds:10})),
      ],
    },
    {
      id:'attic', title:['The Attic','Мансарда'],
      summary:[
        'The weather stays outside in this little room above the rooftops. Steam drifts from a cup, a cat dozes on the chair and the record player is within reach.',
        'Под крышей тепло, даже когда за окном метель. Над чашкой поднимается пар, в кресле дремлет кот, а на столе ждёт пластинка.'
      ],
      groups:[
        group(daylight,
          attic('rain','A rainy night in|Дождливая ночь','The desk lamp casts a soft pool of light beside the record player.|Настольная лампа освещает стопку книг рядом с проигрывателем.',{season:10,light:'night',forecast:'rain'}),
          attic('morning','A quiet morning|Тихое утро','The first light outlines the beams above the window.|Первые лучи обрисовывают балки над окном.',{light:'dawn'}),
          attic('afternoon','Reading corner|Уголок для чтения','Books and a framed fern sit beneath the sloping roof.|Под скатом крыши стоят книги, рядом висит рисунок папоротника.',{frame:[441,522,1.92]}),
          attic('evening','The town at dusk|Город в сумерках','Rooftops turn blue behind the arched window.|В проёме арочного окна синеют крыши домов.',{light:'dusk',seconds:2})),
        group(['Weather at the window','За окном'],
          attic('spring','Looking across the street|На другой стороне улицы','The clock tower peeks above a row of gabled houses.|За рядом островерхих крыш видна часовая башня.',{season:4,frame:[1425,422,2.32]}),
          attic('gust','A summer squall|Летний порыв ветра','The curtain stirs and the hanging plant sways beside the glass.|Рядом с окном качаются штора и подвесное кашпо.',{light:'day',forecast:'rain',seconds:31,frame:[1429,388,1.95]}),
          attic('neighbours','Lights across the street|Свет у соседей','In the evening the neighbours turn on their lights.|Вечером в домах напротив загораются окна.',{season:10,light:'night',seconds:47,frame:[1379,438,2.31]}),
          attic('winter','Warm inside|В комнате тепло','Snow drifts past the window above a sleeping ginger cat.|Над дремлющим рыжим котом за стеклом кружится снег.',{season:1,forecast:'snow',frame:[1320,587,1.36]})),
        group(interaction,
          attic('needle','Lower the stylus|Опустить иглу','Click the turntable to set the record spinning and lower the tonearm. The animation is silent.|Щелчок по проигрывателю запускает вращение пластинки и опускает тонарм. Анимация без звука.',{hit:'turntable',event:'play-record',age:4.7,frame:[907,771,2.92]}),
          attic('lamp','An extra chapter|Ещё одна глава','Click the lampshade to brighten the page and the wall behind it.|Нажмите на абажур, чтобы ярче осветить книги и стену.',{hit:'lamp',event:'lampshade',age:2.15,light:'night',frame:[498,641,2.16]}),
          attic('snooze','Sound asleep|Крепкий сон','The cat curls up on a cushion next to the tea table.|Кот свернулся клубком на подушке рядом со столом.',{light:'dusk',frame:[1549,879,3.62]}),
          attic('awake','Who’s there?|Кто здесь?','Touch the cat and it opens its eyes for a few seconds.|От прикосновения кот ненадолго открывает глаза.',{hit:'cat',event:'cat-wakes',age:.98,light:'dusk',frame:[1549,879,3.62]})),
      ],
    },
  ];
};

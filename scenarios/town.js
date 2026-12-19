'use strict';
(() => {
  const hours = (s, from, to) => s.date.getHours() >= from && s.date.getHours() < to;
  const mild = (s) => ['clear', 'clouds'].includes(s.kind) && s.wind < 10;
  const light = (s) => mild(s) && s.night < 0.43 && hours(s, 6, 22);
  const warm = (s) => light(s) && s.month >= 5 && s.month <= 9 && s.climate >= 12 && s.ground < 0.16;
  const weather = {
    spring: [[5, 12], 'Весенний сухой день.', (s) => light(s) && [4, 5].includes(s.month) && s.climate >= 5],
    warm: [[7, 15], 'Тепло, сухо и без сильного ветра.', warm],
    amber: [[9, 14], 'Осенний день без осадков.', (s) => light(s) && [9, 10].includes(s.month)],
    day: [[6, 14, 'clouds'], 'Светлый день, ясно или облачно.', light],
    morning: [[7, 8], 'Ясное или облачное утро до 11 часов.', (s) => light(s) && hours(s, 6, 11)],
    evening: [[8, 19], 'Сухой тихий вечер после 17 часов.', (s) => mild(s) && hours(s, 17, 23)],
    stars: [
      [9, 22],
      'Ясная ночь до 23 часов, ветер слабее 6 м/с.',
      (s) => s.kind === 'clear' && s.night >= 0.55 && s.wind < 6 && hours(s, 19, 23),
    ],
    winter: [
      [1, 13, 'clouds'],
      'Светло, берег покрыт снегом, без метели.',
      (s) => s.night < 0.45 && s.ground > 0.32 && s.kind !== 'storm' && s.wind < 11 && hours(s, 7, 20),
    ],
    shore: [
      [7, 12],
      'Открытая вода, светло и ветер слабее 7 м/с.',
      (s) => light(s) && !s.frozen && s.wind < 7,
    ],
    veil: [
      [6, 8, 'fog'],
      'Утренний туман и слабый ветер.',
      (s) => s.kind === 'fog' && s.wind < 7 && hours(s, 6, 11),
    ],
  };

  // Each stop names a place and the gesture of each participant, followed by its duration.
  const lines = [
    [
      'letters',
      'Роман · почтальон',
      5,
      [
        [
          'address',
          'Адрес с незнакомой пристанью',
          'morning',
          'gate:wave:mapRead:9 mail:mapRead:visit_post:15',
        ],
        [
          'courier',
          'Короткий путь для почтальона',
          'day',
          'mail:visit_post:visit_post:13 bend:visit_survey:mapRead:13',
        ],
        [
          'bottle_note',
          'Обратный адрес на мокрой бумаге',
          'shore',
          'dock:bottle:look:10 pier:mapRead:visit_post:13',
        ],
        [
          'reply',
          'Открытка вместо длинного ответа',
          'warm',
          'bench:paintCard:visit_painter:15 mail:visit_post:wave:10',
        ],
        [
          'last_mail',
          'Почтальону показывают дальний огонёк',
          'evening',
          'gate:visit_post:visit_post:12 lookout:lantern:look:15',
        ],
      ],
    ],
    [
      'watercolour',
      'Вера · художник',
      6,
      [
        [
          'mist_study',
          'Первый этюд в туманной бухте',
          'veil',
          'bench:look:visit_painter:19 rail:paintCard:mapRead:11',
        ],
        [
          'green_mix',
          'Какого цвета тень под елью',
          'spring',
          'orchard:visit_botany:visit_painter:16 garden:paintCard:visit_botany:14',
        ],
        [
          'reflection',
          'Пока на воде не дрогнуло отражение',
          'shore',
          'pier:look:visit_painter:20 dock:paintCard:look:10',
        ],
        [
          'autumn_sheet',
          'Лист клёна на сырой акварели',
          'amber',
          'orchard:visit_botany:paintCard:12 patio:visit_painter:visit_painter:17',
        ],
        [
          'viewing',
          'Акварель показывают при свете фонаря',
          'evening',
          'porch:paintCard:visit_painter:14 lookout:lantern:look:13',
        ],
      ],
    ],
    [
      'tackle',
      'Михаил · рыбак',
      7,
      [
        [
          'scout',
          'Где вода тише у настила',
          'shore',
          'pier:look:mapRead:14 dock:visit_fisher:visit_fisher:17',
        ],
        [
          'mend',
          'Перебирают снасть перед рассветом',
          'morning',
          'bench:stitch:visit_fisher:15 pier:wave:look:8',
        ],
        [
          'cast',
          'Дальний заброс без всплеска у лодок',
          'shore',
          'dock:visit_fisher:visit_fisher:21 south:mapRead:look:9',
        ],
        [
          'net',
          'Подсачек относят по сухим доскам',
          'day',
          'pier:visit_fisher:look:14 dockfoot:look:visit_joiner:13',
        ],
        [
          'table',
          'Рыбак рассказывает о пропущенной поклёвке',
          'evening',
          'meadow:visit_fisher:visit_fisher:15 patio:tea:visit_baker:12',
        ],
      ],
    ],
    [
      'stargazers',
      'Нина · астроном',
      3,
      [
        [
          'choose',
          'Телескопу ищут место в стороне от фонарей',
          'evening',
          'lookout:lantern:mapRead:11 rail:visit_survey:visit_stars:17',
        ],
        [
          'align',
          'Три ножки штатива на неровной тропе',
          'stars',
          'rail:mapRead:visit_stars:19 west:look:visit_survey:10',
        ],
        [
          'moon',
          'Луну находят между вершинами',
          'stars',
          'lookout:visit_stars:visit_stars:23 bench:paintCard:look:12',
        ],
        [
          'chart',
          'Линии созвездия дорисовывают у крыльца',
          'evening',
          'porch:paintCard:visit_stars:17 patio:visit_clock:mapRead:14',
        ],
        [
          'guests',
          'Звёздную карту передают по кругу',
          'stars',
          'meadow:mapRead:visit_stars:20 lookout:lantern:visit_stars:15',
          'Лев · наблюдатель',
        ],
      ],
    ],
    [
      'boardwalk',
      'Аркадий · столяр',
      7,
      [
        [
          'measure',
          'Сколько досок нужно у схода',
          'day',
          'dockfoot:visit_survey:visit_joiner:14 pier:mapRead:look:9',
        ],
        [
          'fit',
          'Подгоняют доску к нижней ступени',
          'day',
          'shed:visit_joiner:visit_joiner:17 porch:look:wave:9',
        ],
        [
          'carry',
          'Сухую планку примеряют у перил',
          'morning',
          'pier:visit_joiner:visit_joiner:16 dockfoot:wave:visit_survey:9',
        ],
        [
          'check',
          'Ступень впервые проверяют с берега',
          'shore',
          'dockfoot:look:visit_joiner:12 dock:wave:visit_photo:13',
        ],
        [
          'finish',
          'У нового схода передают записку столяру',
          'evening',
          'pier:visit_post:visit_post:11 lookout:lantern:look:14',
        ],
      ],
    ],
    [
      'bakery',
      'Мария · пекарь',
      4,
      [
        [
          'hot_loaf',
          'Горячую буханку встречают у калитки',
          'morning',
          'gate:wave:visit_baker:11 porch:visit_baker:visit_baker:16',
        ],
        [
          'crumb',
          'На завтрак с молоком оставляют горбушку',
          'morning',
          'patio:tea:visit_baker:17 meadow:feed:look:12',
        ],
        [
          'lunch',
          'Полдник несут к дальнему настилу',
          'warm',
          'west:mapRead:visit_baker:9 pier:visit_baker:visit_baker:15',
        ],
        [
          'toast',
          'Хлеб подсушивают у вечернего огня',
          'evening',
          'south:grill:visit_baker:18 patio:tea:visit_accordion:13',
        ],
        [
          'recipe',
          'Рецепт переписывают с бумажной обёртки',
          'day',
          'porch:mapRead:visit_baker:14 mail:visit_post:visit_post:13',
        ],
      ],
    ],
    [
      'honey',
      'Семён · пчеловод',
      4,
      [
        [
          'flowers',
          'Где пчёлы нашли первые цветы',
          'spring',
          'orchard:visit_botany:visit_beekeeper:15 garden:look:visit_botany:9',
        ],
        [
          'nectar',
          'Соты рассматривают у тёплой стенки',
          'warm',
          'shed:visit_beekeeper:visit_beekeeper:20 garden:look:visit_beekeeper:11',
        ],
        [
          'taste',
          'Липовый мёд пробуют с хлебом',
          'warm',
          'patio:visit_baker:visit_beekeeper:18 porch:tea:visit_beekeeper:13',
        ],
        [
          'label',
          'На банку рисуют ветку цветущей липы',
          'warm',
          'bench:paintCard:visit_botany:16 mail:visit_post:visit_beekeeper:13',
        ],
        [
          'autumn',
          'Последнюю банку относят со двора',
          'amber',
          'orchard:visit_beekeeper:look:14 gate:wave:visit_post:12',
        ],
      ],
    ],
    [
      'cycle',
      'Глеб · веломеханик',
      2,
      [
        [
          'pinch',
          'У спуска проверяют мягкое колесо',
          'warm',
          'slope:visit_cycle:visit_cycle:19 bend:mapRead:look:10',
        ],
        [
          'tool',
          'Из сумки выбирают ключ для оси',
          'day',
          'shed:visit_joiner:visit_cycle:17 patio:visit_cycle:look:11',
        ],
        [
          'route',
          'Пологий объезд размечают на карте',
          'warm',
          'gate:mapRead:visit_survey:15 south:look:visit_cycle:11',
        ],
        [
          'brake',
          'Внизу тропы слушают щелчок тормоза',
          'day',
          'meadow:visit_cycle:visit_cycle:18 rail:whistle:look:10',
        ],
        [
          'fare',
          'До калитки провожают с поднятым фонарём',
          'evening',
          'south:visit_cycle:look:12 gate:lantern:wave:13',
        ],
      ],
    ],
    [
      'surveying',
      'Яков · геодезист',
      4,
      [
        [
          'zero',
          'Нулевую отметку снимают с края старой тропы',
          'day',
          'west:visit_survey:visit_survey:18 lookout:mapRead:look:10',
        ],
        [
          'ripplemark',
          'На рейке отмечают уровень тихой воды',
          'shore',
          'pier:visit_survey:visit_survey:17 dock:mapRead:look:12',
        ],
        [
          'highground',
          'У дальнего колышка ищут незатопленный обход',
          'spring',
          'meadow:mapRead:visit_survey:16 bend:look:wave:8',
        ],
        [
          'measure_snow',
          'Летние отметки сверяют со снежной кромкой',
          'winter',
          'south:visit_ranger:visit_survey:18 rail:mapRead:visit_ranger:13',
        ],
        [
          'mapcopy',
          'Готовую схему обсуждают у ступеней',
          'day',
          'bench:paintCard:visit_survey:16 porch:mapRead:visit_post:14',
        ],
      ],
    ],
    [
      'herbarium',
      'Лида · ботаник',
      7,
      [
        [
          'shoot',
          'Вдоль забора ищут ранний побег',
          'spring',
          'garden:look:visit_botany:15 orchard:visit_botany:visit_botany:16',
        ],
        [
          'petals',
          'Рисуют четыре лепестка лугового цветка',
          'warm',
          'south:paintCard:visit_botany:19 meadow:visit_botany:look:13',
        ],
        [
          'press',
          'Лист расправляют между страницами',
          'day',
          'bench:mapRead:visit_botany:15 patio:stitch:paintCard:12',
        ],
        [
          'seedpod',
          'Семена различают прямо у тропинки',
          'amber',
          'bend:feed:visit_botany:16 gate:paintCard:look:9',
        ],
        [
          'lesson',
          'Собранный гербарий показывают у дома',
          'warm',
          'garden:visit_botany:visit_botany:17 porch:mapRead:paintCard:12',
          'Ася · ученица',
        ],
      ],
    ],
    [
      'clay',
      'Кира · гончар',
      1,
      [
        [
          'sand',
          'Выбирают песок для глиняной смеси',
          'warm',
          'south:look:visit_potter:13 bench:dig:mapRead:11',
        ],
        [
          'wheel',
          'Из комка глины получаются стенки чаши',
          'warm',
          'patio:visit_potter:visit_potter:22 shed:look:visit_joiner:12',
        ],
        [
          'pattern',
          'Линию берега переносят на ободок',
          'day',
          'bench:paintCard:visit_painter:14 porch:visit_potter:visit_potter:17',
        ],
        [
          'drying',
          'Чашу сушат там, где не дует с озера',
          'amber',
          'shed:look:visit_potter:15 orchard:visit_survey:mapRead:12',
        ],
        [
          'cup',
          'Первый чай в глазурованной чаше',
          'evening',
          'patio:tea:visit_potter:18 porch:visit_baker:visit_baker:13',
        ],
      ],
    ],
    [
      'snowline',
      'Денис · лесничий',
      7,
      [
        [
          'first',
          'Спрашивают, где под снегом начинается тропа',
          'winter',
          'gate:mapRead:visit_ranger:17 bend:look:wave:10',
        ],
        [
          'depth',
          'На открытом месте сверяют глубину снега',
          'winter',
          'meadow:visit_ranger:visit_ranger:21 west:mapRead:visit_survey:13',
        ],
        [
          'wind',
          'У верхушки сугроба замечают след ветра',
          'winter',
          'slope:look:visit_ranger:15 south:snowToss:look:13',
        ],
        [
          'mitten',
          'У калитки чинят рукавицу после замеров',
          'winter',
          'gate:stitch:visit_weaver:15 porch:tea:visit_ranger:14',
        ],
        [
          'springline',
          'Весеннюю воду сверяют с зимними цифрами',
          'spring',
          'west:visit_survey:visit_ranger:18 pier:mapRead:look:12',
        ],
      ],
    ],
    [
      'scarf',
      'Ольга · вязальщица',
      6,
      [
        [
          'yarn',
          'Подбирают пряжу в цвет осеннего леса',
          'amber',
          'orchard:paintCard:visit_weaver:15 porch:look:visit_weaver:10',
        ],
        [
          'caston',
          'Первые петли считают вместе',
          'day',
          'patio:visit_weaver:visit_weaver:18 bench:stitch:wave:10',
        ],
        [
          'repair',
          'Соскользнувшую петлю поднимает соседка',
          'winter',
          'gate:stitch:visit_weaver:17 porch:tea:visit_post:12',
        ],
        [
          'fit',
          'Длину шарфа проверяют на ветру',
          'amber',
          'lookout:visit_weaver:visit_weaver:19 bend:wave:look:11',
        ],
        [
          'gift',
          'Готовый шарф дарят после снегопада',
          'winter',
          'mail:visit_post:visit_weaver:15 patio:tea:visit_baker:14',
        ],
      ],
    ],
    [
      'clockwork',
      'Фёдор · часовщик',
      3,
      [
        [
          'late',
          'Остановившиеся часы замечают за чаем',
          'morning',
          'porch:tea:visit_clock:16 mail:mapRead:visit_post:11',
        ],
        [
          'key',
          'Подходящий заводной ключ находят в мастерской',
          'day',
          'shed:visit_joiner:visit_clock:17 patio:visit_clock:visit_clock:16',
        ],
        [
          'minute',
          'Минутную стрелку сверяют у железной дороги',
          'day',
          'rail:look:visit_clock:16 west:mapRead:visit_survey:12',
        ],
        [
          'chime',
          'В сумерках проверяют первый бой',
          'evening',
          'patio:visit_clock:visit_clock:19 lookout:lantern:look:11',
        ],
        [
          'morning',
          'Раннее письмо теперь встречают вовремя',
          'morning',
          'gate:visit_clock:visit_post:14 mail:visit_post:visit_post:13',
        ],
      ],
    ],
    [
      'camera',
      'Антон · фотограф',
      5,
      [
        [
          'scout',
          'Выбирают фон для снимка без бликов',
          'morning',
          'lookout:visit_survey:mapRead:13 bench:visit_photo:visit_photo:17',
        ],
        [
          'pair',
          'Портрет делают с воды на заднем плане',
          'shore',
          'pier:visit_photo:visit_photo:18 dock:wave:look:10',
        ],
        [
          'portrait',
          'У крыльца собираются для группового кадра',
          'day',
          'porch:visit_photo:visit_photo:17 patio:wave:tea:12',
          'Вера · соседка',
        ],
        [
          'bluehour',
          'Для вечернего кадра подсвечивают тропу',
          'evening',
          'lookout:lantern:visit_photo:20 bend:look:wave:10',
        ],
        [
          'postcard',
          'Удачный снимок превращают в открытку',
          'day',
          'bench:paintCard:visit_photo:16 mail:visit_post:mapRead:14',
        ],
      ],
    ],
    [
      'music',
      'Павел · музыкант',
      1,
      [
        [
          'tune',
          'Перед репетицией подбирают тон',
          'day',
          'patio:look:visit_accordion:15 porch:visit_accordion:visit_accordion:17',
        ],
        [
          'rhythm',
          'Ритм отбивают на тропе у озера',
          'warm',
          'bench:visit_accordion:visit_accordion:20 rail:whistle:wave:10',
        ],
        [
          'audience',
          'На музыку во дворе собираются соседи',
          'evening',
          'patio:visit_accordion:visit_accordion:25 gate:wave:visit_baker:11',
          'Яна · слушательница',
        ],
        [
          'dusk',
          'Последний вальс играют у фонаря',
          'evening',
          'lookout:lantern:visit_accordion:17 meadow:visit_accordion:visit_accordion:15',
        ],
        [
          'thanks',
          'Музыканта благодарят наутро',
          'morning',
          'porch:visit_baker:visit_accordion:16 mail:paintCard:visit_post:11',
        ],
      ],
    ],
    [
      'playday',
      'Яна · гостья',
      3,
      [
        [
          'paper',
          'Бумагу для корабликов складывают на ступенях',
          'warm',
          'porch:paintCard:mapRead:14 bench:bubbles:wave:11',
        ],
        [
          'race',
          'Два кораблика отпускают у причала',
          'shore',
          'pier:paperBoat:paperBoat:18 dock:look:wave:12',
        ],
        [
          'bubbles',
          'Пузыри ловят на поляне рядом с тропой',
          'warm',
          'south:bubbles:bubbles:22 meadow:wave:visit_photo:10',
        ],
        ['volley', 'На лугу учатся подавать мяч', 'warm', 'wide:play:play:23 south:tea:visit_baker:12'],
        [
          'winter',
          'Летнюю игру вспоминают в снежках',
          'winter',
          'wide:snowToss:snowToss:20 porch:tea:visit_weaver:12',
          'Лев · сосед',
        ],
      ],
    ],
    [
      'shoremap',
      'Лев · краевед',
      2,
      [
        [
          'bottle',
          'Из бутылки достают кусок рисованной карты',
          'shore',
          'dock:bottle:look:12 pier:mapRead:mapRead:16',
        ],
        [
          'compare',
          'Берег с рисунка узнают по мосту',
          'day',
          'rail:mapRead:visit_survey:19 lookout:look:paintCard:12',
        ],
        [
          'search',
          'Знак на карте находят у поворота тропы',
          'amber',
          'bend:mapRead:visit_botany:16 south:dig:look:14',
        ],
        [
          'mark',
          'Найденное место отмечают на общей схеме',
          'day',
          'bench:paintCard:mapRead:18 gate:visit_post:visit_post:11',
        ],
        [
          'retell',
          'О находке рассказывают за чаем',
          'evening',
          'patio:tea:mapRead:16 porch:visit_painter:paintCard:14',
          'Ася · краевед',
        ],
      ],
    ],
    [
      'waylight',
      'Даша · смотрительница тропы',
      5,
      [
        [
          'test',
          'Проверяют, видно ли первый фонарь от калитки',
          'evening',
          'gate:lantern:look:15 lookout:visit_survey:lantern:14',
        ],
        [
          'rack',
          'Полку для запасного фонаря примеряют у двери',
          'day',
          'shed:visit_joiner:visit_joiner:17 porch:lantern:visit_clock:14',
        ],
        [
          'fog',
          'В тумане ищут путь между двумя огнями',
          'veil',
          'bend:lantern:mapRead:17 lookout:lantern:lantern:16',
        ],
        [
          'winter',
          'У дальнего огня метят край заснеженной тропы',
          'winter',
          'meadow:visit_ranger:lantern:17 rail:mapRead:visit_ranger:12',
        ],
        [
          'return',
          'С последним фонарём возвращаются домой',
          'evening',
          'gate:lantern:wave:14 porch:lantern:tea:17',
          'Роман · сосед',
        ],
      ],
    ],
    [
      'neighbours',
      'Ася · соседка',
      0,
      [
        ['welcome', 'Новую соседку встречают у тропы', 'day', 'gate:wave:wave:9 bench:mapRead:look:15'],
        [
          'practice',
          'Соседка пробует зарисовать дом с берега',
          'spring',
          'bench:visit_painter:visit_painter:18 porch:paintCard:wave:12',
        ],
        [
          'table',
          'За столом делятся гостинцами с пасеки',
          'warm',
          'patio:visit_beekeeper:visit_baker:20 porch:tea:visit_potter:15',
          'Кира · соседка',
        ],
        [
          'winter_help',
          'У ворот помогают с рукавицей и письмом',
          'winter',
          'gate:stitch:visit_post:16 mail:visit_weaver:visit_post:12',
        ],
        [
          'farewell',
          'Соседи остаются послушать вечернюю гармонь',
          'evening',
          'patio:visit_accordion:visit_accordion:25 gate:lantern:wave:13',
          'Павел · музыкант',
        ],
      ],
    ],
  ];

  const spine = [
    [775, 998],
    [975, 993],
    [1169, 953],
    [1347, 889],
    [1469, 857],
    [1603, 905],
    [1786, 978],
  ];
  const places = {
    porch: [1424, 826, 4, 38],
    mail: [1431, 846, 4, 37],
    patio: [1453, 874, 4, 45],
    shed: [1493, 845, 4, 47],
    orchard: [1637, 893, 5, 49],
    garden: [1442, 937, 4, 43],
    gate: [1700, 935, 6, 47],
    south: [1420, 977, 4, 49],
    slope: [1308, 927, 3, 48],
    bend: [1344, 876, 3, 43],
    meadow: [1212, 949, 2, 51],
    wide: [1174, 967, 2, 103],
    bench: [1261, 916, 3, 50],
    lookout: [1113, 951, 2, 52],
    rail: [1037, 982, 1, 49],
    west: [964, 1007, 1, 51],
    dockfoot: [741, 991, 0, 46],
    pier: [739, 957, 0, 45],
    dock: [741, 924, 0, 42],
    door: [1417, 804, 4, 40],
    entry: [1840, 1009, 6, 40],
  };
  const palettes = Array.from({ length: 8 }, (_, set) => ({
    umbrella: 'auto',
    winter: { set },
    jacket: { set },
    summer: { set },
    raincoat: { set },
  }));
  function route(beats, lane, label, outfit, speed) {
    let from = lane === 0 ? 'door' : 'entry';
    const start = places[from];
    const points = [{ x: start[0] + (lane === 2 ? 27 : 0), y: start[1] + lane * 8, action: 'walk', wait: 0 }];
    let first = -1;
    for (const encoded of beats.split(' ')) {
      const [site, host, guest, seconds] = encoded.split(':');
      const [x, y, district, gap] = places[site];
      const previous = places[from][2],
        way = Math.sign(district - previous);
      for (let step = previous; step !== district;) {
        step += way;
        const [ix, iy] = spine[step];
        points.push({ x: ix + 6 * lane, y: iy + 12 * lane, action: 'walk', wait: 0 });
      }
      if (first === -1) first = points.length;
      const action =
        lane === 0 ? host : lane === 1 ? guest : ['play', 'snowToss'].includes(guest) ? 'wave' : 'look';
      points.push({
        x: x + lane * gap,
        y: y + (lane === 1 ? -3 : lane === 2 ? 13 : 0),
        action,
        wait: +seconds,
        facing: lane ? -1 : 1,
      });
      from = site;
    }
    let arrival = 0;
    for (let i = 1; i <= first; i++)
      arrival += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y) / speed;
    return { arrival, track: { actor: 'resident', label, outfit, speed, loop: true, points } };
  }

  for (const [i, [theme, visitor, color, chapters]] of lines.entries()) {
    let after;
    for (const [j, [name, title, climate, beats, companion]] of chapters.entries()) {
      const [sample, condition, when] = weather[climate];
      const speed = 39 + ((i * 3 + j) % 13);
      const actors = [
        route(beats, 0, 'Хозяин дома', palettes[5], speed),
        route(beats, 1, visitor, palettes[color], speed),
      ];
      if (companion) actors.push(route(beats, 2, companion, palettes[(color + 3) % 8], speed));
      const cue = Math.max(...actors.map(({ arrival }) => arrival));
      const cast = actors.map(({ arrival, track }) => ({ ...track, delaySec: cue - arrival }));
      const id = `town_${theme}_${name}`;
      Director.register(
        {
          id,
          title,
          sample,
          condition,
          when,
          ...(after ? { after } : {}),
          delay: [12 + i * 2, 35 + i * 3],
          cooldown: [240 + j * 18, 430 + j * 28],
        },
        cast,
      );
      after = id;
    }
  }
})();

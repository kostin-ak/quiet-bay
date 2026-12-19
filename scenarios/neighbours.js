'use strict';
// Each invitation is a two-act outing. The same cast is editable and playable on a single display.
(() => {
  const daylight = (s) => s.night < 0.4,
    warm = (s) => daylight(s) && s.climate > 12 && s.ground < 0.15;
  const winter = (s) => daylight(s) && s.ground > 0.35;
  const night = (s) => s.night > 0.36 && s.date.getHours() >= 16;
  const titles = {
    craft: ['В мастерской', daylight, [4, 13], 1484, 849, 'Светло'],
    coast: ['У причала', (s) => daylight(s) && !s.frozen, [6, 12], 750, 951, 'Открытая вода, светло'],
    picnic: ['Летний луг', warm, [7, 15], 1118, 970, 'Выше +12 °C, без снега'],
    frosty: ['Зимний двор', winter, [1, 12], 1280, 939, 'Днём на снегу'],
    night: ['Вечерние огни', night, [12, 20], 1202, 960, 'После 16 часов в сумерках или темноте'],
    studio: ['Пленэр', daylight, [9, 11], 1292, 908, 'Светло'],
    explore: ['Экспедиция', daylight, [5, 11], 1040, 991, 'Светло'],
    fair: ['Ярмарка', warm, [7, 14], 1396, 972, 'Выше +12 °C, без снега'],
    post: ['Почтовый двор', daylight, [3, 13], 1354, 877, 'Светло'],
    party: ['У друзей', daylight, [8, 14], 1155, 964, 'Светло'],
  };
  const scripts = {
    craft: [
      ['Скамья для музыканта', 'joiner', 'accordion'],
      ['Подставка для телескопа', 'joiner', 'stars'],
      ['Ящик для гербария', 'botany', 'joiner'],
      ['Рама для портрета', 'photo', 'joiner'],
      ['Часы в резном корпусе', 'clock', 'joiner'],
      ['Доска для выпечки', 'joiner', 'baker'],
      ['Новая полка для посуды', 'joiner', 'potter'],
      ['Тележка для глины', 'cycle', 'potter'],
      ['Кружка для мастера', 'potter', 'tea'],
      ['Фартук для пекаря', 'weaver', 'baker'],
    ],
    coast: [
      ['Улов к завтраку', 'fisher', 'baker'],
      ['Рыбацкая байка', 'fisher', 'accordion'],
      ['Памятный снимок улова', 'fisher', 'photo'],
      ['Ремонт настила', 'survey', 'joiner'],
      ['Чашка чая с рыбаком', 'tea', 'fisher'],
      ['Кораблик с письмом', 'post', 'paperBoat'],
      ['Потерянная карта фарватера', 'bottle', 'mapRead'],
      ['Записка в бутылке', 'bottle', 'post'],
      ['Зарисовка рыболова', 'fisher', 'painter'],
      ['Бумажная регата', 'paperBoat', 'look'],
    ],
    picnic: [
      ['Чай с пасечником', 'beekeeper', 'tea'],
      ['Булочка с мёдом', 'baker', 'beekeeper'],
      ['Завтрак после велопрогулки', 'cycle', 'baker'],
      ['Цветы для улья', 'botany', 'beekeeper'],
      ['Пузыри на память', 'bubbles', 'photo'],
      ['Портрет на пикнике', 'baker', 'painter'],
      ['В поисках шмелей', 'look', 'botany'],
      ['Фарфоровый сервиз', 'potter', 'baker'],
      ['Танец на лугу', 'accordion', 'jump'],
      ['Угощение для синиц', 'baker', 'feed'],
    ],
    frosty: [
      ['Снежная разведка', 'ranger', 'mapRead'],
      ['Замеры перед расчисткой', 'ranger', 'shovel'],
      ['Лесничий угощает птиц', 'ranger', 'feed'],
      ['Замёрзшие часы', 'clock', 'tea'],
      ['Следы под сугробом', 'shovel', 'look'],
      ['Шарф для лесничего', 'weaver', 'ranger'],
      ['Варежки для снежной битвы', 'stitch', 'snowToss'],
      ['Горячий чай после снежков', 'snowToss', 'tea'],
      ['Зимняя открытка', 'ranger', 'paintCard'],
      ['Дорожка к кормушке', 'shovel', 'feed'],
    ],
    night: [
      ['Карта созвездий', 'mapRead', 'stars'],
      ['Снимок млечного пути', 'stars', 'photo'],
      ['Огни в объективе', 'sparkler', 'photo'],
      ['Ночное письмо', 'lantern', 'post'],
      ['Мелодия под звёздами', 'stars', 'accordion'],
      ['Сверить часы по звёздам', 'clock', 'stars'],
      ['Свет для художника', 'lantern', 'painter'],
      ['Полуночное чаепитие', 'stars', 'tea'],
      ['Последний аккорд', 'accordion', 'sparkler'],
      ['Фонари за перевалом', 'look', 'lantern'],
    ],
    studio: [
      ['Цветок крупным планом', 'botany', 'photo'],
      ['Этюд с букетом', 'botany', 'painter'],
      ['Портрет гончара', 'potter', 'painter'],
      ['Открытка с автографом', 'paintCard', 'post'],
      ['Снимок на обложку', 'accordion', 'photo'],
      ['Узор для шарфа', 'painter', 'weaver'],
      ['Первые уроки акварели', 'painter', 'paintCard'],
      ['Фотографии для альбома', 'photo', 'paintCard'],
      ['Краски по памяти', 'look', 'painter'],
      ['Вышитый пейзаж', 'paintCard', 'stitch'],
    ],
    explore: [
      ['Карта высот', 'survey', 'mapRead'],
      ['Старинный межевой знак', 'mapRead', 'dig'],
      ['Разметка тропы', 'survey', 'dig'],
      ['Наблюдение за птицами', 'whistle', 'look'],
      ['Привал геодезиста', 'survey', 'tea'],
      ['Полевой дневник', 'survey', 'paintCard'],
      ['Растения вдоль тропы', 'mapRead', 'botany'],
      ['На велосипедах к перевалу', 'mapRead', 'cycle'],
      ['Где поставить вышку', 'look', 'survey'],
      ['Полевая фотосъёмка', 'survey', 'photo'],
    ],
    fair: [
      ['Печенье для гармониста', 'baker', 'accordion'],
      ['Музыка и пузыри', 'accordion', 'bubbles'],
      ['Подарок пасечнику', 'beekeeper', 'potter'],
      ['Роспись кувшина', 'painter', 'potter'],
      ['Весёлый велопробег', 'cycle', 'wave'],
      ['Шарф за горшочек мёда', 'weaver', 'beekeeper'],
      ['Гонка на время', 'clock', 'cycle'],
      ['Показ новых шарфов', 'weaver', 'photo'],
      ['Праздничная выпечка', 'baker', 'sparkler'],
      ['Забавный портрет', 'photo', 'bubbles'],
    ],
    post: [
      ['Письмо с маршрутом', 'post', 'mapRead'],
      ['Посылка с шарфом', 'post', 'weaver'],
      ['Почтовый велосипед', 'post', 'cycle'],
      ['Почтальон на обеде', 'post', 'baker'],
      ['Фотография в конверте', 'photo', 'post'],
      ['Приглашение на концерт', 'post', 'accordion'],
      ['Срочное отправление', 'clock', 'post'],
      ['Чертёж в конверте', 'post', 'joiner'],
      ['Семена издалека', 'post', 'botany'],
      ['Благодарность мастеру', 'potter', 'post'],
    ],
    party: [
      ['Чай и старые песни', 'tea', 'accordion'],
      ['Дуэт со свистом', 'whistle', 'accordion'],
      ['Снимок перед отъездом', 'photo', 'wave'],
      ['Медовый натюрморт', 'beekeeper', 'painter'],
      ['Портрет часовщика', 'clock', 'photo'],
      ['Вязание за чаем', 'weaver', 'tea'],
      ['Кружка с рисунком', 'potter', 'paintCard'],
      ['Сюрприз в конверте', 'post', 'sparkler'],
      ['Семейные часы', 'post', 'clock'],
      ['Встреча после похода', 'mapRead', 'tea'],
    ],
  };
  const action = (k) => (Object.hasOwn(Visitors.actions, 'visit_' + k) ? 'visit_' + k : k);
  window.Invitations = {};
  for (const [theme, episodes] of Object.entries(scripts)) {
    const [group, test, sample, x, y, condition] = titles[theme];
    for (const [i, [title, first, second]] of episodes.entries()) {
      const id = 'neighbour_' + theme + '_' + first + '_' + second;
      function track(guest) {
        const pier = theme === 'coast',
          gap = pier ? 38 : 50;
        const start = guest
          ? [
              [1918, 1011],
              [1630, 987],
            ]
          : [
              [1417, 804],
              [1383, 845],
            ];
        const via = pier
          ? [
              [1220, 947],
              [975, 1006],
              [780, 999],
            ]
          : x < 1250
            ? [[1300, 955]]
            : [];
        const points = [
          ...start,
          ...via,
          [x + (guest ? gap : 0), y - (guest ? 3 : 0), 'wave', 1.6],
          [x + (guest ? gap : 0), y, action(first), first === 'paperBoat' ? 11 : 8],
          [x + (guest ? (second === 'snowToss' ? 172 : gap) : 0), y, action(second), 10],
          [x + (guest ? gap : 0), y, 'wave', 1.7],
        ];
        return {
          actor: 'resident',
          label: guest ? 'Сосед' : 'Хозяин',
          speed: guest ? 76 : 59,
          loop: true,
          points: points.map(([x, y, action = 'walk', wait = 0]) => ({
            x,
            y,
            action,
            wait,
            facing: action === 'paperBoat' ? -1 : guest ? -1 : 1,
          })),
        };
      }
      const cast = [track(false), track(true)];
      const arrival = cast.map((a) =>
        a.points
          .slice(1, -3)
          .reduce((sum, p, j) => sum + Math.hypot(p.x - a.points[j].x, p.y - a.points[j].y) / a.speed, 0),
      );
      cast.forEach((a, j) => (a.delaySec = Math.max(...arrival) - arrival[j]));
      const def = {
        id,
        title,
        theme: group,
        when: (s) => test(s) && s.wind < 9 && ['clear', 'clouds'].includes(s.kind),
        sample,
        condition: condition + ', ясно или облачно, ветер слабее 9 м/с.',
        delay: [35 + i * 3, 245],
        cooldown: [500, 1200],
      };
      Invitations[id] = def;
      Director.register(def, cast);
    }
  }
})();

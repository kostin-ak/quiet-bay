'use strict';

Trips.series('nature_lake', 'Летние выезды на озеро', 'summer', 'pier', [
  ['Первый всплеск у дальних свай', 'look', 'visit_fisher', 'look', 'visit_fisher', 'paintCard'],
  ['Кораблик показывает течение', 'paperBoat', 'visit_survey', 'mapRead', 'paperBoat', 'mapRead'],
  ['Письмо в бутылке у причала', 'look', 'bottle', 'visit_post', 'visit_post', 'paintCard'],
  ['Полуденный блик на воде', 'paintCard', 'visit_painter', 'visit_photo', 'visit_painter', 'paintCard'],
  ['Чай после утренней рыбалки', 'mapRead', 'visit_fisher', 'visit_fisher', 'tea', 'visit_post'],
  ['Как качаются отражения свай', 'visit_photo', 'look', 'visit_painter', 'visit_photo', 'paintCard'],
  ['Отметка на мокрой доске', 'mapRead', 'visit_survey', 'look', 'visit_survey', 'visit_post'],
  ['Пузыри над тихой водой', 'look', 'tea', 'bubbles', 'bubbles', 'paintCard'],
  ['Место для удочки по ветру', 'mapRead', 'paperBoat', 'visit_fisher', 'visit_survey', 'mapRead'],
  ['Открытка с островком камыша', 'paintCard', 'visit_botany', 'look', 'visit_painter', 'visit_post'],
]);

Trips.series('nature_thaw', 'Весеннее пробуждение берега', 'spring', 'shore', [
  ['Первая проталина у камней', 'look', 'visit_survey', 'visit_botany', 'visit_botany', 'paintCard'],
  ['Ручеёк прорезал песчаный валик', 'mapRead', 'dig', 'visit_survey', 'paperBoat', 'mapRead'],
  ['Вода добралась до старой метки', 'visit_post', 'visit_survey', 'look', 'visit_survey', 'visit_post'],
  ['Первые птицы у талой воды', 'look', 'visit_photo', 'whistle', 'look', 'paintCard'],
  ['Чаша для талой воды', 'visit_potter', 'visit_survey', 'visit_potter', 'look', 'visit_post'],
  ['Песок сохнет на солнце', 'paintCard', 'look', 'visit_photo', 'visit_painter', 'paintCard'],
  ['Кораблик выходит из лужи', 'paperBoat', 'dig', 'paperBoat', 'look', 'paintCard'],
  ['Бутылка после половодья', 'mapRead', 'look', 'bottle', 'visit_post', 'visit_post'],
  ['Веточка с набухшими почками', 'visit_botany', 'look', 'sniff', 'visit_botany', 'paintCard'],
  ['Кочки на весеннем переходе', 'jump', 'mapRead', 'visit_survey', 'jump', 'mapRead'],
]);

Trips.series('nature_tracks', 'Зимние тропы и следы', 'winter', 'woods', [
  ['Заячья петля вокруг ели', 'mapRead', 'look', 'visit_ranger', 'visit_survey', 'paintCard'],
  ['Новый след поверх старого', 'visit_photo', 'visit_ranger', 'look', 'visit_photo', 'visit_post'],
  ['Пустое дупло над отпечатками', 'look', 'mapRead', 'whistle', 'look', 'paintCard'],
  ['Варежка на острой ветке', 'stitch', 'look', 'stitch', 'visit_weaver', 'stitch'],
  ['Короткая тропа через наст', 'mapRead', 'visit_ranger', 'jump', 'visit_survey', 'mapRead'],
  ['Высота снега под двумя елями', 'visit_ranger', 'mapRead', 'shovel', 'visit_ranger', 'visit_post'],
  ['Глухой перестук за сугробом', 'look', 'whistle', 'look', 'tea', 'paintCard'],
  ['Край следа под тонкой коркой', 'visit_photo', 'shovel', 'visit_ranger', 'look', 'visit_post'],
  ['Закрытый снегом указатель', 'mapRead', 'shovel', 'visit_survey', 'mapRead', 'visit_post'],
  ['Шарф для обратной тропы', 'visit_weaver', 'tea', 'visit_ranger', 'visit_weaver', 'mapRead'],
]);

Trips.series('nature_garden', 'Наблюдения в саду', 'day', 'garden', [
  ['На какой грядке раньше тень', 'mapRead', 'visit_botany', 'visit_survey', 'look', 'paintCard'],
  [
    'Пчёлы облюбовали поздние цветы',
    'look',
    'visit_beekeeper',
    'visit_botany',
    'visit_beekeeper',
    'visit_post',
  ],
  ['Цветение для садового альбома', 'paintCard', 'visit_botany', 'visit_photo', 'visit_painter', 'paintCard'],
  ['Скамейка у душистых трав', 'sniff', 'visit_joiner', 'visit_botany', 'tea', 'visit_post'],
  ['Узор листа для глиняной чаши', 'visit_potter', 'visit_botany', 'paintCard', 'visit_potter', 'paintCard'],
  ['Птичьи гости у грядок', 'feed', 'look', 'whistle', 'feed', 'paintCard'],
  ['Семена из помеченной борозды', 'mapRead', 'dig', 'visit_botany', 'mapRead', 'visit_post'],
  ['Хлеб и мёд из соседнего сада', 'visit_baker', 'visit_beekeeper', 'sniff', 'tea', 'visit_post'],
  ['Доска для названий растений', 'paintCard', 'visit_joiner', 'visit_botany', 'visit_joiner', 'paintCard'],
  ['Зарисовка одного подсолнуха', 'look', 'visit_painter', 'visit_botany', 'visit_photo', 'paintCard'],
]);

Trips.series('nature_meadow', 'Луговой полевой дневник', 'clear', 'meadow', [
  ['Поиск невысоких колокольчиков', 'mapRead', 'visit_botany', 'look', 'visit_botany', 'paintCard'],
  ['Роса на одном листе', 'look', 'visit_photo', 'visit_botany', 'visit_photo', 'paintCard'],
  ['Шмель на краю цветочной полосы', 'visit_botany', 'visit_beekeeper', 'look', 'visit_photo', 'paintCard'],
  [
    'Съёмка россыпи одуванчиков',
    'visit_photo',
    'visit_botany',
    'visit_painter',
    'visit_painter',
    'paintCard',
  ],
  ['Обход высокой травы по кромке', 'mapRead', 'visit_survey', 'look', 'mapRead', 'visit_post'],
  ['Линия пузырей над травой', 'bubbles', 'look', 'bubbles', 'visit_photo', 'paintCard'],
  ['Глиняная кружка на привале', 'visit_potter', 'visit_baker', 'look', 'tea', 'visit_post'],
  ['От лугового края до валуна', 'visit_cycle', 'mapRead', 'visit_survey', 'visit_cycle', 'mapRead'],
  ['Пустой участок в цветочном ковре', 'look', 'dig', 'visit_botany', 'visit_survey', 'mapRead'],
  ['Птичьи голоса после полудня', 'whistle', 'look', 'visit_photo', 'feed', 'visit_post'],
]);

Trips.series('nature_fog', 'Маршрут в тумане', 'fog', 'shore', [
  ['Видна только ближняя свая', 'mapRead', 'lantern', 'look', 'visit_survey', 'mapRead'],
  ['Бледный силуэт мыса', 'look', 'visit_painter', 'visit_survey', 'paintCard', 'paintCard'],
  ['Знакомый камень исчез в тумане', 'mapRead', 'look', 'lantern', 'mapRead', 'visit_post'],
  ['Туман над бумажным корабликом', 'paperBoat', 'look', 'visit_photo', 'paperBoat', 'paintCard'],
  ['Дорога по мокрой песчаной кромке', 'visit_cycle', 'visit_survey', 'mapRead', 'look', 'mapRead'],
  ['Голос за белой полосой', 'whistle', 'look', 'lantern', 'whistle', 'visit_post'],
  ['Фонарь для возвращения с мыса', 'lantern', 'mapRead', 'visit_photo', 'lantern', 'tea'],
  ['Отпечатки на влажном песке', 'visit_photo', 'look', 'visit_survey', 'look', 'paintCard'],
  ['Чай в ожидании просвета', 'look', 'tea', 'mapRead', 'tea', 'visit_post'],
  ['Тихая вода без горизонта', 'paintCard', 'visit_fisher', 'look', 'visit_painter', 'paintCard'],
]);

Trips.series('nature_rain', 'Выезды под дождём', 'rain', 'porch', [
  ['Маршрут после сильного ливня', 'look', 'mapRead', 'visit_survey', 'mapRead', 'visit_post'],
  ['Капли с края навеса', 'visit_photo', 'visit_painter', 'look', 'visit_photo', 'paintCard'],
  ['Сухая карта под крышей', 'mapRead', 'visit_baker', 'visit_post', 'mapRead', 'tea'],
  ['Дождевая вода в глиняной чаше', 'visit_potter', 'look', 'visit_potter', 'visit_survey', 'paintCard'],
  ['Записка о размытой тропинке', 'visit_post', 'mapRead', 'visit_survey', 'visit_post', 'mapRead'],
  ['Шарф намок после короткого обхода', 'visit_weaver', 'tea', 'stitch', 'visit_weaver', 'stitch'],
  ['Сушим удочку до просвета', 'visit_fisher', 'look', 'visit_joiner', 'tea', 'visit_post'],
  ['Осмотр велосипедного колеса в укрытии', 'mapRead', 'visit_cycle', 'visit_survey', 'visit_cycle', 'tea'],
  ['Блики в лужах под крыльцом', 'paintCard', 'visit_photo', 'look', 'visit_painter', 'paintCard'],
  ['Отметка времени между двумя ливнями', 'visit_clock', 'look', 'mapRead', 'visit_clock', 'visit_post'],
]);

Trips.series('nature_evening', 'Вечерние наблюдения с холма', 'evening', 'hill', [
  ['Первый просвет для телескопа', 'mapRead', 'visit_stars', 'look', 'visit_stars', 'paintCard'],
  ['Силуэт ели на вечернем небе', 'look', 'visit_painter', 'visit_photo', 'visit_painter', 'paintCard'],
  ['Время появления первой звезды', 'visit_clock', 'visit_stars', 'visit_clock', 'look', 'visit_post'],
  ['Привал перед спуском в сумерках', 'mapRead', 'visit_baker', 'lantern', 'tea', 'mapRead'],
  ['Тень от верхнего камня', 'look', 'visit_survey', 'paintCard', 'visit_photo', 'paintCard'],
  ['Выбор стороны для лунного кадра', 'visit_photo', 'visit_stars', 'mapRead', 'visit_photo', 'paintCard'],
  ['Письмо с рисунком созвездия', 'paintCard', 'visit_stars', 'visit_post', 'paintCard', 'visit_post'],
  ['Дорожка огней видна с подъёма', 'lantern', 'look', 'visit_survey', 'mapRead', 'paintCard'],
  ['Эхо с противоположного склона', 'whistle', 'look', 'whistle', 'tea', 'visit_post'],
  ['Два сверенных направления домой', 'mapRead', 'visit_survey', 'visit_stars', 'lantern', 'mapRead'],
]);

Trips.series('nature_snowfield', 'Снежные наблюдения у дома', 'snow', 'yard', [
  ['Метка свежего снега во дворе', 'look', 'visit_ranger', 'mapRead', 'visit_ranger', 'visit_post'],
  ['Куда метёт от калитки', 'mapRead', 'shovel', 'visit_survey', 'visit_ranger', 'paintCard'],
  ['Две глубины у крыльца и у забора', 'visit_ranger', 'visit_survey', 'shovel', 'visit_ranger', 'mapRead'],
  ['Отпечаток варежки на новом снегу', 'stitch', 'visit_photo', 'look', 'snowToss', 'paintCard'],
  ['Кормушка скрылась под шапкой снега', 'feed', 'shovel', 'look', 'feed', 'visit_post'],
  ['Расчищаем вид на низкую ветку', 'shovel', 'visit_painter', 'visit_botany', 'look', 'paintCard'],
  ['Кружка горячего чая после замера', 'visit_ranger', 'tea', 'visit_potter', 'tea', 'visit_post'],
  ['На свету видно свежую позёмку', 'lantern', 'look', 'visit_photo', 'visit_painter', 'paintCard'],
  ['Снег на колесе садовой дорожки', 'visit_cycle', 'visit_ranger', 'shovel', 'visit_cycle', 'stitch'],
  [
    'Помечаем место для завтрашнего замера',
    'mapRead',
    'visit_joiner',
    'visit_ranger',
    'visit_survey',
    'visit_post',
  ],
]);

Trips.series('nature_autumn', 'Осенние походы за наблюдениями', 'autumn', 'woods', [
  ['Два оттенка на одной ветке', 'look', 'visit_botany', 'visit_painter', 'paintCard', 'visit_post'],
  ['Последние ягоды у нижней тропы', 'mapRead', 'visit_botany', 'look', 'sniff', 'paintCard'],
  ['Сухие листья под первым инеем', 'visit_photo', 'visit_ranger', 'look', 'visit_painter', 'paintCard'],
  ['Дупло, куда возвращается белка', 'look', 'visit_photo', 'whistle', 'look', 'visit_post'],
  ['Метка за поваленным стволом', 'mapRead', 'visit_survey', 'jump', 'mapRead', 'visit_post'],
  ['Тропа к месту позднего цветения', 'visit_botany', 'mapRead', 'visit_photo', 'visit_botany', 'paintCard'],
  [
    'Старый деревянный знак на развилке',
    'visit_joiner',
    'visit_survey',
    'mapRead',
    'visit_joiner',
    'paintCard',
  ],
  ['Случайная находка в рыхлой листве', 'look', 'dig', 'visit_potter', 'visit_photo', 'visit_post'],
  ['Хлеб на привале у рыжей сосны', 'visit_baker', 'visit_painter', 'look', 'tea', 'paintCard'],
  ['Последний обход перед снегом', 'visit_ranger', 'mapRead', 'visit_botany', 'visit_survey', 'visit_post'],
]);

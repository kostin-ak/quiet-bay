'use strict';
// Shared by Wallpaper Engine's project generator and the in-wallpaper editor.
const Layout = {
  time: ['Часы', true, 50, 25, 100],
  date: ['Дата', true, 50, 35, 100],
  weather: ['Погода', true, 50, 39, 100],
  spectrum: ['Аудиоспектр', true, 50, 89, 100],
  track: ['Музыка', false, 50, 94, 100],
  sun: ['Восход и закат', false, 81, 16, 100],
  moon: ['Луна', false, 81, 23, 100],
  wind: ['Ветер и облачность', false, 81, 30, 100],
  year: ['Ход года', false, 21, 17, 100],
  note: ['Своя надпись', false, 50, 12, 100],
  worldclock: ['Вторые часы', false, 20, 25, 100],
  countdown: ['Дни до события', false, 20, 33, 100],
  quotes: ['Курсы BTC и ETH', false, 20, 41, 100],
};
const WidgetZones = [
  ['Europe/Moscow', 'Москва'],
  ['Europe/Kaliningrad', 'Калининград'],
  ['Europe/Samara', 'Самара'],
  ['Asia/Yekaterinburg', 'Екатеринбург'],
  ['Asia/Omsk', 'Омск'],
  ['Asia/Novosibirsk', 'Новосибирск'],
  ['Asia/Irkutsk', 'Иркутск'],
  ['Asia/Yakutsk', 'Якутск'],
  ['Asia/Vladivostok', 'Владивосток'],
  ['Asia/Magadan', 'Магадан'],
  ['Asia/Kamchatka', 'Петропавловск-Камчатский'],
  ['UTC', 'UTC'],
  ['Europe/London', 'Лондон'],
  ['Europe/Paris', 'Париж'],
  ['Europe/Istanbul', 'Стамбул'],
  ['Asia/Dubai', 'Дубай'],
  ['Asia/Kolkata', 'Дели'],
  ['Asia/Shanghai', 'Шанхай'],
  ['Asia/Tokyo', 'Токио'],
  ['Australia/Sydney', 'Сидней'],
  ['America/New_York', 'Нью-Йорк'],
  ['America/Chicago', 'Чикаго'],
  ['America/Los_Angeles', 'Лос-Анджелес'],
  ['America/Sao_Paulo', 'Сан-Паулу'],
];
const WidgetDefaults = {
  edit: false,
  seconds: true,
  gain: 100,
  caption: 'Моя заметка',
  opacity: 100,
  layoutprofile: 'auto',
  worldzone: WidgetZones[0][0],
  eventdate: '',
  eventtitle: 'Событие',
};
for (const [id, [, on, x, y, size]] of Object.entries(Layout)) {
  Object.assign(WidgetDefaults, { [id]: on, [id + 'x']: x, [id + 'y']: y, [id + 'size']: size });
}
if (typeof module !== 'undefined') module.exports = { Layout, WidgetDefaults, WidgetZones };

const holidays = Object.entries({
  none: 'Без праздника',
  winter: 'Зимние украшения',
  newyear: 'Новый год',
  christmas: 'Рождество',
  flowers: '8 марта',
  space: 'День космонавтики',
  labour: 'Первомай',
  knowledge: 'День знаний',
  music: 'День музыки',
  family: 'День семьи',
  easter: 'Пасха',
  hearts: '14 февраля',
  pumpkins: 'Хэллоуин',
  kites: 'День детей',
  fireworks: 'Салют',
});

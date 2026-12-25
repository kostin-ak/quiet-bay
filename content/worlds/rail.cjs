'use strict';

const {
  path, rect, ellipse, circle, line, group, repeat, label, trace, linear, vertical, radial, glow, transform,
  color, slider, toggle, atNight, atTwilight, variant, inWeather, inSeason, maker, random, layer, action, event,
} = require('./drawing.cjs');

const block = maker('rail');

const sky = block('sky', 'Морское небо', 'Свет над открытой водой. Три основных тона, цвет и сила закатного ореола настраиваются отдельно.', [0, 0, 1920, 1080], [
  rect(0, 0, 1920, 1080, vertical(0, 780, '$top', '$middle', '$horizon')),
  rect(0, 0, 1920, 850, radial(1310, 465, 1310, 465, 1050, [[0, '$light'], [0.79, '#f4cba600'], [1, '#f4cba600']])),
  rect(0, 0, 1920, 730, radial(61, 32, 61, 32, 1070, [[0, '#253d8345'], [1, '#253d8300']])),
], {
  defaults: { top: '#355876', middle: '#75a9b5', horizon: '#f5bc95', light: '#ffd3a795' },
  controls: [color('top', 'Зенит'), color('middle', 'Средняя зона'), color('horizon', 'Горизонт'), color('light', 'Рассеянный свет')],
  variants: [inSeason({ middle: '#85acb9', horizon: '#ebc2b9' }, 'winter'), atTwilight({ top: '#3e4d76', middle: '#8b94ae', horizon: '#ef9d88', light: '#ffc6a49c' }),
    atNight({ top: '#142139', middle: '#3b5f7c', horizon: '#9e8498', light: '#b7c8e66e' }),
    inWeather({ top: '#455670', middle: '#8f9ba9', horizon: '#b5a1a1', light: '#e5c6b36a' }, 'storm', 'rain', 'snow'),
    inWeather({ middle: '#8c9fae', horizon: '#cec0b5', light: '#f4d0b894' }, 'fog', 'clouds')],
});

const weatherSky = block('weather-sky', 'Светило и перистые облака', 'Низкое солнце, ночная луна и ленты облаков, ловящие окраску горизонта.', [0, 42, 1920, 519], [
  group([
    glow(0, 0, 174, '$halo'), glow(0, 0, 104, '$edge'),
    circle(0, 0, 56, radial(-16, -24, 6, 9, 68, [[0, '$disk'], [0.64, '$disk'], [1, '$edge']])),
    group([
      ellipse(14, -9, 26, 13, '#696b946c', { transform: { rotation: -22, originX: 14, originY: -9 } }),
      ellipse(-18, 5, 15, 9, '#7a7296a4'), ellipse(0, 21, 21, 9, '#8a7b9683'),
      trace('M-25 -22 Q-12 -37 8 -31 M-33 10 Q-22 20 -3 21 M10 10 Q26 9 36 -1', '#fff1ddb1', 1.65),
      path('M17 -62 C-7 -26 -8 19 41 61 L62 64 L68 -62 Z', linear(-15, -16, 50, 23, [[0, '#5d638700'], [0.49, '#304361b3'], [1, '#263953e8']])),
    ], { visible: '$moon', clip: circle(0, 0, 56, null) }),
  ], { transform: { x: '$lightX', y: '$lightY', scaleX: '$size', scaleY: '$size' }, opacity: '$strength' }),
  path('M0 204 C199 183 215 225 399 197 C614 162 784 184 955 156 C836 201 607 187 441 219 C314 244 140 217 0 232 Z',
    linear(0, 204, 955, 156, [[0, '#efd6bf11'], [0.37, '$cloud'], [0.59, '$cloud'], [1, '#efd6bf00']])),
  path('M472 274 C585 241 656 259 727 237 C838 210 916 228 1048 208 C988 238 852 232 751 260 C665 282 555 262 472 274 Z',
    linear(471, 274, 1048, 205, [[0, '#efd6bf00'], [0.39, '$cloud'], [0.67, '$cloud'], [1, '#efd6bf00']])),
  path('M1135 202 C1186 185 1289 212 1386 197 C1539 174 1671 193 1819 156 C1718 205 1514 202 1384 219 C1273 233 1171 209 1135 202 Z',
    linear(1134, 201, 1820, 154, [[0, '#efd6bf00'], [0.39, '$cloud'], [0.61, '$cloud'], [1, '#efd6bf00']])),
  path('M978 348 C1182 321 1292 345 1430 319 C1511 303 1665 327 1812 301 C1727 337 1588 332 1468 342 C1341 356 1200 348 978 366 Z',
    linear(978, 347, 1820, 302, [[0, '#efd6bf00'], [0.28, '$cloud'], [0.62, '$cloud'], [1, '#efd6bf00']])),
  trace('M13 227 C184 210 304 235 436 212 M591 255 Q755 249 870 230 M1187 217 C1312 240 1468 201 1620 202 M1177 354 C1236 349 1320 347 1454 333', '$cloud', 1.2, { opacity: 0.62 }),
], {
  defaults: { halo: '#ffcb949c', edge: '#ffdfb6b8', disk: '#fff2ca', cloud: '#f7d8caa5', moon: false, size: 1.12, strength: 1, lightX: 1334, lightY: 292 },
  controls: [color('halo', 'Ореол'), color('disk', 'Диск'), color('cloud', 'Облака'), toggle('moon', 'Лунный рельеф'), slider('size', 'Размер светила', .3, 2, .05), slider('strength', 'Видимость'), slider('lightX', 'По горизонтали', 0, 1920, 1), slider('lightY', 'По вертикали', 0, 540, 1)],
  variants: [inSeason({ disk: '#f4e3d3' }, 'winter'), atTwilight({ lightY: 375, halo: '#ffb2a1ab', edge: '#ffc9a9d6', disk: '#ffe9b9', cloud: '#ffcab8a1' }),
    atNight({ moon: true, lightX: 1251, lightY: 179, size: 0.85, halo: '#d3e2f38d', edge: '#cfdbf399', disk: '#f0e2d9', cloud: '#9ba6c588' }),
    inWeather({ strength: .42, cloud: '#d5c9d0ad' }, 'storm', 'rain', 'fog', 'snow')],
});

const starsRng = random(81023);
const stars = block('stars', 'Звёзды над мысом', 'Редкие крупные звёзды и мелкая россыпь, появляющаяся после заката.', [0, 0, 1920, 430], [
  ...Array.from({ length: 86 }, (_, i) => circle(Math.round(starsRng() * 1918), Math.round(starsRng() ** 1.6 * 430), 0.57 + (i % 5) * 0.22, '$light', { opacity: .21 + (i % 7) * .092 })),
  ...[[145, 110], [394, 170], [805, 67], [1519, 91], [1777, 170]].map(([x, y]) => group([
    glow(0, 0, 16, '#beebf982'), path('M-5 0 Q0 -0.5 0 -7 Q0.5 0 5 0 Q0.5 0 0 7 Q0 0.5 -5 0 Z', '$light'),
  ], { transform: transform(x, y) })),
], {
  defaults: { light: '#e4effa', visible: false }, controls: [color('light', 'Цвет звёзд')],
  variants: [inSeason({ light: '#cee9f8' }, 'winter'), atTwilight({ visible: true, opacity: .19 }),
    atNight({ visible: true }), inWeather({ opacity: .26 }, 'clouds', 'fog', 'rain', 'storm', 'snow')],
});

const fjord = block('fjord', 'Залив и острова', 'Свободный горизонт между скальными берегами, с мягким градиентом воды и световой дорожкой.', [0, 446, 1920, 354], [
  path('M0 40 C254 58 509 49 747 16 C891 -4 1055 66 1252 43 C1424 25 1658 23 1920 36 L1920 188 H0 Z', vertical(16, 188, '$distant', '#617b99')),
  path('M54 66 L127 48 L247 54 L315 77 L383 76 L403 83 H50 Z M590 76 L673 55 L712 50 L782 72 L826 72 L842 85 L582 85 Z M1449 83 L1509 68 L1543 71 L1583 73 L1610 80 L1713 58 L1771 65 L1800 57 L1859 65 L1920 49 V97 Z', '$islands'),
  path('M0 74 C191 83 389 91 568 84 C782 74 939 89 1174 82 C1374 77 1658 62 1920 89 V354 H0 Z', vertical(74, 354, '$surface', '$water', '$depth')),
  path('M889 91 Q1121 98 1314 78 Q1473 80 1656 80 L1738 91 Q1543 103 1468 118 Q1372 128 1496 146 L1649 166 Q1459 180 1313 172 Q1123 162 1000 172 L929 145 Q1139 147 1236 129 Q1314 113 1130 120 Z',
    linear(890, 112, 1738, 117, [[0, '#ffe2b300'], [.34, '$glint'], [.62, '$glint'], [1, '#ffe2b300']]), { opacity: .65 }),
  repeat(41, [trace('M0 0 h1', '$glint', 1.35, { transform: { x: '=641+mod(index*59,1028)', y: '=91+mod(index*31,123)', scaleX: '=15+mod(index*11,94)', scaleY: '=0.65+ratio*0.42' }, opacity: '=.16+mod(index,4)*.11' })]),
  trace('M0 169 Q265 108 480 126 T919 120 M1236 176 Q1560 135 1911 142 M481 218 Q796 167 1058 193 M1105 209 Q1395 190 1908 218', '$surface', 3.2, { opacity: .5 }),
], {
  defaults: { distant: '#b6b4c3', islands: '#8c9bb1', surface: '#acc8ca', water: '#6f9cae', depth: '#547493', glint: '#f5d2b4' },
  controls: [color('distant', 'Дальний берег'), color('islands', 'Острова'), color('surface', 'Горизонт воды'), color('water', 'Вода'), color('depth', 'Глубина'), color('glint', 'Световая дорожка')],
  variants: [inSeason({ surface: '#b0c9d4', glint: '#e5dbe0' }, 'winter'), atTwilight({ distant: '#bca8ba', surface: '#bbacbc', water: '#7d91ab', glint: '#f2bfac' }),
    atNight({ distant: '#657a98', islands: '#4b6486', surface: '#7c93ad', water: '#456989', depth: '#344e73', glint: '#a3c4d5' }),
    inWeather({ surface: '#a6b0bd', glint: '#c4c6cf', water: '#71879e' }, 'fog', 'storm', 'rain', 'snow')],
});

const mountains = block('mountains', 'Утёсы Северного мыса', 'Два сланцевых массива с прорисованными гранями и полосами сезонного снега.', [0, 245, 1920, 465], [
  path('M0 150 L70 113 L156 140 L248 89 L316 106 L371 65 L421 48 L464 63 L512 77 L590 127 L659 153 L708 203 L752 249 L688 276 L509 321 L307 334 L0 352 Z M1187 289 L1263 229 L1336 203 L1373 160 L1424 131 L1488 80 L1555 99 L1635 57 L1705 43 L1791 61 L1855 95 L1920 82 L1920 414 L1518 349 L1342 332 Z', vertical(43, 396, '$far', '$middle', '$dark')),
  path('M285 119 L371 65 L421 48 L464 63 L512 77 L590 127 L563 127 L518 116 L481 106 L450 87 L419 77 L379 99 L352 96 L326 116 Z M1355 190 L1373 160 L1424 131 L1488 80 L1555 99 L1635 57 L1705 43 L1791 61 L1855 95 L1839 116 L1802 91 L1780 90 L1747 69 L1709 72 L1667 84 L1633 81 L1570 126 L1513 108 L1481 104 L1441 132 L1430 153 L1398 169 Z', '$light'),
  path('M375 99 L421 56 L425 78 L398 127 L406 149 L366 180 L315 191 L352 149 Z M442 76 L480 89 L530 132 L561 159 L555 183 L517 151 L457 133 L418 148 Z M1490 99 L1535 110 L1580 134 L1563 167 L1522 181 L1560 201 L1478 210 L1445 165 L1461 146 Z M1636 78 L1675 73 L1709 52 L1748 74 L1704 105 L1687 137 L1629 148 L1588 175 L1586 149 Z M1766 82 L1788 68 L1844 104 L1835 134 L1893 107 L1920 100 L1920 153 L1859 168 L1831 189 L1798 140 L1754 131 Z', '$facet', { opacity: .74 }),
  path('M0 235 L75 191 L135 169 L179 182 L224 173 L268 209 L322 213 L368 181 L431 160 L491 181 L555 200 L609 224 L625 265 L582 280 L529 311 L445 344 L351 361 L219 405 L0 430 Z M1229 308 C1298 272 1370 252 1435 234 L1515 197 L1563 218 L1609 198 L1700 182 L1773 176 L1839 146 L1920 163 V453 L1617 435 L1402 372 Z', vertical(165, 465, '$middle', '$dark', '#233d57')),
  path('M0 291 L141 242 L209 253 L265 237 L310 250 L361 222 L417 194 L464 208 L517 210 L501 230 L465 231 L438 266 L376 292 L342 343 L308 353 L241 375 L162 395 L0 423 Z M1456 249 L1514 213 L1559 227 L1612 207 L1657 196 L1727 191 L1768 205 L1831 161 L1920 172 V258 L1827 255 L1744 291 L1702 308 L1657 320 L1588 311 L1518 325 L1459 312 L1364 338 L1300 326 Z', '$facet', { opacity: .63 }),
  trace('M94 214 L148 190 L184 194 L232 186 M250 230 L309 239 L381 208 L438 183 L492 198 M258 266 L323 268 L375 243 L429 221 L464 235 M347 297 L395 274 L436 259 L493 243 M1424 284 L1519 239 L1570 251 L1649 222 L1712 218 L1760 235 L1850 188 L1918 202 M1527 320 L1639 280 L1700 280 L1851 216 L1920 230', '$light', 1.6, { opacity: .62 }),
  path('M360 83 L421 48 L464 63 L512 77 L553 103 L524 101 L493 84 L475 81 L447 76 L432 86 L407 71 L398 84 L381 86 Z M1580 81 L1635 57 L1705 43 L1791 61 L1818 75 L1777 73 L1756 72 L1725 61 L1702 66 L1679 61 L1652 72 L1623 74 L1608 87 Z', '#e7dfdc', { opacity: .89, visible: '$snow' }),
], {
  defaults: { far: '#918caa', middle: '#667f9a', dark: '#385a75', light: '#dbb6b6', facet: '#65768f', snow: false },
  controls: [color('far', 'Дальний склон'), color('middle', 'Камень'), color('dark', 'Нижние уступы'), color('light', 'Светлые грани'), color('facet', 'Теневые грани'), toggle('snow', 'Снежные вершины')],
  variants: [inSeason({ snow: true, light: '#c6c7d6' }, 'winter'), atTwilight({ far: '#9c85a8', light: '#dbadad', middle: '#6d7f9e' }),
    atNight({ far: '#526781', middle: '#415d7c', dark: '#294463', light: '#93a3bb', facet: '#516481' }),
    inWeather({ snow: true, light: '#aebccc' }, 'snow'), inWeather({ light: '#aab4c4', far: '#8a8ca5' }, 'fog', 'rain', 'storm')],
});

const coast = block('coast', 'Каменистый берег фьорда', 'Горизонтальные слои сланца, осыпи и сосны на ближнем берегу.', [0, 477, 1920, 426], [
  path('M0 106 L141 100 L218 88 L330 90 L411 114 L529 158 L576 160 L628 190 L710 212 L776 245 L918 266 L1135 253 L1215 238 L1302 211 L1405 199 L1496 160 L1572 150 L1699 95 L1826 74 L1920 89 V426 H0 Z', vertical(72, 360, '$ridge', '$stone', '$dark')),
  path('M0 187 L123 160 L219 162 L330 198 L424 211 L519 233 L578 235 L665 261 L760 278 L900 290 L1136 289 L1224 310 L1368 273 L1479 232 L1562 230 L1704 177 L1801 155 L1920 164 V426 H0 Z', vertical(129, 426, '$slate', '$stone', '#293752')),
  path('M0 239 L96 218 L226 222 L389 249 L463 246 L638 288 L771 305 L948 313 L1173 320 L1302 315 L1433 266 L1588 245 L1682 240 L1829 193 L1920 189 V426 H0 Z', vertical(189, 416, '$stone', '#353a54', '#222e46')),
  path('M0 187 L123 160 L219 162 L330 198 L424 211 L519 233 L462 226 L395 230 L286 199 L212 182 L102 180 L0 201 Z M1219 311 L1368 273 L1479 232 L1562 230 L1704 177 L1801 155 L1920 164 L1851 170 L1788 177 L1692 203 L1602 245 L1525 250 L1464 262 L1393 304 L1315 328 Z', '$rim', { opacity: .43 }),
  trace('M0 255 L119 236 L222 239 L402 277 L503 268 L624 297 M49 292 L164 274 L318 302 L395 303 L508 321 M1240 343 L1340 329 L1472 293 L1579 288 L1672 269 L1817 219 L1919 220 M1452 344 L1542 310 L1676 307 L1741 277 L1886 254', '$rim', 2, { opacity: .49 }),
], {
  defaults: { ridge: '#657f8d', stone: '#606a82', dark: '#354f70', slate: '#817e92', rim: '#aa9eae' },
  controls: [color('ridge', 'Кромка скалы'), color('stone', 'Камень'), color('slate', 'Сланец'), color('rim', 'Грани')],
  variants: [inSeason({ rim: '#bbc4cf', slate: '#8896a6' }, 'winter'), atTwilight({ ridge: '#748496', slate: '#a38793', rim: '#bd9da9' }),
    atNight({ ridge: '#435c75', stone: '#4b5c77', dark: '#2c3c5a', slate: '#586784', rim: '#888ba3' }),
    inWeather({ rim: '#a8a9b5', stone: '#596b83' }, 'storm', 'rain', 'fog', 'snow')],
});

const firRng = random(11937);
function tree(x, y, height, index) {
  const wood = index % 4 ? '$needles' : '$back';
  return group([
    path('M-1 -1 L-1 -28 L-6 -21 L-4 -26 L-11 -23 L-6 -31 L-12 -29 L-8 -35 L-13 -33 L-8 -42 L-10 -40 L-6 -47 L-7 -45 L-4 -53 L-5 -52 L-2 -59 L0 -66 L2 -59 L5 -52 L4 -52 L7 -46 L6 -46 L10 -40 L8 -41 L13 -33 L8 -34 L12 -29 L6 -30 L11 -23 L4 -26 L6 -21 L2 -27 V-1 Z', wood),
    trace('M0 -62 L-1 -30 L0 -19 V-1 M-2 -44 L-6 -38 M0 -37 L5 -31 M-1 -28 L-6 -25', '$tip', .8, { opacity: .57 }),
  ], { transform: transform(x, y, height / 66) });
}
const woodland = block('woodland', 'Сосны на каменных склонах', 'Асимметричные группы прибрежных сосен с настраиваемой палитрой хвои.', [0, 503, 1920, 317], [
  ...Array.from({ length: 47 }, (_, i) => {
    const side = i >= 28;
    const t = side ? (i - 28) / 18 : i / 27;
    const x = side ? 1370 + t * 560 : t * 765;
    const base = side ? 220 - 91 * t : 121 + 118 * t;
    const h = Math.round((18 + firRng() * 62) * (side ? .68 + .40 * t : 1 - t * .58));
    return tree(Math.round(x + (firRng() - .5) * 29), Math.round(base + (firRng() - .5) * 14), h, i);
  }),
  ...[[18, 245, 118], [85, 251, 94], [126, 238, 83], [166, 242, 101], [192, 246, 78], [1647, 268, 81], [1691, 257, 99], [1721, 237, 110], [1777, 249, 119], [1819, 243, 135], [1866, 221, 110], [1908, 217, 138]].map(([x, y, h], i) => tree(x, y, h, i)),
], {
  defaults: { needles: '#49696b', back: '#344f62', tip: '#a0a999' },
  controls: [color('needles', 'Хвоя'), color('back', 'Тени на кронах'), color('tip', 'Свет на ветвях')],
  variants: [inSeason({ needles: '#577c74', tip: '#aaba9a' }, 'spring'), inSeason({ needles: '#626b63', tip: '#c4a283' }, 'autumn'),
    inSeason({ needles: '#577587', tip: '#c4d2d7' }, 'winter'), atNight({ needles: '#324e67', back: '#263c57', tip: '#7b909f' }),
    atTwilight({ needles: '#4e6479', back: '#3e4a67', tip: '#ad9f98' }), inWeather({ tip: '#aebfcb' }, 'snow'),
    inWeather({ opacity: .82 }, 'rain', 'fog', 'storm')],
});

const stoneRng = random(99013);
const embankment = block('embankment', 'Каменная насыпь', 'Насыпь с мягкими тенями, щебнем, продольными полосами и сезонными кромками.', [0, 722, 1920, 358], [
  path('M0 26 C223 6 438 17 590 0 Q844 -2 1129 39 Q1470 69 1920 38 V358 H0 Z', vertical(0, 358, '$far', '$gravel', '$near')),
  path('M0 183 Q212 129 508 147 Q745 160 1012 139 Q1391 99 1920 146 L1920 213 Q1537 167 1191 198 Q882 224 593 224 Q292 205 0 249 Z', vertical(142, 251, '$dirt', '$gravel', '$near'), { opacity: .8 }),
  path('M0 257 L130 218 L240 232 L350 225 L487 261 L621 237 L780 248 L899 245 L1016 261 L1228 214 L1458 239 L1623 229 L1761 230 L1920 209 L1920 358 H0 Z', vertical(209, 359, '$gravel', '$near')),
  path('M0 291 L118 275 L199 282 L300 267 L437 288 L550 269 L769 277 L935 270 L1098 301 L1278 270 L1476 284 L1714 252 L1920 275 V358 H0 Z', vertical(260, 358, '#47445b61', '#242b45df')),
  ...Array.from({ length: 86 }, (_, i) => {
    const x = Math.round(stoneRng() * 1940 - 20), y = Math.round(stoneRng() ** .82 * 321 + 30);
    const width = Math.round((7 + stoneRng() * 76) * (.31 + y / 410));
    const height = Math.round(1.3 + stoneRng() * y / 41);
    return path(`M${x} ${y} l${width*.35} -${height} ${width*.44} ${height*.46} ${width*.21} ${height*.8} -${width*.8} 1 Z`, i % 4 === 1 ? '$chips' : '$dirt', { opacity: .18 + i % 6 * .041 });
  }),
  trace('M0 188 Q303 156 478 164 T919 158 Q1481 115 1918 161 M0 237 Q336 179 586 235 Q895 245 1108 221 T1597 197 L1920 210 M0 293 Q300 267 487 291 T1000 296 M1268 284 Q1653 240 1920 262', '$chips', 1.65, { opacity: .53 }),
  path('M0 160 Q174 135 234 154 L188 164 L124 165 L17 181 L0 187 Z M120 253 Q215 250 281 253 L322 264 L291 275 L246 267 L180 266 L132 276 L106 269 Z M1280 224 L1346 219 L1416 224 L1463 236 L1412 236 L1377 234 L1328 239 L1295 237 Z M1779 270 L1888 244 L1920 247 V266 L1871 270 L1819 281 Z', '#c4cbd0a9', { visible: '$snow' }),
], {
  defaults: { far: '#74717b', gravel: '#686677', near: '#343e57', dirt: '#817785', chips: '#b5a2a3', snow: false },
  controls: [color('far', 'Дальний грунт'), color('gravel', 'Щебень'), color('near', 'Передний план'), color('chips', 'Светлые камни'), toggle('snow', 'Снег на кромках')],
  variants: [inSeason({ snow: true, gravel: '#798394', dirt: '#9e9aa4' }, 'winter'), atTwilight({ gravel: '#73687a', dirt: '#988087', chips: '#c5a6a7' }),
    atNight({ far: '#4b536b', gravel: '#4a536d', near: '#273751', dirt: '#666378', chips: '#88849a' }),
    inWeather({ snow: true }, 'snow'), inWeather({ gravel: '#585f76', chips: '#98a3b4' }, 'rain', 'storm', 'fog')],
});

const platform = block('platform', 'Перрон с разметкой', 'Длинный перрон, каменная кромка, две полосы разметки и ступенчатый торец.', [0, 681, 1920, 123], [
  path('M-8 73 L119 42 L589 46 L923 49 L1458 55 L1850 55 L1920 76 V102 L1883 108 L1469 105 L950 105 L556 100 L138 99 L-8 108 Z', vertical(43, 111, '$deck', '$edge', '$wall')),
  path('M-8 73 L119 42 L589 46 L923 49 L1458 55 L1850 55 L1920 76 L1885 82 L1469 80 L957 78 L564 73 L126 71 L-8 87 Z', linear(0, 52, 1920, 68, [[0, '$deck'], [.46, '$deck'], [1, '$edge']])),
  path('M-8 87 L126 71 L564 73 L957 78 L1469 80 L1885 82 L1920 76 V84 L1885 91 L1469 90 L955 88 L559 83 L127 82 L-8 98 Z', '$curb'),
  path('M-8 98 L127 82 L559 83 L955 88 L1469 90 L1885 91 L1920 84 V97 L1885 103 L1469 103 L950 101 L558 95 L130 92 L-8 108 Z', '$wall'),
  trace('M-9 85 L126 68 L568 70 L956 75 L1469 77 L1885 79 L1920 73', '$stripe', 3.2),
  trace('M-8 92 L128 77 L567 79 L954 84 L1469 86 L1886 87 L1921 82 M-8 100 L127 89 L556 92 L952 97 L1471 99 L1886 99 L1920 94', '$edge', 1.6),
  trace('M17 76 L122 53 L561 56 L940 61 L1470 65 L1891 66 M105 62 L530 64 L971 70 L1504 73 L1875 74', '$wall', 1.25, { opacity: .57 }),
  repeat(41, [line(0, 0, -16, 11, '$wall', .9, { transform: { x: '=126+index*43', y: '=53+10*ratio' }, opacity: .54 })]),
  path('M1778 82 L1880 83 L1920 76 V108 L1886 116 L1778 109 Z M1801 115 L1888 120 L1920 110 V118 L1890 123 L1797 123 Z', '$deck'),
  trace('M1778 91 L1887 95 L1920 87 M1778 99 L1887 105 L1920 96 M1799 111 L1889 116 L1920 107', '$wall', 1.7),
  path('M0 72 L101 47 L154 47 L146 55 L126 60 L97 60 L68 69 L24 74 L0 80 Z M1488 56 L1612 56 L1640 61 L1553 65 L1537 63 L1495 63 Z', '#e4e6ea', { visible: '$snow', opacity: .81 }),
], {
  defaults: { deck: '#aa9691', edge: '#c5afa4', curb: '#beaca6', stripe: '#ebc18f', wall: '#665f74', snow: false },
  controls: [color('deck', 'Плиты'), color('edge', 'Каменный край'), color('curb', 'Бордюр'), color('stripe', 'Полоса края'), color('wall', 'Торец'), toggle('snow', 'Снег на краю')],
  variants: [inSeason({ snow: true, edge: '#cac0c1' }, 'winter'), atTwilight({ deck: '#aa8c92', stripe: '#e9b18f' }),
    atNight({ deck: '#786e84', edge: '#a196a5', curb: '#8b8296', stripe: '#cead99', wall: '#4e526c' }),
    inWeather({ snow: true }, 'snow'), inWeather({ deck: '#858393', edge: '#9c98a8' }, 'rain', 'storm', 'fog')],
});

function stationWindow(x, y, w, h, panes = 3) {
  return group([
    rect(-5, -4, w + 10, h + 8, '$trim', { radius: 2 }),
    rect(0, 0, w, h, vertical(0, h, '$glass', '$shadow'), { radius: 2, stroke: '$frame', strokeWidth: 2 }),
    rect(2, 2, w - 4, h - 4, vertical(0, h, '$windowTop', '$window'), { opacity: '$lamps' }),
    path(`M5 ${h - 3} L${w*.30} ${h - 12} L${w*.44} ${h - 8} L${w*.60} ${h - 17} L${w*.79} ${h - 8} L${w-4} ${h - 10} V${h-3} Z`, '$frame', { opacity: .66 }),
    trace(`M1 ${Math.round(h * .42)} H${w - 1} ${Array.from({length: panes - 1}, (_, i) => `M${(i+1)*w/panes} 0 V${h}`).join(' ')}`, '$frame', 2.45),
    trace(`M6 4 H${w-5} M4 8 V${h*.32}`, '$trim', .8, { opacity: .7 }),
    path(`M-7 ${h+2} H${w+7} L${w+5} ${h+7} H-5 Z`, '$trim'),
  ], { transform: transform(x, y) });
}

const station = block('station', 'Вокзал Северного мыса', 'Вокзал из тёмного кирпича со светлым фризом, часами, тёплыми окнами и сменной вывеской.', [132, 478, 748, 268], [
  ellipse(346, 248, 342, 17, '#322f4679'),
  path('M23 119 L78 101 H637 L708 135 V244 L652 252 H35 Z', linear(13, 104, 708, 206, [[0, '$brickLight'], [.59, '$brick'], [1, '$shadow']])),
  path('M637 101 L708 135 V244 L653 251 Z', vertical(104, 251, '$shadow', '$brick', '$shadow')),
  path('M35 126 H637 L652 252 H35 Z', linear(33, 135, 655, 235, [[0, '$brickLight'], [.68, '$brick'], [1, '$shadow']])),
  path('M27 212 H650 L708 198 V208 L651 225 H31 Z M33 234 H652 L708 219 V228 L654 245 H35 Z', '$trim', { opacity: .61 }),
  path('M28 115 L78 103 H638 L709 132 L702 146 L645 151 H26 Z', vertical(102, 151, '$roofLight', '$roof')),
  path('M14 119 L85 53 L617 45 L690 98 L728 128 L650 142 L14 137 Z', vertical(44, 142, '$roofLight', '$roof', '$frame')),
  path('M14 119 L85 53 L617 45 L651 140 L16 132 Z', linear(18, 124, 618, 47, [[0, '$roof'], [.53, '$roofLight'], [1, '$roof']])),
  path('M617 45 L690 98 L728 128 L651 140 L625 70 Z', '$shadow'),
  trace('M13 120 L85 53 L617 45 L690 98 L727 128 M66 72 L624 65 M48 90 L634 88 M34 104 L640 104 M23 118 L645 120 M651 140 L728 128', '$roofLight', 2.2),
  repeat(16, [trace('M0 1 l-9 24 m11 -4 -10 18 m11 -3 -12 23 m13 -4 -11 17', '$roof', 1.15, { transform: { x: '=85+34*index', y: '=55-index*0.49' }, opacity: .71 })]),
  path('M157 66 V32 H180 L192 38 V63 Z M154 31 H183 L194 37 H164 Z M502 62 V26 H525 L539 31 V57 Z M498 24 H527 L540 30 H509 Z', '$brick'),
  trace('M155 31 H183 L194 37 H164 Z M497 24 H527 L541 30 H509 Z M159 43 L179 48 L190 45 M506 40 L525 42 L537 39', '$trim', 1.3),
  path('M83 54 L617 45 L641 64 L612 68 L575 58 L518 66 L452 57 L414 65 L376 57 L334 66 L282 60 L241 64 L189 63 L158 70 L102 62 L82 67 Z M19 124 L69 129 L125 124 L180 133 L291 126 L348 136 L522 130 L645 139 L648 145 L20 137 Z', '#e4e4e3', { visible: '$snow' }),
  path('M243 100 L312 36 L371 10 L448 48 L503 103 L470 132 H256 Z', vertical(9, 135, '$roofLight', '$roof', '$frame')),
  path('M253 105 L315 54 L372 26 L439 57 L494 110 L477 124 H261 Z', linear(259, 70, 489, 106, [[0, '$brickLight'], [.56, '$brick'], [1, '$shadow']])),
  trace('M242 101 L312 36 L371 10 L448 48 L503 103 M254 108 L317 55 L372 27 L437 59 L491 111', '$trim', 2.6),
  circle(372, 72, 27, '$frame', { stroke: '$trim', strokeWidth: 3 }),
  circle(372, 72, 21, '$dial', { stroke: '$shadow', strokeWidth: 1.5 }),
  repeat(12, [line(0, -18, 0, -15.1, '$frame', 1, { transform: { x: 372, y: 72, rotation: '=index*30' } })]),
  trace('M0 4 V-11', '$frame', 2, { transform: { x: 372, y: 72, rotation: '=(hour+minute/60)*30' } }),
  trace('M0 3 V-16', '$frame', 1.45, { transform: { x: 372, y: 72, rotation: '=minute*6' } }),
  circle(372, 72, 2.4, '$frame'),
  path('M251 106 H492 L500 116 L493 134 H248 L242 117 Z', '$trim'),
  rect(251, 111, 240, 16, '$frame', { radius: 1.5 }),
  label(371, 119.5, '$sign', 13, '$dial', { align: 'center', baseline: 'middle', fontFamily: 'Georgia', fontWeight: 'bold', maxWidth: 225 }),
  windowBoxFill(),
  stationWindow(62, 153, 94, 51), stationWindow(178, 153, 64, 51, 2), stationWindow(505, 153, 93, 51), stationWindow(653, 152, 40, 41, 2),
  stationWindow(260, 152, 49, 51, 2), stationWindow(432, 152, 49, 51, 2),
  path('M323 245 V184 Q323 146 372 146 Q421 146 421 184 V245 Z', '$trim', { stroke: '$shadow', strokeWidth: 1.9 }),
  path('M330 242 V184 Q330 153 372 154 Q414 153 414 184 V242 Z', vertical(154, 245, '$glass', '$frame')),
  path('M334 189 V184 Q334 158 372 159 Q410 158 410 184 V189 Z', '$window', { opacity: '$lamps' }),
  rect(337, 194, 31, 31, '$window', { opacity: '$lamps' }), rect(376, 194, 31, 31, '$window', { opacity: '$lamps' }),
  trace('M331 189 H413 M372 156 V243 M350 194 V224 M393 194 V224 M334 209 H410', '$frame', 2.65),
  circle(365, 230, 1.8, '$trim'), circle(380, 230, 1.8, '$trim'),
  path('M299 243 H442 L458 252 H282 Z M282 253 H458 L466 259 H276 Z', '$trim'),
  trace('M284 252 H458 M278 258 H462', '$shadow', 1.8),
  group([glow(0, 0, 48, '#ffd19479'), rect(-5, -8, 10, 14, '$window', { radius: 2, stroke: '$frame', strokeWidth: 2 })], { transform: transform(301, 146), opacity: '$lamps' }),
  group([glow(0, 0, 48, '#ffd19479'), rect(-5, -8, 10, 14, '$window', { radius: 2, stroke: '$frame', strokeWidth: 2 })], { transform: transform(445, 146), opacity: '$lamps' }),
  rect(0, 220, 749, 43, linear(70, 230, 629, 233, [[0, '#ffcf9900'], [.23, '#ffcf996e'], [.8, '#ffcf995e'], [1, '#ffcf9900']]), { opacity: '=lamps*0.43' }),
], {
  phase: 'motion',
  defaults: { brick: '#a47576', brickLight: '#c09588', shadow: '#745b75', roof: '#536070', roofLight: '#8192a3', trim: '#d1b3a5', frame: '#433d54', glass: '#778b9c', window: '#ffd1a0', windowTop: '#ba806f', dial: '#f2d8af', sign: 'СЕВЕРНЫЙ МЫС', lamps: .32, snow: false },
  controls: [color('brick', 'Кирпич'), color('roof', 'Кровля'), color('trim', 'Каменные детали'), color('window', 'Свет в окнах'), color('dial', 'Циферблат'), slider('lamps', 'Освещение'), toggle('snow', 'Снег на крыше'), { key: 'sign', label: 'Название станции', type: 'text' }],
  variants: [inSeason({ snow: true, trim: '#dac1ba' }, 'winter'), atTwilight({ brick: '#a98189', window: '#ffcb91', lamps: .84 }),
    atNight({ brick: '#766d85', brickLight: '#9b8594', shadow: '#595a77', roof: '#485c78', roofLight: '#74849d', trim: '#b9a2ad', frame: '#353c56', window: '#ffd3a0', lamps: .96 }),
    inWeather({ snow: true, lamps: .7 }, 'snow'), inWeather({ roof: '#4d6177', lamps: .78 }, 'storm', 'rain', 'fog')],
});

function windowBoxFill() {
  return repeat(7, [group([
    trace('M0 0 H591 M0 1 H591', '$shadow', 1, { opacity: .47 }),
    line('=mod(index*19,63)', 0, '=mod(index*19,63)', 12, '$shadow', .88),
    line('=490+mod(index*32,71)', 0, '=490+mod(index*32,71)', 12, '$shadow', .88),
  ], { transform: { x: 47, y: '=141+index*13.9' } })]);
}

const shelter = block('shelter', 'Навес перрона', 'Лёгкие металлические фермы со стеклянным навесом, лавками и подвесными светильниками.', [780, 553, 543, 212], [
  ellipse(266, 192, 257, 12, '#2b314848'),
  path('M17 180 L516 170 L534 185 L508 197 L32 198 Z', '#4b4d6177'),
  ...[42, 159, 279, 402, 493].map((x, i) => group([
    path('M-3 176 L-4 49 L1 43 L6 49 L6 176 L11 180 L11 184 H-11 V180 Z', '$metal'),
    trace('M0 49 V174 M-7 181 H7', '$rim', 1.23),
    trace('M0 98 Q4 75 29 63 L45 60 M6 66 L28 68 L34 62', '$metal', 2.4),
    trace('M5 98 Q6 81 20 73 L38 64', '$rim', .75),
  ], { transform: transform(x, i % 2 * -3) })),
  path('M12 61 L72 30 L469 20 L529 55 L491 71 L51 75 Z', vertical(20, 75, '$roof', '$tint', '$metal')),
  path('M12 59 L72 29 L469 20 L529 54 L491 62 L51 67 Z', linear(14, 53, 530, 54, [[0, '$roof'], [.53, '$tint'], [1, '$roof']]), { stroke: '$rim', strokeWidth: 1.5 }),
  repeat(10, [line('=17+index*51', '=61+sin(index*0.65)*1.6', '=74+index*44', '=29-ratio*9', '$rim', 1.05, { opacity: .73 })]),
  trace('M12 61 L51 75 L491 71 L530 55 M50 66 L492 63 M82 31 L471 22', '$rim', 2.3),
  ...[102, 235, 365, 473].map((x, i) => group([
    trace('M-7 64 L-7 83 H6 V65', '$metal', 1.9),
    path('M-12 81 H12 L10 89 H-10 Z', '$metal', { stroke: '$rim', strokeWidth: 1 }),
    rect(-8, 86, 16, 2.5, '$light', { opacity: '$lamps' }),
    glow(0, 87, 30, '#ffc9988b', { opacity: '$lamps' }),
    path('M-7 88 H7 L43 189 H-59 Z', vertical(87, 189, '#ffcb9719', '#ffcb9700'), { opacity: '$lamps' }),
  ], { transform: transform(x, -i * .68) })),
  ...[125, 342].map(x => group([
    path('M0 149 H87 V158 H0 Z M-2 163 H91 L88 172 H1 Z', '$seat'),
    trace('M4 171 L1 183 M81 171 L87 182 M2 152 H84 M3 166 H87', '$rim', 1.55),
  ], { transform: transform(x, 0) })),
  path('M14 59 L72 29 L466 20 L482 29 L466 32 L416 29 L351 34 L290 34 L241 38 L200 34 L146 39 L101 36 L68 43 L48 50 Z', '#e3e7e8', { visible: '$snow', opacity: .88 }),
], {
  defaults: { metal: '#4f6173', rim: '#a3aab1', roof: '#80a1b0', tint: '#b3bfc1', seat: '#775968', light: '#ffcb97', lamps: .32, snow: false },
  controls: [color('metal', 'Стойки'), color('rim', 'Металлические кромки'), color('roof', 'Стеклянная кровля'), color('tint', 'Блики на кровле'), color('light', 'Лампы'), slider('lamps', 'Освещение'), toggle('snow', 'Снег на навесе')],
  variants: [inSeason({ snow: true, roof: '#97aebe' }, 'winter'), atTwilight({ tint: '#b8afb8', lamps: .75 }),
    atNight({ metal: '#4a536e', rim: '#828da5', roof: '#526a86', tint: '#8797ac', lamps: .96 }),
    inWeather({ snow: true, lamps: .7 }, 'snow'), inWeather({ lamps: .72, roof: '#708aa0' }, 'rain', 'storm', 'fog')],
});

const lights = block('platform-lamps', 'Фонари на платформе', 'Чугунный фонарь с парой плафонов, ореолом света и мягкой полосой на плитах.', [1147, 588, 161, 170], [
  ellipse(80, 155, 73, 10, '#ffa97343', { opacity: '$power' }),
  ellipse(80, 157, 36, 7, '#322c4487'),
  path('M68 158 L69 153 L73 150 L76 31 Q54 19 39 45 L35 45 Q46 15 78 25 V13 H82 V25 Q113 15 126 45 H121 Q106 20 84 31 L87 150 L93 154 V158 Z', '$metal', { stroke: '$edge', strokeWidth: 1.15 }),
  trace('M80 34 V149 M75 153 H88 M49 30 L36 42 M110 30 L123 42', '$edge', 1.2),
  ...[35, 126].map(x => group([
    glow(0, 0, 44, '#ffd6a897', { opacity: '=power*(.90+.10*sin(time*2.8))' }),
    path('M-11 -7 L-4 -14 H5 L12 -8 V-4 H-11 Z M-8 9 H8 L5 14 H-5 Z', '$metal', { stroke: '$edge', strokeWidth: .9 }),
    path('M-9 -4 H9 L6 10 H-6 Z', vertical(-5, 10, '$light', '#ab8077'), { stroke: '$metal', strokeWidth: 1.2, opacity: '=.41+power*.58' }),
    trace('M-2 -4 V9 M2 -4 V9', '$metal', .8),
  ], { transform: transform(x, 49) })),
], {
  phase: 'motion', defaults: { metal: '#485368', edge: '#a3a5ab', light: '#ffd598', power: .2 },
  controls: [color('metal', 'Металл'), color('edge', 'Кромки'), color('light', 'Плафон'), slider('power', 'Яркость')],
  variants: [inSeason({ light: '#ffdfb4' }, 'winter'), atTwilight({ power: .78 }), atNight({ power: .96, edge: '#8e96a8' }),
    inWeather({ power: .72 }, 'fog', 'rain', 'storm', 'snow')],
});

const signal = block('signal', 'Входной светофор', 'Входной сигнал с красным и зелёным огнями. Нажатие открывает путь экспрессу в штатной сцене.', [1506, 625, 115, 235], [
  ellipse(56, 221, 51, 9, '#24284194'),
  path('M28 220 L37 211 H74 L85 221 L75 228 H33 Z', '$base', { stroke: '$edge', strokeWidth: 1.25 }),
  path('M49 212 L51 51 L60 50 L64 212 Z', linear(49, 95, 63, 95, [[0, '$edge'], [1, '$metal']])),
  repeat(7, [path('M0 0 H10 L10 7 H0 Z', '$edge', { transform: { x: 52, y: '=85+index*16' }, opacity: .62 })]),
  trace('M38 207 V69 M72 207 V69', '$metal', 2.6),
  repeat(10, [line(37, '=77+index*13.4', 73, '=77+index*13.4', '$edge', 1.65)]),
  path('M25 25 Q25 15 36 13 H81 Q90 15 90 25 V80 Q90 91 81 92 H35 Q25 90 25 80 Z', vertical(13, 92, '$edge', '$metal', '#252e47'), { stroke: '$edge', strokeWidth: 1.55 }),
  rect(34, 20, 48, 62, '#1e2539', { radius: 11, stroke: '$metal', strokeWidth: 1.4 }),
  ...[[36, '$stop', '=power*(1-open)'], [67, '$go', '=power*open']].map(([y, paint, alpha]) => group([
    circle(57, y, 13, '#171e31', { stroke: '$edge', strokeWidth: 1.4 }),
    circle(57, y, 10, paint, { opacity: .15 }),
    glow(57, y, 27, paint, { opacity: alpha }),
    circle(57, y, 9.5, paint, { opacity: alpha }), circle(54, y - 3, 2.4, '#fff0d5', { opacity: alpha }),
    path(`M38 ${y-7} Q57 ${y-21} 76 ${y-7} L71 ${y-4} Q56 ${y-12} 42 ${y-4} Z`, '$metal'),
  ])),
  rect(44, 99, 27, 17, '#354258', { radius: 2, stroke: '$edge', strokeWidth: 1 }),
  label(58, 108, '$code', 10, '#e8d4b8', { align: 'center', baseline: 'middle', fontFamily: 'monospace' }),
], {
  phase: 'motion', defaults: { metal: '#4a576b', edge: '#9daeba', base: '#857782', stop: '#ff9281', go: '#99f2b9', open: 0, power: .8, code: 'С1' },
  controls: [color('metal', 'Корпус'), color('edge', 'Металл'), color('stop', 'Красный огонь'), color('go', 'Зелёный огонь'), slider('power', 'Яркость'), slider('open', 'Показание'), { key: 'code', label: 'Номер сигнала', type: 'text' }],
  variants: [inSeason({ edge: '#b9c9d4' }, 'winter'), atTwilight({ power: .91 }), atNight({ metal: '#35455f', base: '#686980', power: 1 }),
    inWeather({ power: .75 }, 'rain', 'storm', 'fog', 'snow')],
});

const wires = block('wires', 'Опоры контактной сети', 'Решётчатые стойки и провисающие провода вдоль пути.', [0, 489, 1920, 291], [
  ...[74, 649, 1264, 1793].map((x, i) => group([
    path('M-12 264 L-5 51 L5 51 L13 263 L17 270 H-15 Z', vertical(50, 270, '$litMetal', '$metal')),
    trace('M-6 55 L-12 262 M5 54 L13 263', '$edge', 1.55),
    repeat(9, [trace('M-8 0 L6 12 L-8 24 H8', '$edge', 1.18, { transform: { y: '=55+index*22' }, opacity: .64 })]),
    path('M-6 52 V44 H108 L116 50 L105 54 H4 L4 91 H-4 Z', '$metal'),
    trace('M7 90 L98 50 M-7 48 H110 M-1 75 L33 52', '$edge', 1.85),
    trace('M87 52 V68 M103 52 V72', '$metal', 2.1),
    trace('M83 58 H93 M84 62 H92 M99 58 H108 M99 62 H108', '$litMetal', 1.38),
  ], { transform: transform(x, i%2 ? 10 : 0) })),
  trace('M0 46 Q121 80 165 61 Q417 109 750 71 Q1055 123 1369 63 Q1619 97 1897 67 L1920 76 M0 75 Q92 94 177 70 Q459 96 765 78 Q1055 110 1376 71 Q1671 104 1898 71 L1920 84', '$wire', 1.65, { opacity: '$weight' }),
  trace('M177 70 V61 M367 93 V76 M553 88 V83 M755 79 V71 M970 101 V95 M1182 97 V84 M1370 70 V61 M1597 81 V80 M1768 88 V85 M1897 71 V66', '$wire', .84, { opacity: '$weight' }),
], {
  defaults: { litMetal: '#8d97a6', metal: '#546478', edge: '#84919e', wire: '#4d6173', weight: .81 },
  controls: [color('metal', 'Опоры'), color('wire', 'Провода'), color('edge', 'Кромки опор'), slider('weight', 'Видимость проводов')],
  variants: [inSeason({ litMetal: '#a4b7c5' }, 'winter'), atTwilight({ edge: '#8c8c9f' }), atNight({ metal: '#344861', edge: '#748199', wire: '#566b88' }),
    inWeather({ weight: .62 }, 'fog', 'rain', 'storm', 'snow')],
});

const passenger = block('traveler', 'Пассажир с дорожной сумкой', 'Тёплое пальто, дорожная сумка и едва заметное движение шарфа. В дождь раскрывается зонт.', [879, 628, 95, 123], [
  ellipse(48, 115, 36, 6, '#2d304a77'),
  group([
    trace('M40 89 L35 109 L30 114 H37 M52 88 L57 108 L64 113 H69', '$shadow', 4.65),
    path('M33 53 Q40 46 50 47 L63 53 L67 69 L59 78 L62 96 Q52 102 30 97 L33 75 L28 66 Z', vertical(47, 98, '$coatLight', '$coat', '$shadow')),
    path('M36 58 L43 58 L48 96 L36 95 Z', '$coat'),
    circle(48, 40, 11, '#b78b7e'),
    path('M36 42 Q33 27 44 24 Q56 22 60 33 L61 40 Q52 36 44 39 L40 44 Z', '$hat'),
    trace('M38 34 Q45 29 58 34 M55 46 L60 46 M48 62 L49 91 M33 91 Q42 95 59 93', '$shadow', 1.35),
    trace('M38 48 Q49 54 59 48', '$scarf', 4),
    path('M41 49 Q25 49 15 55 L18 60 L26 57 L38 56 L46 53 Z', '$scarf', { transform: { originX: 38, originY: 52, rotation: '=sin(time*2.1)*sway' } }),
    trace('M62 64 L69 76 L75 76 M33 63 L26 77 L21 77', '$coatLight', 2.5),
    path('M12 78 H31 L34 95 H10 Z', '$bag', { stroke: '$shadow', strokeWidth: 1.4 }),
    trace('M15 79 V74 Q21 70 27 75 V79 M16 83 V95 M29 83 V95', '#c4a292', .95),
    group([
      trace('M76 37 V76 Q77 81 73 83', '$shadow', 2.1),
      path('M49 35 Q53 13 76 8 Q94 8 103 34 Q94 30 89 35 Q81 29 76 34 Q67 30 62 35 Q53 31 49 35 Z', vertical(8, 37, '$scarf', '$coat'), { stroke: '$shadow', strokeWidth: 1.3 }),
      trace('M62 34 Q66 17 76 8 Q88 22 89 34', '$coatLight', 1.2),
    ], { visible: '$umbrella' }),
  ], { transform: { originX: 46, originY: 113, rotation: '=sin(time*2.1)*.52' } }),
], {
  phase: 'motion', defaults: { coat: '#63818a', coatLight: '#93a5a3', shadow: '#474658', hat: '#6f5261', scarf: '#d3a889', bag: '#8d6466', sway: 3, umbrella: false },
  controls: [color('coat', 'Пальто'), color('scarf', 'Шарф'), color('hat', 'Головной убор'), color('bag', 'Сумка'), slider('sway', 'Движение шарфа', 0, 20, .5), toggle('umbrella', 'Зонт')],
  variants: [inSeason({ scarf: '#e1c0c3' }, 'winter'), atTwilight({ coat: '#6e8193', scarf: '#e1ac88' }),
    atNight({ coat: '#535f7e', coatLight: '#7c93a3', scarf: '#c3a2aa' }), inWeather({ umbrella: true, sway: 9 }, 'rain', 'storm')],
});

const cargo = block('cargo', 'Погрузочная тележка', 'Ручная тележка с багажом, деревянными ящиками и адресными бирками.', [1351, 674, 223, 101], [
  ellipse(109, 89, 107, 9, '#292b427f'),
  trace('M2 57 L19 56 L40 80 H186 Q197 78 203 71 L218 42 L217 38', '$metal', 4.5),
  path('M17 72 L184 68 L201 74 L185 85 L25 86 L11 80 Z', vertical(69, 84, '$edge', '$wood'), { stroke: '$metal', strokeWidth: 1.65 }),
  ...[42, 171].map(x => group([circle(0, 0, 12, '$metal'), circle(0, 0, 6, '$edge'), circle(0, 0, 2.7, '$metal')], { transform: transform(x, 86) })),
  path('M21 34 L32 26 L87 29 L92 38 V70 L80 74 L21 72 Z', vertical(29, 73, '$wood', '$shadow'), { stroke: '$metal', strokeWidth: 1.35 }),
  trace('M21 35 L80 36 L92 38 M79 37 V74 M21 47 L79 48 M22 59 L80 60 M30 40 L68 69 M22 70 L67 40', '$edge', 1.54),
  path('M89 46 L99 39 H157 L167 45 V70 L157 75 H89 Z', vertical(38, 74, '$edge', '$wood', '$shadow'), { stroke: '$metal', strokeWidth: 1.35 }),
  trace('M90 47 H157 L167 45 M157 47 V75 M92 57 H155 M90 67 H157 M100 49 L144 71 M99 72 L146 50', '$metal', 1.44),
  path('M42 25 V15 Q43 8 51 9 L78 11 Q84 11 84 19 V29 Z M48 12 V7 Q50 3 61 4 Q71 5 71 11', '$case', { stroke: '$metal', strokeWidth: 1.25 }),
  trace('M43 18 L83 23 M52 10 L51 26 M72 12 V30', '$edge', 1.1),
  rect(119, 52, 23, 12, '#ddc6ae', { radius: 1 }),
  trace('M123 56 H136 M123 59 H132', '$wood', .92),
  path('M111 22 Q130 17 141 24 L153 31 L149 40 H112 Z', '$case', { stroke: '$metal', strokeWidth: 1.4 }),
  trace('M117 25 V38 M141 26 L142 38 M113 33 L149 35', '$edge', 1),
  path('M26 34 L32 26 L87 29 L88 36 L64 34 L53 38 L46 35 Z M99 40 H156 L161 44 L145 44 L127 47 Z', '#e3e3e6', { visible: '$snow', opacity: .89 }),
], {
  defaults: { metal: '#4d5366', edge: '#c4a58c', wood: '#946f67', shadow: '#735e67', case: '#69878b', snow: false },
  controls: [color('wood', 'Доски ящиков'), color('case', 'Чемоданы'), color('metal', 'Рама тележки'), color('edge', 'Кромки'), toggle('snow', 'Снег на ящиках')],
  variants: [inSeason({ snow: true, edge: '#c4b4ac' }, 'winter'), atTwilight({ edge: '#d2ab92', case: '#6f8a91' }),
    atNight({ metal: '#424d69', edge: '#9d8b9b', wood: '#766d80', case: '#526f83' }),
    inWeather({ snow: true }, 'snow'), inWeather({ wood: '#876e74' }, 'rain', 'storm')],
});

const lighthouse = block('lighthouse', 'Сигнальная башня на мысе', 'Дальний береговой маяк с линзой, вращающимся лучом и собственной подсветкой.', [1644, 385, 192, 230], [
  ellipse(99, 213, 59, 10, '#293b5985'),
  path('M64 206 L76 63 L104 61 L120 210 L108 217 H72 Z', linear(68, 96, 116, 164, [[0, '$cream'], [.65, '$cream'], [1, '$shadow']])),
  path('M69 163 L115 164 L117 190 L67 187 Z M73 127 L110 127 L113 152 L70 151 Z M77 85 L105 85 L108 114 L74 111 Z', '$stripe'),
  path('M57 63 L123 63 L126 70 L117 79 H66 L57 72 Z', '$metal', { stroke: '$cream', strokeWidth: 2 }),
  path('M67 36 L79 24 H109 L118 37 V62 H67 Z', vertical(24, 64, '$glass', '$metal'), { stroke: '$cream', strokeWidth: 1.8 }),
  path('M63 37 L77 20 L93 10 L111 23 L122 38 Z', vertical(10, 40, '$stripe', '$metal'), { stroke: '$cream', strokeWidth: 1.8 }),
  trace('M71 38 H115 M77 39 V62 M92 37 V64 M108 39 V62 M93 11 V3 M67 72 H121 M74 135 H79 M106 162 H113', '$cream', 1.65),
  path('M84 215 V190 Q94 177 102 190 V216 Z', '$metal'),
  glow(93, 49, 47, '#ffd2a587', { opacity: '=beam*(.62+.38*sin(time*.78)*sin(time*.78))' }),
  path('M91 46 L189 23 L191 48 L93 53 Z', linear(92, 48, 191, 47, [[0, '#ffdc9aa7'], [.48, '#ffdc9a40'], [1, '#ffdc9a00']]), { opacity: '=beam*(.60+.4*sin(time*.78))' }),
  circle(92, 48, 5, '$lamp', { opacity: '$beam' }),
], {
  phase: 'motion', defaults: { cream: '#c4bebc', shadow: '#83859c', stripe: '#a46d77', metal: '#59667d', glass: '#a8b6c3', lamp: '#ffda9d', beam: .24 },
  controls: [color('cream', 'Камень'), color('stripe', 'Полосы'), color('lamp', 'Линза'), slider('beam', 'Яркость луча')],
  variants: [inSeason({ cream: '#d2d3d9' }, 'winter'), atTwilight({ beam: .84 }), atNight({ cream: '#9ca7bb', shadow: '#73849c', stripe: '#78697f', beam: 1 }),
    inWeather({ beam: .74 }, 'fog', 'rain', 'storm', 'snow')],
});

const brush = block('grass', 'Травы на откосе', 'Пучки злаков, камни и низкие цветы на переднем плане.', [0, 879, 367, 201], [
  ellipse(166, 164, 162, 25, '#222b417d'),
  path('M4 175 L26 151 L66 139 L108 123 L153 135 L192 163 L218 183 L190 197 L72 200 Z M168 176 L188 155 L239 151 L270 135 L314 145 L355 177 L333 190 L229 197 Z', vertical(124, 201, '$stoneLight', '$stone', '#293349')),
  path('M4 175 L26 151 L66 139 L108 123 L153 135 L187 161 L153 153 L111 146 L71 159 L56 178 L23 184 Z M168 176 L188 155 L239 151 L270 135 L314 145 L350 173 L312 163 L284 155 L241 165 L208 180 Z', '$stoneLight', { opacity: .64 }),
  trace('M32 177 L79 168 L117 155 L159 164 M69 188 L131 178 L173 185 M204 174 L236 169 L258 157 L284 155 M218 186 L251 180 L302 179 L329 171', '$rim', 1.95),
  ...[[35,163,.91], [98,135,1.18], [163,173,.82], [220,156,.95], [297,155,1.17], [333,184,.68]].map(([x,y,scale], i) => group([
    path('M0 0 Q-16 -23 -40 -37 Q-26 -34 -13 -18 Q-4 -9 3 1 Z M2 1 Q-2 -37 -27 -59 Q-17 -57 -8 -44 Q2 -25 6 2 Z M4 0 Q6 -40 29 -64 Q13 -39 8 2 Z M8 2 Q24 -22 44 -26 Q33 -17 14 2 Z M1 0 Q-11 -7 -36 -11 Q-19 -1 4 5 Z', '$leaf'),
    trace('M3 0 Q-5 -23 -26 -54 M6 1 Q8 -37 28 -63 M11 2 Q21 -15 43 -24 M-1 0 Q-18 -26 -38 -36 M5 1 Q8 -19 6 -47', '$stalk', 1.4),
    ellipse(6, -48, 3.2, 6.4, '$seeds', { transform: { rotation: -12, originX: 6, originY: -48 } }),
    ellipse(29, -63, 2.4, 5.2, '$seeds', { transform: { rotation: 28, originX: 29, originY: -63 } }),
    group([circle(-19, -25, 3.5, '$flower'), circle(-23, -29, 3.5, '$flower'), circle(-15, -29, 3, '$flower'), circle(-19, -29, 1.75, '#e8b39a')], { visible: '$bloom' }),
  ], { transform: { x, y, scaleX: scale, scaleY: scale, rotation: `=sin(time*1.14+${i})*sway` } })),
  path('M27 153 L68 139 L110 123 L145 131 L154 141 L137 141 L120 135 L101 142 L79 142 L54 154 Z M235 153 L269 134 L313 145 L336 160 L316 160 L304 152 L282 150 L269 148 L252 156 Z', '#d2d9e29b', { visible: '$snow' }),
], {
  phase: 'motion', defaults: { stone: '#574f66', stoneLight: '#867989', rim: '#aa9299', leaf: '#867766', stalk: '#b4967b', seeds: '#cead83', flower: '#d5a5a7', bloom: true, snow: false, sway: 3 },
  controls: [color('stone', 'Камни'), color('leaf', 'Травы'), color('stalk', 'Стебли'), color('flower', 'Цветы'), toggle('bloom', 'Цветение'), toggle('snow', 'Снег'), slider('sway', 'Движение трав', 0, 15, .5)],
  variants: [inSeason({ leaf: '#678775', stalk: '#9aac87', flower: '#debbc0' }, 'spring'), inSeason({ snow: true, bloom: false, stalk: '#bbc2ba' }, 'winter'),
    atTwilight({ leaf: '#948070', stalk: '#c7a290' }), atNight({ stone: '#42445e', stoneLight: '#686d86', leaf: '#68787e', stalk: '#8fa0a8', seeds: '#a7afa8', flower: '#b8a4c3' }),
    inWeather({ snow: true, bloom: false }, 'snow'), inWeather({ sway: 10 }, 'rain', 'storm')],
});

const fog = block('mist', 'Дымка над водой', 'Слабая морская дымка подсвечивает линии берега. Видимость и скорость задаются в редакторе.', [554, 504, 1143, 256], [
  group([
    path('M0 113 C127 62 223 42 356 59 C507 78 604 66 753 47 C900 28 1034 46 1143 96 C1012 116 894 121 754 134 C592 149 479 185 346 161 C241 140 114 137 0 113 Z', vertical(35, 179, '#a4bac100', '$mist', '#a4bac100')),
    trace('M37 121 C224 94 322 130 493 132 Q694 131 844 100 Q995 76 1120 100 M113 112 Q321 102 513 126', '$mist', 2, { opacity: .45 }),
  ], { transform: { x: '=sin(time*.18*speed)*31', y: '=sin(time*.11*speed)*7' }, opacity: '$density' }),
], {
  phase: 'motion', defaults: { mist: '#d3c7c594', density: .15, speed: .6 },
  controls: [color('mist', 'Оттенок'), slider('density', 'Плотность'), slider('speed', 'Перенос дымки', 0, 2, .05)],
  variants: [inSeason({ mist: '#b5c7d7a1' }, 'winter'), atTwilight({ mist: '#dfbfc2a1', density: .35 }), atNight({ mist: '#a0b7d38c', density: .3 }),
    inWeather({ density: .78 }, 'fog', 'rain', 'snow'), inWeather({ speed: 1.5, density: .67 }, 'storm')],
});

const gulls = block('gulls', 'Чайки над водой', 'Стая чаек с разной фазой взмахов над входом во фьорд.', [848, 391, 292, 113], [
  repeat(5, [group([
    { type: 'path', commands: [['M', -14, '=wing'], ['Q', -9, '=wing-4', -3, 0], ['L', 0, 3], ['L', 3, 0], ['Q', 9, '=wing-3', 15, '=wing'], ['Q', 8, '=wing+1', 4, 3], ['L', 1, 5], ['Q', -1, 5, -4, 3], ['Q', -8, '=wing+1', -14, '=wing'], ['Z']], fill: '$light', stroke: '$back', strokeWidth: 0.6 },
    trace('M-3 1 L0 3 L4 1', '$back', .8),
  ], { transform: { x: '=23+index*51+sin(time*.17+index)*12', y: '=33+index*7+sin(time*.85+index*2)*9', scaleX: '=1-index*.125', scaleY: '=1-index*.125', rotation: '=3*sin(time*.8+index)' } })]),
], {
  phase: 'motion', defaults: { light: '#e9e4dc', back: '#7b829c', flap: .79 },
  script: { wing: 'sin(time*5.7*flap)*5.5' },
  controls: [color('light', 'Оперение'), color('back', 'Тени на крыльях'), slider('flap', 'Темп взмахов', .2, 2.5, .05)],
  variants: [inSeason({ light: '#e8e9e8' }, 'winter'), atTwilight({ light: '#e9c7bc' }), atNight({ light: '#b3c1d5', back: '#728099', opacity: .63 }),
    inWeather({ opacity: .37, flap: 1.21 }, 'rain', 'storm', 'fog', 'snow')],
});

const precipitation = block('precipitation', 'Дождь и снег над путями', 'Два слоя осадков с вертикальной скоростью, ветром, разной плотностью и бликами у перрона.', [0, 0, 1920, 1080], [
  repeat(60, [circle('=mod(113.71*index+time*cross,2000)-40', '=mod(index*199.36+time*speed*(.64+mod(index,5)*.11),1152)-36', '=1+mod(index,6)*.32', '$color',
    { opacity: '=density*(.17+mod(index,5)*.095)', visible: '$flakes' }),
  line('=mod(153.44*index+time*cross*.68,2000)-40', '=mod(index*153.8+time*speed,1152)-36', '=mod(153.44*index+time*cross*.68,2000)-40+cross*.095', '=mod(index*153.8+time*speed,1152)-26+mod(index,6)*2.1', '$color', '=0.75+mod(index,4)*.3',
    { opacity: '=density*(.17+mod(index,5)*.09)', visible: '=!flakes' })]),
  repeat(48, [circle('=mod(197.64*index+time*cross*1.6,2000)-40', '=mod(index*97.83+time*speed*(.92+mod(index,7)*.10),1152)-36', '=1.1+mod(index,5)*.55', '$color',
  { opacity: '=density*(.27+mod(index,5)*.09)', visible: '$flakes' }),
  line('=mod(110.17*index+time*cross*.91,2000)-40', '=mod(index*188.6+time*speed*1.3,1152)-36', '=mod(110.17*index+time*cross*.91,2000)-40+cross*.143', '=mod(index*188.6+time*speed*1.3,1152)-22+mod(index,4)*3.2', '$color', 1.1,
    { opacity: '=density*(.23+mod(index,5)*.098)', visible: '=!flakes' })]),
], {
  phase: 'motion', defaults: { visible: false, color: '#edf2f2', density: .68, speed: 86, cross: -17, flakes: true },
  controls: [color('color', 'Цвет осадков'), slider('density', 'Плотность'), slider('speed', 'Скорость падения', 5, 550, 5), slider('cross', 'Перенос ветром', -190, 190, 2), toggle('flakes', 'Снег вместо дождя')],
  variants: [inSeason({ color: '#e1ecf3' }, 'winter'), atTwilight({ color: '#f0d7d2' }), atNight({ color: '#c4d4e5' }),
    inWeather({ visible: true, flakes: true }, 'snow'), inWeather({ visible: true, speed: 272, cross: 31, flakes: false, density: .55 }, 'rain'),
    inWeather({ visible: true, speed: 420, cross: -65, flakes: false, density: .86 }, 'storm')],
});

const cycle = 147;
const expressStart = 19;
const expressEnd = 45;
const freightStart = 95;
const freightEnd = 137;
const manualRide = 17.5;
const manualWindow = 46;
const expressPark = .49;
const nightPark = .37;
const signalPosition = { x: 68, y: 59, scaleX: .82, scaleY: .82 };

const signalInput = block('signal-input', 'Зона нажатия светофора', 'Принимает щелчок только при свободном ближнем пути.', signal.bounds, [], {
  phase: 'motion',
});

// Every reset happens between two offscreen positions. The manual train
// can finish during a scheduled express slot, in which case it remains at
// the platform until the scheduled cycle would also have reached the stop.
const holdForExpress = `mod(time-age,${cycle})<${expressStart}&&mod(time-age,${cycle})+${manualRide}>${expressStart}&&mod(time,${cycle})<${expressEnd}`;
const hold = (target, script) => ({ target, start: manualRide, end: manualWindow, script });
const progress = (target, start, end, from, to, ease) => action(target, start, end, { progress: from }, { progress: to }, ease);
const automaticExpress = (start, end, from, to, ease) => action('express', start, end, { scheduledPosition: from }, { scheduledPosition: to }, ease);
const manualExpress = (start, end, from, to, ease) => action('express', start, end, { manualPosition: from }, { manualPosition: to }, ease);

const scene = {
  version: 1,
  id: 'rail',
  title: 'Полустанок у фьорда',
  description: 'Платформа Северного мыса над фьордом. Щёлкните по входному светофору, чтобы отправить экспресс со свободного пути, или по вокзалу, чтобы зажечь его окна.',
  background: '#375778',
  layers: [
    layer(sky, 'sky'), layer(stars, 'stars'), layer(weatherSky, 'sky-details'), layer(fjord, 'fjord'),
    layer(mountains, 'mountains'), layer(coast, 'coast'), layer(fog, 'sea-mist'), layer(woodland, 'forest'), layer(gulls, 'gulls'),
    layer(lighthouse, 'lighthouse', { x: -40, y: -7, scaleX: .65, scaleY: .65 }),
    layer(embankment, 'embankment'), layer(wires, 'wires'), layer(platform, 'platform'),
    layer(station, 'station'), layer(shelter, 'shelter'),
    layer(lights, 'left-lamp', { x: -1065, y: -6, scaleX: .81, scaleY: .81 }),
    layer(lights, 'east-lamp', { x: 319, y: 7 }),
    layer(passenger, 'traveler', { x: 6, y: 5, scaleX: .76, scaleY: .76 }),
    layer(passenger, 'traveler-two', { x: 261, y: 11, scaleX: .68, scaleY: .68, params: { coat: '#946e7e', scarf: '#d9bc9c' } }),
    layer(cargo, 'cargo', { x: -44, y: -13, scaleX: .78, scaleY: .78 }),
    { block: 'rail-line', id: 'track-distant', name: 'Путь 2 · у платформы', x: 133, y: 114, scaleX: 5.68, scaleY: 4.4,
      params: { startY: 2, bendA: -7, bendB: 0, endY: 5, gauge: 7, ballast: '#53556a', ties: '#8b777d', steel: '#939ca9' } },
    { block: 'train-night', id: 'night-train', name: 'Ночной поезд · путь 2', parent: 'track-distant',
      params: { mode: 'manual', progress: .37, course: 'west', cars: 3, bodyColor: '#4f7381', stripe: '#d4ba91', roof: '#8298a7', parallel: false, closedFog: false } },
    { block: 'train-steam', id: 'steam-train', name: 'Паровоз · путь 2', parent: 'track-distant',
      params: { mode: 'manual', progress: 0, visible: false, course: 'east', cars: 2, bodyColor: '#a26c5e', stripe: '#d8a57e', roof: '#7d8b94', parallel: false, closedFog: false } },
    { block: 'rail-line', id: 'track-main', name: 'Путь 1 · ближний', x: 139, y: 240, scaleX: 5.79, scaleY: 5.64,
      params: { startY: 6, bendA: 7, bendB: -16, endY: -2, gauge: 7, ballast: '#515269', ties: '#846d70', steel: '#9c9ead' } },
    { block: 'train-express', id: 'express', name: 'Красный экспресс · путь 1', parent: 'track-main',
      params: { mode: 'manual', progress: expressPark, scheduledPosition: -1, manualPosition: -1, course: 'east', cars: 4, bodyColor: '#b64752', stripe: '#efc391', carriage: '#873e59', roof: '#bb8d94', parallel: false, closedFog: false },
      script: { progress: 'manualPosition>=0?manualPosition:scheduledPosition>=0?scheduledPosition:progress' } },
    { block: 'train-freight', id: 'freight-train', name: 'Грузовой · путь 1', parent: 'track-main',
      params: { mode: 'manual', progress: 0, visible: false, course: 'west', cars: 5, bodyColor: '#a58b73', stripe: '#e1b572', roof: '#b68e87', parallel: false, closedFog: false } },
    layer(signal, 'signal', signalPosition),
    layer(signalInput, 'signal-input', { ...signalPosition, locked: true, params: { interlock: 0 }, script: {
      phaseTime: `mod(time,${cycle})`,
      visible: `!interlock&&(phaseTime<${expressStart}||(phaseTime>=${expressEnd}&&phaseTime<=${freightStart-manualRide})||phaseTime>=${freightEnd})`,
    } }),
    layer(brush, 'foreground-left', { x: -70, y: 28, scaleX: 1.02, scaleY: 1.02 }),
    layer(brush, 'foreground-right', { x: 1507, y: 35, scaleX: 1.13, scaleY: 1.13, rotation: -5 }),
    layer(precipitation, 'weather'),
  ],
  events: [
    event('express-departure', 'Отправление экспресса', cycle, expressEnd - expressStart, expressStart, [
      action('signal', 0, 1.6, { open: 0 }, { open: 1 }, 'smooth'),
      action('signal', 1.6, 9.6, { open: 1 }, { open: 1 }),
      action('signal', 9.6, 11.6, { open: 1 }, { open: 0 }, 'smooth'),
      automaticExpress(1, 11.6, expressPark, 1, 'in'),
      automaticExpress(11.6, 13.5, 1, 1),
      automaticExpress(13.5, 26, 0, expressPark, 'out'),
    ]),
    event('steam-passage', 'Паровоз приходит на второй путь', cycle, 35, 54, [
      progress('night-train', 0, 8, nightPark, 1, 'in'),
      progress('night-train', 8, 24.9, 1, 1),
      progress('steam-train', 8.6, 24.3, 0, 1),
      action('steam-train', 8.6, 24.3, { visible: true }, { visible: true }),
      progress('night-train', 24.9, 35, 0, nightPark, 'out'),
    ]),
    event('freight-passage', 'Товарный поезд идёт вдоль берега', cycle, freightEnd - freightStart, freightStart, [
      automaticExpress(0, 9, expressPark, 1, 'in'),
      automaticExpress(9, 30.5, 1, 1),
      progress('freight-train', 9.6, 29.8, 0, 1),
      action('freight-train', 9.6, 29.8, { visible: true }, { visible: true }),
      automaticExpress(30.5, 42, 0, expressPark, 'out'),
    ]),
    { ...event('green-signal', 'Открыть сигнал для экспресса', 0, manualWindow, 0, [
      action('signal-input', 0, manualRide, { interlock: 1 }, { interlock: 1 }),
      action('signal', 0, .7, { open: 0 }, { open: 1 }, 'smooth'),
      action('signal', .7, 7.5, { open: 1 }, { open: 1 }),
      action('signal', 7.5, 9, { open: 1 }, { open: 0 }, 'smooth'),
      manualExpress(0, .7, expressPark, expressPark),
      manualExpress(.7, 8.5, expressPark, 1, 'in'),
      manualExpress(8.5, 9.5, 1, 1),
      manualExpress(9.5, manualRide, 0, expressPark, 'out'),
      hold('express', { manualPosition: `${holdForExpress}?${expressPark}:-1`, progress: String(expressPark) }),
      hold('signal-input', { interlock: holdForExpress }),
      hold('signal', { open: `${holdForExpress}?0:open` }),
    ]), trigger: 'click', source: 'signal-input' },
    { ...event('station-lights', 'Нажатие зажигает окна вокзала', 0, 9, 0, [
      action('station', 0, 1.1, { lamps: .32 }, { lamps: 1 }, 'out'),
      action('station', 1.1, 7, { lamps: 1 }, { lamps: 1 }),
      action('station', 7, 9, { lamps: 1 }, { lamps: .75 }, 'smooth'),
      action('shelter', 0, 7.5, { lamps: .32 }, { lamps: .94 }, 'pulse'),
    ]), trigger: 'click', source: 'station' },
  ],
};

const blocks = [sky, weatherSky, stars, fjord, mountains, coast, woodland, embankment, platform, station,
  shelter, lights, signal, signalInput, wires, passenger, cargo, lighthouse, brush, fog, gulls, precipitation];
module.exports = { blocks, scene };

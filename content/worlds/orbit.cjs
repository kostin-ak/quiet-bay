'use strict';

const {
  path, rect, ellipse, circle, group, repeat, label, trace, linear, vertical, radial, glow, transform,
  color, slider, atNight, atTwilight, inWeather, inSeason, maker, random, layer, action, event,
} = require('./drawing.cjs');

const block = maker('orbit');
const sky = block('sky', 'Межпланетная ночь', 'Глубокое небо с рассеянным светом над горизонтом.', [0, 0, 1920, 1080], [
  rect(0, 0, 1920, 1080, vertical(0, 1080, '$zenith', '$mid', '$horizon')),
  rect(0, 0, 1920, 1080, radial(1505, 785, 1505, 785, 1120, [[0, '$scattered'], [1, '#00000000']])),
  rect(0, 0, 1920, 1080, radial(270, 110, 270, 110, 900, [[0, '#312a5549'], [1, '#00000000']])),
  rect(0, 0, 1920, 1080, radial(1090, 60, 1060, 70, 800, [[0, '#0309174f'], [1, '#00000000']])),
], {
  defaults: { zenith: '#070f24', mid: '#17344b', horizon: '#7f616d', scattered: '#99bfc774' },
  controls: [color('zenith', 'Зенит'), color('mid', 'Средняя зона'), color('horizon', 'Горизонт'), color('scattered', 'Рассеянный свет')],
  variants: [
    atNight({ zenith: '#030717', mid: '#0a1a34', horizon: '#303153', scattered: '#4285ab77' }),
    atTwilight({ zenith: '#11132e', mid: '#433350', horizon: '#aa716e', scattered: '#edb39c86' }),
    inSeason({ scattered: '#85afbda1' }, 'winter'),
    inWeather({ mid: '#253851', horizon: '#596076', scattered: '#8b90ac85' }, 'rain', 'storm', 'fog'),
  ],
});

const nebula = block('nebula', 'Пылевая туманность', 'Разрежённая туманность с тёмными прожилками и узким бирюзовым краем.', [0, 0, 1920, 810], [
  path('M0 151 C202 181 325 432 615 503 C949 585 1264 440 1518 421 C1679 409 1820 429 1920 410 L1920 565 C1716 576 1577 527 1358 566 C1033 622 730 711 429 616 C213 550 119 380 0 323 Z',
    vertical(161, 635, '#00000000', '$mist', '#00000000')),
  path('M0 223 C260 360 265 480 537 547 C837 622 1032 542 1233 555 C994 605 812 660 556 594 C286 526 224 393 0 281 Z',
    linear(0, 242, 1253, 560, [[0, '#00000000'], [0.34, '$edge'], [0.68, '#a18caa62'], [1, '#00000000']])),
  path('M-80 286 C252 369 345 519 585 554 C945 610 1115 505 1432 500 C1629 493 1829 531 1960 490 C1739 556 1633 534 1444 523 C1132 517 925 634 570 576 C365 541 242 410 -80 297 Z',
    linear(0, 300, 1940, 514, [[0, '#25314500'], [0.31, '#25314599'], [0.62, '#090e244f'], [1, '#090e2400']])),
  trace('M171 336 C320 423 350 495 537 540 S817 558 988 552 M362 463 C473 538 592 545 680 551 M1240 549 C1532 504 1687 575 1873 539', '$edge', 1.5, { opacity: 0.26 }),
], {
  defaults: { mist: '#446983a0', edge: '#71a7b3b0' },
  controls: [color('mist', 'Пылевые облака'), color('edge', 'Подсвеченный край')],
  variants: [atNight({ mist: '#423f838d', edge: '#746cafa0' }), atTwilight({ mist: '#a15f8770', edge: '#ad829fbb' }),
    inSeason({ edge: '#72c1cb9c' }, 'winter'), inWeather({ opacity: 0.54 }, 'clouds', 'fog', 'storm')],
});

const starPoints = random(63018);
const flecks = Array.from({ length: 142 }, () => {
  const x = Math.round(starPoints() * 1918 + 1);
  const y = Math.round(starPoints() ** 1.25 * 768 + 2);
  const strength = starPoints();
  return circle(x, y, Number((0.42 + strength ** 3 * 1.5).toFixed(2)),
    strength > 0.89 ? '$bright' : strength > 0.55 ? '#a4ccd9' : '#b5c6e0',
    { opacity: Number((0.2 + strength * 0.66).toFixed(2)) });
});
function sparkle(x, y, size, phase) {
  return group([
    glow(0, 0, size * 4.1, '#b7e5ff47'),
    path(`M${-size} 0 Q0 -0.75 0 ${-size * 1.45} Q0.75 0 ${size} 0 Q0.75 0 0 ${size * 1.45} Q0 0.75 ${-size} 0 Z`, '$bright'),
    circle(0, 0, 1.2, '#fff3d8'),
  ], { transform: transform(x, y), opacity: `=0.56+0.38*(0.5+0.5*sin(time*0.68+${phase}))*twinkle` });
}
const stars = block('stars', 'Навигационные звёзды', 'Поле звёзд с редкими лучистыми ориентирами и мягким мерцанием.', [0, 0, 1920, 770], [
  ...flecks,
  sparkle(145, 137, 5, 1), sparkle(497, 259, 4, 5), sparkle(655, 134, 5.4, 3), sparkle(845, 231, 3.2, 1),
  sparkle(1572, 84, 5.1, 0), sparkle(1769, 215, 8, 2), sparkle(1785, 464, 4.7, 6), sparkle(375, 526, 5.2, 8),
], {
  defaults: { bright: '#d1f6f7', twinkle: 0.8 },
  controls: [color('bright', 'Цвет крупных звёзд'), slider('twinkle', 'Мерцание')],
  variants: [atNight({ bright: '#e5f7ff' }), atTwilight({ opacity: 0.64 }), inSeason({ bright: '#b5e3fc' }, 'winter'),
    inWeather({ opacity: 0.33 }, 'fog', 'storm', 'snow')],
});

const planetX = 695;
const planetY = 338;
const planetRadius = 302;
const litGlobe = circle(planetX, planetY, planetRadius, null);
const ringTransform = { x: planetX, y: planetY, rotation: '$tilt' };

function arc(radius, depth, isFront) {
  return `M${-radius} 0 A${radius} ${depth} 0 0 ${isFront ? 0 : 1} ${radius} 0`;
}

function ringBand(outer, outerDepth, inner, innerDepth, isFront, fill) {
  return path(`${arc(outer, outerDepth, isFront)} L${inner} 0 A${inner} ${innerDepth} 0 0 ${isFront ? 1 : 0} ${-inner} 0 Z`, fill);
}

const ringLight = () => linear(-655, 0, 657, 0, [[0, '#c6e2ec00'], [0.13, '#a8d1dc77'], [0.38, '$rings'], [0.62, '$rings'], [0.89, '#e5b3ab78'], [1, '#c6e2ec00']]);
function rings(front) {
  const mainBand = [
    ringBand(677, 134, 375, 80, front, linear(-680, 0, 675, 0, [[0, '#7b9fa300'], [0.17, '#78a4bb87'], [0.4, '#a4d5d9bb'], [0.7, '#c1a8b7b0'], [0.89, '#cb8f9a77'], [1, '#d7afb400']])),
    ringBand(653, 128, 588, 116, front, ringLight()),
    ringBand(568, 111, 505, 99, front, linear(-650, 0, 650, 0, [[0, '#5e668b00'], [0.2, '#90a9cc7a'], [0.55, '#f2c7ca9e'], [0.8, '#b79fc077'], [1, '#5e668b00']])),
    ringBand(489, 96, 453, 89, front, ringLight()),
    ringBand(442, 88, 396, 81, front, linear(-640, 0, 640, 0, [[0, '#8c8db600'], [0.49, '#e5daecb8'], [0.78, '#98c0cd96'], [1, '#8c8db600']])),
    ...Array.from({ length: 33 }, (_, i) => {
      const radius = 390 + i * 8.6;
      return trace(arc(radius, 80.4 + i * 1.64, front), ringLight(), i % 4 === 0 ? 1.1 : 0.45, { opacity: i % 4 === 0 ? 0.55 : 0.74 });
    }),
  ];
  if (front) {
    mainBand.push(trace(arc(653, 128, true), linear(-650, 0, 655, 0, [[0, '#e4faff00'], [0.38, '#ebfaf2ba'], [0.72, '#ffd4adcc'], [1, '#ffd4ad00']]), 2.4));
  }
  return group(mainBand, { transform: ringTransform, opacity: front ? 1 : 0.7 });
}

const planet = block('leviathan', 'Левиафан', 'Газовый гигант с ледяными кольцами, полосами облаков и полярным вихрем.', [505, 42, 1380, 688], [
  glow(695, 338, 348, '#b6d2ffaa', { opacity: 0.45 }),
  rings(false),
  group([
    circle(695, 338, 304, radial(544, 152, 667, 336, 396, [[0, '$lit'], [0.31, '$cloudTop'], [0.63, '$cloudLow'], [0.86, '#805d7f'], [1, '$shadow']])),
    group([
      path('M286 173 C435 94 581 99 752 170 C909 235 1001 179 1104 208 L1116 244 C975 246 900 265 754 213 C581 151 446 133 288 228 Z', '#a8d6dd98'),
      path('M280 200 C455 128 588 133 730 190 C841 233 941 264 1108 226 L1110 241 C935 287 837 256 734 217 C584 166 457 163 274 230 Z', '#e3ece283'),
      path('M281 265 C448 197 598 198 752 254 C900 309 995 311 1114 277 L1118 305 C973 356 861 338 724 292 C576 238 449 234 271 305 Z', '#3b768bad'),
      path('M286 291 C455 222 600 241 743 286 C905 337 976 334 1110 301 L1110 315 C972 358 886 349 744 307 C600 263 466 255 278 323 Z', '#b9c9c781'),
      path('M296 323 C479 282 581 279 699 318 C854 372 948 405 1123 348 L1123 372 C904 437 819 394 680 355 C556 319 470 319 287 361 Z', '#efc39f86'),
      path('M281 383 C472 317 577 334 710 373 C844 413 929 457 1109 385 L1125 424 C963 498 830 454 692 418 C520 374 429 390 269 421 Z', '#9d4f716b'),
      path('M282 424 C476 377 576 391 696 428 C867 486 943 482 1111 435 L1113 449 C922 515 829 499 689 461 C546 423 453 412 277 458 Z', '#d2a4b7a3'),
      path('M295 480 C467 434 565 454 703 488 C836 523 954 541 1117 486 L1119 501 C950 570 799 555 680 523 C553 487 455 470 275 532 Z', '#afb3d270'),
      path('M316 533 C468 486 563 496 701 538 C855 585 937 576 1082 524 L1095 552 C968 624 820 626 687 588 C550 550 453 541 300 585 Z', '#66678bb1'),
      ...Array.from({ length: 24 }, (_, i) => {
        const y = 93 + 22 * i;
        const drift = Math.round(Math.sin(i * 3.86) * 28);
        return trace(`M287 ${y + 22} C470 ${y - 57 + drift} 586 ${y - 17} 731 ${y + 31} S944 ${y + 69 + drift} 1103 ${y + 13}`,
          i % 3 ? '#e5e9e9a1' : '#514460bf', i % 5 === 0 ? 2 : 0.8, { opacity: 0.25 + 0.1 * (i % 4) });
      }),
      group([
        path('M-77 -1 C-47 -25 17 -24 54 -11 C88 0 73 16 28 22 C-24 30 -60 10 -77 -1 Z', '#b1778d7a'),
        trace('M-54 1 C-33 -14 18 -15 44 -7 C71 2 52 13 20 14 C-10 15 -37 11 -43 4 C-49 -4 -21 -8 3 -8 C22 -8 34 -3 31 1 C29 5 7 7 -6 3', '#f7d8bbd4', 2.2),
        trace('M-77 -7 C-44 -28 13 -27 52 -17 C85 -8 86 8 60 17 C26 29 -15 24 -29 17', '#d6acb4ab', 1.4),
        trace('M-86 7 C-68 5 -72 -5 -84 -7 M51 -29 C78 -23 98 -9 95 3', '#e1c4cba3'),
      ], { transform: transform(634, 498, 1.12, 0.93, 18) }),
    ], { transform: { x: '=sin(time*drift)*6', y: '=sin(time*drift*0.43)*3' }, opacity: 0.84 }),
    circle(695, 338, 304, linear(475, 109, 949, 585, [[0, '#c2eadb18'], [0.32, '#18274300'], [0.62, '#30274741'], [0.89, '#221a3797'], [1, '$shadow']])),
  ], { clip: litGlobe }),
  circle(695, 338, 302.7, null, { stroke: linear(460, 106, 963, 598, [[0, '#e2fbf6df'], [0.51, '#aae6e590'], [0.68, '#c5b7d870'], [1, '#888ab550']]), strokeWidth: 3 }),
  trace('M418 230 A302 302 0 0 1 677 36', '#e3fbf9a9', 2.5),
  rings(true),
], {
  defaults: { lit: '#e1e9d4', cloudTop: '#a3c6c3', cloudLow: '#c38c97', shadow: '#24223f', rings: '#d5e5e6b0', tilt: -17, drift: 0.036 },
  controls: [color('lit', 'Светлая сторона'), color('cloudTop', 'Верхние облака'), color('cloudLow', 'Нижние облака'), color('shadow', 'Тень'), color('rings', 'Лёд колец'), slider('tilt', 'Наклон колец', -30, -5, 1), slider('drift', 'Дрейф облаков', 0, 0.2, 0.01)],
  variants: [atNight({ lit: '#b0ccd4', cloudTop: '#6f9db2', cloudLow: '#877ba2', shadow: '#152441', rings: '#a2cde7ad' }),
    atTwilight({ lit: '#f5e1ca', cloudTop: '#a0b9be', cloudLow: '#d1929d', shadow: '#332543', rings: '#f4cfc89e' }),
    inSeason({ rings: '#bdebf4a1', cloudLow: '#998aa0' }, 'winter'), inWeather({ opacity: 0.77 }, 'fog', 'storm')],
});

const moon = block('moonlet', 'Затенённый спутник', 'Небольшой ледяной спутник с серпом и ударными кратерами.', [252, 166, 152, 152], [
  glow(76, 76, 74, '#9ccfe77b', { opacity: 0.56 }),
  group([
    circle(76, 76, 49, radial(47, 42, 77, 81, 57, [[0, '$surface'], [0.38, '#89b6c8'], [0.79, '#3f5b77'], [1, '#14243e']])),
    ellipse(81, 64, 24, 13, '#43587570', { transform: { rotation: -22, originX: 81, originY: 64 } }),
    ellipse(79, 63, 24, 13, null, { stroke: '#adc9d77c', strokeWidth: 1.1, transform: { rotation: -22, originX: 79, originY: 63 } }),
    ellipse(59, 90, 14, 8, '#3f557390', { transform: { rotation: 19, originX: 59, originY: 90 } }),
    trace('M47 87 Q59 78 71 91 M54 51 Q59 44 66 48 M90 96 Q97 90 106 94 M40 71 Q56 59 59 47', '#d4e4db99', 1.1),
    path('M96 17 C56 46 65 96 114 125 L152 122 L154 10 Z', linear(65, 50, 124, 92, [[0, '#14233b00'], [0.36, '#17233bb8'], [0.78, '#111e37e8'], [1, '#111c2c']])),
  ], { clip: circle(76, 76, 49, null) }),
  trace('M30 91 A49 49 0 0 1 81 27', '$surface', 1.4),
], {
  defaults: { surface: '#c2eadf' },
  controls: [color('surface', 'Свет серпа')],
  variants: [atNight({ surface: '#8fc7e8' }), atTwilight({ surface: '#f3cec2' }), inSeason({ surface: '#bfedfc' }, 'winter'),
    inWeather({ opacity: 0.61 }, 'clouds', 'fog', 'storm')],
});

const horizon = block('horizon', 'Сумеречный хребет', 'Два яруса близких голых гор, с дымкой между силуэтами.', [0, 590, 1920, 490], [
  rect(0, 50, 1920, 270, vertical(50, 320, '#00000000', '$air', '#00000000')),
  path('M0 183 L64 177 L148 126 L199 145 L256 173 L375 156 L486 195 L555 176 L643 110 L701 127 L737 121 L875 159 L921 143 L990 87 L1062 97 L1131 136 L1247 123 L1417 155 L1493 144 L1585 107 L1646 103 L1683 125 L1756 110 L1810 129 L1920 121 L1920 490 L0 490 Z', vertical(90, 482, '$far', '#2a2b47', '#20253e')),
  path('M64 177 L148 126 L198 146 L153 145 L128 162 L169 165 L141 178 Z M555 176 L643 110 L701 127 L737 121 L681 146 L648 132 L618 158 L642 165 L592 180 Z M921 143 L990 87 L1062 97 L1012 105 L981 129 L1042 122 L1027 137 Z M1493 144 L1585 107 L1646 103 L1620 116 L1577 120 L1554 142 Z', '$face', { opacity: 0.52 }),
  path('M0 213 L117 253 L192 223 L276 253 L343 223 L371 231 L438 213 L558 234 L654 205 L705 235 L796 225 L863 245 L943 214 L1017 220 L1060 208 L1146 241 L1235 228 L1395 242 L1519 209 L1626 226 L1693 192 L1762 202 L1806 174 L1883 166 L1920 175 L1920 490 L0 490 Z', vertical(187, 490, '$near', '#15243d')),
  path('M343 223 L371 231 L438 213 L558 234 L444 229 L421 241 L384 240 Z M943 214 L1017 220 L1060 208 L1146 241 L1047 229 L988 228 Z M1519 209 L1626 226 L1693 192 L1762 202 L1806 174 L1883 166 L1827 185 L1814 194 L1740 222 L1692 215 L1663 235 L1625 237 Z', '$face', { opacity: 0.25 }),
  trace('M0 245 L105 262 L200 245 L310 275 L508 243 M545 247 L660 221 L705 242 L791 241 M1220 242 L1379 250 L1490 234 L1515 221 M1714 233 L1763 220 L1849 191 L1920 189', '$air', 1.3, { opacity: 0.61 }),
  path('M0 273 C240 238 458 253 630 266 C941 290 1296 257 1499 251 C1696 244 1817 276 1920 260 L1920 324 C1687 347 1549 302 1319 318 C989 340 727 352 489 319 C216 290 112 314 0 314 Z', vertical(247, 350, '#00000000', '$air', '#00000000'), { opacity: 0.46 }),
], {
  defaults: { air: '#a3c1cd79', far: '#666c97', near: '#344967', face: '#adb2c2' },
  controls: [color('air', 'Дымка'), color('far', 'Дальний склон'), color('near', 'Ближний склон'), color('face', 'Каменные грани')],
  variants: [atNight({ air: '#536fa980', far: '#3b4973', near: '#273857', face: '#8b9cc0' }), atTwilight({ air: '#d6a7b19c', far: '#88647f', near: '#514565', face: '#c4a0b3' }),
    inWeather({ air: '#aabae391', face: '#7e92b7' }, 'fog', 'rain', 'storm'), inSeason({ face: '#afcae2' }, 'winter')],
});

const shelf = block('shelf', 'Базальтовое плато', 'Ступенчатый разлом с многослойным камнем и освещённой кромкой.', [0, 823, 1920, 257], [
  path('M0 52 L117 37 L169 44 L195 30 L358 20 L431 27 L517 13 L628 22 L700 9 L799 24 L883 26 L984 74 L1138 94 L1283 148 L1461 151 L1530 138 L1719 166 L1825 149 L1920 172 L1920 257 L0 257 Z', vertical(9, 257, '$edge', '$surface', '#181d36')),
  path('M0 67 L110 49 L180 54 L244 36 L360 35 L448 39 L531 27 L585 41 L726 26 L879 42 L945 74 L1035 95 L1147 105 L1283 157 L1452 163 L1556 154 L1722 180 L1817 167 L1920 183 L1920 257 L0 257 Z', vertical(30, 257, '$surface', '$rock', '#14162b')),
  path('M0 112 L148 98 L231 105 L325 81 L465 90 L541 71 L611 84 L739 65 L885 85 L942 108 L1046 115 L1165 135 L1259 174 L1414 198 L1505 192 L1658 216 L1778 198 L1920 231 L1920 257 L0 257 Z', vertical(70, 257, '$rock', '#181a31')),
  path('M0 160 L136 140 L265 153 L476 117 L571 132 L674 111 L736 120 L860 100 L991 138 L1109 150 L1212 169 L1256 197 L1192 179 L1066 175 L998 155 L857 128 L729 143 L669 133 L571 158 L479 146 L331 163 L249 179 L152 158 L0 180 Z', '$edge', { opacity: 0.21 }),
  path('M100 121 L180 110 L249 116 L288 106 L246 128 L174 124 Z M347 165 L409 148 L499 145 L435 173 Z M754 103 L838 86 L930 107 L876 111 L838 103 Z M996 127 L1097 141 L1135 155 L1057 151 Z M1471 201 L1534 195 L1638 211 L1577 212 Z', '#a69db278', { opacity: 0.3 }),
  path('M0 224 L73 209 L143 223 L239 216 L348 228 L467 207 L526 220 L729 191 L810 208 L929 195 L1029 221 L1110 224 L1220 242 L1440 257 L0 257 Z', '#130f24a6'),
  trace('M0 52 L117 37 L169 44 L195 30 L358 20 L431 27 L517 13 L628 22 L700 9 L799 24 L883 26 L984 74 L1138 94 L1283 148 M148 98 L231 105 L325 81 L465 90 L541 71 L611 84 L739 65 L885 85', '$edge', 1.7, { opacity: 0.72 }),
  trace('M5 195 L159 180 L275 194 L397 174 M535 173 L612 164 L712 175 L877 147 L986 173 M1041 195 L1170 209 L1252 232 M1567 177 L1729 189 L1813 180', '#b0a7c7ad', 1.15, { opacity: 0.3 }),
], {
  defaults: { surface: '#45415f', edge: '#94849f', rock: '#2c2d4d' },
  controls: [color('surface', 'Верхнее плато'), color('edge', 'Кромка'), color('rock', 'Разлом')],
  variants: [atNight({ surface: '#313657', edge: '#68769b', rock: '#25294a' }), atTwilight({ surface: '#534162', edge: '#b28b9b', rock: '#3e324f' }),
    inSeason({ edge: '#adbbc4' }, 'winter'), inWeather({ surface: '#3a3b54', edge: '#7a7d99' }, 'snow', 'rain', 'storm')],
});

const station = block('station', 'Обсерватория «Меридиан»', 'Астрометрическая станция с центральным куполом, гермошлюзами и реакторными окнами.', [171, 608, 530, 254], [
  ellipse(266, 242, 260, 12, '#100f26b5'),
  path('M101 226 L114 242 H461 L485 223 L452 211 H123 Z', '#131b31'),
  path('M125 204 H144 L153 242 H128 Z M197 209 H208 L207 243 H194 Z M342 210 H354 L360 243 H338 Z M443 205 H457 L471 240 H453 Z', '#293349'),
  trace('M130 218 L140 241 M203 222 L203 241 M348 218 L352 241 M452 221 L465 242', '#9d9bb4a8', 2.2),
  path('M27 166 L82 144 H477 L522 163 L507 200 L463 229 H83 L29 205 Z', vertical(141, 228, '$ceramic', '$steel', '#384361')),
  path('M27 166 L82 144 H477 L522 163 L482 176 H66 Z', linear(27, 159, 522, 168, [[0, '$steel'], [0.43, '$ceramic'], [1, '#8e91ab']])),
  path('M55 180 L83 170 H471 L504 180 L493 202 L452 217 H89 L55 202 Z', '#1d293f'),
  path('M66 183 L94 175 H460 L491 184 L483 196 L449 208 H90 L66 199 Z', vertical(180, 214, '#17243e', '#293c58')),
  path('M112 149 L136 116 H415 L455 149 L431 199 H130 Z', vertical(116, 199, '$ceramic', '$steel', '#474c69')),
  path('M145 119 L174 103 L216 96 H339 L409 121 L387 134 H153 Z', '$ceramic'),
  path('M148 139 L172 130 H394 L416 140 L405 167 L387 178 H169 L148 164 Z', '#243148'),
  path('M155 140 L178 135 H389 L409 141 L402 160 L386 166 H172 L155 161 Z', vertical(135, 167, '#28354d', '#406970', '$lamps')),
  path('M213 161 L220 132 H229 L223 165 Z M279 133 H286 V166 H279 Z M340 133 H348 L361 165 H352 Z', '#1c273f'),
  trace('M28 166 L81 144 H118 M453 144 H477 L522 163 M29 205 L83 229 H463 L507 200 M134 118 L171 105 M153 136 L174 131 H389', '#e7d6c6b3', 1.5),
  path('M181 115 C185 64 218 31 277 30 C330 29 363 62 376 115 L350 131 H202 Z', vertical(29, 131, '$ceramic', '#a9bdc6', '$steel', '#5a6781')),
  path('M205 102 C212 59 238 41 277 40 C311 40 345 64 357 101 L331 112 H226 Z', radial(245, 58, 282, 85, 80, [[0, '#8be3dfb2'], [0.41, '#466a88'], [0.85, '#252e50'], [1, '#18253a']])),
  path('M220 88 C238 54 273 48 314 62 C283 62 262 66 242 86 Z', '#b1f2e79b'),
  trace('M182 114 C188 61 227 24 277 30 C334 27 368 64 376 115 M208 106 Q223 52 274 42 M241 111 Q249 57 275 43 M327 111 Q309 53 280 43 M350 103 Q327 54 283 43 M204 78 Q272 50 354 79 M194 94 Q259 82 366 96', '#cbd3dca8', 1.5),
  path('M200 119 L227 111 H332 L356 119 L347 132 H207 Z', '#2d4161'),
  trace('M223 125 H336', '$lamps', 2, { opacity: '$energy' }),
  repeat(11, [rect('=83+index*12', 187, 7, 4, '$lamps', { radius: 1 }), rect('=342+index*12', 187, 7, 4, '$lamps', { radius: 1 })], { opacity: '$energy' }),
  repeat(7, [rect('=248+index*7', 192, 3, 10, '#768396', { radius: 1 })]),
  path('M113 220 L119 202 L138 201 L147 220 Z M407 220 L414 200 L435 200 L448 220 Z', '#1c283b'),
  rect(126, 201, 12, 4, '#faac82', { radius: 1 }), rect(419, 201, 12, 4, '#faac82', { radius: 1 }),
  label(249, 183, 'MERIDIAN', 8, '#d7e4ee', { fontFamily: 'monospace' }),
  trace('M272 29 L272 13 L281 13 L281 30 M277 13 L277 4', '#b5c3c9', 1.8),
  group([glow(277, 6, 15, '#ffa263c7'), circle(277, 6, 2.7, '$lamps')], { opacity: '=0.35+0.65*energy*pow(0.5+0.5*sin(time*3),3)' }),
  glow(269, 166, 72, '#adfff555', { opacity: '$energy' }),
], {
  defaults: { ceramic: '#d3c3b4', steel: '#77879f', lamps: '#b5f6e1', energy: 0.88 },
  controls: [color('ceramic', 'Панели'), color('steel', 'Каркас'), color('lamps', 'Огни'), slider('energy', 'Мощность подсветки')],
  variants: [atNight({ ceramic: '#8a94ae', steel: '#566580', lamps: '#8effe4', energy: 1 }), atTwilight({ ceramic: '#dfb7a4', steel: '#7b7f9d', lamps: '#ffe5ae' }),
    inSeason({ ceramic: '#c4d2d6' }, 'winter'), inWeather({ energy: 0.65, ceramic: '#a4a8b7' }, 'storm', 'snow')],
});

const antenna = block('antenna', 'Дальняя связь', 'Поворотная решётчатая параболическая антенна с маяком.', [82, 678, 170, 190], [
  ellipse(76, 182, 59, 7, '#14172ecb'),
  path('M50 178 L65 165 H90 L105 181 H53 Z M66 166 L72 96 H84 L93 167 Z', vertical(95, 188, '$metal', '#34445d')),
  trace('M71 103 L85 112 L70 126 L88 139 L67 152 L89 165 M60 177 H94', '#a8b1c2', 1.4),
  circle(78, 99, 11, '#455471', { stroke: '#c1c4cf', strokeWidth: 2 }),
  group([
    path('M-54 -38 Q-42 6 0 32 Q45 19 75 -27 Q17 1 -54 -38 Z', vertical(-40, 35, '$metal', '#586887', '#3c4964')),
    path('M-54 -38 Q-18 -62 35 -52 Q60 -47 75 -27 Q17 2 -54 -38 Z', linear(-55, -34, 75, -32, [[0, '#8199aa'], [0.55, '#3c516f'], [1, '#202a44']]), { stroke: '$metal', strokeWidth: 2 }),
    trace('M-51 -38 Q11 -24 72 -27 M-41 -45 Q14 -31 60 -37 M-30 -49 Q19 -38 48 -46 M-37 -29 Q-6 -50 24 -53 M-17 -22 Q16 -43 43 -49 M5 -18 Q36 -31 57 -41 M-43 -28 Q-22 8 0 32 M70 -24 Q24 18 0 32', '#b4c3ce85', 0.9),
    trace('M-48 -36 L16 -61 L67 -29 M16 -61 L5 -18', '$metal', 2),
    rect(12, -65, 9, 7, '#172c46', { radius: 1, stroke: '$metal' }),
    circle(17, -63, 2, '$signal'),
    glow(17, -63, 11, '#abd2ff93', { opacity: '=0.3+0.5*pow(0.5+0.5*sin(time*2.7),4)' }),
  ], { transform: { x: 78, y: 80, rotation: '=tilt+3*sin(time*scan)' } }),
], {
  phase: 'motion',
  defaults: { metal: '#b2c3cd', signal: '#e8ab85', tilt: -15, scan: 0.21 },
  controls: [color('metal', 'Отражатель'), color('signal', 'Маяк'), slider('tilt', 'Наклон', -25, 25, 1), slider('scan', 'Скорость слежения', 0, 0.6, 0.03)],
  variants: [atNight({ metal: '#7894b9', signal: '#b1ebfa' }), atTwilight({ metal: '#cbadba' }), inSeason({ metal: '#a7c6db' }, 'winter'),
    inWeather({ scan: 0.05, signal: '#ffb28e' }, 'storm', 'snow')],
});

const array = block('array', 'Солнечная ферма', 'Модуль из двух наклонных панелей с ячеистой сеткой.', [614, 764, 238, 92], [
  ellipse(116, 82, 112, 7, '#11172eb2'),
  trace('M42 54 L34 82 L43 81 L58 50 M151 55 L145 83 L157 82 L165 55 M92 50 L97 76 M197 50 L206 76', '#98a7be', 2.8),
  ...[0, 114].map((x) => group([
    path('M7 56 L39 17 H113 L87 56 Z', linear(17, 26, 95, 56, [[0, '$rim'], [0.94, '$panel']])),
    path('M13 53 L41 20 H108 L86 53 Z', linear(25, 15, 65, 58, [[0, '$panel'], [0.5, '#263f6a'], [0.96, '#172641']])),
    trace('M26 53 L51 20 M37 53 L61 20 M49 53 L72 20 M60 53 L82 20 M72 53 L93 20 M84 53 L104 20 M34 28 H101 M26 37 H95 M20 45 H89', '$rim', 0.65, { opacity: 0.67 }),
    trace('M7 56 H87 L113 17 M11 55 L39 17 H110', '$rim', 1.3),
  ], { transform: transform(x, 0) })),
], {
  defaults: { rim: '#bbc8cd', panel: '#5c84aa' },
  controls: [color('rim', 'Рамка'), color('panel', 'Фотоэлементы')],
  variants: [atNight({ rim: '#7a8aa8', panel: '#3d587d' }), atTwilight({ panel: '#987b9b' }), inSeason({ rim: '#dce4e5' }, 'winter'),
    inWeather({ panel: '#475a80' }, 'clouds', 'fog', 'rain', 'storm', 'snow')],
});

const beacon = block('marker', 'Огни посадочной полосы', 'Перспективный ряд сигнальных стоек с волной подсветки.', [540, 853, 540, 94], [
  repeat(7, [group([
    ellipse(0, 18, 19, 3, '#121a30b7'),
    path('M-13 18 L-7 12 L-5 0 H5 L7 12 L13 18 Z', vertical(0, 18, '#b8a7ae', '#344858')),
    rect(-8, -4, 16, 5, '#27394d', { radius: 1 }),
    group([glow(0, -4, 24, '#ffd7a587'), rect(-6, -6, 12, 4, '$signal', { radius: 1 })], { opacity: '=strength*(0.6+0.4*pow(0.5+0.5*sin(time*3.1-index*0.8),4))' }),
  ], { transform: { x: '=21+index*81', y: '=16+ratio*ratio*55', scaleX: '=0.38+ratio*0.62', scaleY: '=0.38+ratio*0.62' } })]),
], {
  phase: 'motion',
  defaults: { signal: '#ffd7a7', strength: 0.92 },
  controls: [color('signal', 'Огни'), slider('strength', 'Яркость')],
  variants: [atNight({ signal: '#9cfbee', strength: 1 }), atTwilight({ signal: '#ffd6bd' }), inSeason({ signal: '#d3eeff' }, 'winter'),
    inWeather({ strength: 0.74, signal: '#ffc28b' }, 'fog', 'storm', 'snow')],
});

const shuttle = block('shuttle', 'Челнок «Ибис»', 'Курьерский челнок с жилой кабиной, боковыми двигателями и регулируемым следом.', [1223, 703, 389, 113], [
  group([
    path('M3 62 C68 48 97 55 155 43 L192 51 L200 68 C132 65 74 75 4 67 Z', linear(7, 60, 200, 61, [[0, '#81dfff00'], [0.5, '#70b5ff5a'], [0.88, '$exhaust'], [1, '#e3feffc8']]), { opacity: '$thrust' }),
    trace('M13 66 C76 64 120 62 163 57 M53 71 L167 66 M66 57 L169 53', '$exhaust', 1.2, { opacity: '$thrust' }),
    ellipse(217, 85, 66, 6, '#111c30ae', { opacity: 0.45 }),
    path('M135 57 L164 36 L205 32 L233 10 L263 12 L245 35 L303 38 L354 48 L384 62 L371 72 L320 80 L294 80 L276 93 L237 94 L249 77 L192 78 L169 69 Z', vertical(12, 94, '$hull', '#b5bccb', '#677d99', '#303f63')),
    path('M151 58 L196 59 L230 48 L315 49 L368 59 L384 62 L371 72 L306 78 H194 L169 69 Z', linear(144, 60, 374, 73, [[0, '#334362'], [0.4, '#637a98'], [0.82, '$hull'], [1, '#dbd8cb']])),
    path('M189 57 L221 34 L272 27 L307 32 L340 48 L302 54 L241 52 L222 59 Z', vertical(27, 59, '$hull', '#a0a9bc', '#596f8c')),
    path('M255 35 L277 31 L304 35 L326 45 L303 49 H269 Z', linear(252, 32, 323, 45, [[0, '#192944'], [0.28, '#315878'], [0.86, '#78b8c5'], [1, '#b9f4e3']])),
    trace('M277 32 L288 47 M301 35 L307 46 M224 55 L249 55 M192 60 L211 60', '#d2edf1a9', 1),
    path('M150 55 L166 42 L196 40 L225 48 L226 59 L203 70 L169 70 L147 63 Z', vertical(40, 70, '#adadb9', '#586e8b', '#2a3d60')),
    path('M154 47 L170 45 L180 50 L181 62 L166 66 L148 62 L148 53 Z', '#273f61'),
    path('M152 52 L163 50 L174 52 V61 L162 63 L151 60 Z', '$exhaust', { opacity: '=0.5+0.43*thrust' }),
    trace('M185 48 L199 49 L214 53 M190 63 L205 62 M237 14 L249 14 L234 31 M248 87 L274 87 L291 77', '$hull', 1.4),
    path('M224 59 L238 57 L264 58 L272 61 L271 63 L233 63 Z M317 57 L335 57 L348 61 L329 62 Z', '$stripe'),
    trace('M221 69 H266 M282 69 H301 M322 68 L352 64 M248 75 H286', '#243953', 1.55),
    circle(367, 63, 2, '#fff3d4'),
    circle(247, 87, 2.3, '#fb9b85', { opacity: '=0.45+0.55*pow(0.5+0.5*sin(time*4),5)' }),
    glow(164, 57, 27, '#77dbff8c', { opacity: '$thrust' }),
    label(278, 64, 'IBIS', 6.5, '#14243a', { fontFamily: 'monospace' }),
  ], { transform: { y: '=sin(time*drift)*3', rotation: '=sin(time*drift*0.7)*1.4', originX: 268, originY: 62 } }),
], {
  phase: 'motion',
  defaults: { hull: '#ecd6ba', exhaust: '#9deaff', stripe: '#c48181', thrust: 0.72, drift: 0.65 },
  controls: [color('hull', 'Обшивка'), color('exhaust', 'След'), color('stripe', 'Полоса на корпусе'), slider('thrust', 'Мощность двигателей'), slider('drift', 'Колебание', 0, 3, 0.1)],
  variants: [atNight({ hull: '#9cb2c9', exhaust: '#9ef8ff', thrust: 0.9 }), atTwilight({ hull: '#f5c5a5', stripe: '#9f677f' }),
    inSeason({ hull: '#c0d8e5' }, 'winter'), inWeather({ thrust: 0.57, drift: 1.1 }, 'storm', 'snow')],
});

const relay = block('relay', 'Ретранслятор', 'Малый орбитальный аппарат с раскрытыми батареями.', [1622, 423, 133, 85], [
  group([
    path('M4 35 L42 21 L54 42 L15 56 Z M79 29 L118 15 L131 36 L93 50 Z', vertical(15, 54, '$panels', '#516093', '#263959'), { stroke: '#a7bdd3', strokeWidth: 1.6 }),
    trace('M8 42 L45 28 M13 49 L49 35 M16 31 L26 51 M28 27 L38 47 M83 36 L122 22 M87 43 L125 29 M92 24 L105 46 M106 19 L117 41', '#bfd9eb8a', 1),
    trace('M48 36 L62 39 M75 40 L86 36 M65 25 L61 13 L54 8 M61 14 L69 8', '#86a3bd', 2.3),
    path('M55 31 L64 25 L76 29 L83 40 L78 54 L64 57 L54 49 Z', vertical(23, 55, '#d4c7b4', '#5c718d'), { stroke: '#adb2c2', strokeWidth: 1 }),
    path('M61 49 Q69 37 84 39 Q89 45 83 56 Q70 64 61 49 Z', '#627b99', { stroke: '#c4d3df', strokeWidth: 1.25 }),
    trace('M63 48 Q74 45 84 40 M71 48 L81 33', '#d0e0e0', 1.25),
    circle(79, 33, 2.25, '$lamp'),
    glow(80, 33, 14, '#b9eaff98', { opacity: '=0.25+0.75*pow(0.5+0.5*sin(time*3.3),6)' }),
  ], { transform: { rotation: '=sin(time*0.2)*7', originX: 66, originY: 41 } }),
], {
  phase: 'motion', defaults: { panels: '#679fb5', lamp: '#c7ffff' },
  controls: [color('panels', 'Солнечные батареи'), color('lamp', 'Сигнальный огонь')],
  variants: [atNight({ panels: '#514d79', lamp: '#93f3f5' }), atTwilight({ panels: '#8e799c' }), inSeason({ panels: '#7198b8' }, 'winter'), inWeather({ opacity: 0.52 }, 'fog', 'storm')],
});

const meteor = block('meteor', 'Метеорный след', 'Короткая светящаяся полоса с тонкой россыпью за головной частью.', [485, 134, 420, 72], [
  group([
    path('M4 38 C175 28 226 27 386 31 L401 36 L392 41 C241 44 175 36 4 39 Z', linear(4, 39, 401, 36, [[0, '#d7f0ff00'], [0.65, '#c2daee46'], [1, '$light']])),
    trace('M81 38 C214 34 326 38 397 36', linear(80, 37, 397, 36, [[0, '#d7f0ff00'], [1, '#ffffff']] ), 1.1),
    trace('M183 29 Q316 33 379 35 M223 46 Q308 40 366 39', '$light', 0.85, { opacity: 0.4 }),
    glow(399, 36, 20, '#a8d7ffb0'), circle(399, 36, 2.8, '#fff7de'),
  ], { transform: { rotation: '$angle', originX: 210, originY: 36 } }),
], {
  phase: 'motion', defaults: { angle: 18, light: '#afd8f6' },
  controls: [color('light', 'Цвет следа'), slider('angle', 'Направление', -180, 180, 1)],
  variants: [atNight({ light: '#bce6ff' }), atTwilight({ light: '#fbd4c8' }), inSeason({ light: '#aac6ff' }, 'winter'),
    inWeather({ light: '#bbc8dc' }, 'rain', 'storm', 'fog', 'snow')],
});

const dust = block('dust', 'Подсвеченная пыль', 'Дрейфующее облако минеральной пыли над низиной.', [813, 809, 1107, 225], [
  group([
    path('M8 143 C140 90 310 79 451 113 C578 151 737 146 902 108 C995 86 1071 87 1200 97 L1200 185 C1007 174 943 183 891 196 C738 222 602 216 474 190 C275 154 126 186 8 143 Z', vertical(76, 214, '#9daab900', '$haze', '#9daab900')),
    trace('M82 138 Q249 110 404 134 T721 165 T1068 119 M490 167 Q791 212 1021 147', '$haze', 3.2, { opacity: 0.35 }),
    repeat(38, [circle('=32+index*27.3+sin(index*13.97)*21', '=139+sin(index*4.8+time*0.9)*17', '=0.6+0.7*abs(sin(index*1.73))', '$haze', { opacity: '=0.18+0.6*pow(0.5+0.5*sin(time*1.2+index*8.6),2)' })]),
  ], { transform: { x: '=16*sin(time*0.15)+gustShift*clamp(crosswind/9,-1,1)', y: '=8*sin(time*0.19)' }, opacity: '=clamp(density+gustShift*.004)' }),
], {
  phase: 'motion', defaults: { haze: '#9daab999', density: 0.32, gustShift: 0 },
  controls: [color('haze', 'Оттенок пыли'), slider('density', 'Плотность')],
  variants: [atNight({ haze: '#6ba1cd89', density: 0.27 }), atTwilight({ haze: '#dfada98e' }), inSeason({ haze: '#a4bbc8a1' }, 'winter'),
    inWeather({ density: 0.84 }, 'fog', 'storm', 'snow')],
});

const stationInput = block('station-input', 'Зона связи со станцией', 'Принимает следующий вызов после пролёта курьера.', station.bounds, [], { phase: 'motion' });
const blocks = [sky, nebula, stars, planet, moon, horizon, shelf, station, antenna, array, beacon, shuttle, relay, meteor, dust, stationInput];
const scene = {
  version: 1,
  id: 'orbit',
  title: 'Орбита Левиафана',
  background: '#0a1227',
  layers: [
    layer(sky, 'sky'), layer(nebula, 'nebula'), layer(stars, 'stars'), layer(moon, 'moon'), layer(planet, 'planet'),
    layer(relay, 'relay', { scaleX: 0.65, scaleY: 0.65, opacity: 0.76, y: -27 }),
    layer(meteor, 'meteor', { opacity: 0 }), layer(horizon, 'horizon'), layer(shelf, 'shelf'),
    layer(dust, 'dust'), layer(station, 'station'), layer(antenna, 'antenna'), layer(array, 'array'),
    layer(beacon, 'beacon'), layer(shuttle, 'shuttle', { x: -67, y: -46, scaleX: 0.92, scaleY: 0.92 }),
    layer(shuttle, 'courier', { x: -930, y: -240, scaleX: 0.28, scaleY: 0.28, opacity: 0, params: { thrust: 0.64 } }),
    layer(shuttle, 'signal-courier', { x: -1580, y: -406, scaleX: 0.34, scaleY: 0.34, opacity: 0 }),
    layer(stationInput, 'station-input', { locked: true }),
  ],
  events: [
    { ...event('call-courier', 'Вызвать курьера с орбиты', 0, 12, 0, [
      action('station-input', 0, 12, { visible: false }, { visible: false }),
      action('antenna', 0, 2.3, { tilt: -15 }, { tilt: 23 }, 'smooth'),
      action('antenna', 2.3, 10.1, { tilt: 23 }, { tilt: -15 }, 'smooth'),
      action('station', 0, 7, { lamps: '#82c6dc', energy: .74 }, { lamps: '#ffd180', energy: 1 }, 'pulse'),
      action('beacon', 0, 12, { strength: .75 }, { strength: 1 }, 'pulse'),
      { target:'signal-courier', start:0, end:12, script:{
        x:'-1580+age*195', y:'-406+155*sin(age*0.26)', rotation:'12*cos(age*0.262)',
        scaleX:'.34+.22*sin(age*0.262)', scaleY:'.34+.22*sin(age*0.262)', opacity:'1', thrust:'.87'
      } },
    ]), trigger:'click', source:'station-input' },
    event('approach', 'Челнок заходит на посадку', 135, 38, 6, [
      action('shuttle', 0, 17, { x: -67, y: -46, rotation: 0 }, { x: 805, y: 17, rotation: 3 }, 'in'),
      action('shuttle', 20, 38, { x: -1660, y: -78, rotation: 1 }, { x: -67, y: -46, rotation: 0 }, 'out'),
      action('shuttle', 17, 20, { x: 805, y: 17 }, { x: 805, y: 17 }),
      action('shuttle', 0, 38, {}, { thrust: 1 }, 'pulse'),
      action('beacon', 0, 38, {}, { strength: 1 }, 'pulse'),
    ]),
    event('crossing', 'Курьер над станцией', 102, 14, 33, [
      action('courier', 0, 14, { x: -1530, y: -228, opacity: .72 }, { x: 730, y: -260, opacity: .72 }),
    ], { weather: ['clear', 'clouds'] }),
    event('meteor-trail', 'Метеор между звёздами', 75, 4, 39, [
      action('meteor', 0, 4, { x: -16, y: -26 }, { x: 298, y: 74 }),
      action('meteor', 0, 0.6, { opacity: 0 }, { opacity: 0.95 }, 'smooth'),
      action('meteor', 0.78, 4, { opacity: 0.95 }, { opacity: 0 }, 'smooth'),
    ], { time: ['night', 'dusk'], weather: ['clear'] }),
    event('squall', 'Порыв пыли над плато', 51, 10, 12, [
      action('dust', 0, 10, { gustShift: 0 }, { gustShift: 66 }, 'pulse'),
      action('station', 1, 10, {}, { energy: 0.38 }, 'pulse'),
    ], { weather: ['storm', 'snow', 'fog'] }),
  ],
};

module.exports = { blocks, scene };

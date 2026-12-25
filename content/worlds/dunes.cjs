'use strict';

const {
  path, rect, ellipse, circle, group, repeat, trace, linear, vertical, radial, glow, transform,
  color, slider, toggle, atNight, atTwilight, inWeather, inSeason, maker, random, layer, action, event,
} = require('./drawing.cjs');

const block = maker('dunes');
const sky = block('sky', 'Небо над эргом', 'Минеральные оттенки неба над песчаным морем и свет от низкого солнца.', [0, 0, 1920, 1080], [
  rect(0, 0, 1920, 1080, vertical(0, 750, '$zenith', '$middle', '$horizon')),
  rect(0, 0, 1920, 740, radial(484, 300, 484, 300, 920, [[0, '$halo'], [0.58, '#ffffff00'], [1, '#ffffff00']])),
  rect(0, 0, 1920, 710, radial(1612, 4, 1612, 4, 1050, [[0, '#143b5e66'], [1, '#143b5e00']])),
], {
  defaults: { zenith: '#326575', middle: '#75a9a7', horizon: '#f3c591', halo: '#ffcd84d2' },
  controls: [color('zenith', 'Зенит'), color('middle', 'Средняя зона'), color('horizon', 'Горизонт'), color('halo', 'Ореол')],
  variants: [atNight({ zenith: '#111930', middle: '#293f59', horizon: '#616783', halo: '#989bc974' }),
    atTwilight({ zenith: '#3e5a80', middle: '#9694ac', horizon: '#f79b76', halo: '#ff9d6fbb' }),
    inSeason({ halo: '#ecd2a68e' }, 'winter'), inSeason({ horizon: '#f6bc83' }, 'summer'),
    inWeather({ zenith: '#4b596d', middle: '#878895', horizon: '#b7a59f', halo: '#f7be8497' }, 'rain', 'storm'),
    inWeather({ middle: '#a3a8a2', horizon: '#dac099', halo: '#f9ce9faf' }, 'fog', 'snow')],
});

const solar = block('celestial', 'Солнце над песками', 'Рассеянный солнечный диск, сменяемый луной после заката.', [308, 123, 364, 364], [
  glow(182, 182, 178, '$outer', { opacity: '$haloPower' }),
  glow(182, 182, 109, '$inner', { opacity: '$haloPower' }),
  circle(182, 182, 67, radial(163, 159, 180, 193, 77, [[0, '$light'], [0.54, '$light'], [1, '$rim']])),
  group([
    ellipse(198, 185, 36, 20, '#827fa776', { transform: { originX: 198, originY: 185, rotation: -22 } }),
    ellipse(148, 174, 13, 7, '#887ea55a'), ellipse(180, 216, 23, 9, '#827a9b5b'),
    trace('M160 163 Q169 152 183 153 M178 227 Q195 221 209 207 M202 173 Q216 167 224 174', '#f4e3e3ad', 2.2),
    path('M201 104 C169 145 169 213 221 251 L263 247 L276 106 Z', linear(162, 163, 239, 190, [[0, '#28354b00'], [0.4, '#29384aaf'], [0.92, '#27384bed']])),
  ], { visible: '$moon', clip: circle(182, 182, 67, null) }),
  circle(182, 182, 67.5, null, { stroke: '$light', strokeWidth: 1.2, opacity: 0.88 }),
], {
  defaults: { light: '#fff2c8', rim: '#ffd899', inner: '#ffe5a7b0', outer: '#ffd58aa0', haloPower: 1, moon: false },
  controls: [color('light', 'Ядро диска'), color('rim', 'Край диска'), color('inner', 'Ближний ореол'), color('outer', 'Дальний ореол'), slider('haloPower', 'Сила ореола'), toggle('moon', 'Лунный рельеф')],
  variants: [atTwilight({ y: 120, light: '#ffeead', rim: '#ffab7b', inner: '#ffc286dc', outer: '#ffb484b8' }),
    atNight({ x: 90, y: -82, light: '#f4e8d9', rim: '#c4b8cb', inner: '#c5c6e19c', outer: '#8aabc996', haloPower: 0.58, moon: true }),
    inSeason({ haloPower: 0.87 }, 'winter'), inWeather({ opacity: 0.52, haloPower: 0.74 }, 'rain', 'storm', 'fog', 'snow')],
});

const starRng = random(987124);
const stars = block('stars', 'Звёзды над караванным путём', 'Тонкое звёздное поле для ночного неба.', [0, 0, 1920, 450], [
  ...Array.from({ length: 92 }, (_, i) => circle(Math.round(starRng() * 1918 + 1), Math.round(starRng() ** 1.4 * 442 + 2),
    i % 13 ? Number((0.55 + starRng() * 0.67).toFixed(2)) : 1.8, '$star',
    { opacity: Number((0.23 + starRng() * 0.63).toFixed(2)) })),
  ...[[188, 117, 4.8], [582, 115, 3.8], [1012, 152, 4.6], [1456, 90, 5.3], [1775, 270, 3.8]].map(([x, y, size]) => group([
    glow(0, 0, size * 4, '#ccd9f77e'), path(`M${-size} 0 Q0 -0.5 0 ${-size * 1.25} Q0.5 0 ${size} 0 Q0.5 0 0 ${size * 1.25} Q0 0.5 ${-size} 0 Z`, '$star'),
  ], { transform: transform(x, y) })),
], {
  defaults: { visible: false, star: '#ebdfd9' },
  controls: [color('star', 'Цвет звёзд')],
  variants: [atNight({ visible: true }), atTwilight({ visible: true, opacity: 0.15 }), inSeason({ star: '#d8e6ff' }, 'winter'),
    inWeather({ opacity: 0.21 }, 'clouds', 'fog', 'rain', 'storm', 'snow')],
});

const clouds = block('clouds', 'Высокие облака над пустыней', 'Тонкие полосы облаков, тёплые у освещённого края и с прохладной тенью.', [0, 153, 1920, 360], [
  group([
    path('M-150 110 C34 130 127 108 258 123 C368 135 454 164 555 161 C480 179 384 159 275 148 C165 134 50 167 -149 143 Z', linear(-15, 105, 555, 158, [[0, '#d7d4be00'], [0.32, '$light'], [0.66, '$light'], [1, '#d7d4be00']])),
    path('M54 181 C159 155 206 174 288 168 C377 160 528 181 628 176 C534 198 411 177 292 188 C192 193 111 176 54 181 Z', linear(52, 181, 628, 176, [[0, '#eedabc00'], [0.35, '$light'], [0.62, '$light'], [1, '#eedabc00']])),
    path('M793 104 C892 84 931 95 1028 87 C1116 79 1206 98 1316 87 C1499 72 1636 84 1815 55 C1691 91 1572 100 1446 102 C1321 113 1224 124 1102 114 C968 104 919 120 793 104 Z', linear(789, 101, 1820, 56, [[0, '#f0d7b600'], [0.35, '$shade'], [0.63, '$light'], [1, '#f0d7b600']])),
    path('M1034 143 C1159 145 1231 121 1328 127 C1449 136 1530 122 1634 124 C1555 144 1451 148 1327 145 C1224 143 1149 159 1034 143 Z', linear(1034, 143, 1634, 124, [[0, '#f0d7b600'], [0.4, '$light'], [0.77, '$shade'], [1, '#f0d7b600']])),
    path('M1188 268 C1376 239 1470 251 1581 234 C1672 222 1800 227 1923 198 C1840 232 1716 247 1587 251 C1485 256 1417 270 1349 274 C1278 278 1234 272 1188 268 Z', linear(1184, 268, 1930, 214, [[0, '#f0d7b600'], [0.37, '$light'], [0.7, '$shade'], [1, '#f0d7b600']])),
    trace('M863 109 C1028 115 1087 87 1214 102 M1232 152 C1403 133 1469 154 1572 143 M79 185 Q201 186 247 192 T446 191 M1496 252 C1681 224 1743 254 1863 219', '$light', 1.6, { opacity: 0.65 }),
  ], { transform: { x: '=sin(time*0.047)*28', y: '=sin(time*0.037+1)*5' } }),
], {
  defaults: { light: '#f5dcbaa4', shade: '#8096ac9c' },
  controls: [color('light', 'Светлый край'), color('shade', 'Тень')],
  variants: [atNight({ light: '#8097b677', shade: '#68769b78' }), atTwilight({ light: '#ffd0abae', shade: '#bf8fa4a8' }),
    inSeason({ shade: '#91a4b39b' }, 'winter'), inWeather({ light: '#bfc0c6c8', shade: '#6f788cdd' }, 'clouds', 'rain', 'storm', 'fog', 'snow')],
});

const atlas = block('atlas', 'Скалы Атласа', 'Дальний горный хребет с полупрозрачными гранями над слоем пыли.', [0, 397, 1920, 349], [
  path('M0 94 L60 106 L126 89 L172 98 L231 66 L300 81 L380 61 L445 90 L532 63 L577 2 L626 18 L688 76 L773 96 L818 84 L894 109 L953 75 L1002 77 L1057 46 L1125 65 L1177 50 L1227 73 L1290 64 L1384 106 L1436 97 L1495 114 L1587 82 L1677 101 L1743 73 L1794 80 L1920 114 L1920 349 L0 349 Z', vertical(0, 263, '$upper', '$lower', '$dust')),
  path('M228 66 L300 81 L380 61 L445 90 L362 77 L341 94 L277 90 Z M532 63 L577 2 L626 18 L688 76 L617 38 L583 33 L570 63 L590 69 L552 82 Z M1002 77 L1057 46 L1125 65 L1177 50 L1227 73 L1143 72 L1114 89 L1069 65 L1037 83 Z M1587 82 L1677 101 L1743 73 L1794 80 L1777 89 L1749 89 L1714 103 L1662 111 Z', '$face', { opacity: 0.61 }),
  path('M0 135 L112 151 L194 120 L229 133 L341 112 L448 140 L564 114 L623 128 L661 107 L755 129 L898 114 L1010 128 L1105 105 L1144 116 L1249 111 L1389 151 L1482 128 L1568 143 L1661 117 L1762 106 L1849 123 L1920 112 L1920 349 L0 349 Z', vertical(108, 291, '$lower', '$dust', '#dcac8a00'), { opacity: 0.94 }),
  trace('M14 139 L108 152 L194 121 L234 135 L341 113 M446 142 L565 116 L622 129 L661 109 L755 130 M1067 127 L1106 106 L1145 117 L1250 112 M1597 138 L1661 117 L1762 107 L1849 124', '$face', 1.3, { opacity: 0.45 }),
  rect(0, 93, 1920, 237, vertical(93, 330, '#00000000', '$dust', '#00000000'), { opacity: 0.45 }),
], {
  defaults: { upper: '#8b8796', lower: '#b88e91', face: '#e2af9c', dust: '#e3b295' },
  controls: [color('upper', 'Вершины'), color('lower', 'Подножие'), color('face', 'Светлые грани'), color('dust', 'Пыль')],
  variants: [atNight({ upper: '#596681', lower: '#535a7b', face: '#a99ab1', dust: '#5d6483' }),
    atTwilight({ upper: '#8d7492', lower: '#b57e90', face: '#efb09d', dust: '#e6a491' }),
    inSeason({ face: '#e5c4ba' }, 'winter'), inWeather({ upper: '#7d788b', dust: '#b3a5a1', opacity: 0.74 }, 'rain', 'storm', 'fog', 'snow')],
});

const erg = block('erg', 'Дальнее песчаное море', 'Четыре перекрывающихся гребня с мягким рассеянием на дальнем плане.', [0, 510, 1920, 420], [
  path('M0 160 C154 127 205 70 370 34 C458 15 551 21 663 65 C725 90 881 108 995 92 C1127 74 1199 51 1306 48 C1461 45 1594 121 1738 108 C1823 100 1884 68 1920 51 L1920 420 L0 420 Z', vertical(24, 275, '$far', '$sand', '$shade')),
  path('M198 115 C270 65 323 48 370 34 C458 12 552 24 663 65 C755 105 857 114 995 92 C952 115 875 134 766 124 C615 110 548 60 435 55 C354 52 288 91 198 115 Z', linear(205, 87, 1000, 99, [[0, '#faf1c800'], [0.32, '$rim'], [0.69, '$sand'], [1, '#faf1c800']])),
  path('M0 78 C239 99 274 167 435 170 C554 172 662 121 815 96 C1013 64 1094 153 1266 174 C1388 189 1502 138 1608 120 C1735 98 1830 132 1920 163 L1920 420 L0 420 Z', vertical(85, 360, '$rim', '$sand', '$shade')),
  path('M0 79 C239 100 274 165 435 171 C559 173 651 124 814 96 C1011 65 1094 151 1266 175 C1384 191 1501 138 1608 121 C1725 99 1809 123 1920 164', null, { stroke: '$rim', strokeWidth: 2, opacity: 0.82 }),
  path('M0 141 C155 109 268 159 429 206 C565 247 648 233 770 197 C922 149 1021 120 1152 137 C1304 159 1371 254 1507 235 C1630 219 1745 168 1920 180 L1920 420 L0 420 Z', vertical(129, 342, '$sand', '$shade', '$low')),
  path('M771 197 C924 148 1020 120 1153 137 C1294 156 1366 239 1488 237 C1377 263 1268 215 1182 181 C1058 133 950 151 771 197 Z', '$rim', { opacity: 0.5 }),
  trace('M27 143 C188 130 242 164 391 202 M550 224 C710 231 827 179 954 156 M1191 166 C1359 208 1366 260 1558 229 M1613 220 C1776 171 1829 193 1915 192', '$far', 1.3, { opacity: 0.79 }),
], {
  defaults: { far: '#e3b482', rim: '#f4c989', sand: '#d99562', shade: '#be7761', low: '#a66b63' },
  controls: [color('far', 'Дальний песок'), color('rim', 'Гребни'), color('sand', 'Песок'), color('shade', 'Склоны'), color('low', 'Низина')],
  variants: [inSeason({ rim: '#eac799' }, 'winter'), inSeason({ rim: '#ffd093', sand: '#e09a61' }, 'summer'),
    atNight({ far: '#7885a1', rim: '#a495ae', sand: '#7f728e', shade: '#5e5979', low: '#494762' }),
    atTwilight({ far: '#e2a58c', rim: '#f3ba85', sand: '#ce916e', shade: '#b37170', low: '#96616f' }),
    inWeather({ far: '#c6a593', rim: '#d7b598', sand: '#bb957f' }, 'fog', 'rain', 'storm', 'snow')],
});

const rippleRng = random(547181);
const ridge = block('ridge', 'Гребень караванной дюны', 'Основная дюна с длинным острым гребнем и пологой стороной, покрытой песчаной рябью.', [0, 602, 1920, 478], [
  path('M0 209 C198 130 373 68 553 54 C795 36 968 112 1114 152 C1276 197 1412 150 1565 137 C1712 124 1826 160 1920 187 L1920 478 H0 Z', vertical(51, 478, '$sunlit', '$face', '$shade', '$dark')),
  path('M0 209 C198 130 373 68 553 54 C795 36 968 112 1114 152 C1276 197 1412 150 1565 137 C1712 124 1826 160 1920 187 C1745 169 1644 153 1543 160 C1340 175 1259 231 1057 183 C867 138 747 68 554 77 C373 84 244 140 0 221 Z',
    linear(0, 198, 1920, 184, [[0, '$rim'], [0.35, '$rim'], [0.58, '$pale'], [0.7, '#c58a7000'], [0.88, '$pale'], [1, '#c58a7000']])),
  path('M0 228 C158 171 278 138 403 127 C612 101 804 160 970 240 C1152 326 1305 327 1521 262 C1730 199 1807 227 1920 242 L1920 478 H0 Z', vertical(130, 478, '#34264000', '$shade', '$dark'), { opacity: 0.58 }),
  path('M0 341 C143 294 302 226 467 218 C674 208 826 289 994 329 C1132 361 1246 356 1391 338 C1568 317 1750 275 1920 308 L1920 478 H0 Z', vertical(216, 475, '#1f203400', '$dark'), { opacity: 0.7 }),
  trace('M0 209 C198 130 373 68 553 54 C795 36 968 112 1114 152 C1276 197 1412 150 1565 137 C1712 124 1826 160 1920 187', '$rim', 2.2, { opacity: 0.93 }),
  group(Array.from({ length: 51 }, (_, i) => {
    const x = Math.round(rippleRng() * 1100 - 20);
    const y = Math.round(124 + rippleRng() * 295 + Math.max(x - 750, 0) * 0.14);
    const width = 32 + Math.round(rippleRng() * 150);
    return trace(`M${x} ${y} q${Math.round(width * 0.4)} -${5 + i % 16} ${width} -${i % 7}`, i % 3 ? '$ripple' : '$rim', i % 5 ? 1 : 1.7, { opacity: 0.12 + (i % 6) * 0.054 });
  }), { clip: path('M0 209 C198 130 373 68 553 54 C795 36 968 112 1114 152 L1259 478 H0 Z', null) }),
  trace('M14 314 C189 254 346 212 539 237 C671 254 754 284 813 307 M111 345 C320 278 477 241 664 285 M27 374 C217 311 373 282 516 313 M155 396 C290 355 376 347 524 366', '$ripple', 1.6, { opacity: 0.68 }),
], {
  defaults: { sunlit: '#f3bd83', face: '#cc865d', shade: '#a86761', dark: '#68434f', rim: '#ffd5a0', pale: '#f4b286', ripple: '#f1aa78' },
  controls: [color('sunlit', 'Светлый песок'), color('face', 'Склон'), color('shade', 'Тень'), color('dark', 'Низина'), color('rim', 'Гребень'), color('ripple', 'Песчаная рябь')],
  variants: [inSeason({ sunlit: '#eac092', pale: '#efbb91' }, 'winter'), inSeason({ sunlit: '#ffbf78', ripple: '#efab6e' }, 'summer'),
    atNight({ sunlit: '#95849b', face: '#746781', shade: '#53516d', dark: '#37384d', rim: '#b7a7bd', pale: '#a18aa7', ripple: '#afa0b9' }),
    atTwilight({ sunlit: '#f4ba86', face: '#cb8166', shade: '#aa6365', dark: '#653f56', rim: '#ffd19b', pale: '#efab8f', ripple: '#ec9c7d' }),
    inWeather({ pale: '#cfac9b', rim: '#d2ab92', face: '#ad816f' }, 'fog', 'rain', 'storm', 'snow')],
});

const pool = block('spring', 'Изумрудный источник', 'Караванный колодец с береговыми террасами, камнями и движением отражений.', [1050, 772, 870, 308], [
  path('M-54 279 C18 166 57 112 205 94 C306 81 266 50 384 40 C470 32 515 11 601 32 C697 54 740 30 870 64 L870 308 H-54 Z', vertical(40, 309, '$bank', '#867262b9', '#53405000')),
  path('M47 186 C85 151 151 122 236 114 C349 104 274 64 392 58 C481 55 525 33 606 54 C697 76 775 45 870 82 L870 256 C744 247 697 240 591 253 C435 269 367 235 297 241 C176 254 109 236 47 186 Z', vertical(51, 253, '$ledge', '#9c8465', '#5b5855')),
  path('M73 184 C157 137 208 134 272 126 C337 118 316 86 397 80 C492 73 527 57 608 71 C706 89 777 66 870 92 L870 227 C770 218 699 212 602 226 C479 245 389 215 302 226 C196 239 108 220 73 184 Z', vertical(70, 235, '$waterRim', '$deep', '$waterRim')),
  path('M95 187 C204 149 265 173 323 147 C371 126 316 99 408 91 C489 84 536 69 599 80 C681 94 775 83 870 108 L870 119 C777 97 695 106 593 93 C510 83 488 104 414 105 C346 109 389 145 333 160 C274 181 163 162 95 187 Z', '$waterRim', { opacity: 0.88 }),
  path('M100 185 C196 186 219 185 273 179 C361 169 360 149 409 143 C502 132 547 159 637 145 C705 134 789 130 870 147 L870 164 C796 150 716 154 640 167 C548 182 514 153 413 162 C354 170 345 194 268 202 C182 210 124 199 100 185 Z', linear(92, 176, 875, 157, [[0, '#ffffff00'], [0.27, '$reflect'], [0.7, '$reflect'], [1, '#ffffff00']]), { opacity: 0.65 }),
  trace('M47 186 C85 151 151 122 236 114 C349 104 274 64 392 58 C481 55 525 33 606 54 C697 76 775 45 870 82 M73 184 C157 137 208 134 272 126 C337 118 316 86 397 80 C492 73 527 57 608 71 C706 89 777 66 870 92 M104 213 Q197 247 302 226 T543 231 Q646 226 714 221', '$ledge', 1.65, { opacity: 0.85 }),
  trace('M277 128 Q299 125 312 119 Q329 113 328 103 M392 79 L432 76 L463 73 M489 229 Q555 232 607 223 M148 220 Q188 230 229 229 Q263 232 283 228 M707 96 Q743 92 785 98 M518 169 Q563 176 617 169', '#c4f1cb9b', 1.1),
  group([
    ...Array.from({ length: 28 }, (_, i) => {
      const x = 170 + (i * 131) % 661;
      const y = 114 + (i * 29) % 100;
      const len = 17 + (i * 17) % 73;
      return trace(`M${x} ${y} q${Math.round(len * 0.46)} ${i % 3 - 1} ${len} -${i % 4}`, '$reflect', 0.75 + i % 3 * 0.35,
        { opacity: `=glitter*(0.2+0.65*pow(0.5+0.5*sin(time*0.9+${i * 1.29}),3))`, transform: { x: `=4*sin(time*0.4+${i})` } });
    }),
  ], { clip: path('M147 171 C201 145 280 150 320 126 C368 95 358 98 418 93 C526 77 553 73 607 87 C692 103 742 87 870 112 L870 207 C747 198 677 192 610 214 C492 236 396 198 301 215 C244 222 173 215 137 191 Z', null) }),
  path('M109 243 l21 -9 36 7 11 9 -67 3 Z M744 237 l20 -8 40 4 20 9 -63 5 Z M369 257 l12 -11 29 -6 21 14 -18 10 -32 1 Z M505 273 l23 -8 29 3 19 8 -8 8 -42 -2 Z', '#5d4c50'),
  trace('M109 243 l21 -9 36 7 M744 237 l20 -8 40 4 M369 257 l12 -11 29 -6 M505 273 l23 -8 29 3', '$ledge', 2, { opacity: 0.64 }),
  ...[[149, 240, 0.66], [263, 232, 0.9], [338, 243, 0.71], [461, 254, 1.04], [601, 243, 0.66], [717, 230, 0.8], [790, 231, 0.55], [842, 247, 0.88], [366, 83, 0.55], [469, 74, 0.53]].map(([x, y, scale], index) => group([
    ellipse(0, 0, 19, 3.2, '#4d555e56'),
    path('M-3 0 Q-16 -23 -25 -21 Q-17 -12 -10 0 Z M0 1 Q-8 -11 -8 -29 Q-2 -24 3 1 Z M3 1 Q8 -18 15 -26 Q13 -14 9 2 Z M8 3 Q18 -14 25 -15 Q19 -5 15 3 Z', '$reed'),
    trace('M-8 -1 Q-9 -18 -21 -19 M2 0 Q2 -19 -6 -26 M4 0 Q7 -11 15 -22 M11 1 Q15 -8 23 -12', '$ledge', 0.82, { opacity: 0.62 }),
  ], { transform: { x, y, scaleX: scale, scaleY: scale, rotation: `=sin(time*0.8+${index})*${index % 2 + 1.5}` } })),
], {
  phase: 'motion',
  defaults: { bank: '#c19e77', ledge: '#e0b989', waterRim: '#67a292', deep: '#28676c', reflect: '#b0ddbd', reed: '#75835e', glitter: 0.71 },
  controls: [color('bank', 'Берег'), color('ledge', 'Песчаная кромка'), color('waterRim', 'Мелководье'), color('deep', 'Глубокая вода'), color('reflect', 'Отражения'), color('reed', 'Прибрежная трава'), slider('glitter', 'Блики')],
  variants: [atNight({ bank: '#6f606f', ledge: '#8b8296', waterRim: '#477684', deep: '#254d62', reflect: '#9ab4c3', reed: '#586e74', glitter: 0.53 }),
    atTwilight({ bank: '#bf8f77', ledge: '#e4ad85', waterRim: '#689d89', deep: '#326771', reflect: '#e4d3a7' }),
    inSeason({ reflect: '#c8e3cc', waterRim: '#699a99' }, 'winter'), inWeather({ glitter: 0.36, deep: '#456d70' }, 'clouds', 'fog', 'rain', 'storm', 'snow')],
});

function ksarHouse(x, y, w, h, style = {}) {
  const top = 14;
  const face = style.side || '$stucco';
  const crenels = `M0 ${top} ` + Array.from({ length: 5 }, (_, i) => {
    const edge = Math.round(i * w / 5);
    const tooth = Math.round((i + 0.52) * w / 5);
    return `H${edge} V8 H${tooth} V${top} `;
  }).join('') + `H${w} V${h} H0 Z`;
  const right = `M${w} ${top} L${w + 17} 7 V${h - 9} L${w} ${h} Z`;
  const arch = (px, py, size, stretch) => group([
    path('M0 22 V11 Q0 5 7 0 Q14 5 14 11 V22 Z', '$shade', { stroke: '$trim', strokeWidth: 0.85 }),
    path('M2 21 V11 Q2 7 7 3 Q12 7 12 11 V21 Z', '$lamps', { opacity: '$light' }),
  ], { transform: transform(px, py, size, stretch) });
  const niches = style.gate ? [arch(w * 0.4, h - 49, 1.53, 2.2), arch(w * 0.2, 32, 0.6, 0.68), arch(w * 0.65, 32, 0.6, 0.68)]
    : [arch(w * 0.15, 33, 0.56, 0.7), arch(w * 0.46, 34, 0.52, 0.62), arch(w * 0.73, 33, 0.51, 0.7)];
  const ornaments = Array.from({ length: 6 }, (_, i) => {
    const px = Math.round(5 + i * (w - 15) / 5);
    return `M${px - 2} 26 l2.5 -3 2.5 3 -2.5 3 Z`;
  }).join(' ');
  return group([
    path(right, vertical(8, h, '$clay', '$shadow')),
    path(crenels, vertical(10, h, face, '$clay')),
    trace(`M0 ${top + 8} H${w} l17 -7 M0 ${top + 10} H${w} l17 -7 M2 ${h - 7} H${w - 2}`, '$trim', 1.4, { opacity: 0.69 }),
    path(ornaments, '$shade', { opacity: 0.48 }),
    ...niches,
    trace(`M4 ${Math.round(h * 0.75)} h11 m3 4 h13 m${Math.max(3, w - 42)} -12 h12 M${w - 14} ${h - 12} h8`, '$shadow', 0.95, { opacity: 0.66 }),
    trace(`M${w + 5} 27 l8 -4 M${w + 5} ${h - 19} l8 -4`, '$trim', 1, { opacity: 0.35 }),
  ], { transform: transform(x, y) });
}

const ksar = block('ksar', 'Глинобитный ксар', 'Укреплённое поселение над источником с башнями, арками и стеной из сырцового кирпича.', [1237, 597, 564, 224], [
  path('M0 196 L29 181 L99 169 L152 143 L249 151 L316 130 L384 129 L435 142 L494 146 L552 175 L564 199 L463 214 L214 221 L31 216 Z', vertical(142, 223, '$trim', '$ground', '#75585e')),
  ksarHouse(317, 23, 55, 121), ksarHouse(275, 62, 54, 105), ksarHouse(216, 39, 67, 117),
  ksarHouse(374, 54, 57, 91), ksarHouse(419, 76, 64, 82), ksarHouse(158, 70, 60, 98),
  ksarHouse(442, 104, 49, 62), ksarHouse(105, 99, 68, 77),
  path('M172 132 L208 121 H321 L353 130 L436 127 V178 L352 190 H153 Z', vertical(123, 191, '$stucco', '$clay')),
  trace('M161 141 L207 132 L320 131 L353 143 L436 136 M164 151 L208 142 H317 L353 154 L435 146', '$trim', 1.8, { opacity: 0.73 }),
  ksarHouse(197, 116, 55, 81), ksarHouse(257, 99, 81, 105, { gate: true }), ksarHouse(343, 105, 59, 90),
  ksarHouse(75, 120, 59, 70), ksarHouse(411, 129, 55, 62), ksarHouse(16, 144, 48, 57),
  path('M282 204 L311 204 L344 215 L269 215 Z M270 215 L343 215 L363 220 L252 221 Z', '$trim', { opacity: 0.52 }),
  trace('M119 193 L163 192 L196 199 M344 202 L369 201 L391 196 M431 193 L489 185 L543 193 M25 203 L72 200', '$trim', 1.4, { opacity: 0.65 }),
  path('M347 35 V8 H350 V33 Z M350 8 Q361 13 370 9 V19 Q362 24 350 18 Z', '#a96d68'),
  glow(296, 188, 42, '#ffc8956e', { opacity: '$light' }),
], {
  defaults: { stucco: '#e4b38a', clay: '#b76f56', shadow: '#8b5a56', shade: '#614450', trim: '#f0d0a6', ground: '#ac866e', lamps: '#ffd7a0', light: 0.19 },
  controls: [color('stucco', 'Штукатурка'), color('clay', 'Кирпич'), color('shadow', 'Теневые стены'), color('trim', 'Орнамент'), color('lamps', 'Свет в окнах'), slider('light', 'Яркость окон')],
  variants: [inSeason({ stucco: '#ddba99' }, 'winter'), atNight({ stucco: '#8e7c8e', clay: '#635466', shadow: '#504762', trim: '#ab94a4', ground: '#69596a', lamps: '#ffd2a5', light: 0.91 }),
    atTwilight({ stucco: '#e9a47f', clay: '#b36b62', shadow: '#88505f', lamps: '#ffd7a2', light: 0.61 }),
    inWeather({ stucco: '#bfa48c', clay: '#997761', light: 0.46 }, 'storm', 'rain', 'snow', 'fog')],
});

const fronds = [
  ['M1 0 C-35 -25 -64 -19 -91 8 C-59 -6 -37 -5 -11 5 Q-3 6 1 0 Z', 'M-85 4 C-56 -12 -32 -11 -3 2'],
  ['M1 -1 C-47 -33 -67 -15 -73 -3 C-58 -10 -40 -12 -21 -7 L-13 -2 Z', 'M-67 -6 C-43 -17 -28 -15 1 0'],
  ['M-1 0 C-29 -40 -57 -48 -81 -37 C-50 -40 -26 -18 -14 -3 Z', 'M-74 -37 C-50 -39 -25 -19 -4 -1'],
  ['M0 -1 C-21 -48 -28 -50 -57 -64 C-45 -43 -30 -25 -10 -2 Z', 'M-52 -60 C-38 -45 -22 -23 -6 -5'],
  ['M0 0 C-4 -46 0 -75 18 -86 C11 -61 11 -33 7 -7 Z', 'M16 -80 C8 -55 6 -29 3 -5'],
  ['M0 1 C7 -32 41 -56 65 -56 C52 -39 31 -15 5 4 Z', 'M60 -53 C46 -45 15 -18 5 -2'],
  ['M0 2 C26 -34 59 -30 93 -27 C72 -16 35 -13 8 6 Z', 'M86 -26 C59 -23 28 -18 6 2'],
  ['M-2 4 C38 -9 74 5 91 35 C60 18 35 9 10 10 Z', 'M84 29 C61 12 36 4 5 6'],
  ['M0 3 C34 0 57 21 65 50 C46 29 32 15 7 10 Z', 'M62 43 C46 24 28 11 8 7'],
  ['M0 3 C-29 1 -47 18 -62 52 C-42 31 -24 17 -6 13 Z', 'M-58 45 C-42 26 -20 11 -4 8'],
];

const palm = block('date-palm', 'Финиковая пальма', 'Изогнутый ствол, десять листьев веерной кроны и финики у основания листьев.', [1493, 651, 204, 274], [
  ellipse(108, 259, 52, 8, '#443b4f73'),
  path('M107 254 Q102 219 112 172 Q120 133 99 85 L111 78 Q132 121 126 157 Q119 206 130 254 Q122 265 107 254 Z',
    linear(101, 193, 128, 192, [[0, '$bark'], [0.52, '#a27c64'], [1, '#5e5256']])),
  ...Array.from({ length: 16 }, (_, i) => {
    const y = 101 + i * 9.5;
    const x = 108 + Math.sin(i / 3.2) * 7 + i * 0.24;
    return trace(`M${x - 3} ${y} l7 3 9 -4`, '#483a496e', 1.65);
  }),
  trace('M104 91 Q124 139 116 165 Q106 217 111 251', '$bark', 1.65),
  group([
    ...fronds.map(([shape, rib], i) => group([
      path(shape, i % 3 ? '$leaf' : '$back', { stroke: '#294e5277', strokeWidth: 0.55 }),
      trace(rib, i % 3 ? '$tip' : '$leaf', 1.15, { opacity: 0.68 }),
    ], { transform: { rotation: `=sin(time*0.8+${i * 0.8})*sway`, originX: 0, originY: 0 } })),
    group([circle(-4, 12, 4.3, '#d09464'), circle(1, 15, 3.4, '#af7459'), circle(5, 11, 3.2, '#c78a60'), circle(9, 14, 3.1, '#834e51')], { visible: '$dates' }),
  ], { transform: { x: 105, y: 87, rotation: '=sin(time*0.63)*sway*0.6' } }),
], {
  phase: 'motion',
  defaults: { bark: '#c09c77', leaf: '#537b65', back: '#315b58', tip: '#a9b67f', sway: 3.1, dates: true },
  controls: [color('bark', 'Кора'), color('leaf', 'Листья'), color('back', 'Тёмные листья'), color('tip', 'Прожилки'), slider('sway', 'Качание', 0, 15, 0.2), toggle('dates', 'Гроздь фиников')],
  variants: [atNight({ bark: '#927f87', leaf: '#3d6369', back: '#2c4958', tip: '#759c9c' }),
    atTwilight({ leaf: '#5d7a64', tip: '#c6b584' }), inSeason({ dates: false, leaf: '#52786b' }, 'winter', 'spring'),
    inSeason({ leaf: '#738667', dates: true }, 'autumn'), inWeather({ sway: 9.3 }, 'storm', 'rain')],
});

function camelLeg(x, y, d, swing, fill) {
  return group([
    path(`M-5 0 Q1 -6 6 0 L6 24 Q4 30 ${d + 4} 38 L${d + 5} 43 L${d - 4} 44 L${d - 6} 39 L-4 26 Z`, fill),
    trace(`M-2 6 L-1 25 L${d - 2} 38`, '#d8a38778', 1.05),
  ], { transform: { x, y, rotation: `=sin(gait+${swing})*walk*17` } });
}

const camel = block('camel', 'Вьючный верблюд', 'Одногорбый верблюд с поклажей, уздой и настраиваемой походкой.', [602, 589, 161, 133], [
  ellipse(78, 123, 66, 6, '#5e3d546e'),
  group([
    camelLeg(59, 73, 8, 2.45, '$shaded'), camelLeg(103, 72, -4, 5.3, '$shaded'),
    trace('M33 59 Q21 66 23 79 Q27 89 19 96', '$shaded', 3.2),
    path('M17 88 Q19 93 21 93 Q21 98 15 102 Q11 95 17 88 Z', '$shaded'),
    path('M27 61 C30 49 48 52 54 46 C63 25 77 19 88 34 C95 44 103 48 106 54 C110 64 118 52 120 44 L125 28 Q125 19 133 17 L142 19 L150 25 L153 31 L147 35 L137 32 L134 43 C130 69 126 78 112 83 C103 91 91 90 75 84 L49 84 C33 84 23 75 27 61 Z',
      vertical(15, 88, '$fur', '$fur', '$shaded')),
    path('M130 20 Q129 10 134 13 L140 20 Z M135 19 Q138 12 141 17 L143 21 Z', '$shaded'),
    trace('M28 61 Q47 55 54 47 C64 28 79 25 87 36 M110 54 Q120 54 122 42 L127 28 Q129 20 135 20 L143 22 L150 27', '$highlight', 1.7),
    circle(139, 24.7, 1.1, '#36263c'),
    trace('M148 30 L151 31 M146 32 L149 32 M130 29 L145 33 M131 27 L129 37 Q129 61 114 66 Q88 70 66 57', '$harness', 1.35),
    camelLeg(41, 74, -7, 0, '$fur'), camelLeg(111, 77, 7, 3.12, '$fur'),
    group([
      path('M51 47 Q68 33 90 44 L102 52 L96 73 Q76 81 53 72 Z', '$cloth', { stroke: '#5d4352', strokeWidth: 1.5 }),
      trace('M53 62 Q71 68 97 58 M54 65 Q73 71 96 62 M54 69 Q74 75 96 66', '$thread', 1.25),
      path('M58 62 l4 -5 5 5 -4 5 Z M73 60 l4 -5 5 5 -4 5 Z M86 58 l4 -5 5 5 -4 5 Z', '$thread'),
      path('M59 44 L55 34 L64 29 L79 34 L84 42 Z M80 43 L84 33 L95 35 L101 45 L96 50 Z', '#a16b61', { stroke: '#78525d', strokeWidth: 1.2 }),
      trace('M64 30 L65 43 M89 36 L88 46 M59 44 Q73 48 95 47 M60 72 V76 M68 74 V79 M76 74 V79 M85 73 V78 M93 70 V74', '$thread', 1.2),
    ], { visible: '$cargo' }),
  ], { transform: { y: '=sin(gait*2)*walk*1.7' } }),
], {
  phase: 'motion',
  defaults: { fur: '#b57b5d', shaded: '#77515a', highlight: '#e5b084', harness: '#594053', cloth: '#587e7f', thread: '#efc99b', speed: 0.63, walk: 0.58, cargo: true },
  controls: [color('fur', 'Окрас'), color('cloth', 'Попона'), color('thread', 'Узор'), slider('speed', 'Темп', 0, 2.5, 0.05), slider('walk', 'Длина шага'), toggle('cargo', 'Поклажа')],
  script: { gait: 'time*tau*speed' },
  variants: [atNight({ fur: '#81737f', shaded: '#53465e', highlight: '#b29ba6', cloth: '#486f7d', thread: '#b9b1b8' }),
    atTwilight({ fur: '#c88d6c', highlight: '#f5bc95', cloth: '#537b7d' }), inSeason({ fur: '#b98a6e', thread: '#e0cfac' }, 'winter'),
    inWeather({ walk: 0.4, speed: 0.43 }, 'storm', 'rain', 'snow')],
});

const guide = block('guide', 'Проводник каравана', 'Фигура в накидке с посохом и шарфом, реагирующим на ветер.', [767, 631, 82, 99], [
  ellipse(40, 92, 26, 4, '#58445079'),
  group([
    trace('M29 70 L27 85 L22 92 H31 M41 68 L43 84 L49 91 H55', '$shade', 4.1),
    path('M22 30 Q31 23 43 23 L53 41 L47 51 L50 75 Q39 81 19 76 L25 57 L18 51 Z', vertical(23, 80, '$robe', '#42717a', '$shade')),
    path('M30 31 L27 52 L22 73 L35 76 L38 59 L35 33 Z', '$hem'),
    path('M23 33 Q24 17 32 12 Q43 11 47 21 L47 29 L39 33 Z', '$scarf'),
    path('M34 22 Q39 17 44 20 L47 25 L46 31 L42 33 L38 32 Z', '#a87565'),
    path('M27 26 Q21 30 5 25 Q10 35 25 32 L33 33 Z', '$scarf', { transform: { rotation: '=sin(time*2.2)*flutter', originX: 26, originY: 28 } }),
    trace('M24 28 Q29 18 42 17 M23 73 Q38 76 48 72 M47 44 L56 49 L62 46', '$hem', 1.6),
    trace('M64 34 L59 92', '#654956', 2.2), circle(62, 46, 2.7, '#c58e73'),
  ], { transform: { y: '=sin(time*4)*walk', rotation: '=sin(time*2)*walk', originX: 37, originY: 89 } }),
], {
  phase: 'motion',
  defaults: { robe: '#6f9c96', shade: '#434855', hem: '#dfb890', scarf: '#edca9e', flutter: 6, walk: 0.74 },
  controls: [color('robe', 'Накидка'), color('scarf', 'Шарф'), color('hem', 'Кайма'), slider('flutter', 'Движение шарфа', 0, 24, 1), slider('walk', 'Движение фигуры')],
  variants: [atNight({ robe: '#587587', hem: '#b3a5b1', scarf: '#b9b4c1' }), atTwilight({ robe: '#709e90', hem: '#edbb9a' }),
    inSeason({ scarf: '#c9967f' }, 'winter'), inWeather({ flutter: 20 }, 'storm', 'rain', 'snow')],
});

const birds = block('birds', 'Птицы над источником', 'Стая из трёх птиц с разными фазами взмаха крыльев.', [1181, 479, 214, 81], [
  repeat(3, [group([
    { type: 'path', commands: [['M', -14, '=wing'], ['Q', -8, '=wing-4', -3, -1], ['L', 0, 1], ['L', 3, -1], ['Q', 9, '=wing-3', 15, '=wing'], ['Q', 8, '=wing', 4, 2], ['L', 1, 4], ['Q', -2, 4, -5, 1], ['Q', -8, '=wing', -14, '=wing'], ['Z']], fill: '$feather' },
    trace('M-3 1 L0 3 L4 1', '$light', 0.8),
  ], { transform: { x: '=20+index*79', y: '=25+index*12+sin(time*1.1+index)*5', scaleX: '=1-index*0.15', scaleY: '=1-index*0.15' } })]),
], {
  phase: 'motion',
  defaults: { feather: '#665768', light: '#d7b58f', flap: 0.93 },
  script: { wing: 'sin(time*4.5*flap)*5.5' },
  controls: [color('feather', 'Оперение'), color('light', 'Светлый край'), slider('flap', 'Частота взмахов', 0, 2, 0.1)],
  variants: [atNight({ feather: '#435468', light: '#8f91a7' }), atTwilight({ light: '#e2a38e' }), inSeason({ feather: '#6b5b69' }, 'winter'),
    inWeather({ flap: 1.55, opacity: 0.55 }, 'rain', 'storm', 'snow', 'fog')],
});

const agave = block('agave', 'Агава среди камней', 'Фактурная розетка с сухими травами и слоистыми камнями.', [73, 863, 315, 217], [
  ellipse(153, 193, 139, 17, '#352f43ac'),
  path('M0 191 L26 169 L60 166 L89 151 L115 154 L138 172 L160 176 L183 197 L138 211 L51 214 Z M173 192 L201 173 L231 176 L245 164 L276 179 L296 181 L312 202 L286 212 L214 211 Z', vertical(152, 214, '$rockLight', '$rock')),
  path('M0 191 L26 169 L60 166 L89 151 L115 154 L129 170 L80 163 L64 178 L40 181 L29 195 Z M173 192 L201 173 L231 176 L245 164 L276 179 L237 179 L223 191 L203 190 Z', '$rockLight', { opacity: 0.65 }),
  trace('M28 193 L56 189 L69 180 L93 178 L128 187 M69 204 L116 191 L144 191 M192 198 L219 195 L244 185 L273 190 M211 208 L251 199 L281 203', '$ledge', 1.6, { opacity: 0.58 }),
  group([
    path('M4 13 C-37 -21 -78 -53 -100 -51 C-75 -23 -40 5 -6 21 Z', '$leafLow'),
    path('M1 15 C-41 -52 -57 -88 -45 -122 C-34 -99 -25 -63 6 12 Z', '$leaf'),
    path('M2 14 C-22 -35 -26 -113 -10 -152 C-2 -121 5 -44 9 10 Z', vertical(-152, 19, '$tip', '$leaf', '$leafLow')),
    path('M3 9 C15 -60 36 -99 61 -123 C49 -85 26 -20 11 14 Z', '$leaf'),
    path('M7 17 C55 -37 76 -58 103 -61 C87 -34 51 -7 12 24 Z', '$leafLow'),
    path('M8 16 C33 -35 52 -74 82 -88 C68 -65 41 -22 15 22 Z', '$leaf'),
    path('M1 23 C-33 9 -67 -1 -95 3 C-70 18 -38 21 -10 28 Z', '$leaf'),
    trace('M-86 3 Q-40 9 -6 24 M-96 -49 Q-43 -17 -5 17 M-45 -118 Q-32 -54 4 15 M-9 -144 Q-12 -52 5 14 M58 -118 Q25 -58 8 13 M78 -84 Q48 -42 12 17 M98 -57 Q49 -22 8 23', '$tip', 1.8, { opacity: 0.7 }),
    path('M-18 25 L-9 22 L-2 13 L6 22 L16 18 L14 29 L29 30 L14 34 L-8 35 Z', '$leafLow'),
  ], { transform: transform(145, 169) }),
  trace('M39 184 Q34 165 17 160 M38 184 Q43 162 56 154 M42 183 Q47 171 62 168 M277 195 Q270 175 260 172 M277 195 Q281 169 296 163 M279 198 Q286 182 307 180', '$reed', 1.6),
  ...[[18, 159], [56, 154], [62, 168], [261, 172], [296, 163], [307, 180]].map(([x, y]) => ellipse(x, y, 3.8, 1.2, '$reed', { transform: { rotation: -22, originX: x, originY: y } })),
], {
  defaults: { rock: '#624c52', rockLight: '#a07866', ledge: '#d2a27e', leaf: '#628477', leafLow: '#345957', tip: '#a2b58e', reed: '#c7986d' },
  controls: [color('rock', 'Камни'), color('rockLight', 'Грани'), color('leaf', 'Листья'), color('tip', 'Прожилки'), color('reed', 'Сухая трава')],
  variants: [atNight({ rock: '#453e55', rockLight: '#726278', ledge: '#988ca3', leaf: '#4f7381', leafLow: '#385163', tip: '#839ba6', reed: '#867c8d' }),
    atTwilight({ rockLight: '#ac775f', leaf: '#658774', tip: '#b0b88e' }), inSeason({ leaf: '#70908c' }, 'winter'),
    inSeason({ reed: '#71936c' }, 'spring'), inWeather({ rockLight: '#8e746a', tip: '#a7af9c' }, 'rain', 'storm', 'snow')],
});

const haze = block('wind', 'Песок на ветру', 'Яркие порывы мелкого песка у гребня. Мелкие частицы дрейфуют независимо.', [0, 624, 1920, 349], [
  group([
    path('M-140 139 C181 101 314 105 534 153 C764 203 972 232 1178 186 C1471 118 1672 151 2060 112 L2060 183 C1658 216 1481 195 1175 251 C948 291 766 257 523 208 C292 159 158 182 -140 204 Z', vertical(123, 281, '#ffffff00', '$dust', '#ffffff00'), { opacity: '$sandDensity' }),
    trace('M-80 154 C193 141 388 156 542 181 S888 232 1063 218 M627 216 Q1014 294 1262 213 M1346 199 Q1535 159 1772 175 T2010 163', '$dust', 2.8, { opacity: '=sandDensity*0.61' }),
  ], { transform: { x: '=36*sin(time*0.31)', y: '=7*sin(time*0.13)' } }),
  repeat(44, [circle('=mod(45*index+time*28*windSpeed+gustShift,2008)-44', '=177+29*sin(index*3.1+time*0.46)+3*sin(time+index)', '=0.45+abs(sin(index*12))*1.21', '$dust', { opacity: '=sandDensity*(0.17+0.65*pow(0.5+0.5*sin(time+index*5.1),2))' })]),
], {
  phase: 'motion', defaults: { dust: '#efd3a39c', density: 0.15, windSpeed: 0.65, sandGust: 0 },
  script: { sandDensity: 'clamp(density+sandGust*.61)', gustShift: 'sandGust*(58*clamp(windSpeed,-1,1)+32*clamp(crosswind/9,-1,1))' },
  controls: [color('dust', 'Оттенок песка'), slider('density', 'Плотность'), slider('windSpeed', 'Перенос влево / вправо', -3, 3, 0.1)],
  variants: [atNight({ dust: '#a6a4b797' }), atTwilight({ dust: '#ffd0aa9f' }), inSeason({ dust: '#e6d3baaa' }, 'winter'),
    inWeather({ density: 0.61 }, 'storm', 'fog', 'snow'), inWeather({ density: 0.06 }, 'rain')],
});

const camelLayers = [
  layer(camel, 'camel-one', { x: -27, y: -3, scaleX: 0.78, scaleY: 0.78 }),
  layer(camel, 'camel-two', { x: 83, y: 1, scaleX: 0.89, scaleY: 0.89, params: { cloth: '#8f5b69', speed: 0.58 } }),
  layer(camel, 'camel-three', { x: 204, y: 16, scaleX: 0.83, scaleY: 0.83, params: { cloth: '#527b77', speed: 0.69 } }),
  layer(camel, 'camel-four', { x: 318, y: 31, scaleX: 0.72, scaleY: 0.72, params: { cloth: '#a3656b', speed: 0.60 } }),
  layer(guide, 'guide', { x: 284, y: 57, scaleX: 0.81, scaleY: 0.81 }),
];

const palmInput = block('palm-input', 'Зона нажатия пальмы', 'Следующий шорох возможен после возвращения стаи.', palm.bounds, [], { phase: 'motion' });
const palmPosition = { x: 107, y: 116, rotation: -7 };
const scene = {
  version: 1,
  id: 'dunes',
  title: 'Оазис у медных дюн',
  background: '#356879',
  layers: [
    layer(sky, 'sky'), layer(stars, 'stars'), layer(solar, 'celestial'), layer(clouds, 'clouds'), layer(atlas, 'atlas'),
    layer(erg, 'erg'), layer(birds, 'birds', { x: 68, y: -92, scaleX: 0.87, scaleY: 0.87, opacity: 0.74, params: { lift: 0 }, script: { y: 'y+lift' } }),
    layer(ridge, 'ridge'), layer(pool, 'spring'), layer(ksar, 'ksar'),
    layer(palm, 'palm-ksar', { x: 156, y: -8, scaleX: 0.59, scaleY: 0.59 }),
    layer(palm, 'palm-ksar-short', { x: -195, y: 22, scaleX: 0.43, scaleY: 0.43, rotation: -8 }),
    ...camelLayers,
    layer(haze, 'wind'),
    layer(palm, 'palm-left', { x: -475, y: 54, scaleX: 0.61, scaleY: 0.61, rotation: -18 }),
    layer(palm, 'palm-middle', { x: -343, y: 162, scaleX: 0.5, scaleY: 0.5, rotation: 11 }),
    layer(palm, 'palm-front', palmPosition),
    layer(palmInput, 'palm-input', { ...palmPosition, locked: true }),
    layer(palm, 'palm-right', { x: 289, y: -44, scaleX: 0.69, scaleY: 0.69, rotation: 11 }),
    layer(agave, 'agave', { x: -54, y: -11, scaleX: 1.04, scaleY: 1.04 }),
    layer(agave, 'agave-low', { x: 1720, y: 36, scaleX: 0.57, scaleY: 0.57, rotation: -17 }),
  ],
  events: [
    { ...event('rustle', 'Шорох в пальмовой роще', 0, 8, 0, [
      action('palm-input', 0, 8, { visible: false }, { visible: false }),
      action('palm-front', 0, 3.4, {}, { sway: 8.2 }, 'pulse'),
      action('palm-middle', .1, 3.6, {}, { sway: 6.7 }, 'pulse'),
      action('spring', .4, 6, {}, { glitter: 1 }, 'pulse'),
      { target:'birds', start:0, end:8, script:{ lift:'-120*pow(sin(progress*pi),2)', rotation:'9*sin(progress*tau)*sin(progress*pi)' } },
    ]), trigger:'click', source:'palm-input' },
    event('caravan', 'Караван спускается к оазису', 100, 92, 8, camelLayers.flatMap(({ id, x, y }) => [
      action(id, 0, 20, { x, y }, { x: x + 234, y: y + 25 }, 'in'),
      action(id, 20, 54, { x: x + 234, y: y + 25 }, { x: x + 1415, y: y + 75 }),
      action(id, 54, 92, { x: x - 1200, y: y - 31 }, { x, y }, 'out'),
      action(id, 0, 92, {}, { walk: .95 }, 'pulse'),
    ]), { time: ['day', 'dawn', 'dusk'] }),
    event('flock', 'Птицы обходят оазис', 84, 43, 28, [
      action('birds', 0, 15, { x: 68, y: -92 }, { x: 805, y: -128 }, 'in'),
      action('birds', 15, 43, { x: -1470, y: -165 }, { x: 68, y: -92 }, 'out'),
    ], { weather: ['clear', 'clouds'] }),
    event('dust-gust', 'Порыв ветра гонит песок по склону', 61, 13, 18, [
      action('wind', 0, 13, { sandGust: 0 }, { sandGust: 1 }, 'pulse'),
      action('palm-front', 0, 13, {}, { sway: 7 }, 'pulse'),
    ], { weather: ['clear', 'fog', 'clouds', 'storm'] }),
    { ...event('lamplight', 'Огонь в воротах караван-сарая', 45, 5, 0, [
      action('ksar', 0, 1.4, { light: 0.65 }, { light: 1 }, 'smooth'),
      action('ksar', 1.4, 5, { light: 1 }, { light: 0.91 }, 'smooth'),
    ], { time: ['dusk', 'night'] }), trigger: 'click', source: 'ksar' },
  ],
};

const blocks = [sky, solar, stars, clouds, atlas, erg, ridge, pool, ksar, palm, camel, guide, birds, agave, haze, palmInput];
module.exports = { blocks, scene };

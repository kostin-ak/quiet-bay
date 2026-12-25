'use strict';

const {
  path, rect, ellipse, circle, line, group, repeat, label, trace, linear, vertical, radial, glow, transform,
  color, slider, toggle, atNight, atTwilight, variant, inWeather, inSeason, maker, random, layer, action, event,
} = require('./drawing.cjs');
const { blocks: townProps } = require('./town.cjs');
const block = maker('town');

const sky = block('sky', 'Небо над площадью', 'Свет над городом, вытянутые облака, вечером малые звёзды над крышами.', [0, 0, 1920, 1080], [
  rect(0, 0, 1920, 1080, vertical(0, 730, '$upper', '$center', '$lower')),
  rect(0, 0, 1920, 785, radial(484, 419, 484, 419, 776, [[0, '$sunlight'], [1, '#f4cba600']])),
  group([
    path('M-65 246 C89 224 155 246 273 227 C410 206 503 243 620 228 C531 256 406 233 305 252 C152 278 56 251 -65 273 Z', linear(0, 240, 620, 228, [[0, '#d7c3b500'], [0.3, '$cloudLight'], [0.56, '$cloudLight'], [1, '#d7c3b500']])),
    path('M793 167 C984 144 1087 169 1207 154 C1319 140 1436 148 1560 112 C1441 164 1326 179 1208 172 C1057 184 983 164 793 183 Z', linear(793, 182, 1560, 110, [[0, '#d7c3b500'], [0.4, '$cloudLight'], [0.73, '$cloudLight'], [1, '#d7c3b500']])),
    path('M1263 256 C1355 227 1449 249 1538 228 C1688 196 1794 217 1950 150 C1851 216 1790 219 1697 227 C1530 231 1451 270 1263 256 Z', linear(1256, 250, 1950, 165, [[0, '#d7c3b500'], [0.43, '$cloudLight'], [0.73, '$cloudLight'], [1, '#d7c3b500']])),
    trace('M127 199 C274 211 335 184 487 198 M845 192 C1021 170 1132 197 1276 179 M1328 239 C1525 250 1612 206 1721 212', '$cloudLight', 1.8),
  ]),
  group(Array.from({ length: 30 }, (_, i) => circle((91 + i * 713) % 1920, (37 + i * 109) % 348, 0.6 + i % 4 * 0.29, '#e1ddec', { opacity: 0.24 + i % 6 * 0.1 })), { visible: '$stars' }),
], {
  defaults: { upper: '#5295af', center: '#9fbdc0', lower: '#e9c8ac', sunlight: '#ffddb3a0', cloudLight: '#fff0d4ae', stars: false },
  controls: [color('upper', 'Зенит'), color('center', 'Средняя зона'), color('lower', 'Горизонт'), color('cloudLight', 'Облака'), toggle('stars', 'Звёзды')],
  variants: [inSeason({ center: '#aeb8c7', lower: '#e5c4ba' }, 'winter'), atTwilight({ upper: '#5d728f', center: '#a29ab1', lower: '#efac9f', sunlight: '#edbaaba9', cloudLight: '#ffd9c6a9' }), atNight({ upper: '#182940', center: '#314763', lower: '#76677a', sunlight: '#c19ecf46', cloudLight: '#a7afc351', stars: true }),
    inWeather({ upper: '#656d86', center: '#9d9baa', lower: '#c6aeb3', sunlight: '#e9c1b65a', cloudLight: '#c9c4ceba' }, 'rain', 'storm', 'fog', 'snow')],
});

const hills = block('hills', 'Виноградные холмы', 'Три горизонта возвышенностей с садами, кипарисами и светлыми дорогами.', [0, 351, 1920, 408], [
  path('M0 148 C153 123 241 58 386 49 C506 42 585 64 697 86 C887 115 993 109 1133 80 C1285 50 1362 28 1528 56 C1672 83 1786 78 1920 36 L1920 408 H0 Z', vertical(45, 332, '$far', '$haze')),
  path('M0 215 C247 172 348 119 539 136 C722 155 794 216 997 182 C1132 160 1236 91 1403 99 C1599 108 1701 175 1920 124 L1920 408 H0 Z', vertical(110, 389, '$medium', '$far')),
  path('M0 271 C175 202 332 177 463 203 C595 229 721 246 907 227 C1058 209 1254 183 1421 209 C1615 240 1731 217 1920 187 L1920 408 H0 Z', vertical(183, 408, '$front', '$medium', '$haze')),
  trace('M20 251 C185 202 341 186 462 207 S748 249 898 229 M916 254 C1139 227 1217 205 1387 223 Q1578 268 1894 206 M176 161 C379 111 472 133 564 145 M1207 138 Q1416 82 1648 146', '$haze', 3, { opacity: 0.64 }),
  trace('M0 290 C170 231 360 245 526 270 M0 302 C157 249 368 255 526 281 M0 316 C176 265 345 266 525 293 M0 329 C148 288 311 277 511 306 M1354 244 C1590 264 1745 247 1920 216 M1402 258 C1609 283 1776 257 1920 228 M1446 274 C1667 285 1803 271 1920 241', '$far', 1.3, { opacity: 0.8 }),
  repeat(28, [ellipse('=20+index*69+sin(index*3.1)*12', '=237+43*sin(index*0.57)+12*sin(index*2)', '=2+2.6*abs(sin(index*1.6))', '=8+7*abs(sin(index*2.9))', '$front')]),
], {
  defaults: { far: '#82999e', haze: '#cfb8a7', medium: '#9b9f88', front: '#667f76' },
  controls: [color('far', 'Дальние холмы'), color('haze', 'Дымка'), color('medium', 'Средний план'), color('front', 'Сады')],
  variants: [inSeason({ medium: '#9e9caa', haze: '#d7c4c0' }, 'winter'), inSeason({ front: '#91806c' }, 'autumn'),
    atTwilight({ far: '#9d99ab', medium: '#9d908c', front: '#74777d' }), atNight({ far: '#5b6b85', haze: '#8b8095', medium: '#68718a', front: '#474e69' }),
    inWeather({ haze: '#b7aeb7', opacity: 0.77 }, 'rain', 'storm', 'fog', 'snow')],
});

const roofsRng = random(502335);
const roofs = block('roofs', 'Крыши старого города', 'Силуэт квартала с дымоходами, фронтонами и вечерними окнами.', [0, 477, 1920, 302], [
  ...Array.from({ length: 21 }, (_, i) => {
    const x = 12 + i * 91 + Math.round(roofsRng() * 25);
    const y = 52 + Math.round(Math.sin(i * 0.51) * 23 + roofsRng() * 39);
    const w = 79 + Math.round(roofsRng() * 28);
    const body = i % 3 === 1 ? '$wallTwo' : '$wall';
    const ridge = `${Math.round(w * 0.29)} -${24 + i % 4 * 5}`;
    return group([
      path(`M0 0 H${w} L${w + 17} 9 V191 H0 Z`, vertical(0, 191, body, '$shade')),
      path(`M-7 2 L${ridge} L${w - 12} -23 L${w + 22} 10 L${w + 8} 14 L${w - 3} 2 Z`, '$roof'),
      trace(`M-7 2 L${ridge} L${w - 12} -23`, '$trim', 1.15, { opacity: 0.62 }),
      rect(w - 26, -33, 11, 24, body), rect(w - 28, -34, 15, 4, '$shade'),
      repeat(3, [rect('=14+index*19', 29, 6, 14, '$shade', { radius: 1.7 }), rect('=16+index*19', 32, 3.2, 8, '$windows', { opacity: '$lamps' })]),
      trace(`M3 19 H${w - 4} M5 56 H${w - 4} M${w} 16 V99`, '$trim', 0.95, { opacity: 0.55 }),
    ], { transform: transform(x, y, 0.8 + (i % 5) * 0.08) });
  }),
], {
  defaults: { wall: '#bc9b91', wallTwo: '#c6ae9c', shade: '#827382', roof: '#936e78', trim: '#dec0a9', windows: '#ffd5ab', lamps: 0.22 },
  controls: [color('wall', 'Дома'), color('wallTwo', 'Разнотонные дома'), color('roof', 'Крыши'), color('windows', 'Окна'), slider('lamps', 'Свет в окнах')],
  variants: [inSeason({ roof: '#ae9cac' }, 'winter'), atTwilight({ wall: '#c4948a', roof: '#9c6c7d', lamps: 0.61 }), atNight({ wall: '#727185', wallTwo: '#817489', shade: '#53596f', roof: '#625574', trim: '#a694a4', lamps: 0.83 }),
    inWeather({ shade: '#776f83', wall: '#a699a3', lamps: 0.54 }, 'clouds', 'rain', 'storm', 'fog', 'snow')],
});

const tessellation = random(618521);
const plaza = block('cobbles', 'Каменная площадь', 'Веер рядовой кладки, порфировые вставки и светлая полоса к главному колодцу.', [0, 645, 1920, 435], [
  path('M0 89 Q442 42 654 62 Q834 45 1029 0 Q1156 16 1321 45 Q1624 25 1920 112 V435 H0 Z', vertical(0, 435, '$distance', '$paver', '$deep')),
  path('M887 29 Q964 7 1029 0 L1059 4 Q1050 107 1176 190 Q1315 282 1678 435 H1147 Q932 300 888 213 Q850 132 887 29 Z', vertical(3, 435, '$band', '$paver', '$distance'), { opacity: 0.52 }),
  path('M0 89 Q442 42 654 62 Q834 45 1029 0 Q1156 16 1321 45 Q1624 25 1920 112 V131 Q1634 52 1322 61 Q1161 34 1029 12 Q843 58 646 72 Q350 54 0 111 Z', '$rim', { opacity: 0.55 }),
  group(Array.from({ length: 11 }, (_, row) => {
    const y = Math.round(32 + 3.55 * row ** 2 + row * 1.8);
    const step = Math.round(50 + row * 15.4);
    const stagger = row % 2 ? Math.round(step * 0.47) : 0;
    const top = `M-90 ${y + 23} Q790 ${y - 24} 1184 ${y + 5} T2010 ${y + 49}`;
    const stones = Array.from({ length: Math.ceil(2100 / step) }, (_, i) => {
      const x = i * step - 122 + stagger;
      const dy = Math.round(((x - 790) / 1100) ** 2 * 26 + Math.sin(i * 2.82 + row) * 2);
      const tilt = Math.round((x - 938) * 0.008);
      return `M${x} ${y + dy} l${tilt} ${5 + row * 1.5}`;
    }).join(' ');
    return group([trace(top, '$mortar', 0.65 + row * 0.17, { opacity: 0.52 }), trace(stones, '$mortar', 0.7 + row * 0.14, { opacity: 0.44 })]);
  }), { clip: path('M0 89 Q442 42 654 62 Q834 45 1029 0 Q1156 16 1321 45 Q1624 25 1920 112 V435 H0 Z', null) }),
  ...Array.from({ length: 65 }, (_, i) => {
    const x = Math.round(tessellation() * 1930 - 20);
    const y = Math.round(108 + 322 * tessellation() ** 0.74);
    const w = Math.round(12 + tessellation() * (y / 5.2));
    const h = Math.round(1.7 + tessellation() * (y / 32));
    return path(`M${x} ${y} l${w - 5} -2 6 ${h} -${w + 3} 3 Z`, i % 4 ? '$chip' : '$rim', { opacity: Number((0.07 + tessellation() * 0.21).toFixed(2)) });
  }),
  path('M0 222 C164 191 265 188 375 198 L480 242 L260 281 L0 285 Z M1920 171 Q1698 103 1519 120 L1412 171 L1490 224 L1920 339 Z', linear(0, 147, 1920, 252, [[0, '#49446458'], [0.4, '#4944640d'], [0.65, '#49446416'], [1, '#48415e63']])),
  rect(0, 210, 1920, 225, vertical(210, 435, '#3c354700', '#3c354745')),
], {
  defaults: { distance: '#bdb1a4', paver: '#b6a094', deep: '#897984', mortar: '#665d6d', rim: '#eccead', chip: '#766779', band: '#ecd2ab' },
  controls: [color('distance', 'Дальний камень'), color('paver', 'Брусчатка'), color('deep', 'Камень переднего плана'), color('mortar', 'Швы'), color('band', 'Светлая полоса')],
  variants: [inSeason({ distance: '#d1c9c6', paver: '#bfb6b5' }, 'winter'), atTwilight({ paver: '#bd9a91', rim: '#eac4a9', band: '#eab9a3' }),
    atNight({ distance: '#857787', paver: '#736779', deep: '#49465e', mortar: '#444056', rim: '#b095a0', band: '#b498a2' }),
    inWeather({ distance: '#abb0b5', paver: '#a09da8', deep: '#77768a' }, 'rain', 'storm'), inWeather({ distance: '#d2cbd0', paver: '#b9b1be', rim: '#dcd6d5' }, 'snow')],
});

function windowBox(x, y, w, h, balcony = false) {
  return group([
    rect(-4, -4, w + 8, h + 8, '$trim', { radius: 3 }),
    rect(0, 0, w, h, vertical(0, h, '$recess', '$glass'), { radius: 2, stroke: '$recess', strokeWidth: 1.65 }),
    rect(2, 2, w - 4, h - 4, '$lamps', { radius: 1.2, opacity: '$lampPower' }),
    trace(`M${w / 2} 0 V${h} M0 ${Math.round(h * 0.41)} H${w}`, '$recess', 1.9),
    path(`M-15 1 L-3 -1 V${h} L-13 ${h + 2} Z M${w + 3} 0 L${w + 13} 1 V${h + 2} L${w + 3} ${h} Z`, '$shutters', { visible: '$openShutters' }),
    trace(`M-14 9 H-5 M-14 15 H-5 M-14 21 H-5 M-14 27 H-5 M${w + 5} 9 h7 m-7 6 h7 m-7 6 h7 m-7 6 h7`, '$recess', 1, { opacity: 0.58, visible: '$openShutters' }),
    path(`M-8 ${h + 2} H${w + 9} L${w + 7} ${h + 8} H-6 Z`, '$trim'),
    ...(balcony ? [
      path(`M-18 ${h - 9} L-13 ${h + 21} H${w + 13} L${w + 18} ${h - 9} Z`, '#423a4785', { stroke: '$recess', strokeWidth: 2 }),
      repeat(7, [trace(`M0 ${h - 8} Q3 ${h + 8} 0 ${h + 19}`, '$trim', 0.8,
        { transform: { x: `=-10+index*${(w + 20) / 6}` } })]),
      trace(`M-19 ${h - 9} H${w + 19} M-15 ${h + 21} H${w + 15}`, '$recess', 3),
    ] : []),
  ], { transform: transform(x, y) });
}

const house = block('townhouse', 'Дом с черепичной крышей', 'Старый городской дом со ставнями, балконами, жилыми окнами и навесом над входом.', [1442, 369, 420, 469], [
  path('M7 424 L49 408 L355 404 L416 434 L342 454 L77 451 Z', '#5d4b616b'),
  path('M44 145 H325 L381 168 L365 425 L328 440 H47 Z', linear(43, 210, 371, 400, [[0, '$wallLight'], [0.6, '$wall'], [1, '$side']])),
  path('M325 145 L381 168 L365 425 L328 440 Z', vertical(157, 444, '$side', '$wall', '$side')),
  path('M43 149 H325 L328 440 H47 Z', linear(44, 170, 322, 429, [[0, '$wallLight'], [0.8, '$wall'], [1, '$wall']])),
  path('M44 286 H326 L375 267 L375 275 L326 294 H44 Z M47 399 H327 L367 383 V394 L328 411 H47 Z M45 167 H325 L380 157 V164 L325 175 H45 Z', '$trim', { opacity: 0.82 }),
  path('M28 148 L52 127 L94 39 L285 32 L347 79 L389 171 L325 179 Z', vertical(39, 170, '$roofLight', '$roof')),
  path('M28 148 L52 127 L94 39 L285 32 L325 179 Z', linear(51, 96, 304, 155, [[0, '$roof'], [0.36, '$roofLight'], [1, '$roof']])),
  path('M285 32 L347 79 L389 171 L325 179 Z', vertical(33, 180, '$roofLight', '$roof', '$recess')),
  path('M29 145 L325 175 L389 165 L387 173 L324 184 L28 156 Z', '$trim'),
  trace('M52 127 L94 39 L285 32 L347 79 L389 171 M79 71 L294 58 M70 91 L302 81 M61 111 L307 103 M50 132 L315 129 M37 148 L323 154 M303 62 L349 87 M311 91 L363 115 M317 119 L376 143 M324 150 L386 165', '$roofLight', 2, { opacity: 0.75 }),
  repeat(10, [trace('M0 0 L-5 25 M14 22 V45 M2 47 L-3 72 M12 67 L7 94', '$roof', 1.05, { opacity: 0.55,
    transform: { x: '=89+index*19.7', y: '=45-index*0.64' } })]),
  path('M104 40 V14 H124 L136 22 V43 Z M99 13 H126 L139 22 H108 Z', '$wall'),
  trace('M99 13 H126 L139 22 H108 Z M104 24 L116 30 H139', '$trim', 1.4),
  path('M216 109 L219 67 L248 51 L278 72 L281 116 Z', '$wall', { stroke: '$roof', strokeWidth: 1.2 }),
  path('M209 73 L248 46 L283 72 L279 78 L247 59 L216 79 Z', '$roofLight', { stroke: '$roof', strokeWidth: 1.05 }),
  rect(235, 78, 28, 29, '$recess', { radius: 2, stroke: '$trim', strokeWidth: 2.4 }),
  rect(239, 81, 20, 23, '$lamps', { opacity: '$lampPower' }), line(249, 78, 249, 107, '$recess', 1.5),
  path('M85 54 L94 39 L285 32 L307 46 L280 48 L257 45 L234 49 L219 48 L182 53 L158 52 L134 60 L111 53 Z M28 145 L88 149 L101 153 L135 154 L193 161 L231 163 L252 172 L325 177 L324 184 L28 156 Z', '#e8e5e2', { visible: '$snowCap' }),
  windowBox(79, 205, 38, 53), windowBox(162, 211, 40, 53, true), windowBox(246, 216, 39, 54),
  windowBox(78, 316, 43, 61), windowBox(249, 316, 44, 60), windowBox(345, 210, 21, 43), windowBox(343, 304, 21, 41),
  path('M151 410 V350 Q151 322 180 317 Q211 322 211 350 V410 Z', '$trim'),
  path('M157 411 V356 Q157 329 181 326 Q205 329 205 356 V411 Z', vertical(325, 418, '$shutters', '$recess')),
  trace('M162 368 H202 M181 329 V408 M158 391 H205', '$recess', 1.95), circle(188, 381, 2.5, '#d4a681'),
  path('M133 418 L144 407 H220 L229 417 L220 425 H138 Z M127 429 L137 422 H222 L235 430 L229 437 H129 Z', '$trim'),
  trace('M130 430 H230 M46 431 H114 M233 433 H324 L364 418', '$side', 1.7),
  path('M145 298 H216 L226 307 V316 H136 V307 Z', '$shutters', { visible: '$shop' }),
  label(180, 307, '$business', 10.5, '#ffebce', { align: 'center', baseline: 'middle', fontFamily: 'Georgia', fontWeight: 'bold', visible: '$shop' }),
  trace('M50 276 h21 M61 280 h12 M123 294 h14 M278 280 h25 M304 283 h14 M50 388 h28 M288 391 h29 M209 189 h21 M334 258 l22 -8 M335 377 l22 -8', '$side', 1.3, { opacity: 0.65 }),
], {
  defaults: { wallLight: '#ebc4aa', wall: '#cc9a85', side: '#a47a7d', roof: '#9c6368', roofLight: '#c4877e', trim: '#edcfb3', shutters: '#567575', glass: '#8faab0', recess: '#624d61', lamps: '#ffcf96', lampPower: 0.16, openShutters: true, snowCap: false, shop: true, business: 'ПЕКАРНЯ' },
  controls: [color('wall', 'Штукатурка'), color('wallLight', 'Освещённая стена'), color('roof', 'Черепица'), color('shutters', 'Ставни'), color('lamps', 'Окна'), slider('lampPower', 'Подсветка'), toggle('openShutters', 'Ставни'), toggle('snowCap', 'Снег на крыше'), toggle('shop', 'Вывеска'), { key: 'business', label: 'Надпись', type: 'text' }],
  variants: [inSeason({ snowCap: true, trim: '#dfcfca' }, 'winter'), atTwilight({ wallLight: '#e9b29f', wall: '#be8784', roof: '#956171', lampPower: 0.58 }),
    atNight({ wallLight: '#9990a5', wall: '#7d7189', side: '#6c637f', roof: '#68556d', roofLight: '#8e7287', trim: '#b3a2ad', shutters: '#4d6176', glass: '#6f8498', lampPower: 0.89 }),
    inWeather({ lampPower: 0.61, glass: '#71808b' }, 'rain', 'storm', 'fog'), inWeather({ snowCap: true }, 'snow')],
});

const chapel = block('chapel', 'Часовня с мозаичным окном', 'Каменная часовня с двухъярусным порталом, арочными окнами и черепичной кровлей.', [299, 445, 484, 373], [
  ellipse(252, 338, 230, 25, '#4e435b73'),
  path('M61 144 L233 115 L424 145 V335 L61 335 Z', linear(61, 147, 424, 320, [[0, '$light'], [0.49, '$wall'], [1, '$side']])),
  path('M214 135 L424 145 L444 320 L421 336 L218 342 Z', vertical(137, 344, '$side', '$side', '#746375')),
  path('M44 159 L81 116 L163 48 L244 99 L409 133 L454 169 L233 159 Z', vertical(49, 171, '$roofLight', '$roof')),
  path('M162 48 L244 99 L409 133 L454 169 L233 159 Z', linear(171, 53, 407, 169, [[0, '$roofLight'], [0.61, '$roof'], [1, '$roof']])),
  path('M46 160 L160 85 L230 168 V335 L54 339 Z', linear(48, 203, 229, 304, [[0, '$light'], [1, '$wall']])),
  path('M38 165 L161 70 L243 167 L231 177 L158 90 L51 176 Z', '$trim'),
  path('M46 169 L160 77 L236 170 L228 175 L158 89 L52 177 Z', '$roof'),
  trace('M44 159 L81 116 L163 48 L244 99 L409 133 L454 169 M198 92 L312 126 L423 145 M216 113 Q342 146 440 156 M222 134 Q337 154 448 166 M52 177 L159 89 L228 175', '$roofLight', 2),
  path('M112 87 L162 47 L203 75 L192 80 L180 74 L164 68 L153 73 L140 77 L133 88 Z M226 99 L244 99 L409 133 L431 150 L406 149 L388 141 L327 137 L281 125 L249 120 Z', '#e8e9e9', { visible: '$snowCap' }),
  path('M62 225 L228 220 L437 209 V216 L230 226 L62 233 Z M63 314 L229 310 L442 298 V311 L230 325 L63 327 Z', '$trim', { opacity: 0.59 }),
  repeat(7, [group([
    trace('M0 0 l166 -4 211 -14', '$side', 0.9, { opacity: 0.5 }),
    line('=13+mod(index*57,143)', 0, '=13+mod(index*57,143)', 13, '$side', 0.9, { opacity: 0.48 }),
    line('=176+mod(index*57,168)', -5, '=176+mod(index*57,168)', 8, '$trim', 0.75, { opacity: 0.4 }),
  ], { transform: { x: 64, y: '=207+index*15.3' } })]),
  circle(145, 172, 37, '$side', { stroke: '$trim', strokeWidth: 4.1 }),
  circle(145, 172, 29, '#64818d', { stroke: '$roof', strokeWidth: 2 }),
  repeat(8, [group([
    path('M0 -7 Q-13 -19 0 -28 Q13 -19 0 -7 Z', '$glass', { stroke: '#c3c4b8', strokeWidth: 1.2 }),
    trace('M0 -10 L0 -27', '$trim', 1.2),
    path('M0 -14 L-5 -19 L0 -24 L5 -19 Z', '#d2a4a1', { opacity: 0.82 }),
  ], { transform: { x: 145, y: 172, rotation: '=index*45' } })]),
  circle(145, 172, 6, '$glass', { stroke: '$trim', strokeWidth: 1.5 }),
  glow(145, 172, 38, '#ffcf9c74', { opacity: '$lampPower' }),
  path('M104 326 V265 A43 43 0 0 1 190 265 V326 Z', '$trim', { stroke: '$side', strokeWidth: 3.2 }),
  path('M113 325 V267 A34 34 0 0 1 181 267 V325 Z', vertical(234, 326, '$door', '#4b4052'), { stroke: '$side', strokeWidth: 1.7 }),
  trace('M122 259 L122 324 M133 242 L133 324 M146 236 L146 325 M159 242 L159 325 M171 257 L171 325 M115 281 H180 M115 302 H180', '#443849b9', 1.45),
  path('M141 258 L150 258 L150 270 L141 270 Z', '$glass', { opacity: '$lampPower' }),
  circle(141, 291, 2.15, '#d4a881'), circle(151, 291, 2.15, '#d4a881'),
  path('M83 338 L98 323 H189 L208 334 L204 341 H90 Z M74 351 L87 341 H206 L218 350 L209 358 H81 Z', '$trim', { stroke: '$side', strokeWidth: 1.3 }),
  ...[251, 308, 366].map((x, i) => group([
    path('M0 64 V18 Q0 4 14 0 Q28 5 28 18 V64 Z', '$side', { stroke: '$trim', strokeWidth: 4 }),
    path('M3 62 V17 Q3 8 14 4 Q25 8 25 17 V62 Z', '$glass', { opacity: '=0.45+lampPower*0.45' }),
    trace('M14 4 V63 M3 25 H26 M3 44 H26', '$side', 1.6),
    trace('M-3 65 H31', '$trim', 2.4),
  ], { transform: transform(x, 186 - i * 5, 0.96 - i * 0.04, 1) })),
  trace('M161 44 V21 M153 30 H168', '$trim', 2.7),
], {
  defaults: { light: '#e6c8b3', wall: '#c4aa9c', side: '#947c85', roof: '#975f68', roofLight: '#bf7779', trim: '#efd0b0', glass: '#b6b995', door: '#6e5157', lampPower: 0.23, snowCap: false },
  controls: [color('wall', 'Камень'), color('roof', 'Черепица'), color('trim', 'Каменный декор'), color('glass', 'Стёкла'), color('door', 'Дверь'), slider('lampPower', 'Свет'), toggle('snowCap', 'Снег на крыше')],
  variants: [inSeason({ snowCap: true, trim: '#e5d6cd' }, 'winter'), atTwilight({ light: '#e9bfae', wall: '#b99597', lampPower: 0.62 }),
    atNight({ light: '#a09aaf', wall: '#8d7e96', side: '#655f77', roof: '#684f68', roofLight: '#967485', trim: '#b7a4aa', glass: '#e7bf9c', lampPower: 0.88 }),
    inWeather({ lampPower: 0.68, roof: '#815c72' }, 'rain', 'storm', 'fog'), inWeather({ snowCap: true }, 'snow')],
});

const flight = 'fract(time*1.4+index*0.11)';
const side = '(mod(index,2)*2-1)';
const fountain = block('fountain', 'Фонтан с бронзовой чашей', 'Каменный фонтан с фонарями, брызгами и усилением струй по щелчку.', [830, 712, 366, 248], [
  ellipse(183, 219, 174, 24, '#4b40596b'),
  path('M17 184 C27 155 94 147 181 147 C274 147 343 157 353 184 L347 213 C327 235 262 244 182 243 C104 242 37 232 19 214 Z', vertical(146, 242, '$stoneLight', '$stone', '$shadow')),
  ellipse(184, 183, 168, 34, '$stoneLight', { stroke: '$shadow', strokeWidth: 2 }),
  ellipse(184, 182, 152, 25.5, vertical(152, 207, '$waterRim', '$deep', '$waterRim'), { stroke: '$shadow', strokeWidth: 2 }),
  trace('M28 202 C92 239 274 241 342 203 M37 212 C103 245 269 247 334 213 M26 173 Q87 148 169 152 Q283 146 341 174 M33 187 Q175 230 328 189', '$stoneLight', 1.65),
  ...Array.from({ length: 10 }, (_, i) => line(35 + i * 32, 207 + Math.sin(i / 9 * Math.PI) * 21, 37 + i * 32, 217 + Math.sin(i / 9 * Math.PI) * 24, '$shadow', 1.05, { opacity: 0.63 })),
  repeat(10, [ellipse('=53+index*29', '=190+8*sin(index*3.1)', '=10+2*sin(time*1.9+index)', '=1.2+0.6*abs(sin(index*1.3+time))', '$light', { opacity: '=0.3*flow*(0.6+0.4*sin(time*2.7+index))' })]),
  ellipse(183, 187, 46, 11, '#344f62aa'),
  path('M145 183 L161 168 L170 125 L162 116 Q181 105 205 116 L197 126 L205 170 L222 183 Q183 204 145 183 Z', linear(154, 131, 215, 187, [[0, '$metal'], [0.61, '$waterRim'], [1, '$shadow']])),
  path('M127 103 Q182 87 237 103 L224 128 Q207 142 184 142 Q155 140 140 127 Z', vertical(103, 143, '$metal', '#687e7e', '$shadow')),
  ellipse(182, 103, 56, 9.5, '$metal', { stroke: '$shadow', strokeWidth: 1.85 }),
  ellipse(182, 104, 49, 5.2, '$deep'),
  path('M172 104 L174 83 L185 74 L193 84 L193 104 Z', '$metal', { stroke: '$shadow', strokeWidth: 1.55 }),
  trace('M145 124 Q179 143 223 124 M159 129 Q172 137 182 136 Q194 138 212 129 M162 173 Q180 187 205 172 M167 118 L174 127 M205 118 L197 128', '$stoneLight', 1.65, { opacity: 0.66 }),
  group([
    trace('M183 77 Q174 39 150 45 Q127 52 126 100 M183 78 Q194 41 218 46 Q239 53 239 102 M180 76 Q183 27 191 23 Q198 33 188 63 M144 111 Q126 103 104 118 Q90 127 89 170 M222 111 Q244 101 262 123 Q278 137 279 171', '$light', 1.55, { opacity: '=flow*0.68' }),
    repeat(18, [circle(`=183+${side}*${flight}*(66+13*sin(index*5.7))`, `=78-4*height*${flight}*(1-${flight})+28*${flight}*${flight}`, '=0.9+mod(index,3)*0.46', '$light', { opacity: `=flow*(1-${flight}*0.56)` })]),
    repeat(18, [circle(`=183+${side}*(42+${flight}*59)`, `=112+${flight}*${flight}*62`, '=1.1+mod(index,4)*0.35', '$light', { opacity: `=flow*(0.78-${flight}*0.54)` })]),
    repeat(10, [circle(`=184+7*sin(index*4.3+time*2.7)*${flight}`, `=77-${flight}*height*(0.6+0.13*sin(index*2.7))`, 1.7, '$light', { opacity: `=flow*(0.94-${flight})` })]),
    glow(181, 185, 71, '#97f3e87f', { opacity: '$poolLight' }),
  ], { visible: '$running' }),
], {
  phase: 'motion',
  defaults: { stone: '#ad9c97', stoneLight: '#d9c4af', shadow: '#675c70', deep: '#4e868f', waterRim: '#79aca6', metal: '#9eae90', light: '#e6f4df', flow: 0.82, boost: 1, poolLight: 0.15, running: true },
  controls: [color('stone', 'Камень'), color('deep', 'Вода'), color('metal', 'Бронза'), color('light', 'Брызги'), slider('flow', 'Насыщенность струй'), slider('boost', 'Высота струи', 0.4, 2, 0.05), slider('poolLight', 'Подводная подсветка'), toggle('running', 'Подача воды')],
  script: { height: '48*boost' },
  variants: [inSeason({ stoneLight: '#cec5c7', flow: 0.51 }, 'winter'), atTwilight({ poolLight: 0.57 }),
    atNight({ stone: '#8a7b94', stoneLight: '#afa0b1', shadow: '#5e5873', deep: '#37617c', waterRim: '#628694', metal: '#92a0a9', poolLight: 0.88 }),
    inWeather({ flow: 0.56 }, 'rain', 'storm'), inWeather({ running: false, waterRim: '#9daab2', deep: '#7c90a0' }, 'snow')],
});

fountain.events = [
  { ...event('high-jet', 'По щелчку фонтан бьёт выше', 0, 4.5, 0, [
    action('self', 0, 1, { boost: 1, flow: 0.82 }, { boost: 1.85, flow: 1 }, 'out'),
    action('self', 1, 4.5, { boost: 1.85, flow: 1 }, { boost: 1, flow: 0.82 }, 'smooth'),
  ], { weather: ['clear', 'clouds', 'fog', 'rain', 'storm'] }), trigger: 'click', source: 'self' },
];

const flowers = block('planter', 'Цветочница у крыльца', 'Каменная клумба с кустом, сезонными цветами и тонкими прожилками листьев.', [646, 841, 164, 120], [
  ellipse(80, 107, 76, 11, '#5d4c6056'),
  path('M13 68 Q83 55 151 68 V100 Q143 111 80 114 Q27 112 18 104 Z', vertical(68, 114, '$rim', '$stone', '#766878')),
  ellipse(82, 68, 70, 13, '$rim', { stroke: '$stone', strokeWidth: 1.4 }),
  ellipse(81, 67, 59, 9, '#6d6166'),
  trace('M20 86 Q79 102 147 83 M21 96 Q92 112 145 94 M37 91 V106 M64 95 V111 M93 97 V112 M119 92 V108', '$rim', 1.2, { opacity: 0.62 }),
  ...[[31, 57, 14], [47, 42, 18], [63, 47, 16], [72, 26, 20], [90, 36, 20], [109, 39, 20], [123, 53, 14], [53, 58, 18], [77, 52, 23], [104, 58, 18]].map(([x, y, r], i) => ellipse(x, y, r, r * 0.78, i % 3 ? '$leaves' : '$back',
    { transform: { originX: x, originY: y, rotation: -12 + i * 3 } })),
  trace('M28 63 Q48 46 69 36 M51 64 Q63 54 74 34 M75 66 Q85 40 95 36 M84 66 Q108 52 117 44 M99 68 Q116 61 131 52', '$leafLight', 1.2),
  group(Array.from({ length: 31 }, (_, i) => {
    const x = 26 + (i * 43) % 106;
    const y = 18 + (i * 29) % 46 + Math.round(Math.abs(x - 80) * 0.35);
    const fill = i % 3 ? '$petal' : '$petalTwo';
    const size = 2.5 + (i % 4) * 0.8;
    return group([
      path(`M${-size} 0 Q${-size} ${-size * 1.3} 0 ${-size} Q${size} ${-size * 1.3} ${size} 0 Q${size} ${size * 1.2} 0 ${size} Q${-size} ${size * 1.2} ${-size} 0 Z`, fill),
      circle(0, 0, 0.96, '#f8d7a1'),
    ], { transform: transform(x, y) });
  }), { visible: '$flowering' }),
  path('M12 69 Q24 66 44 66 L55 74 L46 79 L23 76 Z M119 67 L149 66 V73 L134 79 L120 73 Z', '#e3e3e4', { visible: '$snowCap' }),
], {
  defaults: { rim: '#d4b8aa', stone: '#958691', leaves: '#728d78', back: '#567668', leafLight: '#9eb38f', petal: '#d5a4a2', petalTwo: '#e4b782', flowering: true, snowCap: false },
  controls: [color('stone', 'Камень'), color('leaves', 'Листья'), color('petal', 'Цветы'), color('petalTwo', 'Разнотонные цветы'), toggle('flowering', 'Цветение'), toggle('snowCap', 'Снег')],
  variants: [inSeason({ leaves: '#809883', petal: '#dcb6bd' }, 'spring'), inSeason({ leaves: '#97866f', back: '#787666', petal: '#bd8b76', petalTwo: '#dfb17a' }, 'autumn'),
    inSeason({ leaves: '#6f847e', flowering: false, snowCap: true }, 'winter'), atNight({ stone: '#77728a', rim: '#a698a6', leaves: '#536c75', back: '#465b6b', leafLight: '#7c9397' }),
    inWeather({ snowCap: true, flowering: false }, 'snow'), inWeather({ leaves: '#658376' }, 'rain', 'storm')],
});

const tree = block('linden', 'Липа на площади', 'Липа с графичными ветвями, объемной листвой и лёгким движением кроны.', [85, 410, 364, 465], [
  ellipse(198, 445, 128, 16, '#4f465a76'),
  path('M157 448 L169 413 Q181 342 172 264 L185 172 L198 164 Q204 217 201 262 L215 350 Q214 412 228 447 L204 444 L186 453 Z', linear(159, 391, 224, 391, [[0, '$bark'], [1, '$barkShade']])),
  trace('M175 435 Q196 388 184 332 Q180 284 194 228 Q191 206 178 172 M204 294 Q230 267 249 215 Q258 181 274 155 M188 271 Q153 245 140 203 Q127 180 109 173 M191 230 Q211 203 209 160 Q216 136 230 116 M189 420 Q205 452 215 446 M185 432 L171 450', '$barkShade', 7.3),
  trace('M179 429 Q198 364 187 329 Q183 300 192 265 M190 269 Q161 244 142 204 M208 284 Q236 260 250 215', '$bark', 2.1),
  group([
    path('M17 183 Q9 153 38 139 Q42 109 70 106 Q76 69 110 64 Q126 40 158 50 Q188 20 221 46 Q248 35 267 70 Q302 62 318 96 Q347 109 344 139 Q368 163 350 189 Q363 225 332 237 Q310 260 285 250 Q274 275 244 264 Q215 291 189 277 Q154 301 124 274 Q90 279 72 256 Q40 255 35 226 Q10 218 17 183 Z',
      radial(117, 65, 190, 166, 188, [[0, '$leafLight'], [0.52, '$foliage'], [1, '$deep']])),
    ...[[68, 182, 59, 39], [101, 138, 59, 51], [143, 111, 58, 60], [181, 87, 56, 49], [226, 91, 52, 48], [263, 115, 56, 46], [298, 150, 46, 47], [302, 196, 40, 37], [241, 195, 73, 61], [156, 207, 70, 63], [112, 220, 48, 34]].map(([x, y, w, h], i) => path(
      `M${-w} 0 q-2 ${-h * 0.45} ${w * 0.43} ${-h * 0.51} q${w * 0.22} ${-h * 0.54} ${w * 0.61} ${-h * 0.44} q${w * 0.3} ${-h * 0.17} ${w * 0.55} ${h * 0.24} q${w * 0.41} ${h * 0.01} ${w * 0.41} ${h * 0.63} q${w * 0.01} ${h * 0.54} ${-w * 0.54} ${h * 0.57} q${-w * 0.15} ${h * 0.42} ${-w * 0.62} ${h * 0.29} q${-w * 0.58} ${h * 0.16} ${-w * 0.84} ${-h * 0.78} Z`,
      radial(-w * 0.3, -h * 0.64, 0, 0, Math.max(w, h), [[0, '$leafLight'], [0.64, '$foliage'], [1, '$deep']]), { transform: transform(x, y), opacity: 0.51 + i % 3 * 0.08 })),
    ...Array.from({ length: 50 }, (_, i) => {
      const x = 37 + (i * 57) % 291;
      const y = 54 + Math.abs(179 - x) * 0.56 + (i * 33) % 101;
      const rx = 4 + i % 9 * 1.2;
      return ellipse(x, y, rx, rx * 0.56, i % 3 ? '$leafLight' : '$foliage', { opacity: 0.14 + (i % 4) * 0.14,
        transform: { originX: x, originY: y, rotation: -34 + i % 8 * 8 } });
    }),
    trace('M57 190 Q99 157 118 155 M102 128 Q134 95 151 91 M142 101 Q167 76 189 81 M200 144 Q217 122 236 128 M239 110 Q268 106 278 123 M283 160 Q304 158 324 175', '$leafLight', 1.7, { opacity: 0.45 }),
    path('M91 111 Q131 74 153 89 Q165 47 188 55 Q208 66 220 70 Q250 59 262 85 L247 92 L217 88 L195 97 L176 89 L155 96 L138 105 Z M44 182 Q61 167 78 171 L95 167 L101 175 L88 185 L59 189 Z', '#d2ddd9', { visible: '$snowCap', opacity: 0.76 }),
  ], { transform: { originX: 191, originY: 257, rotation: '=sin(time*0.87)*sway' } }),
], {
  phase: 'motion', defaults: { bark: '#8e756c', barkShade: '#5d555c', foliage: '#6f8d78', leafLight: '#a6b588', deep: '#4b675f', sway: 0.66, snowCap: false },
  controls: [color('bark', 'Кора'), color('foliage', 'Крона'), color('leafLight', 'Светлая листва'), color('deep', 'Тени на кроне'), slider('sway', 'Качание', 0, 5, 0.1), toggle('snowCap', 'Снег')],
  variants: [inSeason({ foliage: '#77947d', leafLight: '#bbce9e' }, 'spring'), inSeason({ foliage: '#b48766', leafLight: '#e5b282', deep: '#865f62' }, 'autumn'),
    inSeason({ foliage: '#788f88', leafLight: '#9fadb0', snowCap: true }, 'winter'), atNight({ bark: '#73687a', barkShade: '#555265', foliage: '#56757c', leafLight: '#8a9ba8', deep: '#3e596d' }),
    inWeather({ sway: 3.1 }, 'rain', 'storm'), inWeather({ snowCap: true }, 'snow')],
});

const passerby = block('passerby', 'Прохожий с корзиной', 'Фигура в пальто с корзиной, шагом и зонтом, который раскрывается в дождь.', [1185, 751, 104, 148], [
  ellipse(51, 142, 41, 5.3, '#4e435b73'),
  group([
    group([trace('M0 0 L-1 18 L-2 34 H4', '$boots', 5.2)], { transform: { x: 43, y: 105, rotation: '=stride*sin(time*6.8+1.3)' } }),
    group([trace('M0 0 L1 18 L4 35 H12', '$boots', 5)], { transform: { x: 55, y: 105, rotation: '=stride*sin(time*6.8+4.4)' } }),
    path('M33 59 Q43 50 53 51 Q67 53 70 66 L64 84 L70 113 Q63 120 33 115 L36 86 L28 73 Z', vertical(53, 117, '$coatLight', '$coat', '$coatDark')),
    path('M39 59 L39 75 L36 111 Q46 115 56 113 L54 73 L56 59 Z', '$coat', { opacity: 0.88 }),
    trace('M47 61 L50 110 M32 107 Q48 115 65 108', '$coatDark', 1.65),
    trace('M43 69 L38 87 L30 88 M62 67 L67 84 L77 84', '$coatDark', 2.4),
    circle(54, 45, 11.6, '#bd8d7a'),
    path('M40 43 Q38 33 47 28 Q57 23 64 29 L66 42 Q56 40 49 43 Z', '$hat'),
    path('M37 41 Q51 39 69 40 L72 44 Q62 48 40 47 Z', '$hat'),
    trace('M43 39 Q55 34 66 40 M58 50 L64 49', '$coatDark', 1.1),
    trace('M42 54 Q51 58 63 53', '$scarf', 4.1),
    path('M49 55 L46 69 L51 71 L55 58 Z', '$scarf'),
    circle(62, 45, 0.95, '#483747'),
    trace('M37 73 L32 84 L25 83 M68 74 L71 83 L78 85', '$coatLight', 2.35),
    group([
      trace('M17 91 Q27 75 36 92', '#c69976', 2.4),
      path('M13 90 L40 90 L36 105 Q27 111 18 105 Z', vertical(90, 109, '#c39071', '#8e6269'), { stroke: '#785561', strokeWidth: 1.1 }),
      trace('M15 94 Q26 99 40 94 M18 102 Q28 105 36 100 M22 93 L24 106 M29 93 L30 107 M35 93 V104', '#d2ad85', 0.92),
    ], { transform: { originX: 26, originY: 87, rotation: '=sin(time*6.8)*stride*0.52' } }),
    group([
      trace('M76 37 V86 q-1 9 -7 6', '#604e62', 2.2),
      path('M42 40 C43 18 56 9 73 8 C89 9 102 20 104 40 Q97 36 90 40 Q81 34 75 41 Q64 34 55 41 Q48 35 42 40 Z', vertical(8, 41, '$umbrella', '$coatDark'), { stroke: '$coatDark', strokeWidth: 1.4 }),
      trace('M73 8 Q57 19 55 41 M73 8 Q87 16 90 40 M73 8 L75 41', '$coatLight', 1.35),
    ], { visible: '$rainCover' }),
  ], { transform: { y: '=sin(time*13.6)*stride*0.06', originX: 51, originY: 140, rotation: '=sin(time*6.8)*stride*0.04', scaleX: '=cos(turn*pi)' } }),
  group([
    trace('M47 109 L45 135 L51 140 M55 110 L57 137 L63 140', '$boots', 4.8),
    path('M39 59 Q51 52 63 59 L62 81 L66 113 Q52 119 39 113 L41 80 Z', vertical(53, 117, '$coatLight', '$coat', '$coatDark')),
    trace('M49 60 L48 104 M40 87 L34 88 M62 75 L67 91', '$coatDark', 2.4),
    circle(51, 45, 10.6, '#bd8d7a'),
    path('M39 42 Q41 29 51 28 Q62 30 63 42 L67 46 Q52 48 36 46 Z', '$hat'),
    trace('M44 54 Q51 57 59 53', '$scarf', 4.1),
    path('M56 87 H71 L68 106 H59 Z', vertical(87, 106, '#c39071', '#8e6269')),
    group([trace('M66 26 V87', '#604e62', 2), path('M43 40 Q52 9 66 8 Q81 12 90 40 Q80 34 66 40 Q54 35 43 40 Z', '$umbrella')], { visible: '$rainCover' }),
  ], { opacity: '=1-smoothstep(0,.66,abs(cos(turn*pi)))' }),
], {
  phase: 'motion', defaults: { coat: '#718a80', coatLight: '#9da89b', coatDark: '#4f6269', boots: '#554858', hat: '#73596a', scarf: '#daae8b', umbrella: '#a37683', stride: 6, rainCover: false, turn: 0 },
  controls: [color('coat', 'Пальто'), color('hat', 'Головной убор'), color('scarf', 'Шарф'), color('umbrella', 'Зонт'), slider('stride', 'Амплитуда шага', 0, 24, 1), toggle('rainCover', 'Зонт')],
  variants: [inSeason({ scarf: '#d3b5b4', coatDark: '#49536a' }, 'winter'), atTwilight({ scarf: '#d89d84' }),
    atNight({ coat: '#576c7a', coatLight: '#7c90a0', coatDark: '#454c65', hat: '#665775' }),
    inWeather({ rainCover: true, stride: 10 }, 'rain', 'storm')],
});

const pigeons = block('pigeons', 'Голуби у фонтана', 'Три голубя клюют на мостовой, а при наведении вспархивают и снова садятся.', [1252, 905, 186, 98], [
  repeat(3, [group([
    ellipse(2, 61, 20, 3.9, '#4a40545b', { opacity: '=1-0.65*lift' }),
    group([
      trace('M2 50 L2 58 L-3 61 M8 50 L9 57 L13 59', '$feet', 1.4),
      path('M-25 46 L-11 38 L0 38 L-5 47 L-21 50 Z', '$dark'),
      path('M-11 41 Q-3 27 16 34 Q23 41 13 51 Q1 57 -11 49 Z', vertical(34, 54, '$plume', '$dark')),
      group([
        path('M4 37 Q6 27 13 23 Q23 22 25 29 Q26 36 18 41 L13 44 Z', vertical(22, 44, '$green', '$plume', '$dark')),
        path('M24 28 L31 30 L25 33 Z', '#a28b83'),
        circle(22, 27, 1.4, '#362c43'), circle(22.35, 26.65, 0.4, '#f2d6ae'),
      ], { transform: { originX: 11, originY: 43, rotation: '=pow(0.5+0.5*sin(time*2.7+index*2.1),7)*23*(1-lift)-lift*9' } }),
      path('M-11 43 Q-6 33 9 37 L11 42 Q7 53 -12 47 Z', '$wing', { opacity: '=1-lift' }),
      trace('M-8 39 L1 42 M-8 43 L1 46', '$dark', 1.25, { opacity: '=1-lift' }),
      path('M-7 45 Q-24 32 -17 13 Q-11 18 -6 21 L-3 20 L2 27 L6 24 L16 42 Q9 53 -7 45 Z', '$wing',
        { opacity: '$lift', transform: { originX: 6, originY: 43, rotation: '=sin(time*28+index*2.1)*69' } }),
    ], { transform: { x: '=lift*(19+index*8)', y: '=-lift*(30+index*5)+0.9*sin(time*2.7+index*2.1)', rotation: '=-lift*17', originX: 7, originY: 52 } }),
  ], { transform: { x: '=31+index*55', y: '=13+sin(index*1.6)*24', scaleX: '=1-index*0.09', scaleY: '=1-index*0.09' } })]),
], {
  phase: 'motion', defaults: { dark: '#635a6f', plume: '#a69baa', wing: '#b7acb3', green: '#6f8d8a', feet: '#bb8490', lift: 0 },
  controls: [color('plume', 'Оперение'), color('green', 'Шея'), color('wing', 'Крылья'), slider('lift', 'Взмах')],
  variants: [inSeason({ plume: '#b0a7b3' }, 'winter'), atTwilight({ green: '#7c938d', wing: '#c4b1b8' }),
    atNight({ dark: '#4a4b67', plume: '#80879f', wing: '#979cb0', green: '#5e7b80' }),
    inWeather({ plume: '#8b8b9b', lift: 0.08 }, 'rain', 'storm', 'snow')],
  events: [
    { ...event('flutter', 'Голуби вспархивают при приближении', 0, 3, 0, [
      action('self', 0, 1.1, { lift: 0 }, { lift: 1 }, 'out'),
      action('self', 1.1, 3, { lift: 1 }, { lift: 0 }, 'smooth'),
    ]), trigger: 'enter', source: 'self' },
  ],
});

const cat = block('cat', 'Кошка у прилавка', 'Рыжая кошка греется на камнях, двигает хвостом и поднимает голову по щелчку.', [1392, 950, 116, 94], [
  ellipse(57, 78, 53, 7, '#4f42595e'),
  group([
    trace('M28 66 Q8 73 7 61 Q7 47 21 51', '$fur', 7.3),
    trace('M11 68 Q6 66 7 61 M9 56 Q14 50 21 51', '$stripe', 3.6),
  ], { transform: { originX: 28, originY: 66, rotation: '=sin(time*0.9)*(7+attention*24)' } }),
  path('M25 67 Q25 44 43 40 Q59 36 73 49 C89 56 91 67 83 75 Q71 83 31 79 Z', vertical(39, 82, '$furLight', '$fur', '$stripe')),
  path('M53 62 Q38 53 35 69 Q37 75 53 75 M62 63 Q63 73 72 77 H86 Q90 74 87 70', '$fur', { stroke: '$stripe', strokeWidth: 1.35 }),
  trace('M37 46 L40 54 M45 43 L49 51 M55 44 L58 50 M46 74 L56 76 M73 75 Q82 78 86 74', '$stripe', 1.35),
  group([
    path('M66 54 L67 35 L77 46 Q85 40 93 46 L104 35 L102 55 Q111 64 101 73 Q87 80 74 75 Q64 69 66 54 Z', vertical(35, 75, '$furLight', '$fur')),
    path('M70 38 L72 47 L77 47 Z M100 39 L93 47 L100 49 Z', '#bb8c99'),
    path('M73 64 Q82 61 88 64 Q96 60 102 64 Q104 72 95 74 Q89 75 85 71 Q78 74 75 71 Z', '$furLight'),
    trace('M83 47 L86 53 M90 46 L90 52 M97 49 L95 54 M91 67 L88 71 L84 69 M90 69 L94 71 M75 66 L64 64 M75 69 L64 70 M100 66 L112 63 M100 69 L111 71', '$stripe', 1.1),
    path('M85 65 Q90 62 94 65 L90 68 Z', '#7b596e'),
    trace('M75 59 q4 3 8 0 M95 59 q4 3 7 0', '$stripe', 1.45, { opacity: '=1-attention' }),
    group([ellipse(79, 58, 4.5, 3.7, '$eyes'), ellipse(98, 58, 4.4, 3.7, '$eyes'), ellipse(79, 58, 0.9, 2.9, '#34314b'), ellipse(98, 58, 0.9, 2.9, '#34314b')], { opacity: '$attention' }),
  ], { transform: { x: '=attention*2', y: '=-attention*13', originX: 74, originY: 63, rotation: '=-attention*9' } }),
], {
  phase: 'motion', defaults: { fur: '#bf8c72', furLight: '#e5b68c', stripe: '#885e65', eyes: '#cad2a3', attention: 0 },
  controls: [color('fur', 'Окрас'), color('furLight', 'Светлая шерсть'), color('stripe', 'Полосы'), color('eyes', 'Глаза'), slider('attention', 'Внимание')],
  variants: [inSeason({ furLight: '#dfb29e' }, 'winter'), atTwilight({ fur: '#c8947f' }),
    atNight({ fur: '#8d7a87', furLight: '#b49ca1', stripe: '#66566f', eyes: '#bed5b4' }),
    inWeather({ attention: 0.5 }, 'rain', 'storm', 'snow')],
  events: [
    { ...event('look', 'Кошка поднимает голову', 0, 4.2, 0, [
      action('self', 0, 0.48, { attention: 0 }, { attention: 1 }, 'out'),
      action('self', 0.48, 3, { attention: 1 }, { attention: 1 }),
      action('self', 3, 4.2, { attention: 1 }, { attention: 0 }, 'smooth'),
    ]), trigger: 'click', source: 'self' },
  ],
});

const garland = block('garland', 'Флажки над улицей', 'Нитка разноцветных флажков, закреплённая между фасадами.', [552, 421, 948, 205], [
  trace('M0 13 Q487 228 948 31', '$cord', 2.3),
  repeat(20, [group([
    path('M0 0 L28 1 L13 30 Z', '$flagA', { visible: '=mod(index,3)==0', stroke: '$cord', strokeWidth: 0.65 }),
    path('M0 0 L28 1 L13 30 Z', '$flagB', { visible: '=mod(index,3)==1', stroke: '$cord', strokeWidth: 0.65 }),
    path('M0 0 L28 1 L13 30 Z', '$flagC', { visible: '=mod(index,3)==2', stroke: '$cord', strokeWidth: 0.65 }),
    trace('M2 2 L13 24 L19 5', '$cord', 0.7, { opacity: 0.42 }),
  ], { transform: { x: '=18+index*46.4', y: '=13+2*ratio*(1-ratio)*214+18*ratio', rotation: '=21*(1-2*ratio)+sin(time*1.9+index*0.65)*flutter', scaleY: '=0.87+0.13*sin(time+index*0.85)' } })]),
  circle(0, 13, 3.2, '$cord'), circle(948, 31, 3.2, '$cord'),
], {
  phase: 'motion', defaults: { cord: '#776477', flagA: '#b2737f', flagB: '#e5b481', flagC: '#7b9d91', flutter: 6 },
  controls: [color('cord', 'Шнур'), color('flagA', 'Цвет первого флажка'), color('flagB', 'Цвет второго флажка'), color('flagC', 'Цвет третьего флажка'), slider('flutter', 'Качание', 0, 25, 1)],
  variants: [inSeason({ flagA: '#a6707f', flagB: '#d9c3aa', flagC: '#7f9ca7' }, 'winter'), atTwilight({ flagA: '#b17c90', flagB: '#e2a883' }),
    atNight({ cord: '#625469', flagA: '#946a83', flagB: '#b69b92', flagC: '#6b8793' }),
    inWeather({ flutter: 18 }, 'rain', 'storm')],
});

const bench = block('bench', 'Скамья у фонтана', 'Деревянная скамья на литых опорах.', [586, 887, 213, 106], [
  ellipse(106, 92, 102, 11, '#51475863'),
  trace('M28 52 Q31 72 22 91 H16 M39 49 Q25 72 44 87 H48 M172 52 Q162 70 170 90 H163 M183 48 Q176 67 193 87 H199', '$iron', 4.1),
  trace('M31 38 Q22 22 15 26 Q8 30 16 42 L33 52 M174 37 Q166 22 157 27 Q151 35 159 40 L178 51', '$iron', 3.8),
  path('M17 49 L180 46 L194 58 L170 68 L24 66 L10 59 Z', vertical(45, 70, '$edge', '$wood', '$shade'), { stroke: '$iron', strokeWidth: 1.5 }),
  trace('M12 58 L181 54 M24 63 L175 61 M181 48 L193 58', '$edge', 1.4),
  path('M18 22 L171 20 L178 44 L24 47 Z', vertical(19, 47, '$edge', '$wood'), { stroke: '$iron', strokeWidth: 1.5 }),
  trace('M20 30 L175 27 M22 38 L176 35 M19 23 L171 21', '$edge', 1.35),
  circle(29, 33, 1.3, '$iron'), circle(168, 30, 1.3, '$iron'),
  path('M18 22 L171 20 L173 24 L141 25 L122 24 L94 27 L70 25 L29 28 L18 26 Z M17 49 L180 46 L188 52 L172 54 L152 52 L140 55 L113 53 L94 56 L72 53 L45 56 L14 57 Z', '#e4e6e9', { visible: '$snowCap' }),
], {
  defaults: { wood: '#a27a69', shade: '#765863', edge: '#cda487', iron: '#645968', snowCap: false },
  controls: [color('wood', 'Дерево'), color('edge', 'Кромка'), color('iron', 'Чугун'), toggle('snowCap', 'Снег')],
  variants: [inSeason({ snowCap: true, wood: '#9e7f78' }, 'winter'), atTwilight({ edge: '#d9ac8b' }), atNight({ wood: '#7b6e82', edge: '#9c899b', iron: '#504b63' }),
    inWeather({ snowCap: true }, 'snow'), inWeather({ wood: '#8c7171' }, 'rain', 'storm')],
});

function gear(x, y, radius, teeth, rotation, dark = false) {
  const circumference = Array.from({ length: teeth * 4 }, (_, i) => {
    const r = i % 4 === 1 || i % 4 === 2 ? radius : radius - 3.8;
    const angle = 2 * Math.PI * i / (teeth * 4);
    return [Number((r * Math.cos(angle)).toFixed(2)), Number((r * Math.sin(angle)).toFixed(2))];
  });
  const contour = 'M' + circumference.map(([px, py]) => `${px} ${py}`).join(' L') + ' Z';
  return group([
    path(contour, dark ? '$bronzeDark' : '$metal', { stroke: '$edge', strokeWidth: 0.75 }),
    circle(0, 0, radius - 7, '$cavity', { stroke: '$edge', strokeWidth: 1.15 }),
    repeat(radius > 27 ? 6 : 5, [path(`M-2.8 -4 L-3.3 -${radius - 6} H3.3 L2.8 -4 Z`, dark ? '$bronzeDark' : '$metal',
      { transform: { rotation: radius > 27 ? '=index*60' : '=index*72' } })]),
    circle(0, 0, radius * 0.19, '$metal', { stroke: '$edge', strokeWidth: 1.4 }),
    circle(0, 0, radius * 0.083, '$cavity', { stroke: '$edge', strokeWidth: 0.65 }),
  ], { transform: { x, y, rotation } });
}

const clockwork = block('clockwork', 'Механизм башенных часов', 'Открытый механизм с пятью шестернями, маятником, рейкой и металлическим ободом.', [507, 509, 184, 184], [
  circle(92, 92, 90, vertical(2, 182, '$metal', '$bronzeDark', '$edge'), { stroke: '$edge', strokeWidth: 2 }),
  circle(92, 92, 81, radial(49, 37, 92, 92, 86, [[0, '#59535e'], [0.62, '$cavity'], [1, '#262636']]), { stroke: '$edge', strokeWidth: 2.4 }),
  group([
    path('M17 56 H167 V61 H17 Z M16 104 H168 V110 H16 Z M26 136 H158 V140 H26 Z', '$bronzeDark', { opacity: 0.64 }),
    trace('M19 54 H168 M17 103 H169 M24 134 H159 M51 23 V158 M127 27 V151', '$edge', 1.3, { opacity: 0.51 }),
    group([
      trace('M92 75 V149', '$edge', 3.1),
      circle(92, 147, 17, vertical(130, 163, '$edge', '$metal', '$bronzeDark'), { stroke: '$edge', strokeWidth: 1.5 }),
      circle(92, 147, 13, null, { stroke: '#665067', strokeWidth: 1.15 }),
      trace('M86 147 H98 M92 140 V154', '#665067', 1.15),
    ], { transform: { originX: 92, originY: 75, rotation: '=sin(time*tau*speed)*11' } }),
    gear(47, 105, 19, 13, '=-time*speed*45', true),
    gear(89, 73, 36, 27, '=time*speed*22'),
    gear(132, 44, 18, 12, '=-time*speed*49.5+10', true),
    gear(137, 101, 22, 16, '=-time*speed*37.125+7'),
    gear(135, 141, 19, 14, '=time*speed*42.43-6', true),
    path('M69 25 L87 29 L93 38 L87 42 L79 34 L68 34 Z M45 141 L61 131 L68 134 L57 144 L60 154 L53 158 Z', '$bronzeDark', { stroke: '$edge', strokeWidth: 0.85 }),
    trace('M68 29 L83 31 L89 38 M45 144 L57 137 M106 126 L113 134 L109 142', '$edge', 1.4),
    glow(72, 72, 62, '#f4c38e5a', { opacity: '$backlight' }),
  ], { clip: circle(92, 92, 79, null) }),
  circle(92, 92, 84.9, null, { stroke: '$metal', strokeWidth: 2.2 }),
  repeat(12, [group([
    circle(0, -86, 2.6, '$cavity', { stroke: '$edge', strokeWidth: 0.85 }),
    line(-1.5, -85, 1.5, -87, '$edge', 0.75),
  ], { transform: { x: 92, y: 92, rotation: '=index*30' } })]),
], {
  phase: 'motion',
  defaults: { metal: '#c69d75', bronzeDark: '#8a6c68', edge: '#e5c398', cavity: '#403949', backlight: 0.34, speed: 0.86 },
  controls: [color('metal', 'Латунь'), color('bronzeDark', 'Патина'), color('edge', 'Кромки'), color('cavity', 'Основание'), slider('backlight', 'Подсветка'), slider('speed', 'Темп механизма', 0, 2, 0.05)],
  variants: [inSeason({ edge: '#ddc8b3' }, 'winter'), atTwilight({ backlight: 0.66 }), atNight({ metal: '#bf946f', bronzeDark: '#776474', edge: '#ddbc9b', cavity: '#342f48', backlight: 0.83 }),
    inWeather({ metal: '#b59a87', backlight: 0.57 }, 'rain', 'storm', 'fog', 'snow')],
});

function place(model, id, left, top, scale = 1, options = {}) {
  const [x, y, width, height] = model.bounds;
  return layer(model, id, {
    x: Math.round(left - x - (1 - scale) * width / 2),
    y: Math.round(top - y - (1 - scale) * height / 2),
    scaleX: scale,
    scaleY: scale,
    ...options,
  });
}

const [tower, mill, well, market, lantern] = townProps;
const stroller = place(passerby, 'stroller', 1124, 810, 0.84, { params: { stride: 5 }, name: 'Прохожий у фонтана' });
const vendor = place(passerby, 'seller', 1506, 789, 0.72, { params: { coat: '#ac817d', hat: '#8a6379', stride: 2 }, name: 'Продавец' });
const traveler = place(passerby, 'traveler', 1055, 632, 0.48, { params: { coat: '#776c92', scarf: '#c3ad83', stride: 9, turn: 1 }, name: 'Прохожий в переулке' });
const buyerAtMarket = { x: stroller.x + 332, y: stroller.y - 35 };
const travelerAtCorner = { x: traveler.x - 267, y: traveler.y + 42 };
const scene = {
  version: 1,
  id: 'town',
  title: 'Площадь у часовой башни',
  description: 'Старая городская площадь с часовней, пекарней и фонтаном. Наведите курсор на голубей или нажмите на башню, фонтан и кошку.',
  background: '#7b9fae',
  layers: [
    layer(sky, 'sky'), layer(hills, 'hills'),
    place(mill, 'mill', 1085, 383, 0.63), layer(roofs, 'old-roofs'),
    place(house, 'alley-yellow', 704, 477, 0.56, { params: { shop: false, wall: '#bcad91', roof: '#936a78' } }),
    place(house, 'alley-blue', 935, 491, 0.47, { params: { shop: false, wall: '#8ca6ac', wallLight: '#b5c3c0', roof: '#726a8b' } }),
    place(house, 'alley-rose', 1175, 431, 0.69, { params: { shop: false, wall: '#b58d8d', roof: '#8b6578' } }),
    layer(plaza, 'square'),
    place(house, 'left-house', -106, 387, 0.94, { params: { shop: false, wall: '#a6a8a2', wallLight: '#cbc9b1', roof: '#806a7c' } }),
    place(house, 'bakery', 1463, 322, 1.04),
    place(chapel, 'chapel', 310, 460, 1.02),
    place(tower, 'clock-tower', 430, 258, 1.39),
    place(clockwork, 'clockwork', 508, 509, 0.63, { opacity: 0 }),
    place(garland, 'flags', 624, 420, 0.97, { opacity: 0.91 }),
    place(tree, 'linden', -57, 410, 0.92),
    place(bench, 'bench-left', 240, 805, 0.83),
    place(flowers, 'chapel-flowers', 312, 795, 0.69),
    place(flowers, 'garden-box', 630, 783, 0.66, { params: { petal: '#d79d86' } }),
    traveler,
    place(lantern, 'alley-lantern', 1230, 598, 0.67),
    place(well, 'well', 1223, 716, 0.83),
    place(market, 'stall-spice', 1647, 688, 0.70, { params: { stripe: '#688987', stripeShade: '#54737b', lining: '#694d62', produce: '#b79077' } }),
    place(market, 'stall-fruit', 1525, 726, 0.93),
    vendor,
    place(lantern, 'chapel-lantern', 548, 709, 0.88),
    place(fountain, 'fountain', 778, 745, 1.12),
    stroller,
    place(flowers, 'foreground-flowers', 48, 912, 1.24, { params: { petal: '#e0aea2', petalTwo: '#edd2a2' } }),
    place(flowers, 'market-flowers', 1795, 852, 0.93),
    place(bench, 'bench-front', 449, 933, 0.96),
    place(lantern, 'market-lantern', 1817, 735, 1.13),
    place(pigeons, 'pigeons', 1115, 931, 1.03),
    place(cat, 'cat', 1488, 934, 1.05),
  ],
  events: [
    event('market-visit', 'Покупатель идёт к прилавку', 94, 43, 9, [
      action('stroller', 0, 16, { x: stroller.x, y: stroller.y }, buyerAtMarket, 'smooth'),
      action('stroller', 16, 23, { ...buyerAtMarket, stride: 5 }, { ...buyerAtMarket, stride: 5 }),
      action('stroller', 20, 23, { turn: 0 }, { turn: 1 }, 'smooth'),
      action('stroller', 23, 40, { ...buyerAtMarket, turn: 1 }, { x: stroller.x, y: stroller.y, turn: 1 }, 'smooth'),
      action('stroller', 40, 43, { turn: 1 }, { turn: 0 }, 'smooth'),
      action('stroller', 0, 16, {}, { stride: 16 }, 'pulse'),
      action('stroller', 23, 40, {}, { stride: 16 }, 'pulse'),
      action('seller', 6, 28, {}, { x: vendor.x + 30, stride: 8 }, 'pulse'),
    ], { time: ['day', 'dusk', 'dawn'] }),
    event('alley-crossing', 'Прохожий пересекает переулок', 63, 38, 16, [
      action('traveler', 0, 16, { x: traveler.x, y: traveler.y }, travelerAtCorner, 'smooth'),
      action('traveler', 16, 20, travelerAtCorner, travelerAtCorner),
      action('traveler', 17, 20, { turn: 1 }, { turn: 0 }, 'smooth'),
      action('traveler', 20, 35, { ...travelerAtCorner, turn: 0 }, { x: traveler.x, y: traveler.y, turn: 0 }, 'smooth'),
      action('traveler', 35, 38, { turn: 0 }, { turn: 1 }, 'smooth'),
    ]),
    { ...event('hour-light', 'Фонари отзываются на бой часов', 0, 6, 0, [
      action('chapel-lantern', 0, 3, { power: 0.75 }, { power: 1 }, 'pulse'),
      action('alley-lantern', 0.5, 3.5, { power: 0.75 }, { power: 1 }, 'pulse'),
      action('market-lantern', 1, 4, { power: 0.75 }, { power: 1 }, 'pulse'),
    ], { time: ['night', 'dusk'] }), trigger: 'hour' },
    { ...event('bakehouse-light', 'Нажатие зажигает окна пекарни', 0, 7, 0, [
      action('bakery', 0, 1.2, { lampPower: 0.52 }, { lampPower: 1 }, 'out'),
      action('bakery', 1.2, 7, { lampPower: 1 }, { lampPower: 0.65 }, 'smooth'),
    ], { time: ['night', 'dusk'] }), trigger: 'click', source: 'bakery' },
    { ...event('show-clockwork', 'Щелчок открывает часовой механизм', 0, 12, 0, [
      action('clockwork', 0, 0.65, { opacity: 0 }, { opacity: 1 }, 'out'),
      action('clockwork', 0.65, 10.4, { opacity: 1 }, { opacity: 1 }),
      action('clockwork', 10.4, 12, { opacity: 1 }, { opacity: 0 }, 'smooth'),
    ]), trigger: 'click', source: 'clock-tower' },
  ],
};

const blocks = [sky, hills, roofs, plaza, house, chapel, fountain, flowers, tree, passerby, pigeons, cat, garland, bench, clockwork];
module.exports = { blocks, scene };

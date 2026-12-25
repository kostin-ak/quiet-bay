'use strict';

const {
  path, rect, ellipse, circle, line, group, repeat, label, trace, linear, vertical, radial, glow, transform,
  color, slider, toggle, variant, atNight, atTwilight, inWeather, inSeason, maker, random, layer, action, event,
} = require('./drawing.cjs');

const block = maker('attic');
const windowBounds = [945, 93, 842, 603];
const glass = 'M31 545 V180 C31 110 59 81 126 57 C281 1 551 0 713 57 C775 78 802 116 802 180 V545 Z';
const aperture = path(glass, null);

const room = block('room', 'Стены и дощатый пол', 'Оттенки дерева, мягкий отражённый свет и перспективные доски пола мансарды.', [0, 0, 1920, 1080], [
  rect(0, 0, 1920, 1080, vertical(0, 1050, '$top', '$wall', '$base')),
  rect(0, 0, 1920, 1040, radial(673, 712, 673, 712, 1020, [[0, '$warm'], [.72, '#b2817a17'], [1, '#b2817a00']])),
  path('M0 0 H1920 V141 L1793 193 L1708 118 L1390 80 L938 113 L683 184 L449 283 L302 386 L149 433 L0 516 Z',
    linear(380, 0, 1047, 321, [[0, '$ceiling'], [.67, '$top'], [1, '$wall']])),
  path('M0 516 L149 432 L302 385 L444 285 L455 898 H0 Z', linear(0, 536, 450, 662, [[0, '$base'], [.73, '$left'], [1, '$wall']])),
  path('M1780 192 L1920 140 V1000 L1770 896 Z', linear(1775, 379, 1920, 379, [[0, '$wall'], [1, '$base']])),
  rect(0, 879, 1920, 42, vertical(879, 920, '$trim', '$base', '$trim')),
  trace('M0 880 H1920 M0 912 H1920', '$trim', 2, { opacity: .73 }),
  path('M0 921 L1920 884 V1080 H0 Z', vertical(884, 1080, '$floor', '$base', '$ceiling')),
  ...[[-270,476], [37,587], [283,701], [583,821], [857,937], [1171,1081], [1473,1225], [1815,1369], [2145,1519]].map(([x, end], i) => trace(`M${x} 1089 L${end} ${906-i*2.35}`, '$trim', 1.65, { opacity: .51 })),
  trace('M103 1012 L395 1005 M314 1047 L585 1038 M483 967 L675 963 M672 1001 L998 989 M876 947 L1042 944 M909 1060 L1218 1053 M1120 938 L1312 930 M1314 1000 L1650 988 M1540 1036 L1842 1028 M1557 961 L1687 950 M1809 979 L1920 975', '$trim', 1.12, { opacity: .43 }),
  path('M759 920 L1304 920 L1738 1080 H403 Z', radial(1006, 949, 1276, 977, 480, [[0, '$floorGlow'], [1, '#ba857400']])),
  trace('M487 301 Q640 257 709 252 M445 288 L445 881 M1775 200 L1771 883 M1786 883 L1919 859', '$trim', 1.35, { opacity: .64 }),
], {
  defaults: { top: '#40313e', wall: '#745451', base: '#473646', ceiling: '#302735', left: '#563a42', floor: '#866055', trim: '#a27b68', warm: '#b983716d', floorGlow: '#cc965a6f' },
  controls: [color('wall', 'Стены'), color('left', 'Боковая стена'), color('ceiling', 'Потолок'), color('floor', 'Пол'), color('trim', 'Деревянные кромки'), color('warm', 'Отражённый свет')],
  variants: [inSeason({ warm: '#ad7e7662', trim: '#a08780' }, 'winter'), atTwilight({ wall: '#775553', warm: '#d8987b83', floorGlow: '#e5ae7195' }),
    atNight({ top: '#302a3b', wall: '#5d4850', base: '#393145', ceiling: '#282536', trim: '#8a6c72', warm: '#c684755e', floor: '#6c525c' }),
    inWeather({ top: '#393442', left: '#554350', warm: '#ad807d77' }, 'rain', 'storm', 'fog', 'snow')],
});

const beams = block('beams', 'Стропила и деревянные панели', 'Стропила с видимыми соединениями и лёгкой фактурой дерева.', [0, 0, 1920, 695], [
  path('M-28 41 L41 -2 L555 229 L538 260 L474 258 Z M419 1 L501 -8 L728 209 L675 234 L643 227 Z M979 -9 L1044 -8 L1176 141 L1132 164 L1106 165 Z M1460 -16 L1530 -3 L1549 91 L1503 95 Z M1882 -1 H1935 V586 L1903 509 Z', '$shadow'),
  path('M-4 14 L41 -5 L570 224 L536 250 L482 244 Z M428 0 L487 -8 L730 208 L675 223 Z M986 -8 L1048 -8 L1180 141 L1136 158 Z M1471 -8 H1527 L1546 87 L1503 95 Z', linear(0, 17, 1621, 236, [[0, '$ridge'], [.54, '$beam'], [1, '$ridge']])),
  path('M0 462 L67 420 L259 325 L450 267 L663 206 L923 153 L1111 128 L1193 136 L1009 173 L741 226 L504 293 L267 366 L71 459 L0 504 Z', vertical(123, 497, '$edge', '$beam', '$shadow')),
  path('M1900 416 L1777 309 L1776 343 L1920 448 V426 Z M432 269 L470 282 V684 L446 694 L432 682 Z', vertical(265, 694, '$beam', '$shadow')),
  trace('M17 25 L499 237 M61 14 L536 216 M467 9 L684 211 M1017 6 L1143 144 M0 464 L258 341 L445 281 L667 218 L925 163 L1109 135 M10 483 L265 361 L488 293 L709 227 M449 295 V671 M464 306 L463 651', '$edge', 1.65, { opacity: .68 }),
  trace('M40 43 L362 188 M136 62 L369 164 M483 34 L567 115 M549 138 L644 204 M1479 7 L1511 75 M389 318 L532 275 M457 461 V521 M452 609 L452 669', '$beam', 1.25, { opacity: .67 }),
  ...[[473,234], [501,242], [673,219], [450,286], [450,305], [448,558], [441,664], [1139,141], [1510,73], [170,416]].map(([x,y]) => group([
    circle(0, 0, 3.75, '$metal', { stroke: '$shadow', strokeWidth: 1 }), line(-1.6, 1, 1.6,-1,'$shadow',.85),
  ],{ transform: transform(x,y) })),
  trace('M64 391 L190 326 L355 272 M89 371 L336 264 M1198 73 L1257 22 M1306 76 L1336 30 M1378 74 L1399 14 M1558 71 L1549 8 M1668 94 L1709 26', '$edge', 1.1, { opacity: .37 }),
], {
  defaults: { ridge: '#8d665a', beam: '#5a403f', shadow: '#342938', edge: '#a27969', metal: '#a59b93' },
  controls: [color('ridge', 'Освещённая древесина'), color('beam', 'Дерево'), color('edge', 'Кромки'), color('shadow', 'Тени')],
  variants: [inSeason({ edge: '#99817a' }, 'winter'), atTwilight({ ridge: '#9e6957', edge: '#b4826f' }),
    atNight({ ridge: '#755d62', beam: '#4d3e4c', shadow: '#2c283b', edge: '#8c7080' }), inWeather({ edge: '#8e7c7c' }, 'rain', 'storm', 'fog', 'snow')],
});

function facade(x, w, top, height, index) {
  const y = top;
  const trim = Math.round(w * .47);
  const roof = index % 4 === 1 ? `M-4 3 L7 -13 H${w - 9} L${w + 5} 2 L${w} 7 H1 Z`
    : index % 4 === 2 ? `M-3 2 L9 -8 L17 -22 H${w - 18} L${w + 4} 3 L${w - 3} 8 H2 Z`
    : `M-3 1 L${trim} -24 L${w + 3} 2 L${w - 4} 8 L${trim} -15 L2 8 Z`;
  return group([
    path(`M0 0 H${w} L${w + 17} 9 V${height - 7} L${w} ${height} H0 Z`, vertical(0, height, '$brick', '$dark')),
    path(`M${w} 0 l17 9 V${height - 7} L${w} ${height} Z`, '$dark'),
    path(roof, '$roof', { stroke: '$rim', strokeWidth: .65 }),
    rect(Math.round(w * .73), -21, 8, 24, '$roof'),
    trace(`M2 14 H${w - 2} M3 ${height - 21} H${w - 2} M${w} 10 v${height - 20}`, '$rim', .95, { opacity: .62 }),
    repeat(4, [group([
      rect(0, 0, 8, 13, '$dark', { radius: 1 }),
      rect(1.3, 1.4, 5.4, 9.5, '$light', { opacity: `=living*(.26+.73*abs(sin(index*3.1+${index*2.1})))` }),
      trace('M4 1 V11 M1.5 5 H6.5', '$dark', .75),
      rect(0,-2,8,1.3,'$rim', { opacity: .6 }),
    ], { transform: { x: `=7+mod(index,2)*${Math.round(w*.52)}`, y: '=24+floor(index*.5)*28' } })]),
  ], { transform: transform(x, y) });
}

const city = block('city', 'Город за арочным окном', 'Три плана городской застройки, часовая башенка и свет в окнах. Изображение ограничено стеклом.', windowBounds, [
  group([
    rect(0,0,842,562,vertical(0,561,'$skyTop','$skyMid','$skyLow')),
    rect(0,0,842,470,radial(552,244,552,244,447,[[0,'$skyGlow'],[1,'#e1aaa400']])),
    group([
      glow(613,193,111,'#c7cfee8d'),
      circle(613,193,25,radial(606,181,613,193,29,[[0,'#ffefe1'],[.65,'#dcd7e4'],[1,'#a4a8c1']])),
      ellipse(607,190,8,4,'#9598ae78'),ellipse(620,201,10,5,'#9598ae81'),ellipse(617,180,4.4,2.1,'#9598ae6f'),
    ], { opacity:'$moon' }),
    path('M24 205 C205 172 302 226 426 202 Q613 164 837 207 L837 232 C687 210 578 222 437 229 C309 238 218 211 24 233 Z M14 291 Q175 249 382 267 Q567 284 666 259 Q755 238 847 252 L847 273 Q748 266 657 295 Q499 312 368 299 Q163 283 14 308 Z',
      linear(26,257,840,250,[[0,'#c5c6e400'],[.23,'$cloud'],[.53,'$cloud'],[.8,'$cloud'],[1,'#c5c6e400']]), { opacity:.42 }),
    path('M0 351 L39 320 L72 321 L100 310 L127 320 L159 293 L192 300 L222 289 L254 297 L284 274 L302 289 L347 284 L365 269 L401 285 L435 275 L467 283 L505 259 L522 268 L561 264 L603 279 L637 260 L672 269 L711 249 L755 252 L786 264 L842 250 V561 H0 Z', '$far'),
    ...Array.from({ length: 31 }, (_, i) => rect(22 + i*25.4, 327+Math.round(Math.sin(i*1.9)*25), 3.2+i%4*.9, 3.4, '$light', { opacity: '=.43*living' })),
    path('M0 409 L66 360 L118 375 L195 347 L245 362 L307 337 L351 361 L381 357 L431 329 L500 350 L571 321 L606 347 L631 345 L673 325 L740 350 L767 332 L842 338 V561 H0 Z', vertical(318,545,'$far','$brick','$dark')),
    ...[[8,66,397,145],[70,55,411,134],[126,70,391,153],[190,64,419,137],[246,65,398,155],[301,74,385,170], [372,67,404,149], [437,78,398,157], [511,58,420,135], [564,60,388,166], [622,72,416,140], [690,64,398,161], [750,90,374,183]].map(([x,w,top,h],i)=>facade(x,w,top,h,i)),
    path('M527 445 L536 297 L560 285 L582 298 L589 439 Z',vertical(285,446,'$brick','$dark')),
    path('M531 299 L539 278 L560 230 L579 278 L586 300 Z M559 230 V217 H561 V230 Z', '$roof', { stroke: '$rim', strokeWidth: .9 }),
    circle(560,310,9.5,'$light',{ opacity: '=.32+living*.57', stroke: '$roof', strokeWidth: 1.5 }),
    trace('M560 305 V310 L564 312 M539 330 H581 M536 364 H585 M550 361 V345 Q560 335 569 345 V363 M549 382 V399 M568 382 V399', '$roof', 1.65),
    path('M27 489 L84 440 L138 474 L179 458 L250 471 L314 450 L354 478 L421 461 L485 493 L552 470 L606 504 L682 470 L734 473 L806 452 V561 H27 Z',vertical(435,561,'$near','$dark')),
    path('M34 490 L84 440 L139 472 L180 455 L249 470 L313 449 L353 478 M419 461 L483 492 L552 470 L605 505 M683 470 L735 473 L805 453',null,{ stroke:'$rim',strokeWidth:1.55,opacity:.66 }),
    path('M29 528 Q160 491 342 509 Q584 518 804 493 V555 H27 Z',vertical(490,555,'#6f80a000','$cloud'), { opacity: .22 }),
  ], { clip: aperture }),
], {
  defaults: { skyTop: '#547991', skyMid: '#92abb7', skyLow: '#d7b6ac', skyGlow: '#f5ccb79c', cloud: '#c5c6c7', far: '#8695ab', brick: '#8b8295', roof: '#6e647d', dark: '#4c4e6a', near: '#5f667f', rim: '#c1aab2', light: '#ffd7a0', living: .28, moon:0 },
  controls: [color('skyTop', 'Зенит за стеклом'), color('skyLow', 'Горизонт'), color('brick', 'Кирпич домов'), color('roof', 'Крыши'), color('light', 'Окна города'), slider('living', 'Городские огни'),slider('moon','Видимость Луны')],
  variants: [inSeason({ skyLow: '#d5c7ce', cloud: '#d3d5df' }, 'winter'), atTwilight({ skyTop: '#4a5a86', skyMid: '#a48ea9', skyLow: '#dba29e', skyGlow: '#eeb3ab9c', living: .68 }),
    atNight({ skyTop: '#13213c', skyMid: '#344f74', skyLow: '#635f81', skyGlow: '#9a91c66b', cloud: '#7584a1', far: '#4d617e', brick: '#535f7e', roof: '#444e70', dark: '#293551', near: '#384963', rim: '#8195b0', living: .94, moon:.86 }),
    inWeather({ skyMid: '#8290ad', skyLow: '#b3a5b2', skyGlow: '#c7c0d882', cloud: '#b0b3c4', living: .67 }, 'rain', 'storm', 'fog', 'snow'),
    variant({time:['night'],weather:['rain','storm','fog','snow']},{skyMid:'#3d5275',skyLow:'#6b708a',skyGlow:'#99a5c973',cloud:'#99a2bc',living:.84,moon:.31})],
});

const rain = block('rain', 'Дождь на стекле', 'Струйки и неподвижные капли на стекле, с независимой скоростью стекания и боковым ветром.', windowBounds, [
  group([
    rect(0,0,842,562,vertical(0,562,'#9bacc700','$fog','#b3c5d121'),{ opacity: '$condensation' }),
    repeat(38, [group([
      trace('M0 0 L-1 6 L-1 11 L-2 17 M-2 19 L-2 24', '$water', .85),
      circle(-2,24,1.25,'$water'),
    ], { transform: { x: '=mod(index*87.61+time*drift*.25+squall*drift*.6,842)', y: '=mod(index*83.76+time*speed*(.64+mod(index,5)*.11),650)-52', scaleY: '=.41+mod(index,7)*.14+squall*.32' },
      opacity: '=clamp(density+squall*.34)*(.27+mod(index,6)*.11)' })]),
    repeat(24, [group([
      ellipse(0,0,2.1,3.8,'#92a7c750'), trace('M-.85 -2 Q-2 -.7 -1.1 1.65', '$water', .72),
    ], { transform: { x: '=mod(index*37.27+15,815)', y: '=mod(index*181.42+75,530)+20', scaleX: '=.49+mod(index,4)*.26', scaleY: '=.62+mod(index,3)*.28' }, opacity: '=density*(.25+mod(index,4)*.14)' })]),
    repeat(13, [trace('M0 0 Q1 13 0 23 Q-1 29 -2 31', '$water', .78, { transform: { x: '=64+index*59+sin(index*13)*20', y: '=mod(index*39+time*speed*.21,650)-64', scaleY: '=.65+mod(index,4)*.27+squall*.38' }, opacity: '=clamp(density+squall*.34)*.41' })]),
    group([
      path('M60 501 Q146 523 207 521 Q279 531 334 524 Q401 540 510 529 Q624 542 789 510 V549 H45 Z', vertical(499,550,'#d9e8ed00','$snowTint')),
      trace('M55 531 L124 533 L145 538 L212 534 M243 543 L315 534 L376 539 M430 541 L508 537 M606 541 L664 538 L709 533 L792 533', '$snowTint', 1.4),
    ], { visible: '$frost' }),
  ], { clip: aperture }),
], {
  phase: 'motion', defaults: { water: '#dce9f3a5', fog: '#9daec763', snowTint: '#c4d2e696', density: .49, condensation: .34, speed: 56, drift: 6, frost: false, squall: 0 },
  controls: [color('water', 'Отблеск капель'), color('fog', 'Запотевшее стекло'), slider('density', 'Плотность капель'), slider('condensation', 'Запотевание'), slider('speed', 'Скорость струек', 2, 220, 4), slider('drift', 'Боковой снос', -45, 45, 1), toggle('frost', 'Иней')],
  variants: [inSeason({ frost: true, speed: 39 }, 'winter'), atTwilight({ water: '#fae5e3a8' }), atNight({ water: '#cee5fbaf', condensation: .48 }),
    inWeather({ density: .87, speed: 94 }, 'rain'), inWeather({ density: 1, speed: 160, drift: 19, condensation: .68 }, 'storm'),
    inWeather({ fog: '#b2bfcc9a', condensation: .74, density: .61 }, 'fog'), inWeather({ frost: true, density: .33, speed: 30, condensation: .56 }, 'snow')],
});

const casement = block('casement', 'Арочное окно из дерева', 'Широкая арка с резным ободом, деревянными переплётами, защёлкой и подоконником.', windowBounds, [
  path('M7 567 V177 C7 99 39 61 118 36 C281 -24 558 -24 722 36 C800 62 826 103 826 177 V567 Z ' + glass, vertical(0,567,'$rim','$wood','$shadow'), { fillRule:'evenodd' }),
  trace('M10 567 V175 C10 104 48 67 119 40 C273 -18 564 -17 723 40 C798 68 822 107 822 177 V568', '$high', 2.8),
  trace('M21 550 V178 C21 110 54 73 121 51 C283 -7 554 -5 717 49 C787 73 811 110 811 176 V547', '$shadow', 4.1),
  trace(glass, '$high', 1.4, { opacity:.63 }),
  path('M297 35 L315 30 L319 546 H300 Z M533 32 L548 36 L548 547 H529 Z M24 286 L301 282 L542 283 L806 286 L806 302 L543 303 L305 300 L26 305 Z',
    vertical(27,550,'$wood','$shadow','$wood')),
  trace('M302 37 L307 539 M536 38 L534 542 M33 289 L300 286 L542 287 L801 289 M35 301 L286 296 M552 299 L794 298', '$high', 1.45),
  path('M28 544 H809 L831 553 L825 567 H8 L3 554 Z M3 554 H831 L842 565 L832 578 H0 L-18 569 Z M0 578 H832 V592 H0 Z', vertical(543,592,'$rim','$wood','$shadow')),
  trace('M-16 569 L832 565 M0 578 H833 M4 588 H828 M22 556 L800 554', '$high', 1.9, { opacity:.71 }),
  trace('M162 48 Q278 12 401 13 Q565 13 684 43 M47 176 Q46 119 74 94 M771 102 Q791 136 788 173 M47 325 V520 M784 312 V533', '$rim', 2.45, { opacity:.66 }),
  path('M301 339 H321 L323 354 L314 367 H302 Z M315 346 L330 345 L337 352 L331 356 L316 355 Z', '$metal', { stroke:'$shadow',strokeWidth:1.55 }),
  circle(309,344,1.7,'$shadow'), circle(310,361,1.7,'$shadow'),
  path('M39 206 L237 63 L260 57 L40 244 Z M44 259 L219 124 L189 153 L45 277 Z M554 94 L663 79 L750 108 L730 109 Z M553 365 L782 298 L791 321 L553 387 Z', '$reflection', { opacity:'$shine' }),
  trace('M58 212 L187 118 M571 365 L729 319 M576 372 L677 342', '$reflection', 1.2, { opacity:'=.55*shine' }),
], {
  defaults: { rim: '#a27a72', wood: '#76535a', shadow: '#473647', high: '#ba9b92', metal: '#c09a79', reflection: '#d5e6f4', shine: .16 },
  controls: [color('wood', 'Дерево'), color('rim', 'Обод'), color('high', 'Кромки'), color('metal', 'Защёлка'), color('reflection', 'Блики стекла'), slider('shine', 'Яркость бликов')],
  variants: [inSeason({ high: '#b1a3a6' }, 'winter'), atTwilight({ rim: '#ae7e74', reflection: '#f5d9d3', shine: .2 }),
    atNight({ wood: '#665164', rim: '#8b7283', shadow: '#392f44', high: '#a08a9d', shine: .12 }),
    inWeather({ reflection: '#a7b9d1', shine: .13 }, 'rain', 'storm', 'fog', 'snow')],
});

function drape(x, scale) {
  return group([
    path('M-19 8 C-6 28 -12 64 -19 101 C-38 191 -38 277 -39 365 L-54 537 Q-39 565 -2 559 Q26 578 68 560 L96 564 C49 484 54 394 75 330 C38 302 33 268 53 198 C72 131 111 82 133 36 L132 8 Z',
      linear(-53,311,128,280,[[0,'$shadow'],[.27,'$fabric'],[.57,'$lit'],[.78,'$fabric'],[1,'$shadow']])),
    path('M26 23 C39 90 18 153 7 221 C-4 270 1 312 19 338 C2 394 8 499 24 550 L0 558 C-15 488 -16 396 1 335 C-17 300 -16 270 -7 218 C6 152 25 86 14 29 Z M87 21 C79 82 54 157 45 185 C34 236 28 301 64 332 Q39 402 53 486 Q59 533 78 555 L64 564 C32 496 31 406 51 334 C22 304 22 251 33 194 L72 70 Q83 44 79 25 Z', '$fold', { opacity:.74 }),
    trace('M-7 32 Q13 87 -6 179 T-18 317 M14 41 Q30 92 13 159 L2 211 M42 47 Q49 83 23 168 T28 330 M69 30 Q55 114 36 176 M15 360 Q-3 435 14 529 M37 360 Q25 439 43 538 M55 373 Q42 476 66 532', '$highlight', 1.75, { opacity:.56 }),
    path('M-36 325 Q7 341 69 319 L77 332 Q32 359 -34 339 Z', '$tie', { stroke:'$shadow', strokeWidth:1.35 }),
    trace('M-28 331 Q7 346 69 325 M76 329 Q87 349 71 361 L74 375 M76 333 Q103 353 90 376 L92 384', '$highlight', 1.75),
    ellipse(73,376,3,7,'$tie'), ellipse(92,385,3,6,'$tie'),
    trace('M-40 545 Q-1 547 15 554 Q42 570 67 555 L86 558', '$highlight', 1.85, { opacity:.55 }),
  ], { transform: { x, y: 0, scaleX: scale, scaleY: 1, rotation: '=sin(time*.67)*sway', originX: 28, originY: 28 } });
}

const curtain = block('curtains', 'Льняные шторы', 'Два полотнища с мягкими складками, латунным карнизом и шнурами.', [937, 102, 869, 579], [
  path('M-18 30 H888 V40 H-18 Z', vertical(28,42,'$highlight','$tie','$shadow')),
  ellipse(-17,35,10,9,'$tie'), ellipse(887,35,10,9,'$tie'),
  drape(6,1), drape(847,-1),
  ...[[-2,33],[21,35],[44,34],[67,34],[90,31],[113,33],[728,33],[750,32],[773,33],[795,32],[817,32],[839,33]].map(([x,y])=>ellipse(x,y,5,8,null,{stroke:'$tie',strokeWidth:1.55})),
], {
  phase: 'motion', defaults: { fabric:'#57747b', shadow:'#304b5c', lit:'#7a9194', fold:'#35586a', highlight:'#a4aba5', tie:'#b68f7a', sway:.48 },
  controls: [color('fabric','Полотно'), color('lit','Светлая ткань'), color('shadow','Тени'), color('tie','Шнуры'), slider('sway','Движение',0,4,.1)],
  variants: [inSeason({ fabric:'#5a7286' },'winter'), atTwilight({ lit:'#809398', highlight:'#b4aaa7' }),
    atNight({ fabric:'#455c75', shadow:'#33465f', lit:'#647d8e', fold:'#3c516f', highlight:'#899ba7' }), inWeather({ sway:1.28 },'rain','storm')],
});

const bookRng = random(344250);
function rowOfBooks(start, y, count) {
  let x = start;
  return Array.from({ length:count }, (_,i) => {
    const w=12+Math.round(bookRng()*15), h=40+Math.round(bookRng()*44);
    const spine=['$red','$olive','$blue','$brown','$gold'][i%5];
    const pos=x; x+=w+1+Math.round(bookRng()*3);
    return group([
      rect(0,-h,w,h,vertical(-h,0,spine,spine,'$shadow'),{radius:1.7}),
      trace(`M1 ${-h+4} H${w-2} M3 ${-h+8} V-3 M1 -7 H${w-2}`, '$edge', .82, { opacity:.69 }),
      path(`M${w*.22} ${-h*.67} h${w*.56} v${Math.min(16,h*.24)} h-${w*.56} Z`, '$edge', { opacity:.65 }),
      trace(`M${w*.36} ${-h*.56} h${w*.24}`, spine, .75),
    ], { transform: transform(pos,y,1,1,i%7===5?-6:i%9===8?5:0) });
  });
}

const bookcase = block('bookcase', 'Стеллаж старых книг', 'Три ряда цветных переплётов в тёмном деревянном стеллаже с нижними ящиками.', [31, 317, 432, 550], [
  path('M14 30 L388 30 L424 46 L425 514 L395 537 H13 Z', vertical(29,540,'$wood','$shadow')),
  path('M385 30 L424 46 L425 514 L394 538 Z', '$shadow'),
  rect(26,52,353,403,vertical(51,458,'$shadow','$back','$shadow')),
  path('M12 43 H395 L424 46 L402 55 H12 Z M13 496 H392 L426 477 V506 L393 528 H13 Z', '$wood'),
  ...[159,278,400].map(y=>group([
    path('M22 -1 H383 L394 6 V17 H23 L13 9 Z', vertical(-2,16,'$rim','$wood','$shadow')),
    trace('M15 5 H392 M25 13 H391', '$edge', 1.55),
  ], { transform:transform(0,y) })),
  ...rowOfBooks(41,156,12), ...rowOfBooks(49,275,11), ...rowOfBooks(46,398,12),
  path('M14 44 L391 44 V65 H14 Z M13 44 H39 V505 H13 Z M374 53 H395 V508 H374 Z M33 459 H376 V510 H32 Z', vertical(44,510,'$rim','$wood','$shadow')),
  rect(42,454,156,44,'$wood',{radius:2,stroke:'$shadow',strokeWidth:1.7}), rect(210,454,156,44,'$wood',{radius:2,stroke:'$shadow',strokeWidth:1.7}),
  trace('M47 459 H193 V493 H47 Z M215 459 H361 V493 H215 Z M16 51 H392 M26 72 V499 M381 67 V491 M13 520 H397 L423 501', '$edge',1.25,{opacity:.67}),
  trace('M111 475 Q121 484 132 475 M279 475 Q290 484 300 475', '$rim', 2.75),
  path('M17 511 H392 V527 H19 V545 H9 V529 Z M361 527 H392 V545 H381 Z', '$shadow'),
], {
  defaults: { wood:'#755253', shadow:'#392d3e', back:'#4e3a47', rim:'#9e7767', edge:'#bb9f86', red:'#a36d74', olive:'#788372', blue:'#66818d', brown:'#8f6964', gold:'#b69775' },
  controls:[color('wood','Дерево'),color('red','Красные переплёты'),color('olive','Зелёные переплёты'),color('blue','Синие переплёты'),color('gold','Светлые переплёты')],
  variants:[inSeason({ gold:'#b6a48c' },'winter'),atTwilight({ wood:'#805550',red:'#ac7073' }),atNight({ wood:'#644b58',shadow:'#312a40',blue:'#536d83',edge:'#9f8790' }),inWeather({ blue:'#6c8194',olive:'#748379' },'rain','storm','fog','snow')],
});

const carpet = block('rug', 'Ковёр с геометрическим узором', 'Низкий ворс, вытканная кайма и диагональный узор, лежащий в перспективе пола.', [470, 922, 1316, 158], [
  path('M201 11 L1014 12 L1282 147 H18 Z', '#2d26396f'),
  path('M204 7 H1012 L1243 142 H29 Z', vertical(9,142,'$field','$dark','$field')),
  path('M209 16 H1009 L1220 135 H56 Z M221 24 H998 L1193 128 H79 Z', null, { stroke:'$trim',strokeWidth:1.75,opacity:.81 }),
  path('M228 28 H995 L1185 126 H86 Z', vertical(28,124,'$base','$field','$dark'),{ opacity:.52 }),
  group(Array.from({length:11},(_,i)=> {
    const x=181+91*i;
    return group([
      path('M0 0 L28 -13 L57 0 L29 13 Z M14 0 L29 -7 L43 0 L29 7 Z',null,{ stroke:'$motif',strokeWidth:1.55 }),
      path('M29 -4 L37 0 L29 4 L21 0 Z','$trim'),
      circle(78,0,1.65,'$trim'),
    ], { transform: transform(x,73+(i%2)*2) });
  }), { clip:path('M228 29 H994 L1182 123 H90 Z',null),opacity:.76 }),
  trace('M60 132 H1204 M80 128 L224 22 M996 25 L1185 128 M212 9 H1012', '$motif', 1.6),
  repeat(41,[line('=41+index*29.6',141,'=33+index*30',151,'$trim',1.45,{opacity:'=.21+mod(index,4)*.11'})]),
], {
  defaults:{ field:'#845360', dark:'#5f465d', base:'#a66769', trim:'#bf9981', motif:'#bd8887' },
  controls:[color('field','Основное поле'),color('base','Вытканные вставки'),color('trim','Кайма'),color('motif','Орнамент')],
  variants:[inSeason({ trim:'#c2a596' },'winter'),atTwilight({ field:'#925969' }),atNight({ field:'#704e67',dark:'#503f56',trim:'#ab8da0' }),inWeather({ base:'#8b6677' },'rain','storm')],
});

const desk = block('desk', 'Письменный стол', 'Тяжёлый письменный стол с патиной, ящиками и сквозной нишей для стула.', [207, 711, 1045, 345], [
  ellipse(522,331,511,14,'#2b2235c6'),
  path('M535 233 L552 320 L577 333 L603 332 L604 315 L581 312 L566 229 Z M909 133 L919 304 L940 310 L956 302 L971 131 Z', vertical(134,335,'$shadow','$dark')),
  path('M77 134 L530 132 L549 254 H105 L72 237 Z M657 134 L915 130 L936 271 L672 275 Z', linear(73,154,926,236,[[0,'$wood'],[.47,'$shadow'],[.64,'$wood'],[1,'$shadow']])),
  path('M70 128 L125 132 L119 319 L109 336 L91 335 L84 327 Z M499 135 H542 L532 313 L515 325 L498 320 Z M649 132 L699 130 V320 L682 335 L659 330 Z M876 130 H929 L922 321 L910 336 L888 329 Z', vertical(127,338,'$wood','$shadow','$dark')),
  path('M115 154 H503 L499 208 H114 Z M711 156 L879 151 V207 L711 210 Z M711 222 L879 215 V271 L710 273 Z', '$rim', { opacity:.64 }),
  path('M119 160 L490 159 V201 L119 201 Z M717 160 L874 157 V203 L717 206 Z M718 225 L874 222 V266 L718 269 Z', vertical(156,270,'$wood','$shadow','$wood'),{stroke:'$dark',strokeWidth:1.9}),
  trace('M125 165 H482 V194 H125 Z M723 165 L867 162 V197 L723 201 Z M725 231 L867 228 V260 L725 263 Z', '$rim', 1.25, { opacity:.77 }),
  ...[[294,177],[796,176],[796,243]].map(([x,y])=>group([
    circle(-7,0,2.4,'$brass'), circle(7,0,2.4,'$brass'), trace('M-7 0 Q0 11 7 0','$brass',2.45),
  ],{transform:transform(x,y)})),
  path('M44 120 L152 55 L828 45 L1024 112 L1008 139 L938 156 L64 158 L17 143 Z', vertical(46,156,'$rim','$wood','$shadow')),
  path('M38 118 L152 55 L828 45 L1024 112 L982 125 L57 138 L17 134 Z', linear(110,49,1020,120,[[0,'$rim'],[.53,'$board'],[1,'$wood']])),
  path('M17 133 L58 139 L981 125 L1024 112 L1008 138 L938 156 L62 157 L17 143 Z', vertical(125,158,'$rim','$wood','$shadow')),
  trace('M18 134 L59 139 L981 125 L1023 113 M62 155 L939 152 L1007 137 M45 125 Q413 117 678 118 L952 113 M104 104 L874 97 M127 88 Q421 79 706 83 L890 76 M162 66 L797 54', '$grain',1.32,{opacity:.67}),
  trace('M89 175 L88 312 M113 249 V315 M669 270 L670 325 M899 269 L899 321 M841 132 H977 L1003 125 M149 140 L352 138 M338 148 L653 145', '$rim',1.45,{opacity:.72}),
], {
  defaults:{ wood:'#906459', board:'#b78870', rim:'#c69b81', shadow:'#654854', dark:'#3b2e43', brass:'#d7aa82', grain:'#c39a83' },
  controls:[color('wood','Дерево'),color('board','Столешница'),color('rim','Выступы'),color('brass','Фурнитура'),color('shadow','Тени')],
  variants:[inSeason({ board:'#b08b7d' },'winter'),atTwilight({ board:'#c79476',brass:'#e2b489' }),atNight({ wood:'#795865',board:'#9f7981',rim:'#ad888b',shadow:'#584758',grain:'#b08d95' }),inWeather({ grain:'#ab8f93' },'rain','fog','storm')],
});

const motesX = 'mod(index*47+time*5,279)';
const motesY = 'mod(index*113-time*6,177)';
const lampLight = block('lamplight', 'Пятно света от лампы', 'Плавный ореол и направленный свет на стол. Можно использовать отдельно с любым светильником.', [254, 431, 811, 446], [
  group([
    glow(294,155,244,'$halo',{opacity:'=.64*power'}),
    path('M206 145 Q260 153 323 160 L586 397 Q497 451 195 420 L73 389 Z',radial(267,185,304,298,291,[[0,'$beam'],[.57,'#ffd2a74f'],[1,'#e6af7300']]), { opacity:'=.57*power' }),
    ellipse(343,392,331,46,radial(337,397,337,397,309,[[0,'$deskLight'],[.71,'#ffc58627'],[1,'#ffc58600']]),{opacity:'=.58*power'}),
    repeat(14,[circle(`=201+${motesX}`, `=189+${motesY}`, '=.62+mod(index,4)*.26', '#ffe1af',
      {opacity:`=power*(.08+.31*pow(.5+.5*sin(time*.8+index*2.7),3))*smoothstep(0,27,min(${motesX},279-${motesX},${motesY},177-${motesY}))`})]),
  ], { opacity:'=.94+.06*sin(time*4.8)' }),
], {
  phase:'motion', defaults:{ halo:'#ffbc818c', beam:'#ffdda5a6', deskLight:'#ffd19286', power:.37 },
  controls:[color('halo','Ореол'),color('beam','Пучок света'),color('deskLight','Свет на столе'),slider('power','Яркость')],
  variants:[inSeason({ deskLight:'#f7d7a58d' },'winter'),atTwilight({ power:.8 }),atNight({ power:1 }),inWeather({ power:.77 },'rain','storm','fog','snow')],
});

const lamp = block('lamp', 'Лампа с эмалированным плафоном', 'Настольная лампа с шарнирами и зелёной эмалью. Щелчок по лампе меняет свет в сцене.', [421, 479, 231, 329], [
  ellipse(107,312,91,13,'#3f2a388b'),
  path('M35 303 L48 288 Q101 274 152 288 L170 301 Q175 310 160 317 Q117 328 46 317 Z',vertical(280,323,'$metal','$frame','$shadow')),
  ellipse(103,297,59,12,'$frame',{stroke:'$high',strokeWidth:2}),
  ellipse(103,298,42,8,'$metal',{stroke:'$shadow',strokeWidth:1.4}),
  path('M94 297 L96 264 H115 L114 297 Z M99 265 L129 192 L145 195 L114 267 Z M133 197 L107 104 L120 91 L151 187 L149 198 Z',
    linear(95,116,151,192,[[0,'$metal'],[.44,'$high'],[1,'$frame']])),
  trace('M102 261 L133 191 M137 186 L111 104 M102 269 V293 M45 304 Q87 317 156 307', '$high',2.2,{ opacity:.83 }),
  circle(141,192,13,'$frame',{stroke:'$high',strokeWidth:2}),circle(141,192,5,'$high'),
  path('M113 101 L112 72 L101 62 L98 33 L128 24 L141 49 L132 77 L125 102 Z',vertical(24,103,'$frame','$metal','$shadow')),
  ellipse(119,103,10,7,'$frame',{stroke:'$high',strokeWidth:2}),
  path('M35 83 Q55 30 88 17 Q109 8 133 20 Q183 42 204 98 Q164 132 58 116 Q34 109 35 83 Z',
    radial(82,39,106,65,112,[[0,'$rim'],[.54,'$enamel'],[1,'$shadow']])),
  path('M52 56 Q91 20 119 27 Q146 28 170 57 Q116 33 60 65 Z','$rim',{opacity:.58}),
  ellipse(119,102,84,25,vertical(79,127,'$frame','$rim','$shadow'),{transform:{rotation:8,originX:119,originY:102},stroke:'$rim',strokeWidth:2}),
  ellipse(119,103,74,19,vertical(85,123,'$shadow','$light'),{transform:{rotation:8,originX:119,originY:103},opacity:'=.42+power*.54'}),
  ellipse(127,102,18,8,'$light',{transform:{rotation:8,originX:127,originY:102},opacity:'=.26+power*.74'}),
  glow(128,108,52,'#ffcb8b90',{opacity:'=.75*power'}),
  trace('M38 95 Q68 124 149 124 Q178 124 201 104 M46 72 Q57 42 79 29 M127 33 Q149 45 169 68', '$rim', 1.4, {opacity:.72}),
  trace('M110 304 Q144 317 182 315 Q207 314 225 321', '$shadow', 2.85),
  rect(126,299,14,4.4,'$high',{radius:1.6}),
], {
  phase:'motion', defaults:{ enamel:'#648780', rim:'#9eaa8d', frame:'#6c6567', metal:'#a78a78', high:'#d9b293', shadow:'#464054', light:'#ffe1a3', power:.37 },
  controls:[color('enamel','Эмаль'),color('rim','Край плафона'),color('metal','Металл'),color('light','Свет'),slider('power','Яркость')],
  variants:[inSeason({ rim:'#a7b3a8' },'winter'),atTwilight({ power:.8,enamel:'#75887a' }),atNight({ power:1,enamel:'#57777e',shadow:'#3f4059' }),inWeather({ power:.77 },'rain','storm','fog','snow')],
});

const bookPile = block('book-pile', 'Книги и блокнот', 'Стопка книг с тканевыми корешками, листами, закладкой и карандашом.', [254, 725, 356, 122], [
  ellipse(174,100,170,11,'#3d28388b'),
  path('M16 71 L95 49 L302 58 L342 75 L273 99 L26 95 Z', '$olive',{stroke:'$shadow',strokeWidth:1.3}),
  path('M25 79 L268 84 L331 73 V90 L271 109 L25 102 Z',vertical(74,108,'$paper','$edge')),
  trace('M29 84 L266 92 L328 77 M27 91 L270 98 L330 83 M28 96 L270 103 L329 87', '$edge',1.1),
  path('M20 99 L271 106 L339 86 V94 L276 112 L21 106 Z','$olive'),
  path('M21 71 L95 50 L301 59 L341 75 L270 87 L22 80 Z', '$olive',{stroke:'$trim',strokeWidth:1.45}),
  path('M59 48 L131 28 H290 L313 43 L260 65 L57 62 Z','$rose',{stroke:'$shadow',strokeWidth:1.4}),
  path('M62 54 L257 62 L308 47 V64 L263 80 L64 74 Z',vertical(48,80,'$paper','$edge')),
  path('M57 71 L263 77 L310 63 V68 L264 84 L58 78 Z','$rose'),
  trace('M65 62 L264 70 L306 54 M65 67 L262 74 L303 59', '$edge',.97),
  path('M56 48 L131 28 H291 L312 44 L263 65 L56 57 Z','$rose',{stroke:'$trim',strokeWidth:1.3}),
  path('M101 42 L120 34 L250 35 L270 43 L235 51 L110 49 Z','$rose',{stroke:'$trim',strokeWidth:1.05}),
  path('M100 30 L145 10 L240 4 L276 16 L229 46 L115 46 Z','$blue',{stroke:'$shadow',strokeWidth:1.4}),
  path('M107 33 L226 39 L269 19 V31 L231 50 L109 47 Z',vertical(16,54,'$paper','$edge')),
  path('M100 31 L145 10 L240 4 L276 16 L229 42 L110 42 Z','$blue',{stroke:'$trim',strokeWidth:1.05}),
  trace('M123 30 L153 18 L230 10 L247 14 L217 32 L136 35 Z M140 29 L172 23 M176 22 L207 19', '$trim',1.15,{opacity:.79}),
  path('M193 44 L200 43 L199 68 L194 64 L188 66 Z','$rose'),
  trace('M269 25 L316 37', '$shadow',4.4), trace('M269 24 L313 36', '$trim',2.3),
  path('M314 33 L322 38 L313 39 Z','$paper'),
], {
  defaults:{ olive:'#6d7f6d',rose:'#a46f73',blue:'#657c93',paper:'#d9c6ac',edge:'#ad948b',trim:'#c9a98c',shadow:'#593d52' },
  controls:[color('olive','Нижняя книга'),color('rose','Средняя книга'),color('blue','Блокнот'),color('paper','Бумага'),color('trim','Тиснение')],
  variants:[inSeason({paper:'#d1c5bf'},'winter'),atTwilight({rose:'#b47c79',trim:'#d8af91'}),atNight({ blue:'#5a6985',paper:'#b7a9ab',shadow:'#47364d' }),inWeather({blue:'#6e8198'},'rain','storm')],
});

const turntable = block('turntable', 'Виниловый проигрыватель', 'Поворот пластинки, светодиод и игла на подвижном кронштейне. Щелчок запускает короткую визуальную анимацию.', [644, 671, 516, 192], [
  ellipse(266,170,235,16,'#412d448e'),
  path('M17 130 L492 115 L503 139 L491 163 L451 169 L51 176 L17 163 Z', vertical(118,177,'$wood','$shadow','$frame'),{stroke:'$frame',strokeWidth:1.55}),
  path('M17 130 L101 36 L407 13 L501 109 L487 134 L437 146 L46 151 Z', linear(35,109,484,52,[[0,'$wood'],[.46,'$edge'],[1,'$wood']]),{stroke:'$shadow',strokeWidth:1.9}),
  path('M35 126 L110 42 L402 23 L475 108 L465 122 L432 133 L61 139 Z',vertical(20,139,'$deck','$frame','$shadow'),{stroke:'$edge',strokeWidth:1.65}),
  path('M17 131 L46 151 L436 145 L488 133 L502 111 V139 L488 154 L440 159 L49 167 L17 154 Z',vertical(128,168,'$wood','$shadow','$frame')),
  trace('M18 132 L46 151 L436 145 L488 133 L501 111 M49 163 L439 154 L490 144 M29 137 L50 154 L133 153 M77 158 L257 155 M290 155 L463 149', '$edge',1.8,{opacity:.78}),
  path('M43 168 L89 168 L86 182 L54 182 Z M423 159 L466 156 L462 175 L427 177 Z','$frame'),
  ellipse(224,94,140,51,'$frame',{stroke:'$metal',strokeWidth:2.2}),
  ellipse(226,88,133,51,vertical(37,130,'$vinyl','$vinylShade','$vinyl'),{stroke:'$rim',strokeWidth:2.2}),
  ellipse(227,86,120,45,null,{stroke:'$groove',strokeWidth:1.25,opacity:.75}),
  ellipse(227,86,110,41,null,{stroke:'$groove',strokeWidth:.9,opacity:.73}),
  ellipse(227,86,99,36,null,{stroke:'$groove',strokeWidth:.95,opacity:.72}),
  ellipse(227,86,87,32,null,{stroke:'$groove',strokeWidth:.9,opacity:.66}),
  ellipse(227,86,75,27,null,{stroke:'$groove',strokeWidth:.95,opacity:.6}),
  ellipse(227,86,62,23,null,{stroke:'$groove',strokeWidth:.95,opacity:.66}),
  path('M107 74 C138 47 183 38 216 38 L178 57 L133 77 L121 89 L95 98 Q94 84 107 74 Z M265 103 L342 81 Q357 96 348 101 Q319 119 267 126 L232 129 Z',
    linear(103,45,349,115,[[0,'#a5bacd00'],[.33,'#c1d5e784'],[.55,'#a7c7d426'],[1,'#a5bacd00']]),{opacity:.52}),
  group([
    group([
      circle(0,0,45,'$sticker',{stroke:'$trim',strokeWidth:2.3}),
      circle(0,0,33,null,{stroke:'$trim',strokeWidth:1.6}),
      path('M-28 11 Q-19 -15 -10 -13 Q-5 -14 0 -7 Q9 -26 18 -16 L30 8 Q14 23 -18 21 Z','$frame',{opacity:.54}),
      path('M-17 8 L-8 -5 L-3 3 L7 -12 L19 5 L26 10 L17 15 L-20 13 Z','$trim'),
      circle(11,-12,4.6,'$trim'),
      trace('M-28 20 Q0 32 29 18 M-23 27 Q0 38 25 25','$trim',1.55),
      ...[12,58,98,237,281,332].map(deg=>line(0,-39,0,-34,'$trim',1.1,{transform:{rotation:deg}})),
    ], { transform:{rotation:'=recordTime>=0?mod(recordTime*round(speed*26/360)*360/26,360):playing?mod(time*speed,360):0'} }),
  ],{ transform:transform(227,86,1,.38) }),
  circle(227,86,3.8,'$metal',{stroke:'$frame',strokeWidth:1.2}),circle(227,85,1.35,'$trim'),
  path('M392 40 L421 36 L442 44 L435 56 L408 59 L389 52 Z','$frame',{stroke:'$rim',strokeWidth:1.35}),
  ellipse(413,46,19,8,'$metal',{stroke:'$frame',strokeWidth:1.7}),ellipse(412,45,10,5,'$rim'),
  group([
    path('M-4 -1 L-16 8 L-52 28 L-86 35 L-100 43 L-105 43 L-104 49 L-90 49 L-82 43 L-50 37 L-12 17 L3 7 Z',
      linear(-103,42,-7,7,[[0,'$shadow'],[.5,'$metal'],[1,'$rim']]),{stroke:'$frame',strokeWidth:1.6}),
    trace('M-101 45 L-88 41 L-54 32 L-14 11 L-5 5', '$trim', 1.4),
    path('M-112 42 L-99 43 L-92 49 L-100 55 L-114 51 Z','$frame',{stroke:'$rim',strokeWidth:1.35}),
    circle(-106,53,1.6,'$sticker'),
  ], { transform:{x:413,y:44,rotation:'=-19+engage*33'} }),
  ellipse(410,111,12,6,'$rim',{stroke:'$shadow',strokeWidth:1.45}),ellipse(410,108,11,5,'$metal',{stroke:'$frame',strokeWidth:1}),
  trace('M410 105 L412 109 M442 105 L455 105 L457 113 H443 Z', '$rim',1.36),
  circle(448,112,3.15,'$sticker'), circle(448,112,2.1,'$led',{ visible:'$playing' }), glow(448,112,18,'#b3efc8b0',{visible:'$playing'}),
  rect(327,148,63,8,'$shadow',{radius:1.4,stroke:'$metal',strokeWidth:1.1}),
  trace('M332 151 H355 M360 151 H383', '$trim',.85),
], {
  phase:'motion',
  defaults:{ wood:'#9f6b5b', edge:'#c99a7c', deck:'#5a5869', shadow:'#654959', frame:'#343044', metal:'#a9a0a9', rim:'#c5a99d', vinyl:'#292b41', vinylShade:'#42425b', groove:'#77798e', trim:'#e5c7ac', sticker:'#ba7983', led:'#b7f4ce', speed:200, playing:false, engage:0, recordTime:-1 },
  controls:[color('wood','Шпон корпуса'),color('deck','Панель'),color('vinyl','Пластинка'),color('sticker','Этикетка'),color('led','Индикатор'),slider('speed','Вращение, °/с',30,420,5),toggle('playing','Вращать пластинку'),slider('engage','Тонарм')],
  variants:[inSeason({ trim:'#d7c7c0' },'winter'),atTwilight({ wood:'#aa7361',sticker:'#c98187' }),atNight({ wood:'#835b6a', deck:'#4b4d69', metal:'#9f9bae', rim:'#af9dad', groove:'#6d7396' }),inWeather({ groove:'#78839c' },'rain','storm')],
});

const cup = block('cup', 'Чашка на блюдце', 'Тонкий фарфор, тёплый чай и тонкие медленные струйки пара.', [1105, 720, 156, 122], [
  ellipse(72,106,65,8,'#492f3f91'),
  ellipse(72,99,63,13,'$shade',{stroke:'$rim',strokeWidth:1.65}),
  ellipse(71,97,51,8,null,{stroke:'$rim',strokeWidth:1.3}),
  path('M105 64 Q133 56 136 70 Q137 84 108 88 L105 83 Q125 79 125 71 Q123 66 104 75 Z','$rim',{stroke:'$shade',strokeWidth:1.35}),
  path('M33 59 H110 Q111 94 79 101 L58 99 Q37 94 33 59 Z',linear(32,74,112,73,[[0,'$shade'],[.34,'$rim'],[.69,'$porcelain'],[1,'$shade']])),
  ellipse(71,60,39,12,'$rim',{stroke:'$shade',strokeWidth:1.1}),
  ellipse(71,60,34,8.2,vertical(53,66,'$tea','$shade')),
  trace('M41 59 Q68 66 101 60 M44 73 Q47 84 57 90 M102 66 Q97 82 90 87','$rim',1.1,{opacity:.82}),
  group([
    trace('M53 51 C36 38 64 25 52 16 Q41 9 50 0 M74 51 C56 42 86 31 73 18 Q61 4 77 -1 M93 50 C76 39 104 29 92 19',
      vertical(-1,51,'#f1dace00','$steam','#f1dace1f'),2.1,{opacity:'=.57+.38*sin(time*1.1)'}),
    trace('M58 42 Q46 35 58 26 Q66 19 56 13 M84 44 Q76 34 85 27 Q92 19 83 11', '$steam',1.2,{ opacity:'=.25+.22*sin(time*1.6+.7)' }),
  ],{transform:{x:'=sin(time*.88)*3',y:'=-2+sin(time*.47)*2'},visible:'$hot'}),
], {
  phase:'motion', defaults:{ porcelain:'#b0b3ad',shade:'#807d8e',rim:'#d8c8b9',tea:'#a47862',steam:'#efd4bf9e',hot:true },
  controls:[color('porcelain','Фарфор'),color('rim','Край чашки'),color('tea','Напиток'),color('steam','Оттенок пара'),toggle('hot','Пар')],
  variants:[inSeason({ porcelain:'#c8c0c1' },'winter'),atTwilight({ tea:'#b98268',rim:'#dec5ad' }),atNight({ porcelain:'#9ca7b5',shade:'#69748d',rim:'#c4b8c2',steam:'#d6c6d496' }),inWeather({ steam:'#ded2ccad' },'rain','storm','snow')],
});

const chair = block('chair', 'Кресло у окна', 'Глубокое кресло с деревянными ножками, стёганой спинкой и пледом.', [1294, 623, 469, 465], [
  ellipse(234,440,229,24,'#2521379c'),
  path('M49 372 L95 372 L84 447 L66 455 L57 446 Z M378 375 L409 375 L422 443 L405 453 L392 448 Z M114 388 L149 394 L143 430 L121 432 Z M333 391 L366 390 L356 433 L337 436 Z',vertical(363,456,'$wood','$dark')),
  path('M96 289 L62 108 Q57 73 93 47 Q151 13 232 18 Q338 10 384 62 Q403 91 394 132 L369 304 Z',vertical(19,320,'$trim','$upholstery','$shadow')),
  path('M97 259 L76 110 Q70 74 105 53 Q159 25 235 25 Q327 24 372 67 Q386 87 382 117 L359 263 Z',radial(206,65,233,163,247,[[0,'$trim'],[.52,'$upholstery'],[1,'$shadow']]),{stroke:'$seam',strokeWidth:3.2}),
  trace('M87 116 Q72 74 111 53 Q157 28 233 28 Q323 25 367 65 Q387 87 378 121 M119 75 Q164 48 235 50 Q307 48 345 74 M111 109 Q148 76 189 73 M271 72 Q322 79 352 105', '$light', 1.7,{opacity:.68}),
  repeat(4,[group([
    trace('M-22 -11 Q-5 -4 0 0 Q7 4 23 14 M-22 14 Q-6 4 0 0 Q5 -5 22 -13','$seam', 1.7),
    circle(0,0,5,'$shadow',{stroke:'$seam',strokeWidth:1}),circle(-1,-1,1.5,'$light',{opacity:.5}),
  ],{transform:{x:'=121+index*66',y:'=103+sin(index*.95)*12'}})]),
  repeat(4,[group([
    trace('M-24 -13 Q-8 -6 0 0 Q7 4 23 12 M-24 13 Q-9 5 0 0 Q8 -5 24 -14','$seam',1.7),
    circle(0,0,4.4,'$shadow',{stroke:'$seam',strokeWidth:1}),circle(-1,-1,1.2,'$light',{opacity:.47}),
  ],{transform:{x:'=119+index*67',y:'=160+sin(index*.93)*9'}})]),
  path('M25 218 Q22 197 53 187 Q99 185 128 226 L161 316 L315 319 L343 223 Q358 194 383 196 Q423 193 436 227 L424 389 Q409 412 398 418 L67 420 Q36 409 29 386 Z',vertical(188,418,'$upholstery','$shadow','$dark')),
  path('M34 222 Q45 195 73 202 Q106 211 122 247 L135 301 L99 319 L71 294 L60 383 L41 392 Z M431 228 Q409 197 383 206 Q352 209 344 235 L328 308 L364 333 L398 309 L395 405 L421 385 Z',vertical(197,407,'$trim','$upholstery','$shadow')),
  path('M92 271 Q150 227 221 230 Q319 226 369 267 L378 315 Q360 347 303 354 L125 353 Q84 340 78 310 Z',vertical(229,354,'$trim','$upholstery','$shadow'),{stroke:'$seam',strokeWidth:2.3}),
  trace('M93 275 Q160 237 225 238 Q312 237 367 275 M108 331 Q161 347 230 345 Q320 345 365 323 M66 402 Q254 422 401 401', '$light', 2, {opacity:.72}),
  path('M40 315 Q141 364 311 348 L373 336 L378 410 L308 430 L250 421 L193 433 L119 417 L74 423 Z',vertical(314,430,'$blanket','$fold','$blanket')),
  trace('M44 325 Q141 370 279 359 L361 346 M50 337 Q135 375 276 369 L364 355 M58 349 Q159 386 279 378 L367 365 M68 360 Q170 398 284 389 L371 377 M71 375 Q177 407 284 399 L372 389 M77 389 Q183 420 288 410 L373 400', '$light',1.37,{opacity:.43}),
  repeat(18,[trace('M0 0 L0 7 Q0 10 2 12','$light',.85,{transform:{x:'=76+index*16.8',y:'=420+sin(index*1.2)*5+ratio*2'},opacity:.69})]),
], {
  defaults:{ upholstery:'#98767d', trim:'#b79494', shadow:'#725568', seam:'#64495e', dark:'#42364b', wood:'#8b665f', light:'#c7a6a4',blanket:'#68858c',fold:'#536d83' },
  controls:[color('upholstery','Обивка'),color('trim','Освещённая ткань'),color('wood','Ножки'),color('blanket','Плед'),color('light','Светлые нити')],
  variants:[inSeason({ blanket:'#759095' },'winter'),atTwilight({ upholstery:'#a47d82',trim:'#c09993' }),atNight({ upholstery:'#7d7089',trim:'#a18d9f',shadow:'#665a76',light:'#b19fb2' }),inWeather({fold:'#59748d'},'rain','storm')],
});

const cat = block('sleeping-cat', 'Спящий рыжий кот', 'Кот свернулся на кресле. Двигает хвостом и ненадолго открывает глаза после щелчка.', [1380, 782, 327, 171], [
  ellipse(171,143,147,19,'#3727358d'),
  path('M17 139 C37 123 67 114 113 115 C185 108 263 110 302 131 Q318 147 287 155 Q177 173 52 159 Q13 154 17 139 Z',vertical(115,167,'$pillow','$pillowShade'),{stroke:'$pillowShade',strokeWidth:1.55}),
  trace('M26 143 Q57 159 131 160 Q221 166 293 149 M45 130 Q102 119 141 122 Q223 113 270 126','$pillowEdge',1.45,{opacity:.75}),
  trace('M50 153 Q59 149 73 153 M100 159 L114 154 M164 162 Q166 158 183 156 M213 160 L228 155 M254 155 L267 151','$pillowEdge',.93,{opacity:.56}),
  group([
    path('M213 111 C207 90 205 72 185 50 C161 21 93 23 64 43 C33 61 34 85 47 108 Q66 143 114 147 C168 157 227 144 247 128 Q256 122 252 118 Z',
      radial(110,49,135,90,137,[[0,'$light'],[.46,'$fur'],[.94,'$shade']])),
    path('M59 83 C76 50 125 46 154 69 Q191 103 154 132 Q115 157 77 136 Q52 124 59 83 Z','$fur'),
    trace('M69 61 Q98 43 135 52 M78 57 Q97 60 100 76 M96 46 Q116 48 125 61 M120 43 Q143 42 152 58 M152 49 Q171 54 178 70 M174 71 Q196 80 197 99 M59 88 Q64 106 75 110 M75 91 Q88 100 87 111','$stripe',2.45,{opacity:.76}),
    path('M165 109 Q197 91 218 112 Q221 125 195 136 Q175 141 160 137 Q148 126 165 109 Z','$light',{opacity:.61}),
    trace('M165 126 Q180 129 196 119 M178 133 Q194 131 199 125','$stripe',1.65),
  ],{transform:{originX:136,originY:144,scaleY:'=1+.027*sin(time*1.74)'}}),
  group([
    trace('M71 83 C42 83 21 98 25 120 C29 143 63 152 81 142 Q105 131 98 114','$shade',15.8),
    trace('M69 82 C44 80 24 96 29 118 C32 137 62 146 81 137 Q102 127 96 112','$fur',13.9),
    trace('M34 104 Q38 109 40 112 M36 124 Q43 123 47 123 M52 135 L60 129 M75 139 Q79 135 82 131 M91 130 Q91 125 89 121','$stripe',2.85),
  ],{transform:{originX:74,originY:89,rotation:'=sin(time*1.3)*(1.14+attention*4.6)'}}),
  group([
    path('M200 119 Q184 101 196 85 L191 62 L213 72 Q230 63 249 71 L270 57 L266 85 Q280 99 274 116 Q270 132 243 133 L217 128 Z',
      radial(232,69,235,106,65,[[0,'$light'],[.59,'$fur'],[1,'$shade']])),
    path('M196 69 L200 83 L208 75 Z M265 65 L251 76 L263 80 Z', '$ear'),
    path('M221 115 Q224 104 239 108 Q251 102 265 109 Q271 120 259 125 Q244 129 235 123 Q224 126 221 115 Z','$cream'),
    trace('M221 74 L225 82 M232 72 L233 82 M242 75 L240 82 M257 80 L250 87 M204 92 L213 97 M207 105 L215 108','$stripe',1.85),
    trace('M213 99 Q221 105 228 100 M245 99 Q254 104 261 98','$stripe',1.8,{opacity:'=1-attention'}),
    group([ellipse(221,98,7,3.8,'$eye'),ellipse(253,97,7,3.8,'$eye'),ellipse(222,98,1.3,3.3,'#302b40'),ellipse(254,97,1.3,3.35,'#302b40')],{opacity:'$attention'}),
    path('M234 111 Q240 106 246 110 L240 115 Z','$stripe'),
    trace('M240 114 L240 118 Q235 122 231 119 M240 118 Q245 122 250 118 M222 112 L206 109 M221 116 L205 118 M255 111 L274 107 M255 116 L273 118', '$stripe',1.23),
    path('M230 128 Q240 121 248 126 L253 130 Q253 136 243 138 L224 137 L217 133 Z','$cream'),
    trace('M237 131 L237 135 M243 130 L244 134','$stripe',1),
  ],{transform:{x:'=attention*4',y:'=-attention*13',originX:202,originY:119,rotation:'=-attention*4'}}),
], {
  phase:'motion', defaults:{ fur:'#c18a72', light:'#e6b38b', shade:'#90666d', stripe:'#895d68', cream:'#dfbe9b', ear:'#cf999d', eye:'#c4cf9c', pillow:'#71969a', pillowShade:'#506b80', pillowEdge:'#a4b7b3', attention:0 },
  controls:[color('fur','Шерсть'),color('stripe','Полосы'),color('cream','Светлая шерсть'),color('eye','Глаза'),color('pillow','Подушка'),slider('attention','Внимание')],
  variants:[inSeason({pillow:'#839aa6'},'winter'),atTwilight({fur:'#ce947a',light:'#ebbc94'}),atNight({fur:'#aa8290',shade:'#775e7c',cream:'#c6b0ba',pillow:'#617e97'}),inWeather({pillowShade:'#536a85'},'rain','storm','snow')],
});

const pot = block('hanging-plant', 'Вьющееся растение в кашпо', 'Тканая подвеска, керамическое кашпо и свободные побеги со слабым покачиванием.', [1750, 89, 190, 548], [
  trace('M96 0 L57 103 L38 145 M96 0 L115 109 L141 149 M96 0 V136', '$cord', 2.45),
  trace('M92 7 L90 40 M59 101 L118 104 M52 119 L127 122', '$cord', 1.15,{opacity:.61}),
  path('M26 140 L151 140 L143 199 Q115 220 65 211 Q38 205 36 193 Z',linear(28,154,145,185,[[0,'$ceramic'],[.58,'$rim'],[1,'$shadow']])),
  ellipse(89,140,63,12,'$rim',{stroke:'$shadow',strokeWidth:1.2}),ellipse(89,139,51,7.2,'#57504d'),
  trace('M42 166 Q80 178 148 161 M48 179 Q86 194 147 176 M49 196 Q94 211 140 192','$rim',1.9,{opacity:.65}),
  trace('M55 109 L42 155 L61 195 L66 220 M116 108 L140 152 L118 197 L114 220 M67 211 Q91 235 112 211 M90 220 V236','$cord',1.48),
  group([
    trace('M49 138 C31 187 42 213 54 241 Q67 278 44 322 Q30 362 55 401 M119 141 C167 186 146 241 129 273 Q102 308 126 353 Q141 389 114 441 M92 140 Q75 196 91 225 Q104 271 84 310 Q62 365 86 441 L91 465', '$stem',2.45),
    ...[[42,175,-27],[36,203,136],[51,239,-17],[56,264,134],[53,290,-36],[43,318,117],[41,354,-42],[51,384,124],[143,168,-53],[150,202,143],[139,242,-34],[124,275,116],[117,309,-25],[127,348,143],[131,384,-42],[119,422,125],[85,188,115],[89,223,-26],[93,254,134],[88,289,-25],[77,327,138],[74,359,-27],[78,397,145],[87,436,-41]].map(([x,y,a],i)=>group([
      path('M0 0 C7 -14 22 -21 38 -21 C30 -2 17 8 0 2 Z', i%3?'$leaf':'$darkLeaf'),
      trace('M0 1 Q15 -8 33 -18','$stem',.95,{opacity:.64}),
    ], {transform:{x,y,rotation:`=${a}+sin(time*.61+${i*.32})*sway`,scaleX:.89+i%3*.065,scaleY:.89+i%3*.065}})),
  ],{transform:{originX:89,originY:143,rotation:'=sin(time*.38)*sway*.46'}}),
], {
  phase:'motion',defaults:{ ceramic:'#987463', rim:'#c5a187', shadow:'#654b54', cord:'#af9584', stem:'#9ba58c',leaf:'#667e70',darkLeaf:'#43655f',sway:1.25 },
  controls:[color('ceramic','Кашпо'),color('rim','Глазурь'),color('cord','Подвес'),color('leaf','Листья'),color('darkLeaf','Тени на листьях'),slider('sway','Движение',0,7,.1)],
  variants:[inSeason({leaf:'#759086'},'spring'),inSeason({leaf:'#7a876e'},'autumn'),atTwilight({ceramic:'#aa7f69'}),atNight({ceramic:'#806774',rim:'#aa969c',leaf:'#526e77',darkLeaf:'#3b5a69'}),inWeather({sway:2.5},'rain','storm')],
});

const print = block('botanical-print', 'Ботанический рисунок', 'Оригинальный рисунок папоротника на бумаге в деревянной рамке.', [480, 236, 155, 224], [
  path('M11 18 L155 12 L156 219 L16 224 Z','#2f273b76'),
  rect(0,0,146,209,vertical(0,208,'$wood','$shadow'),{radius:2,stroke:'$edge',strokeWidth:1.8}),
  rect(7,8,131,192,'$shadow',{stroke:'$edge',strokeWidth:1.4}),
  rect(11,12,123,185,vertical(12,197,'$paper','$paperShade'),{stroke:'$shadow',strokeWidth:1.2}),
  rect(21,22,103,159,null,{stroke:'$edge',strokeWidth:.9}),
  trace('M62 167 Q80 129 79 99 Q82 65 69 36','$leaf',1.7),
  repeat(10,[group([
    path('M0 0 C-9 -4 -21 -7 -28 -20 C-11 -18 -3 -12 0 0 Z M0 0 C7 -11 18 -15 29 -15 C20 -3 9 2 0 0 Z','$leaf'),
    trace('M-25 -18 L0 0 L25 -12','$paper',.8,{opacity:.6}),
  ],{transform:{x:'=69+10*sin(index*.36)',y:'=45+index*11.4',scaleX:'=.32+ratio*.70',scaleY:'=.32+ratio*.66',rotation:'=18-ratio*32'}})]),
  label(73,186,'Polypodium',7,'$leaf',{fontFamily:'Georgia',align:'center',baseline:'middle'}),
  path('M14 13 H87 L13 103 Z','#f2e5d743'),
], {
  defaults:{wood:'#987260',shadow:'#5e4654',edge:'#ba9982',paper:'#d9c6ae',paperShade:'#aa9697',leaf:'#688076'},
  controls:[color('wood','Рама'),color('paper','Бумага'),color('leaf','Папоротник')],
  variants:[inSeason({paper:'#d5c6b6'},'winter'),atTwilight({paper:'#e0c3a9'}),atNight({wood:'#806876',paper:'#b7abb9',paperShade:'#99899f',leaf:'#617a8b'}),inWeather({leaf:'#6e8586'},'rain','storm')],
});

const recordInput = block('record-input', 'Зона нажатия проигрывателя', 'Повторное нажатие доступно после остановки пластинки.', turntable.bounds, [], { phase:'motion' });
const scene = {
  version:1,
  id:'attic',
  title:'Мансарда',
  description:'Тихий вечер под крышей. Щёлкните по лампе, проигрывателю или коту. За арочным окном меняются погода, свет города и капли на стекле.',
  background:'#473543',
  layers:[
    layer(room,'room'), layer(beams,'beams'), layer(carpet,'rug'),
    layer(city,'city'), layer(rain,'rain-window'), layer(casement,'window'), layer(curtain,'curtains'),
    layer(bookcase,'bookcase'), layer(print,'botanical-print'), layer(pot,'hanging-plant'),
    layer(chair,'chair'), layer(cat,'cat'),
    layer(desk,'desk'), layer(lampLight,'lamplight'), layer(lamp,'lamp'),
    layer(bookPile,'books',{x:46,y:-4,scaleX:.82,scaleY:.82}),
    layer(turntable,'turntable'), layer(recordInput,'record-input',{locked:true}), layer(cup,'cup',{x:10,y:-25,scaleX:.83,scaleY:.83}),
  ],
  events:[
    { ...event('play-record','Игла опускается на пластинку',0,29,0,[
      action('record-input',0,29,{visible:false},{visible:false}),
      action('turntable',0,1.3,{engage:0},{engage:1},'smooth'),
      { target:'turntable', start:0, end:27, from:{playing:true}, to:{playing:true}, script:{ recordTime:'age<1?age*age/2:age<26?age-.5:26-pow(27-age,2)/2' } },
      action('turntable',1.3,25.2,{engage:1},{engage:1}),
      action('turntable',25.2,28.5,{engage:1},{engage:0},'smooth'),
    ]), trigger:'click',source:'record-input' },
    { ...event('lampshade','Мягкий свет настольной лампы',0,13,0,[
      ...['lamp','lamplight'].flatMap(target=>[
        action(target,0,1.15,{power:.38},{power:1},'smooth'),
        action(target,1.15,10.2,{power:1},{power:1}),
        action(target,10.2,13,{power:1},{power:.38},'smooth'),
      ]),
    ]), trigger:'click',source:'lamp' },
    { ...event('cat-wakes','Кот приоткрывает глаза',0,6.9,0,[
      action('cat',0,.52,{attention:0},{attention:1},'smooth'),
      action('cat',.52,3.7,{attention:1},{attention:1}),
      action('cat',3.7,6.9,{attention:1},{attention:0},'smooth'),
    ]), trigger:'click',source:'cat' },
    event('window-squall','Порыв ветра гонит дождь по стеклу',66,16,24,[
      action('rain-window',0,16,{squall:0},{squall:1},'pulse'),
      action('curtains',0,16,{},{sway:2.1},'pulse'),
      action('hanging-plant',0,16,{},{sway:3.1},'pulse'),
    ], {weather:['clear','clouds','rain','storm']}),
    event('across-the-street','В соседних домах зажигают свет',80,12,41,[
      action('city',0,12,{living:.68},{living:1},'pulse'),
    ],{time:['dusk','night'],weather:['clear','clouds','rain','snow','fog']}),
  ],
};

const blocks=[room,beams,city,rain,casement,curtain,bookcase,carpet,desk,lampLight,lamp,bookPile,turntable,recordInput,cup,chair,cat,pot,print];
module.exports={blocks,scene};

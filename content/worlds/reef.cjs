'use strict';

// Lantern Reef. A complete world made of portable blocks. Geometry is
// generated here, then stored as ordinary editable nodes in each archive.
const {path,rect,ellipse,circle,line,group,repeat,trace,linear,vertical,radial,glow,transform,
  color,slider,toggle,atNight,atTwilight,inSeason,inWeather,maker,random,layer,action,event}=require('./drawing.cjs');
const block=maker('reef');
const blocks=[];
const add=(...args)=>{const entry=block(...args);blocks.push(entry);return entry;};
const all=[0,0,1920,1080], rnd=random(170312);
const wet=(x)=>inWeather(x,'rain','fog','storm','snow');
const objectAt=(nodes,x,y,s=1,angle=0)=>group(nodes,{transform:transform(x,y,s,s,angle)});
const tones=(tint,dim)=>[atNight({tone:dim}),atTwilight({tone:tint})];
const water=add('water','Глубина','Четыре слоя света и большой подводный ореол. Цвет поверхности зависит от месяца, солнца и волнения моря.',all,[
  rect(0,0,1920,1080,linear(0,-28,0,1080,[[0,'$top'],[.16,'$teal'],[.54,'$indigo'],[1,'$bottom']])),
  ellipse(810,36,1330,902,radial(810,36,810,36,943,[[0,'$halo'],[.43,'$mist'],[1,'#00bed000']]),{transform:{scaleX:1.26,originX:810}}),
  rect(0,0,1920,1080,linear(0,0,1920,0,[[0,'#08132f88'],[.28,'#171b5300'],[.74,'#131d4400'],[1,'#0203296e']])),
  ellipse(1530,957,670,530,radial(1530,957,1530,957,610,[[0,'#cf617c55'],[1,'#4e206600']])),
],{
  defaults:{top:'#7df7e4',teal:'#198caa',indigo:'#174b79',bottom:'#0a1435',halo:'#a2ffeee6',mist:'#35dde955'},
  controls:[['top','Свет у поверхности'],['teal','Лазурь'],['indigo','Толща воды'],['bottom','Дно'],['halo','Рассеянный свет'],['mist','Бирюзовая дымка']].map(([k,t])=>color(k,t)),
  variants:[inSeason({top:'#a6e8fe',teal:'#318fbd',indigo:'#283e78',halo:'#b6f9ffdd'},'winter'),
    inSeason({top:'#e0d9b2',teal:'#319697',halo:'#fff4c4bf'},'autumn'),
    atTwilight({top:'#ffbcab',teal:'#8973ab',indigo:'#273d76',bottom:'#181339',halo:'#ffd3aaa8',mist:'#e380b74d'}),
    atNight({top:'#27558e',teal:'#182f5a',indigo:'#151d49',bottom:'#070e2e',halo:'#65e2ff99',mist:'#653d9a40'}),
    wet({top:'#79929f',teal:'#2c657a',halo:'#afd9f784',mist:'#91c4df44'}),
  ],
});
const ripples=[];
for(let i=0;i<78;i++){
  const x=rnd()*2070-140,y=Math.pow(rnd(),2)*119,w=42+rnd()*280;
  ripples.push(path('M0 0 Q33 -8 60 -3 T136 -9 L89 0 Q50 -1 36 4 Z',i%3?'$foam':'$shade',{
    opacity:.08+rnd()*.42,transform:transform(x,y,w/136,.15+y/114,rnd()*9-5)}));
}
const surface=add('surface','Кромка волн','Рваные блики на нижней стороне волн.',[0,0,1920,165],[
  ...ripples,rect(0,0,1920,16,vertical(0,16,'#efffff40','#e5ffff00')),
],{defaults:{foam:'#bcfcff',shade:'#147c8d'},controls:[color('foam','Блики'),color('shade','Глубокая волна')],
  variants:[inSeason({foam:'#fff2d6'},'autumn'),atNight({foam:'#91def9',shade:'#0d1d49',opacity:.43}),wet({opacity:.32})]});
const streams=[];
for(const [x,w,k] of [[248,60,.13],[416,55,.23],[477,95,.09],[685,103,.42],[811,65,.2],[910,37,.31],[1095,196,.21],[1315,38,.22],[1441,106,.07],[1575,24,.13]]){
  const shift=Math.round((x-960)*.56-200);
  streams.push(path('M'+x+' -12 h'+w+' l'+(shift+w/2)+' 1000 h-'+(w*2.7)+' Z',vertical(0,946,'$tone','#8cfbff00'),{opacity:k}));
}
const beams=add('beams','Столбы света','Косые солнечные лучи уходят к песчаной отмели.',all,streams,
  {defaults:{tone:'#b7ffea'},controls:[color('tone','Свет')],variants:[inSeason({tone:'#c7ebff'},'winter'),atTwilight({tone:'#ffcaa2'}),atNight({tone:'#6abed6',opacity:.4}),wet({opacity:.23})]});
const cliffs=add('canyon','Затопленный каньон','Далёкие столбы над глубокой расщелиной.',[0,223,1920,857],[
  path('M0 106 L100 145 164 299 262 309 285 451 315 427 378 471 425 463 456 360 483 332 507 354 521 486 555 512 661 623 724 663 790 646 824 736 H0Z','$tone',{opacity:.45}),
  path('M710 680 L819 630 866 486 884 480 911 570 979 587 1056 547 1112 322 1140 306 1164 323 1176 458 1222 473 1260 410 1295 424 1311 351 1394 337 1432 273 1450 276 1461 410 1493 414 1606 366 1640 294 1723 257 1820 81 1920 75 V857 H660Z','$tone',{opacity:.37}),
  path('M0 410 L70 419 92 384 172 349 199 380 205 583 259 579 303 524 330 527 367 588 410 604 518 615 603 687 673 682 808 767 H0Z','$tone',{opacity:.7}),
  path('M1920 268 L1810 250 1777 324 1720 364 1691 463 1625 506 1608 461 1570 470 1561 511 1501 549 1404 562 1311 642 1114 730 H1920Z','$tone',{opacity:.6}),
  path('M0 692 Q303 641 690 684 T1590 631 L1920 652 V880H0Z',vertical(634,847,'$sand','#142350')),
  path('M241 675 Q461 671 676 699 Q928 732 1397 647 Q966 760 590 711Z','#6098ac35'),
  path('M967 727 C1203 698 1268 697 1370 662 Q1309 703 967 735Z','#abcbd234'),
  repeat(16,[ellipse('=103*index+84','=691+sin(index*.6)*21','=14+index*2',1.8,'#a2ebed31')]),
],{defaults:{tone:'#153052',sand:'#316880'},controls:[color('tone','Скалы'),color('sand','Отмель')],
  variants:[inSeason({sand:'#49738b'},'winter'),atTwilight({tone:'#271e4f',sand:'#59527e'}),atNight({tone:'#070f39',sand:'#1a3254'}),wet({sand:'#395c71'})]});


// The bell contracts around its rim. Tentacles have independent phases and
// separate root and tip rotations so the pulse travels down each strand.
const tendrils=[];
for(let i=0;i<13;i++){
  const u=(i-6)/6, start=Math.round(134*u), bend=Math.round(42*u-28);
  const height=Math.round(220+(1-Math.abs(u))*143+rnd()*62);
  const tip=Math.round(height*.57);
  const width=(i%3===2?3.5:1.55);
  const top='M0 0 C-14 40 '+(bend-11)+' '+(tip*.33|0)+' '+bend+' '+(tip*.53|0)+' S'+(bend+14)+' '+(tip*.8|0)+' '+(bend-6)+' '+tip;
  const end='M0 0 C-49 61 39 '+(height-tip-32)+' -20 '+(height-tip);
  const phase='beat*1.12+'+(i*.62).toFixed(2);
  tendrils.push(group([
    trace(top,i%3?'$vein':'$inner',width),
    group([trace(end,i%3?'$vein':'$inner',width*.8),circle(-20,height-tip,width*1.25,'$tip')],
      {transform:{x:bend-6,y:tip,rotation:'=14*sin('+phase+'-1.6)+lean'}}),
    ...(i%3?[]:[circle(bend,tip*.53,3.8,'$tip')]),
  ],{opacity:.57+(i%3)*.17,transform:{x:start,y:18+7*Math.cos(u*3),rotation:'=7*sin('+phase+')+lean'}}));
}
const lace=[];
for(let i=0;i<5;i++){
  const xx=(i-2)*28;
  const wave='=5*sin(beat*.9+'+(i*1.23).toFixed(2)+')+lean';
  const plumes='M0 0 Q28 16 19 41 Q51 79 15 89 Q30 107 11 124 Q-12 147 8 162 Q28 177 2 192 Q-28 214 -2 245 Q-46 222 -18 183 Q-46 166 -26 144 Q-44 97 -15 85 Q-29 31 0 0Z';
  lace.push(group([
    path(plumes,vertical(22,236,'$inner','$vein','#ffb8ae12'),{opacity:.88}),
    trace('M4 13 Q-15 29 7 61 T-7 130 Q-17 163 -9 169 T-12 218','$tip',2.2,{opacity:.43}),
    trace('M-3 17 Q18 57 3 82 T-5 146 Q4 163 -5 174 T-11 225','$heart',5.3,{opacity:.78}),
  ],{transform:{x:xx,y:21,rotation:wave,scaleX:.89,scaleY:1.18-Math.abs(i-2)*.21}}));
}
const hood='M-185 14 C-184 -69 -106 -134 0 -134 C102 -134 181 -76 185 14 C170 39 150 25 134 14 Q108 48 78 21 Q43 54 18 24 Q-19 57 -48 23 Q-79 47 -108 15 Q-139 40 -160 12 Q-176 30 -185 14Z';
const folds=[];
for(let i=-4;i<=4;i++){
  const a=i/4;
  folds.push(trace('M'+(a*29)+' -130 Q'+(a*136)+' -108 '+(a*168)+' '+(23-Math.abs(i)*2),'$vein',2.1,{opacity:.62}));
}
const cap=[
  path(hood,radial(-47,-95,-20,-40,215,[[0,'$tip'],[.25,'$vein'],[.53,'$shade'],[1,'$heart']]),{opacity:.95}),
  group([
    ellipse(10,31,168,103,vertical(-79,8,'$shade','$heart'),{opacity:.86}),
    path('M-177 6 Q-130 -118 -68 -102 Q-122 -81 -147 14Z','#ffffff41'),
    path('M-83 -18 Q-43 -152 8 -109 Q-19 -73 -31 -7Z','#fffded3b'),
    ...folds,
    path('M-191 -15 Q-111 -3 -48 3 T188 -14 V66 H-192Z',vertical(-21,32,'#ffbaff00','$inner')),
    repeat(20,[circle('=-174+index*18','=3+10*cos(index*.37)','=1.2+mod(index,3)','$tip',{opacity:.87})]),
    repeat(15,[ellipse('=-150+index*20','=-22-65*sin(index*.205)-mod(index,5)*4','=3+mod(index,3)',2.6,'#fffada85')]),
    trace('M-119 -80 Q-53 -137 34 -119','#fffef085',7),
    trace('M-145 -57 L-135 -67','#fffef0ce',5),
  ],{clip:path(hood,null)}),
  trace(hood,'$vein',3.3,{opacity:.8}),
  trace('M-183 10 Q-119 -15 0 -12 Q128 -11 184 10','$tip',3.4,{opacity:.68}),
  ellipse(-32,-100,17,5,'#fffdeea6',{transform:{rotation:-17,originX:-32,originY:-100}}),
];
const jelly=add('lantern','Медуза-фонарик','Собственный ритм пульса, длина щупалец и цвета купола. Наведите мышь, чтобы медуза чуть отклонилась.',[937,144,632,748],[
 group([
    glow(0,-25,293,'$halo',{opacity:'=clamp(brilliance*(.88+.12*cos(beat)))'}),
    ellipse(0,12,175,48,'$heart',{opacity:.79}),
    group(tendrils,{transform:{scaleX:'=1+.025*sin(beat-.55)',scaleY:'=lengthFactor*(1+.024*cos(beat-.8))'}}),
    group(lace,{transform:{scaleX:'=.91+.06*sin(beat-1.2)',scaleY:'=lengthFactor'}}),
    glow(0,35,111,'$center',{opacity:.66}),
    group(cap,{transform:{scaleX:'=1+.048*sin(beat)',scaleY:'=1-.063*sin(beat)'}}),
    glow(-29,-54,130,'$center',{opacity:'=.22+.13*sin(beat)'}),
  ],{transform:{x:'=316+18*sin(beat*.32)',y:'=235+18*sin(beat*.5)+rise',rotation:'=incline+3*cos(beat*.45)+lean*.28'}}),
],{
  phase:'motion',
  defaults:{tip:'#fff9c9',vein:'#ffce9c',shade:'#ff8879',heart:'#ae4178',inner:'#f86186',halo:'#ff887e75',
    center:'#ffd384b0',rate:1.19,phaseShift:0,brilliance:1,lengthFactor:1,incline:13,rise:0,current:2},
  controls:[['tip','Края купола'],['vein','Прожилки'],['shade','Верх купола'],['heart','Сердцевина'],['inner','Щупальца'],
    ['halo','Ореол'],['center','Ядро свечения']].map(([k,t])=>color(k,t)).concat([
      slider('rate','Частота пульса',0,4,.01),slider('phaseShift','Начальная фаза',0,10,.1),
      slider('brilliance','Яркость',0,2,.02),slider('lengthFactor','Длина щупалец',.35,1.2,.01),
      slider('incline','Наклон',-55,55,.5),slider('rise','Глубина',-280,280,1),slider('current','Течение',-8,8,.1)]),
  script:{beat:'time*rate + phaseShift',lean:'current + min(6,wind*.25) + 2.1*sin(beat*.4)',
    rotation:'rotation + 7 * pointerActive * clamp(1 - hypot(pointerX - (1253+x),pointerY - (445+y))/470)'},
  variants:[inSeason({vein:'#ffe0d3',shade:'#fa89a4'},'winter'),atNight({brilliance:1.25,halo:'#ff5ed394'}),
    atTwilight({shade:'#ffb383'}),wet({incline:19,current:5})],
});


// Forked corals are authored with a seeded branch generator. Each resulting
// silhouette is a set of curves, so changes remain editable in the designer.
function fan(seed) {
  const rand=random(seed);
  const groups=Array.from({length:5},()=>[]);
  const tips=[];
  function fork(x,y,a,len,depth) {
    const nextX=x+Math.sin(a)*len,nextY=y-Math.cos(a)*len;
    const midX=x+Math.sin(a-.21)*len*.53,midY=y-Math.cos(a-.21)*len*.53;
    groups[depth].push('M'+Math.round(x)+' '+Math.round(y)+' Q'+Math.round(midX)+' '+Math.round(midY)+' '+Math.round(nextX)+' '+Math.round(nextY));
    if(depth===4){
      if(rand()>.15)tips.push(circle(nextX,nextY,2.1+rand()*2.2,'$tip',{opacity:.52+rand()*.45}));
      return;
    }
    const bar=.62+rand()*.23;
    fork(nextX,nextY,a-.19-rand()*.46,len*bar,depth+1);
    fork(nextX,nextY,a+.1+rand()*.34,len*(.64+rand()*.21),depth+1);
  }
  for(const a of [-1.12,-.53,.1,.76,1.05])fork(198,267,a,69+rnd()*16,0);
  return [
    ...groups.flatMap((paths,i)=>[paths.slice(0,40),paths.slice(40)].filter(a=>a.length).map(g=>
      trace(g.join(' '),i<2?'$core':i<4?'$branches':'$edge',[22,16,10,6,3][i]))),
    ...tips,
  ];
}
const fanCoral=add('fan','Коралловый веер','Пять стволов расходятся в ветви с живыми точками на концах.',[0,0,410,280],fan(661),{
  defaults:{core:'#8d355c',branches:'#d14e71',edge:'#ff8078',tip:'#ffbd8b'},
  controls:[['core','Ствол'],['branches','Развилки'],['edge','Ветви'],['tip','Полипы']].map(([key,title])=>color(key,title)),
  variants:[inSeason({branches:'#c44b81'},'winter'),atNight({core:'#321845',branches:'#733165',edge:'#e46ca3',tip:'#ffcded'}),wet({opacity:.84})],
});
const spires=add('garden','Сад трубчатых кораллов','Бордовые чашечки с тёплой светящейся каймой.',[0,0,356,250],[
  ...Array.from({length:14},(_,i)=>{
    const x=58+(i*87)%254,y=175+i*3.1,h=48+rnd()*116;
    return objectAt([
      path('M-16 0 Q-17 -52 -29 -122 Q-10 -141 29 -126 Q12 -43 21 3Z',linear(-27,0,26,0,[[0,'$shade'],[.56,'$body'],[1,'$shade']])),
      path('M-15 -108 Q-2 -47 -3 -12 L-5 -12 Q-8 -70 -21 -108Z','#ffd1ab43'),
      ellipse(0,-124,30,13,'$lip'),ellipse(0,-126,24.5,8.6,'$shade'),ellipse(4,-123,19,4.7,'$body',{opacity:.7}),
      circle(17,-120,4,'$shine'),
      circle(7,-91,3.8,'$lip',{opacity:.65}),circle(12,-84,2.9,'$lip',{opacity:.52}),
    ],x,y,h/140,(x-183)*.14);
  }),
],{
  defaults:{body:'#d95c63',shade:'#73224e',lip:'#ffac79',shine:'#ffeebc'},
  controls:[color('body','Ткань'),color('shade','Тени'),color('lip','Края'),color('shine','Крапинки')],
  variants:[inSeason({body:'#cf5075'},'spring'),atNight({body:'#9c3e80',shade:'#421950',lip:'#ef8db8'}),wet({body:'#9d426c'})],
});
const fronds=[];
for(let i=0;i<11;i++){
  const h=184+rnd()*173, x=133+(i*37)%109;
  const a=(x-188)*.64;
  fronds.push(path('M0 0 C-35 -116 45 -123 -6 -198 Q-25 -226 1 -272 C-1 -208 54 -228 20 -133 C-16 -57 17 -71 0 0Z',
    i%2?vertical(-250,0,'$edge','$tone'):vertical(-262,0,'$shade','$tone'),
    {transform:{x,y:377,rotation:'='+a.toFixed(2)+'+sway*sin(time*rate+'+i+')',scaleY:h/276,scaleX:.5+rnd()}}));
}
const kelp=add('kelp','Ленты ламинарии','Гибкие листья колышутся у дна в разном ритме.',[0,0,380,388],fronds,{
  phase:'motion',defaults:{tone:'#081832',edge:'#1c9398',shade:'#136575',rate:.56,sway:3.8},
  controls:[color('tone','Корневище'),color('edge','Освещённый лист'),color('shade','Тёмный лист'),slider('rate','Темп',0,2,.02),slider('sway','Размах',0,12,.1)],
  variants:[inSeason({edge:'#66a886'},'summer'),atTwilight({edge:'#8d83ac'}),atNight({edge:'#247b96',shade:'#20406a'}),wet({sway:6.4,rate:.87})],
});
const arch=add('arch','Каменные врата','Давние ворота с мозаикой. Их створка скрывается в зарослях.',[0,0,516,527],[
  path('M27 524 V211 A212 211 0 1 1 451 211 V528H378 V211 A139 139 0 1 0 100 211 V526Z',vertical(0,514,'$light','$body')),
  path('M378 524V211 A139 139 0 1 0 100 211 V528 H132 V215 A125 122 0 1 1 378 218Z','$shade',{opacity:.73}),
  trace('M47 523V209 A192 193 0 1 1 430 214 V520','$edge',4),
  trace('M84 525V205 A155 154 0 1 1 394 214 V510','$shade',5),
  repeat(12,[line(239,2,239,72,'$shade',3,{transform:{originX:239,originY:210,rotation:'=-82.5+index*15'}})]),
  repeat(13,[path('M239 26 l7 11 -7 11 -7 -11 Z','$edge',{transform:{originX:239,originY:210,rotation:'=-90+index*15'}})]),
  ...[47,401].flatMap(x=>[rect(x-34,188,121,41,'$body'),rect(x-39,189,129,9,'$light'),rect(x-30,211,113,11,'$shade'),
    rect(x-26,233,103,10,'$shade'),rect(x-21,243,92,277,'$body'),rect(x-18,244,12,270,'$light'),
    rect(x+37,243,30,279,'$shade'),rect(x-34,480,118,41,'$shade'),
    ...[0,1,2].map(n=>rect(x-5+n*12,251,5,217,'$shade',{opacity:.75}))]),
  path('M-2 459 L113 451 140 511 287 501 475 422 511 528 -3 528Z','$shade'),
  path('M207 5 L268 5 257 66 241 82 219 69Z','$body'),path('M239 12 L252 38 237 56 226 38Z','$edge'),
],{defaults:{body:'#19516d',light:'#397a8a',shade:'#113b61',edge:'#5aada9'},controls:[color('body','Камень'),color('light','Свет'),color('shade','Тень'),color('edge','Мозаика')],
  variants:[inSeason({light:'#537b91'},'winter'),atTwilight({body:'#3e416b',light:'#686991',shade:'#252c56'}),atNight({body:'#1a2e59',light:'#254b73',shade:'#111e44'}),wet({opacity:.86})]});
const base=add('ledge','Базальтовый уступ','Риф обрамляет проход к отмели. Передние камни можно окрасить отдельно.',[0,553,1920,527],[
  path('M-15 28 L108 3 184 94 231 111 282 191 358 187 420 258 583 286 681 366 757 399 903 532 H-15Z',vertical(0,456,'$far','$rock')),
  path('M1940 80 L1850 54 1744 97 1640 211 1562 219 1458 283 1431 309 1340 341 1099 381 931 535 H1940Z',vertical(0,456,'$far','$rock')),
  path('M0 115 L112 49 164 106 54 117 0 204Z M272 194 L355 189 420 260 334 218 290 237Z M440 263 L579 288 603 313 522 292Z M1920 104 L1859 97 1734 155 1749 126 1863 62Z','$cap',{opacity:.62}),
  path('M0 253 L161 217 238 294 299 303 357 379 498 390 692 474 847 489 941 530 H0Z M1920 204 L1842 221 1754 255 1703 305 1481 394 1434 457 1129 445 956 531 H1920Z','$rock'),
  path('M0 346 Q367 412 599 457 Q871 513 1177 476 T1920 311V541 H0Z','$near'),
  ...Array.from({length:43},(_,i)=>{
    const x=(i*173)%2010-33;
    return ellipse(x,517-Math.pow(Math.abs(x-940)/1110,2)*235+rnd()*60,26+rnd()*86,12+rnd()*46,
      i%3?'$near':'$rock',{transform:{rotation:rnd()*32-16,originX:x,originY:450}});
  }),
],{defaults:{far:'#1e476c',cap:'#385982',rock:'#0f2244',near:'#091631'},
  controls:[color('far','Верхний уступ'),color('rock','Порода'),color('near','Ближние камни'),color('cap','Срезы')],
  variants:[inSeason({cap:'#366e8f'},'winter'),atNight({far:'#132353',rock:'#0b1536',near:'#060d26'}),atTwilight({far:'#3b305c',cap:'#64507f',rock:'#141438'}),wet({cap:'#4a6577'})]});


const whale=add('whale','Кит за рифом','Горбач поднимается к полосе света, двигая хвостом и грудным плавником.',[236,166,684,292],[
  {type:'path',commands:[
    ['M',72,'=39+lift'],['Q',57,'=49+lift',3,'=22+lift'],['Q',36,'=10+lift',69,'=21+lift'],
    ['Q',87,'=-3+lift',133,'=1+lift'],['Q',119,'=22+lift',80,'=38+lift'],
    ['C',103,'=70+lift',167,91,288,74],['Q',299,43,332,50],['L',328,65],
    ['C',452,18,564,20,632,52],['Q',682,76,648,102],['Q',517,169,362,170],
    ['Q',277,170,215,132],['C',170,107,104,'=104+lift',72,'=39+lift'],['Z']
  ],fill:vertical(49,168,'$tone','$belly')},
  trace('M591 117 Q519 145 441 150 M612 108 Q520 144 427 144 M544 119 Q509 131 449 136','$glint',1.8,{opacity:.73}),
  trace('M352 66 Q422 40 501 35 M220 86 Q263 85 286 81','$glint',1.8),
  path('M367 162 Q550 133 635 91 Q556 137 454 155 Q401 164 367 162Z','$belly'),
  trace('M466 76 Q590 23 641 63','$glint',4.2,{opacity:.53}),
  trace('M539 106 Q609 95 659 77','$tone',2.4),
  path('M473 114 Q443 145 385 184 Q342 224 254 234 Q288 201 320 182 Q365 141 419 112Z','$tone',
    {transform:{originX:434,originY:124,rotation:'=11*sin(time*.8+.68)*stroke'}}),
  circle(534,103,3,'$tone'),
],{phase:'motion',script:{lift:'18*sin(time*.8)*stroke'},defaults:{tone:'#144364',belly:'#307590',glint:'#83c5cd',stroke:1},
  controls:[color('tone','Спина'),color('belly','Брюхо'),color('glint','Блик'),slider('stroke','Взмах',0,2,.05)],
  variants:[inSeason({tone:'#245178'},'winter'),atNight({tone:'#0c2345',belly:'#2b4d79',glint:'#51729c'}),wet({opacity:.45})]});
const fry=add('shoal','Косяк золотых рыб','Небольшие рыбки держатся вместе и расходятся по щелчку.',[648,502,419,198],[
  repeat('$count',[group([
    path('M-8 0 L-17 -6 Q-15 0 -18 6Z','$fin',{transform:{originX:-8,scaleX:'=.79+.23*sin(time*6+index)'}}),
    path('M-10 0 Q0 -11 14 0 Q0 9 -10 0Z','$tone'),
    path('M-5 -3 Q-2 -9 3 -6 L5 -3Z','$fin'),
    path('M-8 -1 L8 -2 L-2 0Z','$line'),
    circle(8.7,-.8,1.08,'$eye'),
  ],{transform:{
    x:'=28+mod(index*57,352)+12*sin(time*1.1+index)*scatter',
    y:'=94+(mod(index*67,139)-67)*(.56+mod(index,4)*.16)*scatter+8*cos(time*1.5+index*.8)',
    scaleX:'=.65+mod(index,4)*.18',scaleY:'=.7+mod(index,4)*.15',
    rotation:'=8*sin(time*1.7+index)+scatter*4',
  }})]),
],{phase:'motion',defaults:{count:19,tone:'#ffa965',fin:'#dc6257',line:'#ffe995',eye:'#393556',scatter:1},
  controls:[slider('count','Число рыб',1,48,1),slider('scatter','Расстояние',.15,3,.05),color('tone','Чешуя'),color('fin','Плавники'),color('line','Полоса'),color('eye','Глаза')],
  variants:[inSeason({fin:'#e97f63'},'summer'),atNight({tone:'#5defeb',fin:'#60adc8',line:'#fff7b4'}),wet({scatter:.71})]});
const bubbles=add('bubbles','Цепочки пузырьков','Потоки воды несут пузырьки от дна к поверхности.',[0,0,1920,1080],[
  repeat('$count',[group([
    circle(0,0,5,'#67f6fc0d',{stroke:'$tone',strokeWidth:.68}),
    ellipse(-1.5,-2.8,1.7,.98,'$rim'),
  ],{transform:{
    x:'=148+mod(index*527.4,1640)+sin(time*1.2+index)*12',
    y:'=1080-mod(index*191+time*riseSpeed*(.82+mod(index,3)*.17),1160)',
    scaleX:'=.38+mod(index,6)*.18',scaleY:'=.38+mod(index,6)*.18'},opacity:'=.45+.21*cos(index+time*1.2)'})]),
  repeat(41,[circle('=mod(120+443.9*index+time*4.8,1920)','=mod(987+193*index-time*4.7,1080)','=1+mod(index,3)*.3','$tone',{opacity:'=.51+.4*sin(index*3.47+time)'})]),
],{phase:'motion',defaults:{tone:'#b7f7ff',rim:'#edffff',riseSpeed:29,count:32},
  controls:[color('tone','Вода'),color('rim','Блик'),slider('count','Пузырьки',0,64,1),slider('riseSpeed','Скорость',1,125,.5)],
  variants:[inSeason({tone:'#afcee9'},'winter'),atNight({tone:'#a8cbff'}),wet({riseSpeed:46})]});

const bottom=add('stones','Морские камушки','Гладкая галька и полосы песка у основания рифа.',[0,876,1920,204],[
  path('M0 113 Q337 82 618 147 T1058 144 Q1556 71 1920 104 V220H0Z',vertical(109,212,'$sand','$shadow')),
  path('M0 94 L236 128 356 103 441 115 533 154 677 165 765 212H0Z M1024 213 L1176 128 1325 88 1400 117 1548 95 1609 111 1743 80 1920 56V221 Z','$shadow'),
  ...Array.from({length:44},(_,i)=>{
    const x=(i*521)%2020-46, y=223-Math.abs(x-895)*.142+rnd()*65;
    const r=16+rnd()*64;
    return objectAt([
      path('M-65 13 Q-66 -23 -25 -32 Q43 -53 76 9 Q58 31 -15 29 Q-54 25 -65 13Z',i%3?'$stone':'$deep'),
      path('M-61 -3 Q-24 -53 45 -19 Q22 -16 3 -23 Q-21 -23 -61 -3Z',i%3?'$edge':'$stone'),
    ],x,y,r/57,rnd()*36-18);
  }),
  repeat(22,[ellipse('=465+index*39','=168+21*sin(index*3.753)','=3+mod(index,6)',1.55,'$edge',{opacity:.6})]),
],{defaults:{shadow:'#080f27',stone:'#151d3f',deep:'#0b142d',edge:'#294366',sand:'#30446c'},
 controls:[color('stone','Светлая галька'),color('deep','Базальт'),color('edge','Блик'),color('shadow','Тень'),color('sand','Песок')],
 variants:[inSeason({edge:'#38617a'},'winter'),atNight({sand:'#292d57',stone:'#11172e',edge:'#213459'}),wet({sand:'#30395b'})]});
const shell=add('hermit','Рак-отшельник','Присмотритесь к ракушке в песке. При движении мыши рак прячет глаза и клешни.',[805,927,139,112],[
  ellipse(67,93,64,7,'#080f288c'),
  group([
    ...[0,1,2].flatMap(i=>[trace('M47 64 Q'+(42-i*10)+' 57 '+(33-i*9)+' 66 L'+(28-i*11)+' 91','$leg',4.4),
      trace('M82 61 L'+(98+i*8)+' 69 L'+(96+i*11)+' 92','$leg',4.6)]),
    path('M35 72 Q32 42 65 43 Q96 30 103 66 Q96 85 77 84 Q46 86 35 72Z','$body'),
    ...[77,94].map(x=>group([line(x,63,x+2,43,'$body',5),circle(x+2,41,7,'$leg'),circle(x+3,41,4.7,'#0e163d'),circle(x+5,39,1.66,'#fff7dd')],{
      transform:{rotation:'=6*cos(time*1.6)',originX:x,originY:61}})),
    path('M97 71 Q112 73 118 58 Q107 52 116 38 L121 47 128 35 Q143 53 127 61 Q118 82 100 80Z','$body',
      {transform:{rotation:'=8*sin(time*1.4)',originX:97,originY:71}}),
  ],{transform:{x:'=-26*shy',scaleX:'=1-.49*shy',scaleY:'=1-.62*shy',originX:60,originY:71}}),
  path('M71 72 L53 62 Q23 81 8 64 Q-7 45 12 23 C39 -1 74 9 78 39 Q79 52 71 72Z',vertical(11,74,'$rim','$roof','$shadow')),
  trace('M68 61 Q38 72 22 58 C-3 33 32 7 52 26 Q66 39 48 48 Q34 55 31 39 Q29 31 39 35','$rim',3.65),
  trace('M9 29 Q27 4 53 15','#fff8c7',2.2),
  trace('M53 62 Q62 39 78 41 L75 67 Q68 76 53 62Z','$roof',4),
  path('M54 62 Q64 43 75 44 Q67 54 72 67Z','$shadow'),
],{phase:'motion',defaults:{body:'#fa7756',leg:'#dc4640',rim:'#ffe198',roof:'#df8757',shadow:'#81395b',shy:0},
  controls:[color('body','Панцирь'),color('leg','Лапки'),color('rim','Спираль'),color('roof','Раковина'),color('shadow','Внутри'),slider('shy','Спрятаться')],
  variants:[inSeason({roof:'#cf7a73'},'autumn'),atNight({rim:'#ffcd8b',body:'#ff718b',roof:'#a25c86'}),wet({leg:'#b1234d'})]});

const scene={
  version:1,id:'reef',title:'Фонарный риф',description:'Далёкий кит, стаи золотых рыб и три светящиеся медузы в затопленном городе. Коснитесь медузы или косяка.',background:'#051633',
  layers:[
    layer(water,'sea'),layer(surface,'surface'),layer(beams,'light'),layer(cliffs,'canyon'),
    layer(arch,'gate',{x:58,y:451,scaleX:.89,scaleY:.89,rotation:-9,opacity:.8}),
    layer(arch,'far-gate',{x:1315,y:432,scaleX:-.68,scaleY:.68,rotation:12,opacity:.48}),
    layer(fanCoral,'fan-back',{x:216,y:626,scaleX:.86,scaleY:.85,opacity:.7,
      params:{core:'#142949',branches:'#2d4d74',edge:'#53769a',tip:'#7b94b8'}}),
    layer(fanCoral,'fan-right',{x:1552,y:554,rotation:-12,scaleX:1.04,scaleY:1.11}),
    layer(base,'ledge'),
    layer(whale,'whale',{opacity:.75,rotation:-3}),
    layer(fry,'deep-school',{x:509,y:-348,scaleX:-.81,scaleY:.7,opacity:.5,
      params:{tone:'#134165',fin:'#122c4e',line:'#2e7091',eye:'#2b4964'}}),
    layer(jelly,'lavender',{x:-678,y:135,rotation:-25,scaleX:.51,scaleY:.51,
      params:{shade:'#bc87ef',vein:'#ffcdfa',tip:'#feeeff',heart:'#6d3bc2',inner:'#df6fea',halo:'#a270ed8a',
        center:'#f3bfffab',phaseShift:4.7,incline:-4,rate:1.47}}),
    layer(jelly,'mint',{x:343,y:-156,scaleX:.32,scaleY:.32,rotation:-21,
      params:{shade:'#4fd5d3',vein:'#adf4f4',tip:'#d9fff3',heart:'#1288b9',inner:'#65e2f1',halo:'#9df6f798',
        center:'#fffffca8',phaseShift:1.2,rate:1.91}}),
    layer(fry,'fish',{rotation:-5}),
    layer(jelly,'lantern'),
    layer(bubbles,'drift'),
    layer(kelp,'reeds-west',{x:-69,y:590,rotation:-14,scaleX:1.33,scaleY:1.24}),
    layer(fanCoral,'coral',{x:80,y:774,scaleX:1.2,scaleY:1.41,rotation:-8}),
    layer(spires,'cups-east',{x:1329,y:787,scaleX:-1.28,scaleY:1.17}),
    layer(kelp,'reeds-east',{x:1616,y:632,rotation:12,scaleX:-1.51,scaleY:1.35,
      params:{edge:'#26aaa7',shade:'#147087'}}),
    layer(spires,'cups-west',{x:286,y:905,scaleX:.94,scaleY:.76,rotation:7}),
    layer(bottom,'stones'),
    layer(shell,'crab',{x:-4,y:5,scaleX:.76,scaleY:.76}),
    layer(kelp,'reeds-small',{x:450,y:795,scaleX:.65,scaleY:.54,rotation:16,
      params:{tone:'#060d21',edge:'#15375a',shade:'#102749'}}),
  ],
  events:[
    event('shell-walk','Разведка у самого дна',51,51,0,[
      action('crab',0,51,{x:-4,y:5},{x:140,y:4},'pulse'),
      {target:'crab',start:0,end:51,script:{rotation:'1.85*sin(age*7)*(1-cos(age*0.25))'}},
    ]),
    {...event('hide','Спрятаться в раковине',0,4.8,0,[
      action('crab',0,.36,{shy:0},{shy:1},'out'),
      action('crab',.36,2.4,{shy:1},{shy:1}),
      action('crab',2.4,4.8,{shy:1},{shy:0},'smooth'),
    ]),trigger:'enter',source:'crab'},
    event('whale-song','Путь горбача',160,160,0,[
      action('whale',0,96,{x:10,y:15},{x:1830,y:-92}),
      action('whale',96,97,{x:-955,y:47},{x:-955,y:47}),
      action('whale',97,160,{x:-955,y:47},{x:10,y:15}),
    ]),
    event('lantern-depth','Восходящий поток',38,38,0,[
      action('lantern',0,38,{rise:0},{rise:-105},'pulse'),
      action('lavender',4,35,{rise:0},{rise:-171},'pulse'),
      action('mint',6,32,{rise:0},{rise:116},'pulse'),
    ]),
    event('wander','Косяк у старых ворот',38,38,0,[
      action('fish',0,38,{x:0,y:0},{x:246,y:110},'pulse'),
      action('deep-school',0,38,{x:509,y:-348},{x:-358,y:-287},'pulse'),
    ]),
    {...event('shoal-break','Рыбы расступаются',0,4,0,[action('fish',0,4,{scatter:1},{scatter:2.6},'pulse')]),
      trigger:'click',source:'fish'},
    {...event('flare','Медуза подаёт знак',0,4,0,[
      action('lantern',0,4,{brilliance:1,shade:'#ff8879',inner:'#f86186'},{brilliance:2,shade:'#fffdd1',inner:'#ffcb68'},'pulse'),
      action('lavender',.65,4,{brilliance:1},{brilliance:2},'pulse'),
      action('mint',1.18,4,{brilliance:1},{brilliance:2},'pulse'),
    ]),trigger:'click',source:'lantern'},
    {...event('current','После шторма',0,9,0,[action('drift',0,9,{count:32},{count:63},'pulse')]),
      trigger:'weather',when:{weather:['clear','clouds']}},
  ],
};
module.exports={blocks,scene};

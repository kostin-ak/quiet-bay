'use strict';
(() => {
  const left = 615;
  const right = 1000;
  const baseScale = 3;
  const padding = 2;
  const height = 15;
  const coach = { express: 33, local: 28, freight: 31, night: 34, steam: 29 };
  const types = Object.keys(coach);
  const sprites = new Map();
  const pick = (values) => values[Math.floor(Math.random() * values.length)];
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  function box(c, fill, x, y, w, h) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  }
  function shape(c, fill, ...points) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  function oval(c, fill, x, y, rx, ry) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    c.fillStyle = fill;
    c.fill();
  }

  // The wheelsets and fittings are baked once with the carriage, so close
  // views do not multiply work on every frame.
  function finish(c,color,width,index,cars,coach) {
    box(c,color.frame,.12,-3.15,width-.2,1.52);
    box(c,color.shadow,7.8,-1.89,width-16.4,.74);
    box(c,color.metal,9,-1.83,2.4,.16);
    for(const x of [4.1,width-4.1]){
      box(c,color.shadow,x-3,-2.36,6,.83);
      for(const wheel of [x-1.6,x+1.6]){
        oval(c,color.shadow,wheel,-1.14,1.14,1.14);
        oval(c,color.dull,wheel,-1.14,.8,.8);
        oval(c,color.shadow,wheel,-1.14,.59,.59);
        oval(c,color.metal,wheel,-1.14,.28,.28);
      }
      box(c,color.dull,x-2.44,-1.88,4.88,.28);
      box(c,color.frame,x-.75,-1.61,1.5,.74);
    }
    if(index){
      box(c,color.frame,width-.18,-2.62,2.4,.75);
      box(c,color.shadow,width+.36,-2.87,.93,1.22);
      if(coach) {
        box(c,color.shadow,width-.12,-8.66,2.32,5.63);
        for(let i=0;i<4;i++)box(c,color.dull,width+.25+i*.49,-8.43,.2,5.21);
      }
    }
    if(index<cars)box(c,color.frame,-.1,-3.21,.85,1.25);
  }
  function trim(c,col,width,front,style) {
    const end=width-(front?10:2.6);
    box(c,'#fff9e058',2.24,-10.98,end-2.25,.25);
    for(let i=4.8;i<end-2.9;i+=8.7){
      box(c,col.frame,i,-11.43,2.55,.47);
      box(c,col.metal,i+.12,-11.53,2.27,.14);
    }
    if(style!=='plain'){
      box(c,col.detail,.85,-3.62,width-(front?1.08:1.55),.41);
      box(c,col.metal,1.02,-3.77,width-(front?1.35:1.86),.15);
      if(style==='twin')box(c,col.trim,1,-9.6,end-.8,.29);
    }
    if(!front){
      box(c,col.detail,1.03,-9.2,1.59,5.7);
      box(c,col.dull,1.3,-8.55,1.02,2.32);
      box(c,col.trim,2.03,-5.64,.34,.52);
      box(c,col.metal,.7,-3.14,2.17,.23);
    }
  }
  function windows(c, color, width, index, type) {
    const night = type === 'night';
    const express = type === 'express';
    const count = express ? 6 : night ? 5 : 4;
    const first = type === 'local' ? 6.1 : 3.15;
    const gap = (width - first - (night ? 3.4 : 4.5)) / count;
    if (express) box(c, color.shadow, 1.5, -8.5, width - 3, 2.94);
    for (let i = 0; i < count; i++) {
      const x = first + i * gap;
      const lit = (i + index * 3) % (night ? 4 : 6) !== 2;
      box(c, color.shadow, x, -8.6, express ? 3.8 : 3.45, 3.15);
      box(
        c,
        lit ? (night && i % 2 ? color.amber : color.glass) : color.dull,
        x + 0.38,
        -8.22,
        express ? 3 : 2.68,
        2.35,
      );
      const pane=express?3:2.68;
      if (lit) {
        box(c,color.glint,x+.46,-8.2,pane-.22,.19);
        shape(c,'#ffffff3d',x+1.48,-8.05,x+2.18,-8.05,x+1.2,-5.94,x+.48,-5.94);
        if(color.passengers && (index*7+i*3)%5<2){
          const a=x+.92+((i+index)%2)*.9;
          oval(c,color.dull,a,-6.84,.37,.4);
          oval(c,color.dull,a,-6.1,.69,.38);
        }
      }
      box(c,color.shadow,x+.33,-5.95,pane+.1,.33);
      if(!express)box(c,color.frame,x+1.64,-8.35,.17,2.66);
    }
  }
  function passenger(c, color, width, index, type) {
    const lead = index === 0;
    const express = type === 'express';
    const local = type === 'local';
    if (lead && express) {
      shape(
        c,
        color.body,
        0.5,
        -10,
        3,
        -11.45,
        width - 9,
        -11.45,
        width - 4,
        -8.8,
        width,
        -5.8,
        width,
        -3,
        0.5,
        -3,
      );
      shape(c, color.roof, 0.5, -10.1, 3, -11.6, width - 9, -11.6, width - 4.7, -9.15, 1.3, -9.15);
      shape(c, color.shadow, width - 10.8, -9.7, width - 6.5, -9.25, width - 3.4, -6.9, width - 10.8, -6.9);
      box(c, color.dull, width - 9.8, -9.05, 2.7, 1.3);
      box(c, color.trim, 2, -5.3, width - 5.25, 1.13);
      box(c, color.glass, width - 2.1, -5.35, 1.8, 1.02);
    } else {
      shape(
        c,
        color.body,
        0.4,
        -9.35,
        2,
        -11,
        width - 2.7,
        -11,
        width - 0.35,
        -9.2,
        width - 0.35,
        -3.05,
        0.4,
        -3.05,
      );
      box(c, color.roof, 1.65, -11.15, width - 3.45, 1.55);
      box(c, color.trim, 0.7, -5.2, width - 1.4, express ? 1.07 : 0.85);
      if (local) {
        box(c, color.detail, 1.6, -9.35, 3.9, 5.85);
        box(c, color.dull, 2.02, -8.75, 2.88, 2.27);
        box(c, color.shadow, 3.35, -8.81, 0.44, 4.6);
      }
      windows(c, color, width, index, type);
      if (lead) box(c, color.glass, width - 2.5, -5.8, 1.65, 1.14);
    }
  }
  function freight(c, color, width, index) {
    if (!index) {
      box(c, color.body, 0.5, -8.5, width - 2, 5.55);
      box(c, color.detail, width * 0.47, -11.25, width * 0.34, 8.3);
      box(c, color.roof, width * 0.43, -11.65, width * 0.42, 1.17);
      box(c, color.dull, width * 0.56, -9.9, 4.5, 2.5);
      box(c, color.trim, 0.65, -4.8, width - 2.35, 0.92);
      box(c, color.glass, width - 2.5, -7.05, 1.75, 1.1);
    } else if (index % 3 === 1) {
      box(c, color.box, 0.8, -10.6, width - 1.65, 7.7);
      for (let x = 2; x < width - 1; x += 2.8) box(c, color.detail, x, -10.25, 0.64, 6.75);
      box(c, color.trim, 0.8, -10.64, width - 1.65, 0.63);
      box(c, color.metal, width * 0.28, -7.25, 5.2, 1);
    } else if (index % 3 === 2) {
      oval(c, color.shadow, width / 2, -6.63, width * 0.48, 4.01);
      oval(c, color.metal, width / 2, -7.04, width * 0.46, 3.4);
      box(c, color.roof, width * 0.46, -11.25, width * 0.12, 1.15);
      for (const x of [6, width - 7]) box(c, color.detail, x, -9.3, 0.87, 5.1);
    } else {
      shape(
        c,
        color.roof,
        1,
        -8.43,
        5,
        -10.1,
        width * 0.36,
        -9.4,
        width * 0.52,
        -10.2,
        width * 0.73,
        -9.1,
        width - 1,
        -8.4,
      );
      shape(c, color.body, 0.5, -8.4, width - 0.6, -8.4, width - 5, -3, 4.8, -3);
      box(c, color.trim, 0.5, -8.6, width - 1.05, 0.8);
      for (let x = 5; x < width - 4; x += 4.4) box(c, color.detail, x, -7.6, 0.66, 3.6);
    }
  }
  function steam(c, color, width, index) {
    if (!index) {
      box(c, color.frame, 0, -4.15, width - 1, 2.65);
      box(c, color.trim, 1, -4.12, width - 2, 0.96);
      box(c, color.shadow, 0.5, -10.82, 9.25, 7.15);
      box(c, color.roof, 0, -11.7, 10.3, 1.34);
      box(c, color.glass, 3.15, -9.76, 3.35, 2.56);
      box(c, color.detail, 9.5, -8.95, width - 11, 4.9);
      box(c, color.metal, 10.1, -9.08, width - 12.85, 0.82);
      box(c, color.shadow, width - 5.95, -11.7, 2.35, 4.03);
      box(c, color.roof, width - 6.45, -12.35, 3.35, 0.81);
      oval(c, color.glass, width - 1.32, -6.58, 1.07, 0.92);
      for (const x of [7.4, 13, 18.65, 24]) {
        oval(c, color.shadow, x, -2.14, 2.1, 2.14);
        oval(c, color.trim, x, -2.14, 1.24, 1.25);
      }
      box(c, color.metal, 7.25, -2.44, 17.1, 0.52);
    } else if (index === 1) {
      shape(c, color.shadow, 4.5, -8.3, 8, -10.25, 13, -10.25, 19, -8.4, width - 5, -8.4);
      box(c, color.detail, 1.2, -8.35, width - 2.35, 5.39);
      box(c, color.trim, 1.2, -4.25, width - 2.35, 0.7);
    } else {
      passenger(c, color, width, index, 'steam');
    }
  }

  const finishes = {
    express: ['#c14f47', '#e7d9b1', '#762e40', '#df8f82'],
    local: ['#4a8a7b', '#dfc365', '#315c62', '#8dbeb0'],
    freight: ['#9d6c43', '#d8ac67', '#513a3a', '#98594a'],
    night: ['#414e76', '#bf9860', '#25334c', '#627392'],
    steam: ['#7e6041', '#a0523b', '#273539', '#647272'],
  };
  function colors(s, type, paint = finishes[type]) {
    const { mix } = BayPalette;
    const [body, trim, detail, roof] = paint;
    const [ambient, dark, shade, snow] = [s.palette[4], s.palette[5], s.palette[6], s.palette[8]];
    return {
      body: mix(body, dark, 0.21),
      trim: mix(trim, ambient, 0.23),
      detail: mix(detail, dark, 0.28),
      roof: mix(roof, ambient, 0.34),
      shadow: mix('#172031', shade, 0.56),
      frame: mix('#34374b', shade, 0.48),
      box: mix('#a77351', dark, 0.25),
      metal: mix('#a9a49a', ambient, 0.42),
      glass: s.lit > 0.4 ? '#ffdc97' : mix(snow, ambient, 0.34),
      amber: s.lit > 0.4 ? '#ffc06d' : mix('#d6aa76', ambient, 0.42),
      dull: mix('#546270', ambient, 0.45),
      glint: s.lit > 0.4 ? '#fff1b6' : mix(snow, ambient, 0.19),
    };
  }

  function sprite(s, trip, paletteKey, scale = baseScale, v={}) {
    const { type, cars, length } = trip;
    const key = `${type}/${cars}/${paletteKey}/${trip.paint}/${scale}`;
    if (key === trip.key) return trip.sprite;
    trip.key = key;
    if (sprites.has(key)) {
      trip.sprite = sprites.get(key);
      return trip.sprite;
    }
    const image = document.createElement('canvas');
    image.width = (length + 2 * padding) * scale;
    image.height = height * scale;
    const c = image.getContext('2d');
    const col = colors(s, type, trip.paint);
    col.passengers=v.passengers!==false;
    if(v.windows==='warm')col.glass='#ffdc97';
    if(v.windows==='cool')col.glass='#b6eeff';
    if(v.windows==='off'){col.glass=col.amber=col.dull;col.glint=col.shadow;}
    const pitch = coach[type];
    c.setTransform(scale, 0, 0, scale, (length + padding) * scale, 14 * scale);
    for (let i = cars; i >= 0; i--) {
      c.save();
      c.translate(-pitch * (i + 1), 0);
      const width = pitch - 2.1;
      const cabin=type!=='freight' && (type!=='steam'||i>1);
      finish(c,col,width,i,cars,cabin && (type!=='steam'||i>2));
      if (type === 'freight') freight(c, col, width, i);
      else if (type === 'steam') steam(c, col, width, i);
      else passenger(c, col, width, i, type);
      if(cabin)trim(c,col,width,!i&&type==='express',v.livery);
      if (i === cars) box(c, '#a95954', 0.18, -5.9, 1.24, 0.8);
      c.restore();
    }
    if (sprites.size >= 12) sprites.delete(sprites.keys().next().value);
    sprites.set(key, image);
    trip.sprite = image;
    return image;
  }

  function trip(type, cars, direction, speed, delay) {
    return {
      type,
      cars,
      direction,
      speed,
      delay,
      length: (cars + 1) * coach[type],
      level: direction > 0 ? 640 : 635,
    };
  }
  function place(c, train, age) {
    c.translate((train.direction > 0 ? left : right) + train.direction * age * train.speed, train.level);
    c.scale(train.direction, 1);
  }

  function smoke(c, s, train, age) {
    c.save();
    place(c, train, age);
    const tint = BayPalette.mix(s.palette[5], s.palette[8], 0.34);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.22 + (age % 0.22);
      if (a > age) break;
      const dx = -6 - a * (train.speed + 4 - train.direction * (s.crosswind || 0) * 0.35);
      const dy = -12 - 8 * a + Math.cos(a * 6 + age * 2) * a;
      c.globalAlpha = 0.22 * (1 - a / 2);
      oval(c, tint, dx, dy, 1.65 + a * 2.2, 1.35 + a * 1.15);
    }
    c.restore();
  }


  const {number:N}=BayBlocks;
  const geometry=new WeakMap();
  function route(options){
    const l=left,r=right;
    const y0=N(options.startY,0,-300,300),y3=N(options.endY,0,-300,300),
      y1=N(options.bendA,0,-600,600),y2=N(options.bendB,0,-600,600);
    const cached=geometry.get(options);
    if(cached && cached.y0===y0 && cached.y1===y1 && cached.y2===y2 && cached.y3===y3)return cached;
    const points=[];
    let length=0;
    for(let i=0;i<=96;i++){
      const t=i/96,u=1-t;
      const x=l+(r-l)*t,y=u*u*u*y0+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3;
      const tangent=Math.atan2(3*u*u*(y1-y0)+6*u*t*(y2-y1)+3*t*t*(y3-y2),r-l);
      if(i)length+=Math.hypot(x-points[i-1].x,y-points[i-1].y);
      points.push({x,y,tangent,length});
    }
    function at(distance){
      let lo=0,hi=96;
      while(hi-lo>1){const mid=(lo+hi)>>1;if(distance>points[mid].length)lo=mid;else hi=mid;}
      const a=points[lo],b=points[hi];
      const f=(distance-a.length)/(b.length-a.length);
      return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,tangent:a.tangent+(b.tangent-a.tangent)*f};
    }
    const heights=points.map(p=>p.y);
    const result={at,points,length,y0,y1,y2,y3,minimum:Math.min(...heights),maximum:Math.max(...heights),flat:!(y0||y1||y2||y3)};
    geometry.set(options,result);
    return result;
  }
  function line(c,s,values){
    const road=route(values);
    const stroke=(dy,color,width)=>{
      c.lineWidth=width;c.strokeStyle=color;c.beginPath();
      for(const {x,y} of road.points) c.lineTo(x,640+y+dy);
      c.stroke();
    };
    c.save();
    c.beginPath();c.rect(628,300,360,720);c.clip();
    stroke(2.6,values.ballast,6);
    c.fillStyle=values.ties;
    for(let i=0;i<road.length;i+=N(values.gauge,7,3,28)){
      const p=road.at(i);c.save();c.translate(p.x,640+p.y);c.rotate(p.tangent);
      c.fillRect(-1,-.35,2.4,5.9);c.restore();
    }
    stroke(4,values.steel,1.3);stroke(-.5,values.steel,1.45);
    stroke(-1,s.ground>.25?s.palette[8]:BayPalette.mix(values.steel,'#ffffff',.42),.72);
    c.restore();
  }
  const fleet=new Map();
  const colorsOf=v=>[v.bodyColor,v.stripe,v.carriage,v.roof].map((x,i)=>
    /^#[a-f0-9]{6}$/i.test(x)?x:finishes[v.type]?.[i]||finishes.express[i]);
  function instance(v,sign){
    const train=trip(types.includes(v.type)?v.type:'local',Math.round(N(v.cars,4,0,12)),sign,N(v.pace,28,2,250),0);
    train.paint=colorsOf(v);
    return train;
  }
  function roadOf(e){return route(e.parent?.block.renderer==='rail-line'?e.parent.values:e.values);}
  function bounds(e){
    const road=roadOf(e),line=e.block.renderer==='rail-line';
    const offset=line?0:N(e.values.offsetY,0,-240,240);
    const margin=line?10:48;
    return [628,640+offset+road.minimum-margin,360,road.maximum-road.minimum+margin+10];
  }
  function hit(e,x,y,pad=0){
    const road=roadOf(e),line=e.block.renderer==='rail-line';
    const i=clamp(Math.round((x-left)/(right-left)*96),0,96);
    const p=road.points[i];
    const distance=(y-640-p.y-(line?0:N(e.values.offsetY,0,-240,240)))*Math.cos(p.tangent);
    return distance>=-(line?4:20)-pad && distance<=(line?8:1)+pad;
  }
  function paint(c,s,t,e,preview=false){
    const v=e.values;
    if(v.closedFog&&s.kind==='fog'&&!preview)return;
    const road=roadOf(e);
    let age=t-N(v.depart,0,-180,86400),train;
    if(!preview&&v.mode==='service'){
      train=fleet.get(e.item.id);
      if(!train||typeof World==='undefined'||!World.active.includes('train'))return;
      age=train.age;
    }else{
      const cycle=N(v.period,0,0,86400);
      const n=cycle>0?Math.floor(Math.max(age,0)/cycle):0;
      const sign=v.course==='west'||(v.course==='alternate'&&n%2)?-1:1;
      train=instance(v,sign);
      if(preview)age=road.length*.72/train.speed;
      else if(v.mode==='manual')age=N(v.progress,0,0,1)*(road.length+train.length)/train.speed;
      else if(cycle>0&&age>=0)age%=cycle;
    }
    if(!train||!(age>=0)||age*train.speed>road.length+train.length+5)return;
    const forward=train.direction>0,offset=N(v.offsetY,0,-240,240);
    const level=(v.parallel?train.level:640)+offset;
    const distance=age*train.speed;
    const unit=coach[train.type];
    const scale=Math.min(8,Math.max(baseScale,c.bayView?.detail||0,Math.ceil(baseScale*Math.hypot(e.matrix?.[0]??1,e.matrix?.[1]??0))));
    const key=s.palette.slice(4,9).join('')+(s.lit>.4);
    const image=sprite(s,train,key+'/'+v.passengers+'/'+v.windows+'/'+v.livery,scale,v);
    c.save();c.beginPath();
    if (road.flat) c.rect(628,level-42,360,51);
    else c.rect(628,0,360,1080);
    c.clip();
    const point=(d)=>road.at(forward?d:road.length-d);
    if(train.type==='steam'&&v.plume!==false&&distance<road.length+75){
      c.save();
      const p=point(distance);
      c.translate(p.x,level+p.y);c.rotate(p.tangent);
      c.translate(-((forward?left:right)+train.direction*distance),-train.level);
      smoke(c,s,train,age);c.restore();
    }
    if(road.flat){
      c.save();
      c.translate(0,level-train.level);
      place(c,train,age);
      c.drawImage(image,-train.length-padding,-14,train.length+2*padding,height);c.restore();
    }else{
      for(let i=train.cars;i>=0;i--){
        const d=distance-unit*(i+.5);
        if(d< -unit||d>road.length+unit)continue;
        const p=point(d);
        c.save();c.translate(p.x,level+p.y);c.rotate(p.tangent);c.scale(train.direction,1);
        c.drawImage(image,(padding+(train.cars-i)*unit)*scale,0,unit*scale,height*scale,-unit/2,-14,unit,height);
        c.restore();
      }
    }
    if(s.lit>.22&&v.headlight!==false){
      const p=point(distance);
      c.translate(p.x,level+p.y);c.rotate(p.tangent);c.scale(train.direction,1);
      c.globalAlpha*=s.lit*.21;
      shape(c,'#ffe0a1',-2,-6.15,20,-7.1,30,-2.7,-2,-4.85);
    }
    c.restore();
  }
  function serviceLayers(){
    return (window.BayComposer?.plan?.entries||[]).filter(e=>e.visible&&e.block.renderer==='train'&&e.values.mode==='service');
  }
  function timetable(){
    fleet.clear();
    const slots=serviceLayers();
    if(!slots.length)return {draw:()=>false};
      const {
        amount,
        fleet: enabledTypes,
        traffic = 'mixed',
        pace,
        trains: models = {},
        pairs = 44,
      } = World.rules('train');
      const selection = Array.isArray(enabledTypes) ? types.filter((type) => enabledTypes.includes(type)) : [];
      const eligible=slots.filter(e=>!selection.length||selection.includes(e.values.type));
      const available=[...new Set(eligible.map(e=>e.values.type))].filter(key=>types.includes(key));
      if(!available.length)return {draw:()=>false};
      const direction = traffic === 'right' ? 1 : traffic === 'left' ? -1 : Math.random() < 0.5 ? -1 : 1;
      const twin = traffic === 'pair' || (traffic === 'mixed' && Math.random() * 100 < pairs);
      const speed = Number.isFinite(pace) ? clamp(pace, 10, 60) : 23 + Math.random() * 6;

      const count = () =>
        Number.isFinite(amount) ? clamp(Math.round(amount), 1, 9) : 3 + Math.floor(Math.random() * 3);
      const first = pick(eligible.filter(slot=>available.includes(slot.values.type)));
      function service(slot, dir, delay) {
        const type=slot.values.type;
        const values=slot.values;
        const opt = models[type] || {};
        const t = trip(
          type,
          Number.isInteger(opt.cars) ? clamp(opt.cars, 1, 9) : count(),
          dir,
          Number.isFinite(opt.pace) ? clamp(opt.pace, 10, 60) : speed,
          delay,
        );
        if (
          Array.isArray(opt.paint) &&
          opt.paint.length === 4 &&
          opt.paint.every((v) => /^#[a-f0-9]{6}$/i.test(v))
        )
          t.paint = opt.paint;
        if(!values.inherit){
          const chosen=instance(values,values.course==='west'?-1:values.course==='east'?1:dir);
          Object.assign(t,chosen,{delay});
        }else if(!t.paint)t.paint=colorsOf(values);
        t.slot=slot.item.id;
        t.trackLength=roadOf(slot).length;
        return t;
      }
      const trains = [service(first, direction, 0)];
      if (twin && eligible.length>1) {
        const opposite = -trains[0].direction;
        const alternatives = eligible.filter(slot=>slot !== first && types.includes(slot.values.type) &&
          (slot.values.inherit || slot.values.course==='alternate' || slot.values.course===(opposite===1?'east':'west')));
        const delay = 0.85 + Math.random() * 0.68;
        if(alternatives.length)trains.push(service(pick(alternatives), opposite, delay));
      }

      const duration=Math.max(...trains.map(train=>train.delay+(train.trackLength+train.length+10)/train.speed));
      const present=t=>{for(const train of trains){
        train.age=t-train.delay;
        fleet.set(train.slot,train);
      }};
      present(0);
      return {
        duration,
        draw(c,s,t) {present(t);return t<duration;},
        finish() {for(const train of trains)if(fleet.get(train.slot)===train)fleet.delete(train.slot);},
      };
  }
  // The same adapter handles a scheduled service in a world and an independent
  // train in an otherwise vector-only export. The latter has no world scheduler.
  BayEngine.renderer('train rail-line',{
    tightBounds:true,bounds,hit,
    active(e) {
      return e.block.renderer !== 'train' || e.values.mode !== 'service' || fleet.has(e.item.id);
    },
    prepare(entry,state) {
      state.palette??=BayPalette.palette(state);
      entry.state=Object.create(state);
      entry.lastBrush={};
      BayPalette.adjust(entry,state);
    },
    update:BayPalette.adjust,
    draw(c,entry,time) {
      if(entry.block.renderer==='rail-line') line(c,entry.state,entry.values);
      else paint(c,entry.state,time,entry,entry.item.id==='sample');
    },
  });
  window.Railway = {
    finishes,paint,line,timetable,serviceLayers,bounds,hit,roadOf,
    duration(v,length) {
      const t=instance(v,1);
      return (length+t.length)/t.speed;
    },
    sample(canvas, s, type, paint) {
      const t = trip(type, 3, 1, 1, 0);
      t.paint = paint;
      const image = sprite(s, t, s.palette.slice(4, 9).join('') + (s.lit > 0.4));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(
        image,
        (canvas.width - image.width * 1.25) / 2,
        10,
        image.width * 1.25,
        image.height * 1.25,
      );
    },

  };
})();

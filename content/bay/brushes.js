'use strict';
// Adapters for the procedural brushes and the existing scenario scripts.
// Registered names are the whole interface available to an imported manifest.
window.BayNative = (() => {
  const N = BayBlocks.number;
  const painters = new Map();
  const register = (names, draw) => names.split(' ').forEach(name => painters.set(name,draw));
  const color = value => /^#[0-9a-f]{6}$/i.test(value);
  let paper;
  function grain(c, zoom, strength) {
    if (!paper) {
      const tile = document.createElement('canvas');
      tile.width = tile.height = 160;
      const g = tile.getContext('2d'), pixels = g.createImageData(160,160);
      let seed = 49001;
      for (let i=0; i<pixels.data.length; i+=4) {
        seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
        pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = seed >>> 24;
        pixels.data[i+3] = 255;
      }
      g.putImageData(pixels,0,0);
      paper = c.createPattern(tile,'repeat');
    }
    c.globalCompositeOperation = 'overlay';
    c.globalAlpha *= .047 * N(strength,1,0,2);
    paper.setTransform(new DOMMatrix().scale(1/zoom));
    c.fillStyle = paper;
    c.fillRect(0,0,1920,1080);
  }
  function prepare(entry, root) {
    entry.state=Object.create(root);
    entry.lastBrush={};
    if(entry.block.renderer==='cabin')entry.state.bulbs=[];
    if(entry.block.renderer==='lake')entry.naturalIce=root.frozen;
    update(entry,root);
  }
  function update(entry, root) {
    const s=entry.state, prev=entry.lastBrush;
    const v = entry.values, key = entry.block.renderer;
    const changed=BayPalette.adjust(entry,root);
    if(key==='cabin'){
      const wood=v.customWood&&color(v.wood)?v.wood:null;
      const light=N(v.windows,1,0,1.5);
      if(changed||s.woodTone!==wood||prev.light!==light){
        s.woodTone=wood;
        s.rooms=root.rooms.map(a=>Bay.clamp(a*light));
        s.unlitHouse=null;
        prev.light=light;
      }
    }
    if(key==='festive-fir')s.tree=v.festive==='auto'?root.tree:v.festive==='always';
    if(key==='lake'){
      s.frozen=v.surface==='auto'?entry.naturalIce:v.surface==='ice';
      if(BayComposer.first('lake')===entry)root.frozen=s.frozen;
    }
    if(key==='smoke')s.smoke=v.always?Math.max(.58,root.smoke):root.smoke;
    if(key==='actor' && prev.actor!==v.item){
      const model=BayRigs.models.get(v.item);
      entry.actor=model?BayRigs.create(model,{canTrack:false},s):null;
      prev.actor=v.item;
    }
    if (entry.parent?.state) {
      const parent = entry.parent.state;
      if (key === 'ornaments') s.tree = parent.tree;
      if (key === 'waves' || key === 'ripples') s.frozen = parent.frozen;
      if (key === 'porch-light' || key === 'house-lights') s.rooms = parent.rooms;
      if (key === 'house-lights') s.bulbs = parent.bulbs;
    }
  }
  register('sky stars aurora celestial peaks ridge slopes foothills bridge haze lake',
    (c,s,key,v,t,dt,e,reflect) => Art.paint(c,s,key,v,reflect));
  register('west-forest east-forest inlet cape pine fir cabin footpath porch-light festive-fir pier pier-lamp bank grasses bush-east bush-west eggs',
    (c,s,key,v,t,dt,e) => Art.withContext(c,()=>Shore.paint(c,s,key,v,e.block.bounds)));
  register('valley switchback', (c,s,k) => { if (s.happenings) Horizon.valley(c,s,s.palette,k); });
  register('village belfry lodge',(c,s,k) => { if (s.happenings) Horizon.farBank(c,s,k); });
  register('observatory cablecar firewatch field lighthouse', (c,s,k) => { if (s.happenings) Horizon.structures(c,s,k); });
  register('grain', (c,s,k,v) => grain(c, c.bayView?.zoom || 1, v.strength));
  register('decorations', (c,s,k,v,t) => { Props.scenery(c,s,t); Props.scenery(c,s,t,true); });
  register('prop', (c,s,k,v,t,dt,e) => {
    const [left,top,w,h] = e.block.bounds;
    c.translate(left+w/2,top+h);
    Props.single(c,s,v.item,!!v.on,t);
  });
  register('actor', (c,s,k,v,t,dt,e) => {
    const [left,top,w,h] = e.block.bounds;
    const walk = ['walk','run'].includes(v.action);
    e.actor?.draw(c,s,{x:left+w/2,y:top+h,action:v.action,walking:+walk,direction:v.reverse?-1:1,
      distance:t * (v.action === 'run' ? 85 : 46), beat:.8+.2*Math.sin(t*2.7)},t,dt);
  });
  register('brownout',(c,s,k,v,t,dt,e)=>{
    const patch = e.parent?.state.unlitHouse || s.unlitHouse;
    if (s.houseDim && patch) {
      c.globalAlpha *= s.houseDim;
      c.drawImage(patch,1300,615,356,246);
    }
  });
  register('pumpkins candlelight trick-or-treat ghosts',(c,s,k,v,t,dt,e)=>{
    if (s.holiday !== 'pumpkins' && !v.always && !e.parent?.values.always) return;
    if (k === 'pumpkins') Art.withContext(c,()=>Halloween.draw(c,s));
    if (k === 'candlelight') Halloween.flicker(c,s,t);
    if (k === 'trick-or-treat' && s.hallowdecor) Halloween.visitors(c,t,dt);
    if (k === 'ghosts' && s.haunting) Haunted.animate(c,s,t);
  });
  register('clouds', (c,s,k,v) => typeof Skylight!=='undefined'&&Skylight.clouds ? Skylight.clouds(c,s,v,Life.skies) : Life.skies(c,s,v.speed));
  register('waves', (c,s,k,v,t) => Life.water(c,s,t,v.speed));
  register('house-lights pier-glow smoke', (c,s,k,v,t) => Life.lights(c,s,t,k));
  register('ornaments', (c,s,k,v,t) => { if (s.tree) Ornaments.paint(c,s,t); });
  register('birds', (c,s,k,v,t,dt) => Life.birds(c,s,t,dt));
  register('perch', (c,s,k,v,t,dt) => Life.visitor(c,s,t,dt));
  register('shooting-star fireflies petals fireworks', sparkles);
  register('path-snow',(c,s)=>{ if (s.happenings) World.traces(c,s); });
  register('tracks',(c,s)=>{ if (s.happenings) Journal.paint(c,s,World.clock); });
  register('glitter icicles pollen',(c,s,k,v,t,dt)=>{ if (s.happenings) Horizon.paint(c,s,t,dt,k); });
  register('orchard',(c,s,k,v,t,dt)=>{ if (s.happenings && Display.prefs.orchard !== false) Orchard.paint(c,s,World.clock,dt); });
  register('garden',(c,s,k,v,t,dt)=>{ if (s.happenings && Display.prefs.plot !== false) Gardening.paint(c,s,World.clock,dt); });
  register('objects',(c,s)=>{ if (s.happenings) Props.paint(c,s,World.clock,false); });
  register('visits',(c,s,k,v,t,dt)=>{ if (s.happenings) Crossing.draw(c,s,dt); });
  register('stories',(c,s,k,v,t,dt)=>{ if (s.happenings) World.actors(c,s,dt); });
  register('lightning',(c,s,k,v,t,dt)=>Lightning.draw(c,s,t,dt));
  register('flash',(c,s)=>Lightning.light(c,s));
  register('rain snow',(c,s,k,v,t,dt,e)=>{
    if (!e.precip && !(k==='rain' ? ['rain','storm'].includes(s.kind) : s.kind==='snow')) return;
    e.precip ??= Precip.create();
    e.precip.draw(c,s,t,dt,k);
  });
  register('drifts ripples',(c,s,k,v,t,dt)=>Interaction.draw(c,s,dt,k));
  function paint(c, e, elapsed, delta, reflect) {
    const key = e.block.renderer, painter = painters.get(key);
    if (!painter) throw Error('Нет кисти «' + key + '»');
    const v = e.values, speed = N(v.speed,1,-8,8);
    painter(c,e.state,key,v,elapsed*speed,delta*Math.abs(speed),e,reflect);
  }
  // Existing effects remain scripts; timing, presence and placement belong to archives.
  function sparkles(c,s,key,options,t) {
    if (key === 'shooting-star' && s.night > 0.75 && s.cloud < 0.45) {
      const phase = (t + 31) % 47;
      if (phase < 1.25) {
        const x = 1400 - phase * 240,
          y = 56 + phase * 149;
        c.globalAlpha = 0.78 * Math.sin((phase * Math.PI) / 1.25);
        c.strokeStyle = '#d0f2ff';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 65, y - 40);
        c.stroke();
      }
    }
    if ((key === 'petals' && s.leaves && s.month < 7) || (key === 'fireflies' && s.flies))
      for (let i = 0; i < 36; i++) {
        const v = (i * 0.379 + t * 0.054) % 1;
        const x = ((i * 411) % 1920) + Math.sin(t * 0.68 + i) * 33 + (s.flies ? 0 : v * s.crosswind * 42);
        const y = s.flies ? 875 + 97 * Math.cos(i * 33) + 26 * Math.sin(i + t) : 450 + v * 660;
        const view = c.bayView;
        if (view && (x < view.left - 7 || x > view.right + 7 || y < view.top - 7 || y > view.bottom + 7))
          continue;
        c.fillStyle = s.flies ? '#ffed81' : s.month < 7 ? '#ffe1e4' : '#ff963e';
        c.globalAlpha = s.flies ? 0.52 + 0.45 * Math.sin(i + t * 1.4) : 0.85 * Math.sin(v * Math.PI);
        c.beginPath();
        c.ellipse(x, y, s.flies ? 2.4 : 6, 2.4, t + i, 0, 6.29);
        c.fill();
      }
    if (key === 'fireworks' && (s.fireworks || (options.always && s.night>.3)))
      for (let j = 0; j < 3; j++) {
        const v = ((t + j * 3) % 9) / 2.6;
        if (v > 1) continue;
        const x = [340, 1465, 1650][j],
          y = [250, 268, 179][j];
        c.fillStyle = ['#ffcb6f', '#ff94ae', '#a5f5ff'][j];
        for (let i = 0; i < 90; i++) {
          const r = (1 - (1 - v) ** 3) * (67 + 74 * Math.sin(i * 49) ** 2);
          c.globalAlpha = (1 - v) * (0.78 + 0.22 * Math.cos(i * 5 + t * 15));
          c.fillRect(x + r * Math.cos(i * 2.4), y + r * Math.sin(i * 2.4) + v * v * 93, 3, 3);
        }
      }
  }
  return { prepare, update, paint, painters };
})();

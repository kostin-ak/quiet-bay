'use strict';
(() => {
  const B=BayBlocks, clamp=BayEngine.clamp;
  const nativeWorld = new Set(['stories','tracks','visits','orchard','garden','path-snow','objects']);
  const sway = new Set(['pine','bush-west','bush-east']);
  const timed = new Set(['clouds','waves','smoke','birds','perch']);
  function stockTrees({land,byType,draw,first}) {
    const groups = [
      ['f0', -105,334,550,610,910,.00122], ['f1',-220,145,465,850,910,.00122],
      ['f2',1590,450,320,465,910,.00122], ['f3',1650,143,530,856,910,.00122],
      ['bfalse',-66,746,656,360,1054,.0045], ['btrue',1330,746,656,360,1054,.0045],
    ];
    const view = land.bayView;
    for (const [i,args] of groups.entries()) {
      const c = Life.surface(...args,land.canvas.width*(view?.zoom || 1)/1920,view);
      if (c.canvas.hidden) continue;
      if (i<4) for (const e of byType.get('pine') || []) {
        if (e.values.grove === i) draw(c,e);
      }
      if (i>=4) {
        const e = first(i===4 ? 'bush-west' : 'bush-east');
        if (e) draw(c,e);
      }
    }
  }
  const missing = { visible:false };
  function anchor(def) {
    const {plan,first}=BayComposer;
    if (!plan) return null;
    const p = first('stories')?.values;
    const id = p?.['bind_'+def.id] ?? p?.['group_'+def.group];
    if (!id) return null;
    if(def.id==='train' && id==='bridge' && !plan.items.has(id) && !first(id)){
      // Service slots supply their own transforms on tracks built without the viaduct.
      return first('train')||missing;
    }
    return plan.items.get(id) || first(id) || missing;
  }
  function canPlay(def) {
    const link = anchor(def);
    return BayComposer.present('stories') && (!link || link.visible);
  }
  function widgets(opts,{stock,skin}) {
    if (stock || !skin) return opts;
    const adjusted={...opts, blockLayout:{}};
    for (const id of Object.keys(Layout)) {
      const e=skin.get(id);
      if (!e?.visible || (window.BayStandalone && id==='quotes' && !opts.quotes)) { adjusted[id]=false; continue; }
      const [x,y,w,h]=e.block.bounds;
      const inherit=e.values.inherit;
      const [cx,cy]=B.point(e.matrix,inherit?opts[id+'x']*19.2:x+w/2,inherit?opts[id+'y']*10.8:y+h/2);
      adjusted[id]=inherit ? opts[id] : true;
      adjusted[id+'x']=cx/19.2;
      adjusted[id+'y']=cy/10.8;
      adjusted[id+'size']=clamp((inherit ? opts[id+'size'] : 100)*Math.hypot(e.matrix[0],e.matrix[1]),10,600);
      adjusted.blockLayout[id]={ opacity:e.alpha, angle:Math.atan2(e.matrix[1],e.matrix[0]) };
    }
    return adjusted;
  }

  window.BaySkyPreview=()=>{
    const layer=BayComposer.first('celestial');
    if(!layer)return {};
    const {state:s,values:v}=layer;
    const sun=Art.lightPosition(s,{...v,body:'sun'}),moon=Art.lightPosition(s,{...v,body:'moon'});
    return {skyNight:s.night,skyDusk:s.dusk,skyCloud:s.cloud,lunarPhase:s.moon,
      sunPercentX:sun.x/19.2,sunPercentY:sun.y/10.8,moonPercentX:moon.x/19.2,moonPercentY:moon.y/10.8};
  };
  const appliesGain=new Set(['waves','clouds','house-lights','pier-glow','smoke','snow','rain']);
  const active = {
    waves: ({state:s}) => !s.frozen && (s.wind !== 0 || ['rain','storm'].includes(s.kind)),
    'house-lights': e => e.state.lit > 0,
    'pier-glow': e => e.state.lit > 0,
    smoke: e => e.state.smoke || World.heat,
    ornaments: e => e.state.tree,
    birds: e => e.state.birds,
    brownout: e => e.state.houseDim,
    'shooting-star': e => e.state.night > .75 && e.state.cloud < .45,
    fireflies: e => e.state.flies,
    petals: e => e.state.leaves && e.state.month < 7,
    fireworks: e => e.state.fireworks || (e.values.always && e.state.night > .3),
    rain: e => e.precip || e.state.kind === 'rain' || e.state.kind === 'storm',
    snow: e => e.precip || e.state.kind === 'snow',
  };
  const halloween = e => e.state.holiday === 'pumpkins' || e.values.always || e.parent?.values.always;
  for (const key of ['pumpkins','candlelight','trick-or-treat','ghosts']) active[key] = halloween;
  for (const key of BayNative.painters.keys()) {
    BayEngine.renderer(key,{
      active:active[key],
      prepare:BayNative.prepare,
      update:BayNative.update,
      resume: (e,prior)=>{ if(prior.precip) e.precip=prior.precip; },
      draw:BayNative.paint,
      tightBounds:['actor','prop'].includes(key),
      backdrop:key==='lake',
      composite:key==='grain',
      strength:appliesGain.has(key),
      shared:sway.has(key),
      wind:sway.has(key)?{flex:key==='pine'?.00122:.0045,bend:Life.flex}:null,
      thumbnail: !['garden','orchard','brownout','trick-or-treat','birds','perch','decorations','ghosts',
        'path-snow','tracks','drifts','ripples'].includes(key) && !['stories','weather','effects'].includes(BayBlocks.records.get(key)?.group),
    });
  }
  BayEngine.renderer('widget',{hud:true,thumbnail:false,draw(){}});
  BayEngine.use({
    anchor:(_,def)=>anchor(def),
    canPlay:(_,def)=>canPlay(def),
    active:(_,plan)=>plan.usesWorld?World.active:[],
    widgets,
    sample:(stage,block)=>({...stage,bulbs:[],happenings:true,tree:true,eggs:true,smoke:1,lit:.86,
      rooms:[.7,.8,.9,.8,.8],night:.15,holiday:'pumpkins',kind:'clear',ground:.12,
      ...(['stars','aurora'].includes(block.renderer)?{night:1,cloud:0,lights:true,auroraStrength:1}:{})}),
    opening(plan,state) {
      plan.usesWorld=plan.entries.some(e=>nativeWorld.has(e.block.renderer));
      plan.usesWind=plan.entries.some(e=>timed.has(e.block.renderer)||sway.has(e.block.renderer));
      Art.prepare(state);
    },
    prepared(context,state) {
      const {first}=context;
      const lake=first('lake');
      if (lake) state.frozen=lake.state.frozen;
      const sun=first('celestial');
      state.skySunEnabled=false;
      if (sun) {
        const position=Art.lightPosition?.(state,sun.values)||{x:state.sunX,y:240};
        state.sunX=B.point(sun.matrix,position.x,position.y)[0];
        const solar=Art.lightPosition(state,{...sun.values,body:'sun'});
        state.skySun=B.point(sun.matrix,solar.x,solar.y);
        state.skySunEnabled=sun.values.body!=='none';
      }
      Life.resetSurfaces();
    },
    compiled(context,state) {
      const {stock,first}=context;
      if (stock) stockTrees(context);
      state.unlitHouse=first('cabin')?.state.unlitHouse || null;
      state.bulbs=first('cabin')?.state.bulbs || [];
    },
    continuous:(prior,plan,opts)=>prior||plan.usesWind||plan.usesWorld||
      (opts.spectrum&&!!plan.entries.find(e=>e.block.renderer==='widget'&&e.visible&&e.values.item==='spectrum')),
    frame(plan,state,time,dt) {
      if (dt>0) {
        if (plan.usesWorld) {
          const tracks=BayComposer.first('tracks');
          Journal.configure?.(tracks?.values,tracks?.block,!!tracks);
          World.update(state,dt);
        } else Interaction.begin(state,dt);
      }
      if (plan.usesWind) Life.breeze(state,time,dt);
    },
    configure:()=>World.configure(),
    preview:id=>World.preview(id),
    diagnose:(_,id,s)=>World.diagnose(id,s),
    templates:()=>window.RouteActors?.templates || {},
    flush:()=>Journal.flush(),
    second:(s,now,prefs,force)=>Widgets.update(s,now,prefs,force),
    nativeChange:values=>Widgets.nativeChange(values),
    audio:(ms,dt)=>Widgets.spectrum(ms,dt),
  });
})();

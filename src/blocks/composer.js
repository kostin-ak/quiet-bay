'use strict';
// A single back-to-front display list. The static prefix goes directly to land.
// Unchanging runs between moving objects are rasterised once, with a bounded
// pixel budget. Reordering two blocks cannot silently change their z-order.
window.BayComposer = (() => {
  const B = BayBlocks, engine = BayEngine, clamp = engine.clamp;
  const pointer = { x: 0, y: 0, down: false, active: false, click: 0 };
  const history = new Map(), byType = new Map();
  let preview, previousClimate;
  let plan, prefix, flow, land, stock, starts = 0, time = 0, delta = 0, skin, refresh, request, stage, remaining = 0, redrawPending = false;
  function redraw() {
    if (redrawPending) return;
    redrawPending = true;
    requestAnimationFrame(() => { redrawPending = false; refresh?.(); });
  }
  function error(item, message) {
    const text = (item.name || item.title || item.id) + ' · ' + message;
    if (plan.issues.length < 64 && !plan.issues.includes(text)) plan.issues.push(text);
  }
  function aim(e) {
    const view = land?.bayView;
    pointer.active = !document.hidden && stage?.interactive && !document.body.classList.contains('edit');
    const x = e.clientX / innerWidth;
    pointer.x = (view?.left || 0) + (Display.mirrored ? 1-x : x) * 1920 / (view?.zoom || 1);
    pointer.y = (view?.top || 0) + (e.clientY/innerHeight) * 1080 / (view?.zoom || 1);
  }
  window.addEventListener('pointermove',aim,{passive:true});
  window.addEventListener('pointerdown',e=>{
    if (e.button !== 0) return;
    aim(e);
    if (!pointer.active) return;
    pointer.down = true;
    pointer.clickX = pointer.x; pointer.clickY = pointer.y;
    pointer.click++;
  },{passive:true});
  window.addEventListener('pointerup',()=>pointer.down=false,{passive:true});
  const leave = () => { pointer.down = pointer.active = false; };
  window.addEventListener('blur',leave);
  document.documentElement.addEventListener('pointerleave',leave);
  function inside(entry, type) {
    if (!entry?.visible || (!pointer.active && type !== 'click')) return false;
    const [x,y] = type === 'click' ? [pointer.clickX,pointer.clickY] : [pointer.x,pointer.y];
    const [left,top,w,h] = entry.adapter?.bounds?.(entry)??entry.block.bounds;
    const [a,b] = B.point(entry.inverse,x,y);
    return a>=left && a<=left+w && b>=top && b<=top+h && (!entry.adapter?.hit||entry.adapter.hit(entry,a,b));
  }
  function evaluate(initial) {
    if (!initial && !plan.live) return;
    const scope = BlockVector.scope(stage,time,delta,pointer);
    if (plan.signals.length) {
      B.trigger(plan,time,scope,history,{click:pointer.click, inside, active:engine.transform('active',[],plan), play:request,preview,previous:previousClimate},error);
      request = null;
    }
    if(initial)previousClimate={weather:plan.env.weather,hour:scope.hour};
    B.update(plan,time,scope,error,initial);
    if(!initial) for(const entry of plan.updates) entry.adapter.update(entry,stage);
  }
  function first(key) {
    return byType.get(key)?.find(e=>e.visible);
  }
  function present(key) { return !plan || !!first(key); }
  const anchor=def=>engine.transform('anchor',null,def);
  const canPlay=def=>engine.transform('canPlay',true,def);
  function attached(c,key,paint) {
    if (!plan) return paint();
    for (const e of byType.get(key) || []) {
      if (!e.visible) continue;
      c.save();
      c.transform(...e.matrix);
      paint(e);
      c.restore();
    }
  }
  function localView(view, inverse) {
    if (!view || inverse === B.identity) return view;
    const [left,top,right,bottom] = B.box(inverse,[view.left,view.top,view.right-view.left,view.bottom-view.top]);
    return {...view,left,top,right,bottom};
  }
  // Existing drawing scripts set absolute local alpha. Scope the multiplier to
  // this context only, so fades still work inside their save/restore pairs.
  function opacity(c,k) {
    if (k === 1) return;
    if (c.bayAlpha === undefined) {
      const alpha = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'globalAlpha');
      Object.defineProperty(c,'globalAlpha',{
        configurable:true,
        get() { return alpha.get.call(this) / this.bayAlpha; },
        set(value) { alpha.set.call(this,clamp(value*this.bayAlpha)); },
      });
    }
    c.bayAlpha = k;
    c.globalAlpha = 1;
  }
  function draw(c,e,replay=false) {
    if (!e.visible) return;
    const {block,values:v,matrix:m} = e;
    const key = block.renderer;
    const view = c.bayView;
    if (view && (key === 'vector' || e.adapter?.tightBounds)) {
      const [x,y,r,b] = B.box(m, e.adapter?.bounds?.(e)??block.bounds);
      if (r<view.left-96 || b<view.top-96 || x>view.right+96 || y>view.bottom+96) return;
    }
    const gain = e.adapter?.strength ? B.number(v.strength,1,0,2) : 1;
    if (!gain) return;
    if (e.adapter?.active) {
      try { if (!e.adapter.active(e,time,delta)) return; }
      catch (err) { error(e.item,err.message); return; }
    }
    c.save();
    try {
      if (m !== B.identity) {
        c.transform(...m);
        c.bayView = localView(view,e.inverse);
      }
      if (e.blend !== 'source-over') c.globalCompositeOperation = e.blend;
      opacity(c,clamp(e.alpha*gain,.00001,2));
      if (key === 'vector') {
        c.translate(block.bounds[0],block.bounds[1]);
        const faults = BlockVector.draw(c,block,v,redraw);
        if (faults?.length) error(e.item,faults[0]);
      } else {
        if(!e.adapter) throw Error('Нет кисти «'+key+'»');
        e.adapter.draw(c,e,time,delta, e.adapter.backdrop && !replay ? (ctx,height)=>backdrop(ctx,e,height) : ()=>{});
      }
    } catch (err) {
      error(e.item,err.message);
    } finally {
      if (c.bayAlpha !== undefined) c.bayAlpha = 1;
      c.bayView = view;
      c.restore();
    }
  }
  // A brush chooses its own transform and source height when sampling earlier layers.
  function backdrop(c, e, height = 1080) {
    height = clamp(height,1,1080);
    if (c === land && !c.bayView && e.matrix === B.identity) {
      c.drawImage(c.canvas,0,0,c.canvas.width,c.canvas.height*height/1080,0,0,1920,height);
    } else {
      // Only replay the background. Actors and simulations must never be stepped twice.
      if (e.backdrop?.height !== height) {
        const tile = document.createElement('canvas');
        tile.width = Math.min(3840, Math.ceil(land.canvas.width * (land.bayView?.zoom||1)));
        tile.height = Math.ceil(tile.width * height / 1920);
        const ink = tile.getContext('2d');
        ink.scale(tile.width/1920,tile.height/height);
        ink.fillStyle = plan.project.background || '#142039';
        ink.fillRect(0,0,1920,height);
        for (const previous of plan.entries) {
          if (previous === e) break;
          if (!previous.dynamic && !previous.adapter?.backdrop && previous.phase !== 'hud')
            draw(ink,previous,true);
        }
        e.backdrop = {tile, height};
      }
      c.drawImage(e.backdrop.tile,0,0,1920,height);
    }
  }
  function cache(entries, foliage=false) {
    let a=1920,b=1080,r=0,d=0;
    for (const e of entries) {
      if (!e.visible) continue;
      const box = B.box(e.matrix,e.adapter?.bounds?.(e)??e.block.bounds);
      a=Math.min(a,box[0]); b=Math.min(b,box[1]); r=Math.max(r,box[2]); d=Math.max(d,box[3]);
    }
    const view = land.bayView, margin = foliage ? 96 : 160;
    // Static tiles are never panned. Keep bleed around the artwork, but
    // allocate pixels beyond the viewport only for wind-driven surfaces.
    const extra = foliage ? margin : 0;
    const x = Math.max(a-margin,(view?.left ?? 0)-extra);
    const y = Math.max(b-margin,(view?.top ?? 0)-extra);
    const w = Math.min(r+margin,(view?.right ?? 1920)+extra)-x;
    const h = Math.min(d+margin,(view?.bottom ?? 1080)+extra)-y;
    if (w<=0 || h<=0) return;
    const scale = Math.min(land.canvas.width*(view?.zoom||1)/1920,3840/w,2160/h);
    const width=Math.ceil(w*scale),height=Math.ceil(h*scale);
    if (remaining < width*height) {
      // Large projects retain their order even after the cache budget is exhausted.
      flow.push(...entries);
      return;
    }
    remaining -= width*height;
    const tile=document.createElement('canvas');
    tile.width=width; tile.height=height;
    const ink=tile.getContext('2d');
    ink.setTransform(width/w,0,0,height/h,-x*width/w,-y*height/h);
    ink.bayView = view;
    for (const e of entries) draw(ink,e);
    const cached={ tile,x,y,w,h };
    if (foliage) {
      const e=entries[0], [l,t,bw,bh]=e.block.bounds;
      const [cx,cy]=B.point(e.matrix,l+bw/2,t+bh);
      cached.wind={cx,cy,...e.adapter.wind,strength:e.values.strength};
    }
    flow.push(cached);
  }
  function compile() {
    prefix=[]; flow=[]; skin=new Map();
    remaining=12*1024*1024;
    let moving=false, run=[];
    const flush = ()=>{ if (run.length) cache(run); run=[]; };
    for (const e of plan.entries) {
      const key=e.block.renderer;
      if (e.adapter?.hud) { skin.set(e.values.item,e); continue; }
      if (!e.visible && !e.changes) continue;
      if (e.adapter?.wind && stock) continue;
      if (!moving && !e.dynamic && !e.adapter?.wind) {
        prefix.push(e);
        draw(land,e);
        continue;
      }
      moving=true;
      if (e.dynamic || e.blend!=='source-over' || e.adapter?.composite) { flush(); flow.push(e); }
      else if (e.adapter?.wind) { flush(); cache([e],true); }
      else run.push(e);
    }
    flush();

  }
  function prepare(context,state,elapsed) {
    land=context; stage=state;
    const prefs=Display.prefs;
    stock=!prefs.project && !prefs.template;
    const project=prefs.project || B.templates.get(prefs.template || engine.environment.defaultScene) || B.blank();
    const before=plan;
    if (!before || before.project !== project) {
      starts=elapsed; history.clear(); request=preview=previousClimate=null;
    }
    time=elapsed-starts; delta=0;
    plan=B.build(project,state);
    byType.clear();
    for (const e of plan.entries) {
      const key=e.block.renderer;
      const prior=before?.items.get(e.item.id);
      e.adapter=engine.renderers.get(key);
      e.dynamic ||= !!e.adapter?.animated;
      if (prior?.block===e.block) e.adapter?.resume?.(e,prior);
      if (!byType.has(key)) byType.set(key,[]);
      byType.get(key).push(e);
    }
    plan.ticking=plan.ordered.filter(e=>e.changes || (e.dynamic && (e.block.renderer==='vector'||e.adapter?.animated)));
    plan.updates=plan.ticking.filter(e=>e.changes&&e.adapter?.update);
    plan.live=plan.signals.length>0||plan.ticking.length>0;
    engine.dispatch('opening',plan,state);
    evaluate(true);
    for (const e of plan.ordered) {
      try { e.adapter?.prepare?.(e,state); }
      catch (err) { e.visible=false; error(e.item,err.message); }
    }
    const api={first,land,draw,byType,plan,stock};
    engine.dispatch('prepared',api,state);
    land.save();
    land.fillStyle='#142039';
    if (project.background) land.fillStyle=project.background;
    land.fillRect(0,0,1920,1080);
    land.restore();
    compile();
    engine.dispatch('compiled',api,state);
  }
  function motion(c,state,elapsed,dt) {
    if (!plan) return;
    time=elapsed-starts; delta=dt;
    evaluate(false);
    engine.dispatch('frame',plan,state,time,dt);
    if(plan.commands.length && dt>0 && !preview) {
      B.perform(plan,engine.commands,{state,time,delta:dt,plan},error);
    }
    for (const e of flow) {
      if (!e.tile) { draw(c,e); continue; }
      if (e.wind) {
        const {cx,cy,flex,strength}=e.wind;
        const bend=e.wind.bend(time,cx,cy,flex,strength);
        c.save(); c.transform(1,0,bend,1,-cy*bend,0);
      }
      c.drawImage(e.tile,e.x,e.y,e.w,e.h);
      if (e.wind) c.restore();
    }
  }
  const widgets=opts=>engine.transform('widgets',opts,{stock,skin});
  // The library uses the real vector/brush artwork, never a desktop capture.
  // Time-stepping scripts are excluded so opening Studio cannot affect the world.
  function thumbnail(block, size=144, ready) {
    const adapter=engine.renderers.get(block.renderer);
    if (!stage || adapter?.thumbnail===false || (!adapter && block.renderer!=='vector')) return null;
    const tile=document.createElement('canvas');
    tile.width=size;tile.height=Math.round(size*.68);
    const c=tile.getContext('2d');
    const [x,y,w,h]=block.bounds;
    const k=Math.min(tile.width/(w*1.1),tile.height/(h*1.1));
    c.setTransform(k,0,0,k,tile.width/2-(x+w/2)*k,tile.height/2-(y+h/2)*k);
    const sample=engine.transform('sample',{...stage},block);
    const e={block,values:{...block.defaults},item:{id:'sample'}};
    try {
      if (block.renderer==='vector') {
        c.translate(x,y);
        const env=Object.assign(BlockVector.scope(stage,4,0,pointer),block.defaults);
        BlockVector.run(block.script,env);
        BlockVector.draw(c,block,env,ready);
      } else {
        adapter.prepare?.(e,sample);
        adapter.draw(c,e,4,0,()=>{});
      }
    } catch { return null; }
    return tile;
  }
  return {
    prepare, motion, widgets, first, anchor, present, canPlay, attached, thumbnail,
    continuous(opts) {
      return !!plan && (!!flow.length || plan.live ||
        engine.transform('continuous',false,plan,opts));
    },
    get plan(){return plan;},
    get time(){return time;},
    get diagnostics(){ return { issues:plan?.issues || [], static:prefix?.length || 0,
      animated:flow?.length || 0, cachePixels:12*1024*1024-remaining, stock:!!stock }; },
    play(id){preview=null;request=id;},
    scrub(id,age){
      if(Display.preview)preview=id?{id,age}:null;
    },
    onRedraw(fn){ refresh=fn; B.onLoad(redraw); },
  };
})();

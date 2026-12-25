'use strict';
window.BlockSurface = (() => {
  const svg=document.getElementById('blockSurface');
  const F=()=>window.BlockStudio;
  let hold=null, grid=false, testing=false, resizeId=0;
  const round=x=>Math.round(x*100)/100;
  const snap=(x,step=12)=>grid?Math.round(x/step)*step:round(x);
  function stage(x,y,hud) {
    return hud ? [x,y] : [960+offsetX*1920+zoom*((api.mirror?1920-x:x)-960),540+offsetY*1080+zoom*(y-540)];
  }
  function world(e,hud=false) {
    const rect=svg.getBoundingClientRect();
    const px=(e.clientX-rect.left)*1920/rect.width, py=(e.clientY-rect.top)*1080/rect.height;
    if (hud) return [px,py];
    const x=960+(px-960-offsetX*1920)/zoom;
    return [api.mirror?1920-x:x,540+(py-540-offsetY*1080)/zoom];
  }
  function entry() {
    return win?.BayComposer?.plan?.items.get(F().selection);
  }
  function center() {
    const e=entry();
    if (!e?.matrix) return null;
    const [l,t,w,h]=e.block.bounds;
    const [x,y]=win.BayBlocks.point(e.matrix,l+w/2,t+h/2);
    return {x,y};
  }
  function candidates(event) {
    const B=win.BayBlocks;
    const list=win.BayComposer.plan.entries.slice().reverse();
    const hits=[];
    for (const e of list) {
      if (!e.visible || e.item.locked || !e.inverse) continue;
      const hud=e.block.renderer==='widget';
      if (hud && (zoom>1 || win.document.getElementById(e.values.item)?.hidden)) continue;
      const [x,y]=B.point(e.inverse,...world(event,hud));
      const [l,t,w,h]=e.adapter?.bounds?.(e)??e.block.bounds;
      const pad=7/zoom;
      if (x<l-pad||x>l+w+pad||y<t-pad||y>t+h+pad) continue;
      if(e.adapter?.hit && !e.adapter.hit(e,x,y,pad))continue;
      const area=w*h*Math.abs(e.matrix[0]*e.matrix[3]-e.matrix[1]*e.matrix[2]);
      const utility=['effects','stories','weather'].includes(e.block.group);
      const priority=hud?0:utility?5:area>1100000?4:area>350000?3:area>70000?2:1;
      hits.push({e,priority});
    }
    hits.sort((a,b)=>a.priority-b.priority);
    return hits.map(v=>v.e);
  }
  function renderShape(tag,attrs) {
    const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [k,v] of Object.entries(attrs)) n.setAttribute(k,String(v));
    svg.append(n);
    return n;
  }
  function refresh() {
    if (typeof tab==='undefined' || tab!=='blocks' || !win?.BayComposer?.plan) return;
    svg.classList.toggle('testing',testing);
    svg.replaceChildren();
    if (testing) return;
    if (grid) {
      const px=stage(0,0,false),d=60*zoom;
      let path='';
      for (let x=px[0]%d;x<1920;x+=d) path+='M'+x+' 0v1080';
      for (let y=px[1]%d;y<1080;y+=d) path+='M0 '+y+'h1920';
      renderShape('path',{d:path,stroke:'#eaffff42','vector-effect':'non-scaling-stroke'});
    }
    const e=entry();
    if (!e?.matrix) return;
    const points=win.BayBlocks.corners(e.matrix,e.block.bounds).map(([x,y])=>stage(x,y,e.block.renderer==='widget'));
    const size=1920/Math.max(200,svg.getBoundingClientRect().width);
    const stroke=e.visible?'#83ffe2':'#ffa570';
    const outline={fill:'none','stroke-width':1.4,'vector-effect':'non-scaling-stroke',stroke};
    renderShape('polygon',{points:points.map(p=>p.join(',')).join(' '),...outline,
      'stroke-dasharray':e.item.locked||!e.visible?'5 5':'none'});
    if(e.item.locked)return;
    const overlay=StudioSlots.tool(e.block.renderer)?.overlay;
    if(overlay && !BlockSequence.edit) overlay(e,{
      draw:renderShape, size,
      toStage:(object,x,y)=>stage(...win.BayBlocks.point(object.matrix,x,y),false),
    });
    const [[a,b],[c,d]]=points;
    const length=Math.hypot(c-a,d-b)||1;
    const rx=(a+c)/2+(d-b)/length*size*23, ry=(b+d)/2-(c-a)/length*size*23;
    renderShape('line',{x1:(a+c)/2,y1:(b+d)/2,x2:rx,y2:ry,...outline});
    renderShape('circle',{cx:rx,cy:ry,r:5*size,...outline,fill:'#142735','data-knob':'rotate',cursor:'grab'});
    points.forEach(([x,y],i)=>renderShape('rect',{x:x-4*size,y:y-4*size,width:8*size,height:8*size,
      ...outline,fill:'#122132','data-knob':i,cursor:i%2?'nesw-resize':'nwse-resize'}));
  }
  function start(ev) {
    if (tab!=='blocks' || testing || ev.button!==0 || !ev.isPrimary) return;
    const knob=ev.target.dataset.knob;
    const hits=candidates(ev);
    let e=entry();
    const pose=BlockSequence.edit;
    if (knob===undefined && !pose) {
      if (!hits.length) {
        if (zoom<=1) F().choose(null);
        return;
      }
      const i=hits.indexOf(e);
      e=ev.altKey ? hits[(i+1)%hits.length] : hits[0];
    }
    if (!e || e.item.locked || !e.inverse) return;
    ev.stopPropagation(); ev.preventDefault();
    const tool=knob?.startsWith('tool:') ? StudioSlots.tool(e.block.renderer)?.grab?.(e,knob.slice(5)) : null;
    if(knob?.startsWith('tool:') && !tool) return;
    if(!pose&&!tool)F().choose(e.item.id,false);
    svg.focus({preventScroll:true});
    const B=win.BayBlocks;
    if(tool)e=tool.entry;
    const hud=e.block.renderer==='widget', toLocal=tool?e.inverse:e.parent?.inverse || B.identity;
    const [x,y]=B.point(toLocal,...world(ev,hud));
    const [l,t,w,h]=e.block.bounds;
    const initial=copy(e.item);
    if(pose)for(const key of ['x','y','scaleX','scaleY','rotation'])initial[key]=e.values[key];
    const pivot=[l+w/2+(initial.x||0), t+h/2+(initial.y||0)];
    hold={pose,tool,pointer:ev.pointerId,kind:knob??'move',toLocal,hud,x,y,pivot,w,h,
      initial,startAngle:Math.atan2(y-pivot[1],x-pivot[0]),last:{}};
    svg.setPointerCapture(ev.pointerId);
    svg.classList.add('dragging');
  }
  function move(ev) {
    if (ev.pointerId!==hold?.pointer) return;
    const d=hold, src=d.initial;
    const [x,y]=win.BayBlocks.point(d.toLocal,...world(ev,d.hud));
    if (Math.hypot(x-d.x,y-d.y)<.05 && !d.moved) return;
    d.moved=true;
    const sx=src.scaleX??1, sy=src.scaleY??1;
    const changes={};
    if (d.tool) {
      Object.assign(changes,d.tool.adjust({x,y,dx:x-d.x,dy:y-d.y,snap,initial:src}));
    } else if (d.kind==='move') {
      let dx=x-d.x,dy=y-d.y;
      if (ev.shiftKey) Math.abs(dx)>Math.abs(dy)?dy=0:dx=0;
      changes.x=snap((src.x||0)+dx); changes.y=snap((src.y||0)+dy);
    } else if (d.kind==='rotate') {
      const angle=Math.atan2(y-d.pivot[1],x-d.pivot[0]);
      const r=(src.rotation||0)+(angle-d.startAngle)*180/Math.PI;
      changes.rotation=ev.shiftKey?Math.round(r/15)*15:round(r);
    } else {
      const angle=(src.rotation||0)*Math.PI/180;
      const dx=x-d.pivot[0],dy=y-d.pivot[1];
      const u=Math.abs((dx*Math.cos(angle)+dy*Math.sin(angle))*2/d.w);
      const v=Math.abs((-dx*Math.sin(angle)+dy*Math.cos(angle))*2/d.h);
      const limit=n=>Math.min(32,Math.max(.02,Math.round(n*1000)/1000));
      const ratio=Math.max(u/Math.abs(sx||1),v/Math.abs(sy||1));
      changes.scaleX=limit(ev.shiftKey?u:Math.abs(sx)*ratio)*Math.sign(sx||1);
      changes.scaleY=limit(ev.shiftKey?v:Math.abs(sy)*ratio)*Math.sign(sy||1);
    }
    d.last=changes;
    if (!d.frame) d.frame=requestAnimationFrame(()=>{
      if (d!==hold) return;
      d.frame=0;
      const p=copy(F().project());
      const layer=p.layers.find(v=>v.id===d.initial.id);
      if (!layer) return;
      if(d.pose) BlockSequence.setPose(p,d.pose,d.last);
      else Object.assign(layer,d.last);
      F().previewDraft(p);
      for (const [k,value] of Object.entries(d.last)) {
        const input=document.getElementById('block-'+k);
        if (input) input.value=value;
      }
    });
  }
  function finish(ev,cancel=false) {
    if (!hold || (ev && ev.pointerId!==hold.pointer)) return;
    if (ev?.type==='pointerup') move(ev);
    const d=hold; hold=null;
    cancelAnimationFrame(d.frame);
    svg.classList.remove('dragging');
    if (svg.hasPointerCapture(d.pointer)) svg.releasePointerCapture(d.pointer);
    if (!d.moved) return;
    if (cancel) applyPreview();
    else if(d.pose)F().change(next=>BlockSequence.setPose(next,d.pose,d.last),true);
    else F().setLayer(d.initial.id,d.last,true);
  }
  svg.addEventListener('pointerdown',start);
  svg.addEventListener('pointermove',move);
  svg.addEventListener('pointerup',e=>finish(e));
  svg.addEventListener('pointercancel',e=>finish(e,true));
  svg.addEventListener('lostpointercapture',e=>finish(e,true));
  svg.addEventListener('dragover',e=>{ if (e.dataTransfer.types.includes('application/x-bay-block')) e.preventDefault(); });
  svg.addEventListener('drop',e=>{
    const id=e.dataTransfer.getData('application/x-bay-block');
    if (!id) return;
    e.preventDefault();
    F().add(id,world(e,win.BayBlocks.records.get(id)?.renderer==='widget'));
  });
  svg.addEventListener('contextmenu',ev=>{
    ev.preventDefault();
    const hits=candidates(ev);
    if (hits.length) F().choose(hits[(hits.indexOf(entry())+1)%hits.length].item.id);
  });
  new ResizeObserver(()=>{
    cancelAnimationFrame(resizeId);
    resizeId=requestAnimationFrame(refresh);
  }).observe(svg);
  return {refresh,center, cancel:()=>finish(null,true),get moving(){return !!hold;},
    get grid(){return grid;}, set grid(v){grid=v;refresh();},
    get testing(){return testing;},set testing(v){testing=v;refresh();}};
})();

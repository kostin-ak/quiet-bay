'use strict';
// A timeline cursor is an inspector override only. Scrubbing never fires a verb.
window.BlockSequence=(()=>{
  const {el,row,stack,note,button,input,number,select,field,details,check}=BlockFields;
  let cursor,edit;
  function reset(){
    if(cursor)api?.cue(null,0);
    edit=cursor=null;
  }
  function focus(id,age){
    cursor={id,age};
    api.cue(id,age);
    BlockSurface.refresh();
    const slider=$('blockScrub'),stamp=$('blockCursor');
    if(slider)slider.value=age;
    if(stamp)stamp.textContent=age.toFixed(2)+' с';
    for (const n of document.querySelectorAll('.bb-line-playhead'))n.style.left=(100*age/Number(slider.max))+'%';
  }
  function restore(){
    if(cursor)api.cue(cursor.id,cursor.age);
  }
  function record(event,i,side){
    const action=event.actions[i];
    const l=BlockStudio.project().layers.find(v=>v.id===action.target);
    if(!l||l.locked)return info('Сначала разблокируйте слой',true);
    if(!win.BayBlocks.matches(event.when,win.BayComposer.plan.env)||event.enabled===false)
      return info('Включите событие и выберите подходящие условия предпросмотра',true);
    const age=side==='from'?action.start||0:action.end??event.duration??10;
    edit={id:event.id,i,side,target:l.id,age};
    BlockStudio.focus(l.id);
    focus(event.id,age);
    info('Перетащите рамку на холсте. Для масштаба тяните за угол, для поворота за круг.');
  }
  function setPose(p,pose,delta) {
    const action=p.events.find(q=>q.id===pose.id)?.actions?.[pose.i];
    if(!action||action.target!==pose.target)return;
    const target=action[pose.side]??={};
    const other=action[pose.side==='to'?'from':'to']??={};
    const base=win.BayComposer.plan.items.get(pose.target)?.base||{};
    for(const [key,value] of Object.entries(delta)){
      target[key]=value;
      other[key]??=base[key]??(key.startsWith('scale')?1:0);
    }
  }
  function timeline(target,event) {
    if(!event)return;
    const duration=event.duration||10;
    const selected=cursor?.id===event.id;
    const age=selected?Math.min(duration,cursor.age):0;
    const slider=input(age,v=>{edit=null;focus(event.id,v);},{type:'range',min:0,max:duration,step:.01,live:true});
    slider.id='blockScrub';slider.setAttribute('aria-label','Позиция в событии');
    const stamp=el('span',age.toFixed(2)+' с');stamp.id='blockCursor';
    const play=button('▶',()=>{reset();BlockEvents.play(event);},'Запустить событие');
    const stop=button('Снять',()=>{reset();BlockStudio.render();},'Снять фиксацию кадра');
    const head=row(play,stamp,slider,el('span',duration+' с'),stop);head.classList.add('bb-scrub');
    const lines=el('div',null,'bb-tracks');
    const layers=new Map(BlockStudio.project().layers.map(l=>[l.id,l]));
    for(const [i,a] of (event.actions||[]).entries()){
      const l=layers.get(a.target);
      if(!l)continue;
      const title=button(BlockStudio.label(l),()=>{
        BlockStudio.focus(l.id);
        const box=document.querySelector('[data-action-index="'+i+'"]');
        if(box){box.open=true;box.scrollIntoView({block:'nearest'});}
      });
      const strip=el('div',null,'bb-line'),start=a.start||0,end=a.end??duration;
      const bar=el('i'),mark=el('b',null,'bb-line-playhead');
      bar.style.left=(100*start/duration)+'%';
      bar.style.width=Math.max(.5,100*(end-start)/duration)+'%';
      mark.style.left=(100*age/duration)+'%';
      strip.title=start+' – '+end+' с';
      strip.append(bar,mark);
      strip.onclick=e=>{
        const rect=strip.getBoundingClientRect();
        edit=null;
        focus(event.id,Math.min(duration,Math.max(0,Math.round((e.clientX-rect.x)/rect.width*duration*100)/100)));
      };
      lines.append(row(title,strip));
    }
    target.append(head,lines);
  }
  function commands(box,action,event,i,save) {
    const keys=row(button('Начало на холсте',()=>record(event,i,'from')),button('Конец на холсте',()=>record(event,i,'to')));
    keys.classList.add('bb-record');
    box.append(keys);
    StudioSlots.invoke('commands',{box,action,event,i,save});
  }
  return {commands,focus,restore,reset,timeline,setPose,get edit(){return edit;}};
})();

'use strict';
// A trusted tool from the transport blocks. The editor only knows how to
// convert pointer coordinates and preview/commit a generic layer patch.
(() => {
  const shape=['startY','bendA','bendB','endY'];
  const typeOf=layer=>win.BayBlocks.records.get(layer?.block)?.renderer;
  const roadLayer=(layer,project)=>project.layers.find(p=>p.id===layer.parent && typeOf(p)==='rail-line');
  const owner=e=>e.parent?.block.renderer==='rail-line'?e.parent:e;
  const merged=(l,b)=>({...b.defaults,...l.params});
  function inspect({layer:l,block:b,project,setLayer,choose:focus,label}) {
    const {row,button,note,details,select,field}=BlockFields;
    const train=b.renderer==='train', v=merged(l,b);
    const rails=roadLayer(l,project);
    const title=train?'Маршрут и отправление':'Путь и составы';
    const panel=details(title,true);
    panel.id='railPane';
    if(train) {
      const byId=new Map(project.layers.map(item=>[item.id,item]));
      const available=project.layers.filter(layer=>{
        if(!['rail-line','bridge'].includes(typeOf(layer)))return false;
        for(let p=layer;p;p=byId.get(p.parent))if(p.id===l.id)return false;
        return true;
      });
      const parent=byId.get(l.parent);
      const opts=[['','Своя кривая'],...available.map(layer=>[layer.id,available.filter(other=>label(layer)===label(other)).length>1 ? label(layer)+' · '+layer.id : label(layer)])];
      if(parent&&!available.includes(parent))opts.push([parent.id,'Связь · '+label(parent)]);
      const picker=select(opts,l.parent||'',id=>{
        BlockStudio.change(next=>{
          const layer=next.layers.find(item=>item.id===l.id);
          if(id) {
            layer.parent=id;
            for(const k of ['x','y','scaleX','scaleY','rotation'])delete layer[k];
            if(typeOf(byId.get(id))==='bridge'){
              layer.params??={};
              for (const key of shape) layer.params[key]=0;
            }
          } else {
            delete layer.parent;
            if(rails) {
              const values=merged(rails,win.BayBlocks.records.get(rails.block));
              layer.params??={};
              for(const key of shape)layer.params[key]=values[key];
            }
          }
        });
      },'Железнодорожный путь');
      picker.id='trainTrack';
      picker.disabled=!!l.locked;
      panel.append(field('Путь',picker));
      if(rails)panel.append(button('Перейти к общим рельсам',()=>focus(rails.id)));
      const service=v.mode==='service';
      const manual=v.mode==='manual';
      const preview=button(manual?'Запустить рейсы':'Показать на пути',()=>{
        const params={...l.params, mode:manual?(l.params?.resumeMode||'timetable'):'manual'};
        if(!manual) {
          params.resumeMode=v.mode;
          params.progress=.57;
        }else delete params.resumeMode;
        setLayer(l.id,{params});
      });
      preview.id='trainPreview';
      preview.disabled=!!l.locked;
      panel.append(preview);
      if(service){
        const dispatcher=project.layers.find(it=>typeOf(it)==='stories'&&it.visible!==false);
        if(dispatcher)panel.append(button('Открыть диспетчер',()=>{switchTab('scene');choose('train');}));
        else panel.append(note('Для диспетчера добавьте слой «Жизнь бухты» или включите движение по расписанию.'));
      }else if(!manual) {
        const entry=win.BayComposer.plan.items.get(l.id);
        const length=entry?win.Railway.roadOf(entry).length:385;
        const seconds=win.Railway.duration(v,length);
        panel.append(note('Время прохода · '+seconds.toFixed(1)+' с. '+
          (v.period===0?'Один рейс.':v.period<seconds?'Интервал короче пути. Состав будет начинать новый рейс до выхода из кадра.':'Интервал · '+v.period+' с.')));
      }
    }else{
      const trains=project.layers.filter(it=>it.parent===l.id&&typeOf(it)==='train');
      for(const tr of trains)panel.append(button(label(tr),()=>focus(tr.id),'Выбрать состав '+label(tr)));
      const models=[...win.BayBlocks.records.values()].filter(block=>block.renderer==='train');
      if(models.length){
        const picker=select(models.map(b=>[b.id,b.title]),models[0].id,()=>{},'Модель состава');
        panel.append(row(picker,button('Добавить',()=>BlockStudio.add(picker.value),'Поставить на рельсы')));
      }
    }
    const route=rails||l;
    const reset=button('Выпрямить путь',()=>{
      const params={...route.params};
      for (const k of shape)params[k]=0;
      setLayer(route.id,{params});
    });
    reset.disabled=!!route.locked;
    panel.append(note(rails?'Янтарные точки изменяют общий путь для всех составов.':
      'Тяните янтарные точки вверх и вниз. Крайние задают высоту, внутренние меняют изгиб.'),reset);
    return panel;
  }

  function overlay(e,{draw,size,toStage}) {
    const entry=owner(e);
    const road=win.Railway.roadOf(e);
    const toPoint=(x,y)=>toStage(entry,x,640+y);
    const points=[road.y0,road.y1,road.y2,road.y3].map((y,i)=>toPoint(615+385*i/3,y));
    const stroke={fill:'none','stroke-width':1.4,'vector-effect':'non-scaling-stroke',
      stroke:'#ffce7e','pointer-events':'none'};
    const path='M'+points[0].join(',')+'C'+points.slice(1).map(p=>p.join(',')).join(' ');
    draw('path',{...stroke,d:path,'stroke-width':3.5,stroke:'#101a28',opacity:.68});
    draw('path',{...stroke,d:path,'data-guide':'rail'});
    for(const i of [0,2]) {
      const [x1,y1]=points[i], [x2,y2]=points[i+1];
      draw('line',{...stroke,x1,y1,x2,y2,'stroke-dasharray':'4 5'});
    }
    if(entry.item.locked || !entry.inverse)return;
    for(const [i,[cx,cy]] of points.entries()){
      const knob=draw('circle',{...stroke,cx,cy,r:size*6,fill:i===0||i===3?'#ffeabc':'#583817',
        'data-knob':'tool:'+shape[i],cursor:'ns-resize','pointer-events':'all'});
      const title=document.createElementNS('http://www.w3.org/2000/svg','title');
      title.textContent=['Начало пути','Первый изгиб','Второй изгиб','Конец пути'][i];
      knob.append(title);
    }
  }
  function grab(e,key) {
    if(!shape.includes(key))return;
    const entry=owner(e);
    if(entry.item.locked||!entry.inverse)return;
    const limit=key.startsWith('bend')?350:300;
    const start=Number(entry.values[key])||0;
    return {entry,adjust:({initial,snap,dy})=>({
      params:{...initial.params,[key]:Math.max(-limit,Math.min(limit,Math.round(snap(start+dy))))}
    })};
  }
  function hide(key,l,b,project) {
    if(b.renderer!=='train')return false;
    const v=merged(l,b);
    if(shape.includes(key))return !!roadLayer(l,project);
    if(key==='inherit')return v.mode!=='service';
    if(key==='progress')return v.mode!=='manual';
    if(['depart','period'].includes(key))return v.mode!=='timetable';
    return v.mode==='service' && v.inherit && ['pace','cars','course'].includes(key);
  }
  const shared={inspect,overlay,grab,hide,redraw:['mode','inherit','course','cars','period']};
  StudioSlots.extend('rail-line',shared);
  StudioSlots.extend('train',{...shared,place({layer:l,selection,project}){
      const current=project.layers.find(q=>q.id===selection);
      const rails=project.layers.filter(item=>item.visible!==false &&
        ['rail-line','bridge'].includes(typeOf(item)));
      const track=rails.find(item=>item===current || item.id===current?.parent) ||
        rails.findLast(item=>typeOf(item)==='rail-line') || rails.at(-1);
      if (track) l.parent=track.id;
      const others=project.layers.filter(item=>item.parent===l.parent &&
        typeOf(item)==='train' && item.params?.mode!=='service');
      if(others.length){
        l.params={course:others.length%2?'west':'east',depart:Math.floor(others.length/2)*15-5};
      }
  }});
})();

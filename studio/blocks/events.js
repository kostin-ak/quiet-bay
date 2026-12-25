'use strict';
window.BlockEvents = (() => {
  const {el,row,stack,note,button,input,number,select,check,field,details,editor,formulas,conditions,props}=BlockFields;
  const triggers=[['timer','По расписанию'],['load','При загрузке'],['click','Щелчок по объекту'],
    ['enter','Курсор над объектом'],['hour','Начало часа'],['weather','Смена погоды'],['scenario','Запуск истории']];
  const eases=[['linear','Ровно'],['smooth','Плавно'],['pulse','Туда и обратно'],['in','С разгоном'],['out','С замедлением'],['step','Скачком']];
  const examples=()=>[['glow','Вспышка света'],['wind','Порыв ветра'],['move','Путь по сцене'],...(StudioSlots.invoke('presets')||[]),['chime','Бой часов'],
    ['click','Ответ на щелчок'],['weather','Смена погоды'],['custom','Пустое событие']];
  const S=()=>window.BlockStudio;
  function create(preset='glow',selected) {
    const p=S().project();
    if (!p.layers.length) return info('Сначала добавьте объект из каталога',true);
    if ((p.events||[]).length>=128) return info('В одной сцене можно сохранить 128 событий',true);
    const layer=p.layers.find(l=>l.id===selected)||p.layers.find(l=>l.id===S().selection)||p.layers.at(-1);
    const item={id:BlockFiles.uid('event'),title:examples().find(([id])=>id===preset)?.[1]||'Событие',enabled:true,
      trigger:'timer',interval:18,duration:4,offset:0,when:{},actions:[]};
    const track={target:layer.id,from:{opacity:1},to:{opacity:.38},start:0,end:4,ease:'pulse'};
    if (preset==='wind') {
      item.when={wind:[2,400]};
      track.from={rotation:layer.rotation||0};track.to={rotation:(layer.rotation||0)+6};
    }
    if (preset==='move'||preset==='trail') {
      item.interval=45;item.duration=track.end=36;track.ease='smooth';
      track.from={x:layer.x||0};track.to={x:(layer.x||0)+350};
    }
    StudioSlots.invoke('preset',{preset,track,item,layer});
    if (preset==='chime') {
      item.trigger='hour';track.from={rotation:0};track.to={rotation:0};
      track.script={rotation:'3 * sin(age * 14) * (1 - age / 4)'};
    }
    if (preset==='click') {
      item.trigger='click';item.source=layer.id;item.duration=track.end=1;
      track.from={scaleX:layer.scaleX??1,scaleY:layer.scaleY??1};
      track.to={scaleX:track.from.scaleX*1.14,scaleY:track.from.scaleY*1.14};
    }
    if (preset==='weather') item.trigger='weather';
    if (preset!=='custom') item.actions.push(track);
    S().change(project=>{(project.events??=[]).push(item);},false);
    S().event(item.id);
  }
  function play(event) {
    BlockSequence.reset();
    if (paused) pause(false);
    clearTimeout(timer);
    applyPreview();
    win.BayComposer.play(event.id);
    const matches=win.BayBlocks.matches(event.when,win.BayComposer.plan.env);
    info(!event.enabled && event.enabled!==undefined?'Событие отключено':!matches?'Условия не совпадают с текущей погодой или временем':'Запуск «'+event.title+'»',!matches||event.enabled===false);
  }
  function tray(id) {
    const target=$('tray');
    target.replaceChildren();
    const events=S().project().events||[];
    const heading=el('strong','События · '+events.length);
    const picker=select(examples(),'glow',()=>{},'Шаблон события');
    picker.id='blockEffectPreset';
    const add=button('＋ Событие',()=>create(picker.value),'Создать событие','primary');
    add.id='addBlockEvent';
    const head=row(heading,picker,add);
    head.classList.add('bb-tray-head');
    target.append(head);
    if (!events.length) {
      target.append(note('Выберите слой и добавьте его реакцию на погоду, время или щелчок.'));
      return;
    }
    const list=el('div',null,'bb-strip');
    for (const event of events) {
      const match=win.BayBlocks.matches(event.when,win.BayComposer.plan.env);
      const n=button('',()=>S().event(event.id),event.title,'bb-event'+(event.id===id?' is-on':''));
      n.dataset.event=event.id;
      const label=triggers.find(([k])=>k===(event.trigger||'timer'))?.[1]||'Событие';
      n.append(el('span',event.title||event.id),el('small',(event.enabled===false?'Выкл.':!match?'Ждёт условий':label)+' · '+(event.duration??10)+' с'));
      n.title=event.title+' · '+label;
      list.append(n);
    }
    target.append(list);
    if(id)BlockSequence.timeline(target,events.find(e=>e.id===id));
    const active=list.querySelector('.is-on');
    if (active) list.scrollLeft=active.offsetLeft-list.offsetLeft;
  }
  function inspect(id) {
    const p=S().project(), raw=p.events?.find(e=>e.id===id);
    if (!raw) return;
    const event=copy(raw);
    const labels=p.layers.map(l=>[l.id,S().label(l)+' · '+l.id]);
    const save=(refresh=false)=>{
      S().change(next=>{next.events[next.events.findIndex(e=>e.id===id)]=copy(event);},refresh);
      if (!refresh) tray(id);
    };
    $('inspector').replaceChildren(el('strong','Событие'),button('К слоям',()=>S().choose(S().selection)));
    const nameField=input(event.title||event.id,v=>{event.title=v.trim()||event.id;save();},{maxLength:160});
    nameField.id='blockEventName';
    const trigger=select(triggers,event.trigger||'timer',v=>{
      event.trigger=v;
      delete event.source;
      if (['click','enter'].includes(v)) event.source=event.actions[0]?.target||labels[0]?.[0];
      if (v==='scenario') event.source='train';
      save(true);
    });
    const main=stack(field('Название',nameField),
      row(check('Включено',event.enabled!==false,v=>{event.enabled=v;save();}),
      button('▶ Проверить',()=>play(event),'Проверить событие','primary')),
      field('Когда запускать',trigger));
    if (['click','enter'].includes(event.trigger)) main.append(
      field('Объект под курсором',select(labels,event.source,v=>{event.source=v;save();})),
      note('Нажмите «Проверка» над холстом, чтобы передать курсор самой сцене.'));
    if (event.trigger==='scenario') main.append(field('История',select([...new Set([...catalog.map(d=>d.id),...Object.keys(rules()).filter(k=>k.startsWith('user_'))])].map(id=>[id,name(id)]),event.source,v=>{event.source=v;save();})),
      note('Истории запускает слой «Жизнь бухты».'));
    if (!event.trigger || event.trigger==='timer') main.append(field('Период, с · 0 для одного раза',
      number(event.interval??60,v=>{event.interval=v;save();},0,86400)));
    main.append(row(field('Длительность, с',number(event.duration??10,v=>{
      const prior=event.duration??10;
      event.duration=v;
      for (const a of event.actions) {
        a.start=Math.min(v,a.start||0);a.end=a.end===prior?v:Math.min(v,a.end??v);
      }
      save(true);
    },.01,86400)),field('Смещение, с',number(event.offset||0,v=>{event.offset=v;save();},-86400,86400))));
    const expr=input(event.condition||'',(value,node)=>{
      try { if (value) win.BlockExpressions.compile(value); event.condition=value; save(); }
      catch(err) { node.setCustomValidity(err.message); node.reportValidity(); }
    },{maxLength:320,placeholder:'wind > 2 && night < 0.4'});
    expr.oninput=()=>expr.setCustomValidity('');
    main.append(details('Условия запуска',true,conditions(event.when,w=>{event.when=w;save(true);}),field('Дополнительная формула',expr)));
    pane.append(main);
    const add=button('＋ Действие',()=>{
      if (!labels.length || event.actions.length>=128) return;
      event.actions.push({target:S().selection||labels[0][0],start:0,end:event.duration??10,
        from:{opacity:1},to:{opacity:.45},ease:'pulse'});save(true);
    });
    add.id='blockAddAction';
    pane.append(row(el('h4','Действия · '+event.actions.length),add));
    event.actions.forEach((action,i)=>{
      const layer=p.layers.find(l=>l.id===action.target), block=win.BayBlocks.records.get(layer?.block);
      if (!block) return;
      action.from??={};action.to??={};
      const controls=props(block);
      const holder=stack();
      const prop=(key,side)=>{
        const def=controls.find(d=>d.key===key);
        let value=action[side][key]??layer[key]??layer.params?.[key]??def?.value??0;
        const spec=def?.type==='range'?null:def;
        return editor(spec,value,v=>{action[side][key]=v;save();});
      };
      const keys=[...new Set([...Object.keys(action.from),...Object.keys(action.to)])];
      const section=details((i+1)+' · '+S().label(layer),true,
        field('Слой',select(labels,action.target,v=>{action.target=v;save(true);})),
        row(field('От, с',number(action.start||0,v=>{action.start=v;save();},0,action.end??event.duration)),
          field('До, с',number(action.end??event.duration,v=>{action.end=v;save();},action.start||0,event.duration??10))),
        field('Переход',select(eases,action.ease||'linear',v=>{action.ease=v;save();})),holder);
      section.dataset.actionIndex=i;
      BlockSequence.commands(holder,action,event,i,save);
      for (const key of keys) {
        const label=controls.find(d=>d.key===key)?.label||key;
        holder.append(row(el('b',label),button('×',()=>{delete action.from[key];delete action.to[key];save(true);},'Убрать «'+label+'»','bb-icon')),
          row(field('В начале',prop(key,'from')),field('В конце',prop(key,'to'))));
      }
      const available=controls.filter(d=>!keys.includes(d.key));
      if (available.length) holder.append(select([['','＋ Свойство'],...available.map(d=>[d.key,d.label])],'',k=>{
        const d=available.find(v=>v.key===k);
        if (!d) return;
        action.from[k]=action.to[k]=layer[k]??layer.params?.[k]??d.value;
        save(true);
      },'Добавить анимируемое свойство'));
      section.append(details('Скрипт действия',!!action.script,note('age хранит возраст события в секундах, progress меняется от 0 до 1.'),
        formulas(action.script,v=>{action.script=v;save(true);},'rotation = 90 * progress')),
        row(button('Копия',()=>{event.actions.splice(i+1,0,copy(action));save(true);}),
          button('Убрать действие',()=>{event.actions.splice(i,1);save(true);},null,'bb-danger')));
      pane.append(section);
    });
    pane.append(row(button('Скачать .bayevent',()=>BlockFiles.exportFile('event',event)),
      button('Удалить событие',()=>{
        S().change(next=>{next.events=next.events.filter(v=>v.id!==id);},false);S().choose(S().selection);
      },null,'bb-danger')));
  }
  return {create,tray,inspect,play};
})();

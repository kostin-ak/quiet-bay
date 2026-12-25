'use strict';
window.BlockStudio = (() => {
  const {el,row,stack,note,button,input,number,select,check,field,details,color,slider,editor,formulas,conditions,propertyList}=BlockFields;
  const groupName=id=>BlockPacks.groupName(id);
  const blendNames=['Обычный','Умножение','Экран','Перекрытие','Светлее','Темнее','Мягкий свет','Сложение','Разница'];
  let selection=null, currentEvent, mode='layers', filter='', group='', lastProfile, observer, pending,
      interactionTimer, clipboard, lastId, isolate=false;
  const B=()=>win.BayBlocks;
  const source=()=>settings().project;
  const starter=()=>B().templates.get(win.BayEngine.environment.defaultScene)||B().templates.values().next().value||B().blank();
  const project=()=>source()||starter();
  const layer=id=>project().layers.find(l=>l.id===id);
  const label=l=>l?.name || B().records.get(l?.block)?.title || l?.block || '';
  const pickId=(prefix,items)=>items.some(i=>i.id===prefix)?BlockFiles.uid('layer'):prefix;
  function change(fn,refresh=true,historyKey='') {
    const next=copy(project());
    fn(next);
    if (next.layers.length>512 || (next.events?.length||0)>128) return info('Слишком много слоёв или событий',true);
    patch({project:next},historyKey);
    if (refresh) render();
  }
  function setLayer(id,delta,refresh=true,historyKey='') {
    change(p=>Object.assign(p.layers.find(l=>l.id===id),delta),refresh,historyKey);
  }
  function setParam(id,key,value,refresh=false) {
    change(p=>{
      const item=p.layers.find(l=>l.id===id);
      item.params??={};
      if (value===undefined) delete item.params[key]; else item.params[key]=value;
    },refresh,'layer-'+id+'-'+key);
  }
  function choose(id,scroll=true) {
    BlockPacks.clear();BlockSequence.reset();
    currentEvent=null; selection=id;
    if (mode!=='layers' && id) mode='layers';
    render();
    if (scroll) {
      const n=$('blockList')?.querySelector('.is-on');
      if (n) n.scrollIntoView({block:'nearest'});
      pane.parentNode.scrollTop=0;
    }
  }
  function event(id) {
    BlockPacks.clear();BlockSequence.reset();
    currentEvent=id;
    render();
    pane.parentNode.scrollTop=0;
  }
  function add(id,where) {
    const b=B().records.get(id);
    if (!b) return;
    if (project().layers.length>=512) return info('Нет свободных слоёв',true);
    const duplicate=project().layers.find(l=>l.block===id);
    if (b.renderer==='widget' && duplicate) {
      setLayer(duplicate.id,{visible:true,params:{...duplicate.params,inherit:false}},false);
      choose(duplicate.id);
      return;
    }
    const l={id:pickId(id,project().layers),block:id};
    const [x,y,w,h]=b.bounds;
    if (where) {
      l.x=Math.round(where[0]-x-w/2);
      l.y=Math.round(where[1]-y-h/2);
    } else if (StudioSlots.tool(b.renderer)?.place) {
      StudioSlots.tool(b.renderer).place({layer:l,selection,project:project()});
    } else if (duplicate) {
      l.x=(duplicate.x||0)+65;
      l.y=(duplicate.y||0)-16;
    }
    if (b.renderer==='widget') l.params={inherit:false};
    change(next=>{
      let slot=next.layers.findIndex(item=>B().records.get(item.block)?.phase==='hud');
      if (b.phase==='hud'||slot<0) slot=next.layers.length;
      const active=next.layers.findIndex(item=>item.id===selection);
      if (active>=0 && !where && !['motion','hud'].includes(b.phase) && !['actors','props','custom'].includes(b.group) && !id.startsWith('town-')) {
        const cur=B().records.get(next.layers[active].block);
        if (cur?.group===b.group || cur?.id===b.id) slot=active+1;
      }
      next.layers.splice(slot,0,l);
    },false);
    filter='';group='';
    choose(l.id);
  }
  function replace(next) {
    BlockPacks.clear();BlockSequence.reset();
    selection=StudioSlots.invoke('preferredLayer',next) ||
      next.layers.find(l=>B().records.get(l.block)?.renderer==='vector' && B().records.get(l.block)?.phase==='motion')?.id ||
      next.layers.at(-1)?.id || null;
    group=filter='';currentEvent=null;mode=next.layers.length?'layers':'catalog';
    BlockSurface.testing=false;
    change(p=>{
      for (const key of Object.keys(p)) delete p[key];
      Object.assign(p,copy(next));
      p.id??=BlockFiles.uid("scene");
    },false);
    zoomAt(1,.5,.5);
    clearTimeout(timer);
    applyPreview(null);
    render();
    pane.parentNode.scrollTop=0;
  }
  function remove(id) {
    if (layer(id)?.locked) return;
    change(next=>{
      next.layers=next.layers.filter(l=>l.id!==id);
      for (const l of next.layers) if (l.parent===id) delete l.parent;
      next.events=(next.events||[]).filter(e=>{
        if (['click','enter'].includes(e.trigger) && e.source===id) return false;
        e.actions=e.actions.filter(a=>a.target!==id);
        return e.actions.length;
      });
    },false);
    choose(null);
  }
  function family(id) {
    const keys=new Set([id]);
    for (const key of keys) for (const l of project().layers) if (l.parent===key) keys.add(l.id);
    return keys;
  }
  function duplicate(id,cutout) {
    if (!cutout && (!id||!layer(id))) return;
    const items=cutout||project().layers.filter(l=>family(id).has(l.id));
    if (items.some(l=>B().records.get(l.block)?.renderer==='widget')) return info('Этот виджет уже есть на экране');
    if (project().layers.length+items.length>512) return info('Слишком много слоёв',true);
    const rename=new Map(items.map(item=>[item.id,BlockFiles.uid('layer')]));
    change(p=>{
      for (const raw of items) {
        const l=copy(raw);
        l.id=rename.get(raw.id);l.locked=false;
        if (rename.has(l.parent)) l.parent=rename.get(l.parent);
        else {
          if (!p.layers.some(v=>v.id===l.parent)) delete l.parent;
          l.x=(l.x||0)+46;l.y=(l.y||0)+12;
        }
        const index=p.layers.findIndex(v=>v.id===raw.id);
        p.layers.splice(index<0?p.layers.length:index+1,0,l);
      }
    },false);
    choose(rename.get(id)||rename.values().next().value);
  }
  function order(id,index) {
    if (!id || layer(id)?.locked) return;
    change(p=>{
      const i=p.layers.findIndex(l=>l.id===id);
      if (i<0) return;
      const [l]=p.layers.splice(i,1);
      p.layers.splice(Math.max(0,Math.min(index,p.layers.length)),0,l);
    });
    $('blockList')?.querySelector('.is-on')?.scrollIntoView({block:'nearest'});
  }
  const templateDialog=()=>SceneCards.open(B().templates.values(),replace);
  function library() {
    const holder=$('blockLibrary'), prior=$('blockList');
    const top=prior?.dataset.mode===mode?prior.scrollTop:0;
    observer?.disconnect();
    holder.replaceChildren();
    const chooser=button(project().title,templateDialog,'Выбрать шаблон или создать пустой проект','bb-project');
    chooser.id='blockProject';
    const file=button('Файлы',BlockFiles.menu,'Импорт, экспорт и сборка для Wallpaper Engine');
    file.id='blockFileMenu';
    const layers=button('Слои · '+project().layers.length,()=>{mode='layers';filter=group='';library();},null,mode==='layers'?'is-on':'');
    const cat=button('Блоки · '+B().records.size,()=>{mode='catalog';filter=group='';library();},null,mode==='catalog'?'is-on':'');
    layers.id='blockLayers';cat.id='blockCatalog';
    const find=input(filter,v=>{filter=v;list();},{type:'search',placeholder:mode==='layers'?'Найти слой':'Найти блок',live:true});
    find.id='blockSearch';
    const categories=[...new Set((mode==='layers'?project().layers.map(l=>B().records.get(l.block)):[...B().records.values()]).filter(Boolean).map(b=>b.group))];
    if (!categories.includes(group)) group='';
    const types=select([['','Все разделы'],...categories.map(id=>[id,groupName(id)])],group,v=>{group=v;list();},'Раздел библиотеки');
    types.id='blockGroup';
    const listRoot=el('div');listRoot.id='blockList';listRoot.dataset.mode=mode;
    const create=button('＋ Свой блок',()=>BlockFiles.designer(), 'Создать векторный блок','primary');
    create.id='newBlock';
    const projectButton=button('Проект',()=>choose(null),'Свойства проекта и экраны');
    const packs=button('Паки',()=>BlockPacks.show(),'Собрать или установить пак');
    packs.id='blockPacks';
    holder.append(row(chooser,file),row(layers,cat,packs));
    const panels=BlockPacks.selector();
    if(panels) holder.append(panels);
    holder.append(find,types);
    if(mode==='catalog' && win.BayRigs?.models.size) {
      const own=[...win.BayRigs.models.values()].filter(m=>![...B().records.values()].some(b=>b.renderer==='actor' && b.defaults?.item===m.id));
      if(own.length){
        const rigs=select(own.map(m=>[m.id,m.name]),own[0].id,()=>{},'Мои персонажи');
        rigs.id='blockRig';
        holder.append(row(rigs,button('＋ На сцену',()=>BlockFiles.actor(rigs.value),'Добавить моего персонажа')));
      }
    }
    holder.append(listRoot,row(projectButton,create));
    list();
    listRoot.scrollTop=top;
  }
  function thumb(target,block) {
    const repaint=()=>{
      if (!target.isConnected) return;
      const canvas=win.BayComposer.thumbnail(block,148,repaint);
      if (canvas) target.replaceChildren(canvas);
    };
    repaint();
  }
  function list() {
    const holder=$('blockList');
    if (!holder) return;
    holder.replaceChildren();
    holder.className=mode==='catalog'?'bb-cards':'bb-layer-list';
    const q=filter.trim().toLowerCase();
    const test=(b,title)=>b && (!group||group===b.group) && (!q||[b.id,b.title,title,groupName(b.group)].join(' ').toLowerCase().includes(q));
    observer?.disconnect();
    if (mode==='catalog') {
      observer=new IntersectionObserver(items=>{
        for (const it of items) if (it.isIntersecting) {
          observer.unobserve(it.target);
          thumb(it.target,B().records.get(it.target.dataset.id));
        }
      },{root:holder,rootMargin:'120px'});
      const types=[...B().records.values()].sort((a,b)=>
        (a.id.startsWith('own_')?-3:a.id.startsWith('town-')?-2:a.order??-1)-
        (b.id.startsWith('own_')?-3:b.id.startsWith('town-')?-2:b.order??-1));
      for (const b of types) {
        if (!test(b)) continue;
        const card=button('',()=>add(b.id),'Добавить «'+b.title+'»','bb-card');
        card.dataset.block=b.id;card.draggable=true;
        card.ondragstart=ev=>ev.dataTransfer.setData('application/x-bay-block',b.id);
        const tile=el('div',groupName(b.group),'bb-tile');
        tile.dataset.id=b.id;
        card.append(tile,el('span',b.title));
        holder.append(card);observer.observe(tile);
      }
    } else {
      const all=project().layers;
      for (let i=all.length-1;i>=0;i--) {
        const l=all[i],b=B().records.get(l.block);
        if (b && !test(b,l.name)) continue;
        const item=row();
        item.className='bb-layer'+(l.id===selection&&!currentEvent?' is-on':'')+(l.visible===false?' bb-off':'');
        item.dataset.layer=l.id;
        const title=button((l.parent?'↳ ':'')+label(l),()=>choose(l.id,false),l.id,'bb-label');
        title.ondblclick=()=>{
          const p=BlockSurface.center();if (!p) return;
          zoomAt(1,.5,.5);zoomAt(2.6,(api.mirror?1920-p.x:p.x)/1920,p.y/1080);
        };
        title.classList.toggle('bb-linked',!!l.parent);
        const eye=button(l.visible===false?'○':'●',()=>setLayer(l.id,{visible:l.visible===false}),
          (l.visible===false?'Показать ':'Скрыть ')+label(l),'bb-icon bb-eye');
        const lock=button(l.locked?'▣':'◇',()=>setLayer(l.id,{locked:!l.locked}),
          l.locked?'Разблокировать':'Зафиксировать','bb-icon');
        item.append(eye,title,lock);item.draggable=!l.locked;
        item.ondragstart=e=>e.dataTransfer.setData('application/x-bay-layer',l.id);
        item.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-bay-layer')){e.preventDefault();item.classList.add('bb-over');}};
        item.ondragleave=()=>item.classList.remove('bb-over');
        item.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData('application/x-bay-layer');if(id) order(id,i);};
        holder.append(item);
      }
    }
    if (!holder.children.length) holder.append(note(mode==='layers'?'Подходящих слоёв нет. Откройте каталог блоков.':'Ничего не найдено'));
  }
  function toolbar() {
    const root=$('blockToolbar');
    const grid=button('Сетка',()=>{BlockSurface.grid=!BlockSurface.grid;toolbar();},'Привязка с шагом 12 · G',BlockSurface.grid?'is-on':'');
    const play=button(BlockSurface.testing?'Править':'Проверка',()=>{BlockSurface.testing=!BlockSurface.testing;toolbar();},
      'Переключить между редактированием и взаимодействием со сценой',BlockSurface.testing?'is-on':'');
    play.id='blockTest'; grid.id='blockGrid';
    root.replaceChildren(grid,play);
  }
  function projectInspector() {
    $('inspector').textContent='Свойства проекта';
    const p=project();
    const rename=input(p.title,v=>{if(v.trim()) change(q=>q.title=v.trim());},{maxLength:160});
    pane.append(stack(field('Название',rename),field('Цвет фона',color(p.background,v=>change(q=>q.background=v,false,'background'))),
      field('Описание',BlockFields.textArea(p.description||'',v=>change(q=>q.description=v.slice(0,4096),false),3))),
      details('Библиотека и файлы',true,stack(
        button('Выбрать шаблон',templateDialog),button('Новый пустой проект',()=>replace(B().blank())),
        button('Импортировать архив',()=>BlockFiles.pick()),button('Скачать .bayscene',()=>BlockFiles.exportFile('scene')),
        button('Собрать для Wallpaper Engine',()=>BlockFiles.exportFile('wallpaper'),null,'primary'))));
    StudioSlots.invoke('inspectProject',pane,p);
    const profiles=[['*','Все экраны'],...screenList.map((s,i)=>[s.id,'Экран '+(i+1)+' · '+s.width+'×'+s.height])];
    const screens=details('Проекты на мониторах',true);
    for(const [which,name] of profiles) {
      const src=db[which]?.project;
      const go=button(name,()=>{$('screen').value=which;$('screen').dispatchEvent(new Event('change'));},null,profile===which?'is-on':'');
      const text=el('span',src?.title|| (which==='*'?starter().title:'Как на всех экранах'),'hint');
      screens.append(row(go,text));
    }
    const choices=profiles.filter(([id])=>id!==profile);
    if (choices.length) {
      const from=select(choices,null,()=>{},'Взять проект с экрана');
      from.selectedIndex=0;
      screens.append(row(from,button('Копировать',()=>replace(db[from.value]?.project||db['*']?.project||starter()))));
    }
    const inherit=button(profile==='*'?'Восстановить исходную сцену':'Наследовать общую сцену',()=>{
      checkpoint();if(db[profile]) delete db[profile].project;
      applyPreview(null);render();status();
    });
    inherit.id='inheritProject';
    screens.append(inherit);
    const prefs=settings();
    const env=details('Условия на этом экране',false,
      note('Эти значения действуют в обоях. Верхняя панель Студии временно меняет условия для просмотра.'));
    const apply=(key,v)=>{
      patch({[key]:v},'env-'+key);
      delete view[key];
      updateView();
    };
    for(const [key,label,auto,list] of [
      ['season','Месяц',0,months],['hour','Час',-1,hours],['forecast','Погода','auto',weather],
      ['view','Ракурс','auto',[['normal','Обычный'],['mirror','Зеркальный']]],
    ]){
      const option=select([[auto,'Авто'],...list],prefs[key]??auto,v=>apply(key,v),label+' на экране');
      option.id='blockEnv_'+key;
      env.append(field(label,option));
    }
    for(const [key,label,max] of [['snow','Снег, %',100],['breeze','Ветер, м/с',35]]){
      const f=number(prefs[key]??-1,v=>apply(key,v),-1,max,1);f.id='blockEnv_'+key;
      env.append(field(label+' (−1 для авто)',f));
    }
    env.append(check('Отклик на мышь',prefs.interactive!==false,v=>apply('interactive',v)));
    pane.append(env,screens,note('Свой проект сохраняется отдельно для выбранного экрана. Общая сцена действует на все экраны без собственного проекта.'));
  }
  function variantPanel(l,b) {
    const variants=copy(l.variants||[]);
    const cfg=l.params||{};
    const holder=details('Сезон, время и погода',!!variants.length);
    const save=(refresh=true)=>setLayer(l.id,{variants:copy(variants)},refresh);
    if (b.variants?.length) {
      holder.append(check('Правила исходного блока · '+b.variants.length,cfg.useVariants!==false,v=>setParam(l.id,'useVariants',v,true)));
      if(cfg.useVariants!==false) {
        const inspect=el('div',null,'bb-stock-rules');
        for (const r of b.variants) {
          const active=win.BayBlocks.matches(r.when,win.BayComposer.plan.env);
          const title=Object.values(r.when).flat().map(x=>terms()[x]||x).join(', ');
          const text=Object.entries(r.set).map(([k,v])=>(b.controls?.find(c=>c.key===k)?.label || k)+' '+v).join(', ');
          inspect.append(el('div',title+' · '+text,active?'bb-lit':''));
        }
        holder.append(inspect,button('Изменить встроенные правила',()=>setLayer(l.id,{params:{...cfg,useVariants:false},
          variants:[...copy(b.variants),...variants]})));
      }
    }
    for (const [i,r] of variants.entries()) {
      const box=el('div',null,'bb-rule');
      const heading=row(el('strong','Если · '+(i+1)),
        button('↑',()=>{if(i>0){variants.splice(i,1);variants.splice(i-1,0,r);save();}},'Применять раньше','bb-icon'),
        button('×',()=>{variants.splice(i,1);save();},'Удалить правило','bb-icon'));
      box.append(heading,conditions(r.when,when=>{r.when=when;save();}),
        el('strong','Изменить'),propertyList(b,r.set,(set,refresh)=>{r.set=set;save(refresh);}));
      holder.append(box);
    }
    const add=button('＋ Правило',()=>{variants.push({when:{time:['night']},set:{opacity:.65}});save();});
    add.id='addBlockVariant';holder.append(add,note('Разные условия должны совпасть одновременно. В одной строке подходит любой отмеченный вариант. Нижние правила применяются последними.'));
    return holder;
  }
  function terms() {
    return {winter:'Зима',spring:'Весна',summer:'Лето',autumn:'Осень',dawn:'Рассвет',day:'День',dusk:'Закат',night:'Ночь',...Object.fromEntries(weather)};
  }
  function inspector(l) {
    const b=B().records.get(l.block);
    $('inspector').replaceChildren(el('strong',label(l)),button('Проект',()=>choose(null),'Свойства проекта'));
    if (!b) { pane.append(note('Не найден архив '+l.block),button('Убрать слой',()=>remove(l.id))); return; }
    const menu=row(button(l.visible===false?'Показать':'Скрыть',()=>setLayer(l.id,{visible:l.visible===false})),
      button(l.locked?'Открыть':'Закрепить',()=>setLayer(l.id,{locked:!l.locked})),button('Копия',()=>duplicate(l.id)));
    const n=project().layers.findIndex(o=>o.id===l.id);
    const lift=button('↑',()=>order(l.id,n+1),'Слой выше'),lower=button('↓',()=>order(l.id,n-1),'Слой ниже');
    const drop=button('Удалить',()=>remove(l.id),'Удалить слой','bb-danger');
    lift.disabled=n===project().layers.length-1||l.locked;lower.disabled=!n||l.locked;drop.disabled=!!l.locked;
    const title=input(l.name||b.title,v=>setLayer(l.id,{name:v.trim()||b.title}),{maxLength:160});
    title.id='blockName';
    pane.append(stack(title,menu,row(lift,lower,button('В центр',()=>{
      const [x,y,w,h]=b.bounds;setLayer(l.id,{x:960-x-w/2,y:540-y-h/2});
    }),drop)));
    if (b.description) pane.append(note(b.description));
    const tool=StudioSlots.tool(b.renderer);
    const options=tool?.inspect?.({layer:l,block:b,project:project(),setLayer,setParam,choose,label});
    if(options) pane.append(options);
    const transform=details('Положение и размер',!l.locked && !options);
    const numeric=(key,text,def,min=-100000,max=100000)=>{
      const node=number(l[key]??def,v=>setLayer(l.id,{[key]:v},false,'layer-'+key+'-'+l.id),min,max);
      node.id='block-'+key;node.disabled=!!l.locked;
      return field(text,node);
    };
    const children=family(l.id);
    const parent=select([['','Без привязки'],...project().layers.filter(v=>!children.has(v.id)).map(v=>[v.id,label(v)])],l.parent||'',v=>{
      change(q=>{const target=q.layers.find(o=>o.id===l.id);if(v)target.parent=v;else delete target.parent;});
    });
    parent.id='blockParent';
    transform.append(row(numeric('x','Сдвиг X',0),numeric('y','Сдвиг Y',0)),
      row(numeric('scaleX','Ширина ×',1,-32,32),numeric('scaleY','Высота ×',1,-32,32),numeric('rotation','Угол °',0,-36000,36000)),
      field('Непрозрачность',slider(l.opacity??1,v=>setLayer(l.id,{opacity:v},false,'alpha'+l.id),0,1,.01)),
      field('Привязать к слою',parent),
      row(button('Отразить',()=>setLayer(l.id,{scaleX:-(l.scaleX??1)})),button('Сбросить',()=>setLayer(l.id,{x:0,y:0,rotation:0,scaleX:1,scaleY:1,opacity:1}))));
    if(b.renderer!=='widget') transform.append(field('Наложение',select(B().blends.map((v,i)=>[v,blendNames[i]]),l.blend||'source-over',v=>setLayer(l.id,{blend:v},false))));
    pane.append(transform);
    const values=win.BayComposer.plan.items.get(l.id)?.base||b.defaults;
    if (b.controls?.length) {
      const fields=details('Параметры блока',true);
      for (const def of b.controls) {
        if(tool?.hide?.(def.key,l,b,project())) continue;
        const v=l.params?.[def.key]??values?.[def.key]??b.defaults?.[def.key];
        const node=editor(def,v,value=>setParam(l.id,def.key,value,tool?.redraw?.includes(def.key)));
        node.dataset.control=def.key;
        fields.append(field(def.label||def.key,node));
      }
      fields.append(button('Снять ручные значения',()=>setLayer(l.id,{params:{}})));
      pane.append(fields);
    }
    if (b.events?.length) {
      pane.append(check('Встроенные события · '+b.events.length,l.params?.useEvents!==false,v=>setParam(l.id,'useEvents',v,true)));
      for(const effect of b.events) pane.append(button('Править «'+effect.title+'»',()=>{
        const owned=copy(b.events).map(e=>{
          e.id=BlockFiles.uid('event');
          if(e.source==='self')e.source=l.id;
          for(const a of e.actions) a.target=l.id;
          return e;
        });
        change(next=>{(next.events??=[]).push(...owned);
          (next.layers.find(item=>item.id===l.id).params??={}).useEvents=false;
        },false);
        event(owned[b.events.indexOf(effect)].id);
      }));
    }
    pane.append(variantPanel(l,b),details('Формулы слоя',!!l.script,
      formulas(l.script,v=>setLayer(l.id,{script:Object.keys(v).length?v:undefined}))),
      details('Архив и исходник',false,stack(note(l.id+' · '+b.renderer),
        button('Редактор блока',()=>BlockFiles.designer(b.id,l)),
        button('Скачать исходный .bayblock',()=>BlockFiles.exportFile('block',l)),
        button('＋ Добавить реакцию',()=>BlockEvents.create('click',l.id)))));
  }
  function preview() {
    if (!api || tab!=='blocks') return;
    BlockSurface.refresh();
    const issue=win.BayComposer.plan.issues[0];
    const warning=$('blockIssues');
    if (warning) {
      warning.textContent=issue||'';
      warning.hidden=!issue;
    }
  }
  function previewDraft(p) {
    clearTimeout(timer);applyPreview(undefined,p);
  }
  function render() {
    if (tab!=='blocks') return;
    StudioSlots.refresh(tab);
    if (lastProfile!==profile) {selection=StudioSlots.invoke('preferredLayer',project())||null;BlockSequence.reset();lastProfile=profile;currentEvent=null;filter=group='';mode='layers';}
    if (!layer(selection)) selection=null;
    const reveal=lastId!==selection && !currentEvent;
    if (!project().events?.some(e=>e.id===currentEvent)) currentEvent=null;
    $('caption').textContent=project().title;
    $('caption').title=project().title;
    const scroll=pane.parentNode.scrollTop;
    const open=new Map([...pane.querySelectorAll('.bb-group')].map(n=>[n.firstChild.textContent,n.open]));
    pane.replaceChildren();
    const warning=el('div',null,'bb-issue');warning.id='blockIssues';warning.hidden=true;
    pane.append(warning);
    library();toolbar();
    if (reveal) $('blockList').querySelector('.is-on')?.scrollIntoView({block:'nearest'});
    if(!BlockPacks.profilePanel()) {
      if (currentEvent) BlockEvents.inspect(currentEvent);
      else if (selection) inspector(layer(selection));
      else projectInspector();
    }
    BlockEvents.tray(currentEvent);
    const id=BlockPacks.active||currentEvent||selection;
    if (lastId===id) {
      for (const n of pane.querySelectorAll('.bb-group')) {
        const key=n.firstChild.textContent;
        if(open.has(key)) n.open=open.get(key);
      }
      pane.parentNode.scrollTop=scroll;
    } else pane.parentNode.scrollTop=0;
    lastId=id;
    if (!interactionTimer) interactionTimer=setInterval(()=>{
      if (tab!=='blocks'||paused||document.hidden) return;
      const entry=win.BayComposer?.plan?.items.get(selection);
      if(entry?.changes && !BlockSurface.testing && !BlockSurface.moving) BlockSurface.refresh();
      const issue=win.BayComposer?.plan?.issues[0];
      if(issue && $('blockIssues')?.hidden) preview();
    },100);
    preview();
  }
  function close() {
    PackWeb.detach();BlockSequence.reset();
    observer?.disconnect();clearInterval(interactionTimer);interactionTimer=0;
    if (BlockSurface.testing) BlockSurface.testing=false;
    cancelAnimationFrame(pending);
  }
  function key(code) {
    if(code==='Ctrl+KeyF') { $('blockSearch').focus();$('blockSearch').select();return true; }
    if(code==='KeyG') { $('blockGrid').click();return true; }
    if(code==='KeyM') { $('blockTest').click();return true; }
    if(code==='Ctrl+Enter') {
      if(currentEvent) BlockEvents.play(project().events.find(e=>e.id===currentEvent));
      else $('blockTest').click();
      return true;
    }
    if(code==='Escape' && BlockSurface.moving) {BlockSurface.cancel();return true;}
    if(code==='Escape' && BlockSurface.testing) { $('blockTest').click();return true; }
    if(code==='Ctrl+KeyV' && clipboard) { duplicate(null,copy(clipboard));return true; }
    const l=layer(selection);
    if (!l || currentEvent) return false;
    if (code==='Ctrl+KeyC') {
      const ids=family(selection);
      clipboard=copy(project().layers.filter(o=>ids.has(o.id)));return true;
    }
    if (code==='Ctrl+KeyD') {duplicate(selection);return true;}
    if(l.locked) return false;
    if (code==='Delete') {remove(selection);return true;}
    if (/^Bracket(Left|Right)$/.test(code)) {
      order(selection,project().layers.findIndex(o=>o.id===selection)+(code==='BracketRight'?1:-1));return true;
    }
    const arrow=code.replace('Shift+','');
    const delta=code.startsWith('Shift+')?10:1;
    const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[arrow];
    if (!direction) return false;
    const [x,y]=direction;
    setLayer(l.id,{x:(l.x||0)+x*delta*(api.mirror?-1:1),y:(l.y||0)+y*delta},true,'nudge'+l.id);
    return true;
  }
  function panel(){BlockSequence.reset();currentEvent=null;render();pane.parentNode.scrollTop=0;}
  function focus(id){selection=id;library();BlockSurface.refresh();}
  return {project,change,setLayer,label,choose,add,replace,event,render,preview,previewDraft,close,key,panel,focus,
    get selection(){return selection;}};
})();

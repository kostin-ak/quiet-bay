'use strict';
window.PackAuthor=(()=>{
  const {el,row,stack,note,button,input,field,check,details,textArea,select,editor}=BlockFields;
  const labels={scenes:'Сцены',events:'События',blocks:'Блоки',characters:'Персонажи'};
  const kinds=[['control','Настройка'],['preset','Кнопка пресета'],['add','Добавить блок'],['scene','Открыть сцену'],['event','Вставить событие']];
  const titleOf=q=>q.title||q.name||q.id;
  const unique=(list)=>[...new Set(list)];
  const blank=()=>({id:BlockFiles.uid('panel'),title:'Моя панель',sections:[{title:'Параметры',items:[]}]});
  function webPanel() {
    const project=BlockStudio.project();
    const l=project.layers.find(q=>q.id===BlockStudio.selection)||project.layers[0];
    const block=l?.block||win.BayBlocks.records.keys().next().value;
    return {
      id:BlockFiles.uid('panel'),title:'Настроение слоя',
      bindings:[{kind:'control',key:'amount',label:'Непрозрачность',block,property:'opacity'}],
      web:{
        html:'<section>\n  <div><b>Непрозрачность</b><output></output></div>\n  <input id="amount" type="range" min="0" max="1" step="0.01">\n  <small></small>\n</section>',
        css:'section { padding: 18px; background: linear-gradient(120deg, #123f48, #222340); border-radius: 12px; }\ndiv { display: flex; justify-content: space-between; }\noutput { color: var(--mint); }\ninput { width: 100%; margin: 20px 0 12px; }\nsmall { color: #b6d6dc; }',
        js:"SceneHarbor.bind('amount', '#amount');\nSceneHarbor.onChange(({amount}) => {\n  document.querySelector('output').value = Math.round((amount ?? 0) * 100) + '%';\n  document.querySelector('small').textContent = SceneHarbor.has('amount') ? 'Потяните ползунок' : 'Добавьте слой на холст';\n});",
      },
    };
  }
  function codeEditor(panel,refresh,message) {
    const area=el('textarea',null,'bp-code');
    area.spellcheck=false;area.rows=10;
    const tabs=el('div',null,'bp-tabs');
    let ext='html';
    const names=['html','css','js'];
    function open(value) {
      ext=value;
      area.value=panel.web[ext];
      area.setAttribute('aria-label','panel.'+ext);
      tabs.querySelectorAll('button[data-ext]').forEach(v=>v.classList.toggle('is-on',v.dataset.ext===ext));
    }
    area.oninput=()=>{panel.web[ext]=area.value;};
    area.addEventListener('keydown',e=>{
      if(e.key==='Tab'&&!e.shiftKey){
        e.preventDefault();area.setRangeText('  ',area.selectionStart,area.selectionEnd,'end');area.oninput();
      }
    });
    for(const extension of names){
      const tab=button('panel.'+extension,()=>open(extension));
      tab.dataset.ext=extension;tabs.append(tab);
    }
    tabs.append(button('Из файлов',()=>{
      const files=el('input');files.type='file';files.accept='.html,.css,.js';files.multiple=true;
      files.onchange=async()=>{
        try {
          const selected=new Map();
          for(const file of files.files){
            const name=file.name.split('.').pop().toLowerCase();
            if(!names.includes(name)||selected.has(name)||file.size>96*1024)throw Error('Выберите по одному файлу HTML, CSS и JS до 96 КиБ каждый.');
            selected.set(name,await file.text());
          }
          for(const [name,text] of selected)panel.web[name]=text;
          open(selected.keys().next().value||ext);message.textContent='';
        }catch(e){message.textContent=e.message;}
      };
      files.click();
    }));
    open(ext);
    return stack(tabs,area,note('HTML задаёт содержимое панели. Подключайте обработчики в panel.js. API SceneHarbor поддерживает get, set, bind, patch, invoke и onChange. Код запускается после установки с разрешения пользователя.'));
  }
  function approveModels(out,review) {
    const dialog=el('dialog',null,'bb-dialog bp-dialog');
    dialog.id='packPrivateActors';
    dialog.setAttribute('aria-label','Личные модели в паке');
    const body=el('div',null,'bp-body'),bar=el('div',null,'bp-footer');
    const personal=new Set(review.personal.map(model=>model.id));
    const stock=review.characters.filter(id=>!personal.has(id));
    body.append(el('h3','Добавить личные модели в «'+out.title+'»?'),
      note('Получатель сможет извлечь рисунки, скелеты, настройки и анимации этих персонажей.'));
    for(const {id,title,required} of review.personal) {
      const row=el('p',title+' · '+id);
      row.dataset.model=id;
      row.append(el('span',required?' · нужен для выбранных материалов':' · выбран отдельно','bp-part'));
      body.append(row);
    }
    if(review.personal.some(model=>model.required))body.append(note('Чтобы исключить нужную сцене модель, замените её или снимите выбор с материала, в котором она используется.'));
    if(stock.length)body.append(details('Штатные модели · '+stock.length,false,
      ...stock.map(id=>el('div',(win.BayRigs.models.get(id)?.name||id)+' · '+id,'bp-part'))));
    body.append(note('Блоков '+review.blocks.length+' · персонажей '+review.characters.length+
      ' · сцен '+out.scenes.length+' · событий '+out.events.length));
    bar.append(button('Назад к составу',()=>dialog.close('cancel')),
      button('Включить и скачать',()=>dialog.close('allow'),null,'primary'));
    dialog.append(body,bar);
    document.body.append(dialog);
    return new Promise(resolve=>{
      dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue==='allow');};
      dialog.showModal();
    });
  }
  function mount({base,values,picked,ctx}) {
    const {d,body,bar,run,message}=ctx;
    let page='include',part='scenes',index=0;
    const nav=el('div',null,'bp-nav'),content=el('div',null,'bp-content');
    body.append(nav,content);
    const info=el('span','','bp-count');
    const download=button('Скачать .baypack',()=>run(async()=>{
      if (!/^[a-z][a-z0-9_-]{0,63}$/.test(base.id)) throw Error('Для ID используйте строчные латинские буквы и цифры, дефис или подчёркивание. Начните с буквы.');
      const out=copy(base);
      for(const key of Object.keys(labels)) {
        const ids=selected(key);
        out[key]=['scenes','events'].includes(key)?values[key].filter(q=>ids.has(q.id)):[...ids];
      }
      const review=await BlockFiles.post('packs/review',out);
      if(!d.open)return;
      if(review.personal.length) {
        if(!await approveModels(out,review)){page='include';part='characters';render();return;}
        out.include_characters=review.personal.map(model=>model.id);
        out.receipt=review.receipt;
      }
      await BlockFiles.post('packs/export',out,out.id+'.baypack');
      d.close();
    }),null,'primary');
    download.id='packDownload';
    bar.append(info,download);
    function refs(key) {
      const field={scenes:'scene',events:'event',blocks:'block'}[key];
      const set=new Set();
      if(field) for(const panel of base.panels) for(const section of panel.sections||[{items:panel.bindings}])
        for(const item of section.items) if(item[field]) set.add(item[field]);
      return set;
    }
    function selected(key) { return new Set([...picked[key],...refs(key)]); }
    function count() {
      const blocks=selected('blocks'), people=selected('characters');
      for(const key of ['scenes','events']){
        const ids=selected(key);
        for(const q of values[key]) if(ids.has(q.id)) for(const layer of q.layers) blocks.add(layer.block);
      }
      info.textContent='Сцен '+selected('scenes').size+' · событий '+selected('events').size+
        ' · блоков '+blocks.size+' · персонажей выбрано вручную '+people.size+' · панелей '+base.panels.length;
      download.disabled=!blocks.size&&!people.size&&!selected('scenes').size&&!selected('events').size&&!base.panels.some(v=>v.web);
    }
    function render() {
      message.textContent='';
      nav.replaceChildren();
      for(const [key,title] of [['include','1 · Состав'],['panels','2 · Панели'],['about','3 · Описание']]) {
        const n=button(title,()=>{page=key;render();},null,page===key?'is-on':'');
        n.dataset.page=key;
        nav.append(n);
      }
      content.replaceChildren();
      if(page==='include') choose();
      if(page==='panels') panels();
      if(page==='about') {
        const title=input(base.title,v=>base.title=v.trim(),{maxLength:160});
        const identifier=input(base.id,v=>base.id=v.trim(),{maxLength:64});
        title.id='packName';identifier.id='packId';
        content.append(row(field('Название',title),field('ID пака',identifier)),
          field('Автор · по желанию',input(base.author,v=>base.author=v.trim(),{maxLength:160})),
          field('Описание',textArea(base.description,v=>base.description=v,5)),
          note('Пак содержит выбранные материалы, в том числе ваши рисунки и подписи. Настройки компьютера, координаты и расположение мониторов в него не попадут.'));
      }
      count();
    }
    function choose() {
      const tabs=el('div',null,'bp-tabs'),list=el('div',null,'bp-list');
      for(const [key,label] of Object.entries(labels)){
        const n=button(label+' · '+values[key].length,()=>{part=key;render();},null,part===key?'is-on':'');
        n.dataset.group=key;
        tabs.append(n);
      }
      const q=input('',draw,{type:'search',placeholder:'Поиск по названию или ID',live:true});
      const visible=()=>values[part].filter(v=>(titleOf(v)+' '+v.id).toLowerCase().includes(q.value.toLowerCase().trim()));
      const toggle=checked=>{for(const v of visible()) if(checked)picked[part].add(v.id);else picked[part].delete(v.id);draw();count();};
      content.append(tabs,row(q,button('Все',()=>toggle(true)),button('Снять',()=>toggle(false))),
        note('Первая сцена содержит текущие правки. Студия добавит нужные блоки и штатных персонажей. Личные модели потребуют подтверждения перед скачиванием.'),list);
      function draw() {
        list.replaceChildren();
        const forced=refs(part);
        for(const v of visible()) {
          const label=titleOf(v);
          const n=check(label,picked[part].has(v.id)||forced.has(v.id),on=>{if(on)picked[part].add(v.id);else picked[part].delete(v.id);count();});
          n.dataset.id=v.id;
          n.firstChild.disabled=forced.has(v.id);
          const caption=part==='scenes'?SceneCards.layers(v.layers.length):v.id;
          n.append(el('small',forced.has(v.id)?'Для панели':caption));
          n.title=label+' · '+v.id;
          list.append(n);
        }
        if(!list.children.length) list.append(note(part==='events'?'В проекте ещё нет собственных событий. Создайте событие под холстом.':'Совпадений нет.'));
      }
      draw();
    }
    function panels() {
      const add=button('＋ Панель',()=>{base.panels.push(blank());index=base.panels.length-1;render();},null,'primary');
      const web=button('＋ HTML / CSS / JS',()=>{base.panels.push(webPanel());index=base.panels.length-1;render();});
      web.id='packAddWeb';web.disabled=base.panels.length>=16;
      add.id='packAddPanel';
      add.disabled=base.panels.length>=16;
      const panel=base.panels[index];
      if(!panel) {
        content.append(el('h3','Управление из одного места'),note('Добавьте сюда ползунки и пресеты из разных блоков. После установки панель откроется рядом с холстом.'),row(add,web));
        return;
      }
      const redraw=()=>{ const pos=content.scrollTop;render();content.scrollTop=pos; };
      const list=select(base.panels.map((p,i)=>[i,p.title]),index,v=>{index=v;render();},'Панель');
      const del=button('Удалить',()=>{base.panels.splice(index,1);index=Math.max(0,index-1);render();},null,'bb-danger');
      content.append(row(list,add,web,del),field('Заголовок',input(panel.title,v=>{
        panel.title=v.trim()||'Панель';list.options[index].text=panel.title;
      },{maxLength:160})),field('Подсказка',input(panel.description,v=>panel.description=v,{maxLength:280})));
      if(panel.web) content.append(codeEditor(panel,redraw,message));
      const sections=el('div');
      content.append(sections);
      function create(kind) {
        const b=win.BayBlocks.records.get(BlockStudio.project().layers.find(l=>l.id===BlockStudio.selection)?.block)||values.blocks[0];
        if(kind==='event'||kind==='scene') {
          const p=values[kind+'s'][0];
          return {kind,label:titleOf(p),[kind]:p.id};
        }
        const item={kind,block:b.id,label:b.title};
        if(kind!=='add') reset(item,b);
        return item;
      }
      function reset(item,b,key) {
        delete item.layer;
        const defs=BlockPacks.controlList(b), def=defs.find(v=>v.key===key)||defs[0];
        item.property=def.key;
        item.label=def.label;
        if(item.kind==='preset') item.value=def.value;
      }
      for(const [i,section] of (panel.sections||[{title:'Привязки',items:panel.bindings}]).entries()) {
        const box=el('section',null,'bp-section');
        if(panel.web) box.append(el('strong','Доступ из JavaScript'));
        else box.append(row(field('Раздел '+(i+1),input(section.title,v=>section.title=v.trim()||'Раздел',{maxLength:160})),
          button('×',()=>{panel.sections.splice(i,1);redraw();},'Удалить раздел','bb-icon')));
        for (const [j,item] of section.items.entries()) {
          const kindsHere=kinds.filter(([kind])=>!['scene','event'].includes(kind)||values[kind+'s'].length);
          const kind=select(kindsHere,item.kind,v=>{section.items[j]=create(v);if(panel.web)section.items[j].key=item.key;redraw();},'Тип элемента');
          const line=row(kind,field('Подпись',input(item.label,v=>item.label=v.trim()||'Настройка',{maxLength:160})));
          if(panel.web) line.prepend(field('Ключ',input(item.key,v=>item.key=v.trim(),{maxLength:64})));
          if (j) line.append(button('↑',()=>{section.items.splice(j-1,0,section.items.splice(j,1)[0]);redraw();},'Поднять','bb-icon'));
          line.append(button('×',()=>{section.items.splice(j,1);redraw();},'Удалить элемент','bb-icon'));
          const node=stack(line);
          node.classList.add('bp-edit-item');node.dataset.itemIndex=j;
          if(item.block) {
            const b=win.BayBlocks.records.get(item.block);
            const blocks=values.blocks.map(o=>[o.id,o.title+' · '+o.id]);
            const src=select(blocks,item.block,v=>{
              item.block=v;
              const next=win.BayBlocks.records.get(v);
              if(item.kind!=='add') reset(item,next);else item.label=next.title;
              redraw();
            },'Блок панели');
            const fields=row(field('Блок',src));
            if(item.kind!=='add'&&b) {
              const defs=BlockPacks.controlList(b);
              const def=defs.find(v=>v.key===item.property);
              fields.append(field('Свойство',select(defs.map(o=>[o.key,o.label]),item.property,k=>{reset(item,b,k);redraw();},'Свойство панели')));
              node.append(fields);
              const layers=unique([item.layer,...values.scenes.flatMap(p=>p.layers.filter(l=>l.block===b.id).map(l=>l.id))].filter(Boolean));
              if(layers.length) node.append(field('Слой',select([['','Выбранный или первый'],...layers.map(l=>[l,l])],item.layer||'',v=>{if(v)item.layer=v;else delete item.layer;})));
              if(item.kind==='preset') node.append(field('Установить значение',editor(def,item.value,v=>item.value=v)));
            } else node.append(fields);
          } else {
            const list=values[item.kind+'s'];
            node.append(select(list.map(q=>[q.id,titleOf(q)]),item[item.kind],v=>{item[item.kind]=v;redraw();}));
          }
          box.append(node);
        }
        const plus=button('＋ Элемент',()=>{const item=create('control');if(panel.web)item.key='input'+(section.items.length+1);section.items.push(item);redraw();});
        plus.className='bp-add-control';plus.disabled=section.items.length>=64;
        box.append(plus);sections.append(box);
      }
      if(panel.web)return;
      const plus=button('＋ Раздел',()=>{panel.sections.push({title:'Настройки',items:[]});redraw();content.scrollTop=content.scrollHeight;});
      plus.disabled=panel.sections.length>=16;
      content.append(plus);
    }
    render();
  }
  return {mount};
})();

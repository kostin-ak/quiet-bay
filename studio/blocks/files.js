'use strict';
window.BlockFiles = (() => {
  const title=(raw)=>String(raw||'Scene Harbor').replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').trim().slice(0,84) || 'Scene Harbor';
  const uid=prefix=>prefix+'_'+crypto.randomUUID().replaceAll('-','').slice(0,12);
  async function post(url,body,fileName) {
    const res=await fetch('/api/'+url,{method:'POST',
      headers:{'Content-Type':'application/json','X-Bay-Token':token||''}, body:JSON.stringify(body)});
    if (!res.ok) {
      const problem=await res.json().catch(()=>({}));
      if(url==='scenes/wallpaper' && !body.include_characters && problem.required_characters?.length) {
        const ids=problem.required_characters;
        if(!await approveActors(ids))return info('Экспорт отменён. Файлы персонажей остались на компьютере.');
        return post(url,{...body,include_characters:ids},fileName);
      }
      throw Error(problem.error || ({403:'Откройте Студию через manager.pyw',409:'Такое имя уже занято',413:'Слишком большой архив'})[res.status] || 'Не удалось обработать архив');
    }
    if (!fileName) return res.json();
    const blob=await res.blob();
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download=fileName;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    info('Сохранён файл «'+fileName+'»');
  }
  function approveActors(ids) {
    const {el,row,button,note}=BlockFields;
    const dialog=el('dialog',null,'bb-dialog');
    dialog.id='blockPrivateActors';
    const list=el('ul');
    for(const id of ids){
      const name=win.BayRigs.models.get(id)?.name;
      list.append(el('li',name?name+' ('+id+')':id));
    }
    dialog.append(el('strong','Включить своих персонажей в архив?'),
      note('Сцена использует локальные модели. Любой, кому вы передадите ZIP, сможет извлечь эти рисунки и анимации.'),
      list,row(button('Отмена',()=>dialog.close('cancel')),
        button('Включить и скачать',()=>dialog.close('allow'),null,'primary')));
    document.body.append(dialog);
    return new Promise(resolve=>{
      dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue==='allow');};
      dialog.showModal();
    });
  }
  async function guard(fn) {
    try { return await fn(); }
    catch (err) { info(err.message,true); }
  }
  function encode(file) {
    if (file.size>8*1024*1024) throw Error('Размер файла превышает 8 МБ');
    return new Promise((ok,fail)=>{
      const reader=new FileReader();
      reader.onload=()=>ok(reader.result.split(',')[1]);
      reader.onerror=()=>fail(Error('Не удалось прочитать файл'));
      reader.readAsDataURL(file);
    });
  }
  const download=block=>post('blocks/export',{block},block.id+'.bayblock');
  function eventSubset(project,event,stories=[]) {
    const need=new Set(event?.actions.map(a=>a.target)||[]);
    const requested=new Set(stories);
    const get=layer=>win.BayBlocks.records.get(layer?.block);
    const typeOf=layer=>get(layer)?.renderer;
    const include=type=>{
      const layer=project.layers.find(item=>typeOf(item)===type);
      if(layer)need.add(layer.id);
      return layer;
    };
    if (['click','enter'].includes(event?.trigger)) need.add(event.source);
    if (event?.trigger==='scenario')requested.add(event.source);
    for(const action of event?.actions||[]){
      const key={trail:'tracks',story:'stories',prop:'objects'}[action.command];
      if(key)include(key);
      if(action.command==='story')requested.add(action.args?.id);
    }
    const selected={};
    const available=project.rules??rules();
    const world=requested.size&&include('stories');
    if(world){
      const params={...get(world).defaults,...world.params};
      for(const id of requested){
        if(!id)continue;
        const rule=available[id];
        const def=byId.get(id);
        const first=rule?.afterScene??def?.after;
        if(first)requested.add(first);
        if(rule)selected[id]=copy(rule);
        const group=rule?.route?(win.People.is(rule.route.actor)?'resident':'meadow'):def?.group;
        const bound=params['bind_'+id]??params['group_'+group];
        if(bound) {
          const linked=project.layers.find(l=>l.id===bound)||project.layers.find(l=>typeOf(l)===bound);
          if(linked)need.add(linked.id);
        }
        if(id==='train')for(const l of project.layers){
          if(typeOf(l)==='train' && (l.params?.mode??get(l).defaults.mode)==='service')need.add(l.id);
        }
        if(def?.trip)include('visits');
        if(rule?.route||def?.story){include('objects');include('tracks');}
      }
    }
    for (const id of need) {
      const layer=project.layers.find(l=>l.id===id);
      if (layer?.parent) need.add(layer.parent);
    }
    const subset={ version:1,title:event?.title||event?.id||name(stories[0]),background:project.background,
      layers:project.layers.filter(layer=>need.has(layer.id)),events:event?[event]:[] };
    if(Object.keys(selected).length)subset.rules=selected;
    return subset;
  }
  function storySubset(id,extra={}) {
    const p=BlockStudio.project();
    const edits={...rules(),[id]:{...rules()[id],title:name(id),...extra}};
    return {...eventSubset({...p,rules:edits},null,[id]),focusRule:id};
  }
  function storyFile(id,extra) {
    return guard(async()=>{
      const project=storySubset(id,extra);
      await post('scenes/export',{project},title(project.title)+'.bayevent');
    });
  }
  function exportFile(mode,item) {
    return guard(async()=>{
      if (mode==='block') return download(win.BayBlocks.records.get(item.block));
      let project=copy(BlockStudio.project());
      if (mode==='event') project=eventSubset(project,item);
      const wallpaper=mode==='wallpaper';
      const extension=wallpaper?'.zip':mode==='event'?'.bayevent':'.bayscene';
      await post(wallpaper?'scenes/wallpaper':'scenes/export',{project},title(project.title)+extension);
    });
  }
  function validate(block) {
    const errors=win.BlockVector.validate(block);
    if (errors.length) throw Error(block.title+' · '+errors[0]);
    if(block.imprints)win.Imprints.validate(block.imprints);
    if (block.renderer!=='vector' && !win.BayEngine.renderers.has(block.renderer))
      throw Error('Этой версии Студии неизвестна кисть «'+block.renderer+'»');
  }
  function load(blocks) {
    for (const block of blocks) win.BayBlocks.records.set(block.id,block);
    bundleDirty=true;
    status();
  }
  function designer(id=null,instance=null) {
    const raw=win.BayBlocks.records.get(id);
    const block=raw?copy(raw):{version:1,id:uid('own'),title:'Мой блок',group:'custom',
      bounds:[810,390,300,300],phase:'land',renderer:'vector',defaults:{},controls:[],variants:[],
      nodes:[{type:'circle',cx:150,cy:150,r:110,fill:'#71e2cb'}]};
    if (instance) {
      const params=instance.params||{};
      const extra=copy(params);
      delete extra.useVariants; delete extra.useEvents;
      block.defaults={...block.defaults,...extra};
      block.variants=[...(params.useVariants===false?[]:block.variants||[]),...(instance.variants||[])];
      if (instance.script) block.script={...block.script,...instance.script};
      if (params.useEvents===false) delete block.events;
    }
    let selected=instance?.id;
    const prior=raw?.id.startsWith('own_')?copy(raw):undefined;
    return BlockDesigner.open({block,api:win,prior,download,save:async(manifest,previous)=>{
      validate(manifest);
      const result=await post('blocks/save',{block:manifest,prior:previous});
      load([result.block]);
      if (selected) {
        BlockStudio.change(p=>{
          const layer=p.layers.find(v=>v.id===selected);
          layer.block=result.block.id;
          delete layer.script;delete layer.variants;delete layer.params;
        });
      } else {
        BlockStudio.add(result.block.id);
        selected=BlockStudio.selection;
      }
      info('Блок «'+result.block.title+'» сохранён в локальной библиотеке');
      return result;
    }});
  }
  // Archive JSON is canonicalised by the server. Object key order only has
  // a meaning in scripts, where formulas can use their preceding assignments.
  const signature=item=>JSON.stringify(item,(key,v)=>key==='script'||!v||typeof v!=='object'||Array.isArray(v)
    ?v:Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])));
  function ruleKey(r) {
    if(r?.cast?.length===0){const {cast,...rest}=r;return signature(rest);}
    return signature(r);
  }
  function merge(base,part,reuse=false,result={}) {
    const project=copy(base);
    project.events??=[];
    const ids=new Map(), imported=new Map(), skipped=new Set();
    if(part.rules){
      project.rules??=copy(rules());
      for(const [id,rule] of Object.entries(part.rules)){
        if(!Object.hasOwn(project.rules,id)||ruleKey(rule)===ruleKey(project.rules[id]))continue;
        if(id.startsWith('user_'))imported.set(id,uid('user'));
        else skipped.add(id);
      }
      // A repeated route whose predecessor changed needs its own copy, too.
      const followers=new Map();
      for(const [id,rule] of Object.entries(part.rules)){
        if(!rule.afterScene)continue;
        if(!followers.has(rule.afterScene))followers.set(rule.afterScene,[]);
        followers.get(rule.afterScene).push(id);
      }
      for(const [id] of imported)for(const follower of followers.get(id)||[]){
        if(follower.startsWith('user_')&&Object.hasOwn(project.rules,follower)&&!imported.has(follower))
          imported.set(follower,uid('user'));
      }
      const names=Object.keys(part.rules);
      const primary=part.focusRule||names.find(id=>!followers.has(id))||names[0];
      result.rule=imported.get(primary)||primary;
      result.skipped=[...skipped];
      for(const [id,rule] of Object.entries(part.rules)) {
        if(skipped.has(id))continue;
        const local=copy(rule);
        if(imported.has(local.afterScene))local.afterScene=imported.get(local.afterScene);
        project.rules[imported.get(id)||id]=local;
      }
    }
    const existing=new Map(project.layers.map(l=>[l.id,l]));
    for (const layer of part.layers) {
      const same=existing.get(layer.id);
      if (same && reuse && same.block===layer.block) ids.set(layer.id,layer.id);
      else ids.set(layer.id,same?uid('layer'):layer.id);
    }
    for (const layer of part.layers) {
      const id=ids.get(layer.id);
      if (existing.has(id)) continue;
      const out={...copy(layer),id};
      if (out.parent) out.parent=ids.get(out.parent);
      for(const [key,value] of Object.entries(out.params||{})){
        if((key.startsWith('bind_')||key.startsWith('group_'))&&ids.has(value))out.params[key]=ids.get(value);
      }
      project.layers.push(out);
    }
    for (const event of part.events||[]) {
      const out=copy(event);
      if (project.events.some(e=>e.id===out.id)) out.id=uid('event');
      if (['click','enter'].includes(out.trigger)) out.source=ids.get(out.source) || out.source;
      if(out.trigger==='scenario' && imported.has(out.source))out.source=imported.get(out.source);
      for (const action of out.actions) {
        action.target=ids.get(action.target);
        if(action.command==='story'&&imported.has(action.args?.id))action.args.id=imported.get(action.args.id);
      }
      project.events.push(out);
    }
    return project;
  }
  async function install(data) {
    for (const b of data.blocks) validate(b);
    const needed=data.blocks.filter(b=>!win.BayBlocks.records.has(b.id));
    if (needed.length) {
      const result=await post('blocks/save',{blocks:needed});
      load(result.blocks);
    }
  }
  async function importFile(file,append=false) {
    if (/\.baypack$/i.test(file.name)) return BlockPacks.installReview(file);
    const archive=await encode(file);
    if (/\.bayblock$/i.test(file.name)) {
      const {block}=await post('blocks/unpack',{archive});
      validate(block);
      const prior=win.BayBlocks.records.get(block.id);
      if (prior && signature(prior)!==signature(block)) block.id=uid('own');
      if (!prior || !win.BayBlocks.records.has(block.id)) {
        const result=await post('blocks/save',{block}); load([result.block]);
      }
      BlockStudio.add(block.id);
      info('Добавлен блок «'+block.title+'»');
      return;
    }
    if (!/\.(bayscene|bayevent)$/i.test(file.name)) throw Error('Нужен файл .bayblock, .bayscene или .bayevent');
    const data=await post('scenes/unpack',{archive});
    const event=/\.bayevent$/i.test(file.name);
    const result={};
    const project=append||event?merge(BlockStudio.project(),data.project,event,result):data.project;
    if (project.layers.length>512 || (project.events||[]).length>128) throw Error('Недостаточно места в сцене');
    await install(data);
    BlockStudio.replace(project);
    if(event && data.project.events?.length)BlockStudio.event(project.events.at(-1)?.id);
    else if(event && data.project.rules) {
      const chosen=result.rule;
      if(chosen&&project.rules?.[chosen])StudioSlots.invoke('showRoute',chosen);
    }
    info('Загружено «'+data.project.title+'». '+(result.skipped?.length?
      'Оставлены местные настройки совпадающих историй · '+result.skipped.map(name).join(', '):
      'Ctrl+Z отменяет изменение сцены.'));
  }
  function pick(append=false) {
    const input=document.createElement('input');
    input.type='file'; input.accept='.bayblock,.bayscene,.bayevent,.baypack';
    input.onchange=()=>{ if (input.files[0]) guard(()=>importFile(input.files[0],append)); };
    input.click();
  }
  function menu() {
    const {el,row,button,note,stack}=BlockFields;
    const dialog=el('dialog',null,'bb-dialog');
    dialog.id='blockFiles';
    function cmd(label,handler,caption,cls='') {
      return stack(button(label,()=>{ dialog.close();handler(); },null,cls),note(caption));
    }
    dialog.append(row(el('strong','Файлы проекта'),button('×',()=>dialog.close(),'Закрыть','bb-icon')),
      cmd('Открыть архив',()=>pick(), 'Сцена заменит текущую. Отдельный блок или событие добавится к ней.'),
      cmd('Добавить из другой сцены',()=>pick(true),'Объединить два проекта, сохранив привязки и события.'),
      cmd('Сохранить проект · .bayscene',()=>exportFile('scene'),'Слои, блоки, условия и сценарии. Персонажи хранятся по ссылке. Чтобы передать свои модели, выберите «Паки» и соберите .baypack.'),
      cmd('Экспорт в Wallpaper Engine · ZIP',()=>exportFile('wallpaper'),'Распакуйте и откройте index.html в редакторе Wallpaper Engine.','primary'),
      note('Файлы содержат текущую композицию, включая ваш текст и рисунки. Личные настройки мониторов и координаты местоположения сюда не входят.'));
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);dialog.showModal();
  }
  async function actor(id){
    const model=win.BayRigs.models.get(id);
    if(!model) return info('Персонаж отсутствует в библиотеке',true);
    const prior=[...win.BayBlocks.records.values()].find(b=>b.renderer==='actor' && b.defaults?.item===id);
    if(prior) return BlockStudio.add(prior.id);
    return guard(async()=>{
      const block={version:1,id:uid('own'),group:'actors',renderer:'actor',phase:'motion',
        bounds:[901,805,118,100],title:model.name,defaults:{item:id,action:'idle',speed:1,reverse:false},
        controls:[{key:'speed',type:'range',min:0,max:4,step:.05,label:'Скорость'},
          {key:'reverse',type:'toggle',label:'Смотреть влево'},
          {key:'action',type:'select',label:'Действие',options:[...model.clips].map(([key,v])=>[key,v.title||key])}]};
      block.defaults.action=block.controls[2].options[0][0];
      const result=await post('blocks/save',{block});load([result.block]);BlockStudio.add(result.block.id);
    });
  }
  return {uid,designer,pick,menu,exportFile,importFile,merge,guard,load,post,validate,encode,eventSubset,storySubset,storyFile,actor};
})();

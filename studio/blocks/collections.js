'use strict';
// Declarative controls use DOM builders. HTML panels only run in a separate frame after consent.
window.BlockPacks = (() => {
  const {el,row,stack,note,button,input,select,field,details,editor,props}=BlockFields;
  const transform=new Set(['x','y','scaleX','scaleY','rotation','opacity','visible']);
  const S=()=>window.BlockStudio;
  let library=[], official=[], active=null;
  const titleOf=(item)=>item.title||item.name||item.id;
  const rows=list=>list.map(v=>[v.id,titleOf(v)]);
  const all=()=>[...library,...official.filter(pack=>active?.startsWith('builtin/'+pack.id+'/')||!pack.match||StudioSlots.supports(pack.id,pack.match))].flatMap(pack=>(pack.panels||[]).map(panel=>({pack,panel,key:(pack.builtin?'builtin/':'')+pack.id+'/'+panel.id})));
  const blockOf=id=>win.BayBlocks.records.get(id);
  const controlList=block=>{
    const f=props(block).filter(d=>transform.has(d.key)||block.controls?.some(v=>v.key===d.key));
    for (const d of f) if (d.key==='opacity') Object.assign(d,{type:'range',min:0,max:1,step:.01});
    return f.sort((a,b)=>+transform.has(a.key)-Number(transform.has(b.key)));
  };
  async function refresh() {
    const data=await BlockFiles.post('packs/list',{});library=data.packs;official=data.builtin||[];
  }
  async function init() {
    try { await refresh(); }
    catch (e) { info('Паки · '+e.message,true); }
  }
  function dialog(id,title,large=false) {
    const d=el('dialog',null,'bb-dialog bp-dialog'+(large?' bp-large':''));
    d.id=id;
    const body=el('div',null,'bp-body'),bar=el('div',null,'bp-footer');
    const message=el('div','','bp-message');
    message.setAttribute('role','status');
    const close=button('×',()=>d.close(),'Закрыть','bb-icon');
    const h=el('strong',title);
    d.setAttribute('aria-label',title);
    d.append(row(h,close),body,message,bar);
    d.onclose=()=>d.remove();
    document.body.append(d);
    d.showModal();
    const run=async fn=>{
      if(d.dataset.busy) return;
      d.dataset.busy='1';message.textContent='';
      try { await fn(); }
      catch(e) { message.textContent=e.message; }
      finally { delete d.dataset.busy; }
    };
    return {d,body,bar,run,message};
  }
  function openPanel(id) {
    active=id;
    S().panel();
  }
  function appendEvent(part) {
    if(!part) return;
    const result={};
    const project=BlockFiles.merge(S().project(),part,true,result);
    if(project.layers.length>512||project.events.length>128) return info('Недостаточно места в сцене',true);
    S().replace(project);
    if(part.events?.length)S().event(project.events.at(-1)?.id);
    else if(part.rules){
      const id=result.rule;
      if(id&&project.rules?.[id])StudioSlots.invoke('showRoute',id);
    }
    info('Добавлено «'+part.title+'»');
  }
  function profilePanel() {
    PackWeb.detach();
    const current=all().find(p=>p.key===active);
    if (!current) return false;
    const {pack,panel}=current;
    $('inspector').replaceChildren(el('strong',panel.title),button('К слоям',()=>S().choose(S().selection)));
    pane.append(note(pack.title));
    if (panel.description) pane.append(note(panel.description));
    if(panel.web){
      PackWeb.mount(pack,panel,(p,item)=>panelItem(p,item).click());
      return true;
    }
    for (const section of panel.sections) {
      const area=details(section.title,true);
      for (const item of section.items) area.append(panelItem(pack,item));
      pane.append(area);
    }
    return true;
  }
  function panelItem(pack,item) {
    const {kind,block,property,label}=item;
    if (kind==='event') return button(label,()=>appendEvent(pack.events.find(e=>e.id===item.event)));
    if (kind==='scene') return button(label,()=> {
      const tpl=win.BayBlocks.templates.get(item.scene);
      if (tpl) { const prev=active;S().replace(tpl);openPanel(prev); }
    });
    const b=blockOf(block);
    if (!b) return note('Блок «'+block+'» не установлен');
    const add=()=>{const prev=active;S().add(block);openPanel(prev);};
    if (kind==='add') return button(label,add);
    const candidates=S().project().layers.filter(l=>l.block===block);
    const l=candidates.find(v=>v.id===item.layer) || candidates.find(v=>v.id===S().selection) || candidates[0];
    if (!l) return row(note(label),button('＋ '+b.title,add));
    const def=controlList(b).find(d=>d.key===property);
    if (!def) return note('Свойство «'+property+'» отсутствует');
    const effective=win.BayComposer.plan.items.get(l.id);
    const value=l[property]??l.params?.[property]??(effective?.block===b ? effective.base[property] : null)??def.value;
    const change=v=>{
      if(l.locked) return info('Сначала разблокируйте слой «'+S().label(l)+'»',true);
      S().change(next=>{
        const target=next.layers.find(q=>q.id===l.id);
        if (!target) return;
        if(transform.has(property)) target[property]=v;
        else (target.params??={})[property]=v;
      },kind==='preset','panel-'+l.id+'-'+property);
    };
    if (kind==='preset') return button(label,()=>change(item.value),'Применить к слою «'+S().label(l)+'»');
    const n=field(label,editor(def,value,change));
    n.dataset.panelProperty=property;
    n.title=S().label(l)+' · '+l.id;
    return n;
  }
  function selector() {
    const panels=all();
    if (!panels.length) return null;
    const choose=select([['','Панели паков'],...panels.map(({key,pack,panel})=>[key,panel.title+' · '+pack.title])],active||'',v=>{
      if(v) openPanel(v);else S().choose(S().selection);
    },'Панели паков');
    choose.id='packPanelSelector';
    return choose;
  }
  function installReview(file) {
    return BlockFiles.guard(async()=>{
      const archive=await BlockFiles.encode(file);
      const data=await BlockFiles.post('packs/unpack',{archive});
      for (const b of data.blocks) BlockFiles.validate(b);
      for (const c of data.characters) win.BayRigs.parse(c.svg);
      const {d,body,bar,run}=dialog('packReview','Установка пака');
      body.append(el('h3',data.title));
      if(data.author) body.append(note(data.author));
      if(data.description) body.append(el('p',data.description));
      for(const [key,title] of [['templates','Проекты'],['events','События'],['panels','Панели Студии'],['characters','Персонажи'],['blocks','Блоки']]) {
        const parts=data[key]||[];
        if(parts.length) body.append(details(title+' · '+parts.length,parts.length<=5,
          ...parts.map(p=>el('div',titleOf(p)+(data.reused[key]?.includes(p.id)?' · уже есть':''),'bp-part'))));
      }
      for(const panel of data.panels||[]) if(panel.web) {
        body.append(details('JavaScript · '+panel.title,true,
          note('Код будет сохранён в библиотеке. Его запуск потребует отдельного разрешения.'),PackWeb.sourceList(panel)));
      }
      if(data.renamed.length) body.append(details('Совпадения имён · '+data.renamed.length,true,
        note('Оригиналы останутся на месте. Студия обновит ссылки в копиях.'),
        ...data.renamed.map(m=>el('div',m.from+' → '+m.to,'bp-part'))));
      body.append(note('Установка пополнит локальную библиотеку. Обои на мониторах останутся прежними.'));
      const apply=button('Установить',()=>run(async()=>{
        const result=await BlockFiles.post('packs/install',{archive,receipt:data.receipt});
        BlockFiles.load(result.blocks);
        for (const project of result.templates) win.BayBlocks.templates.set(project.id,project);
        for (const c of result.characters) if(!win.BayRigs.models.has(c.id)) {
          const model=win.BayRigs.parse(c.svg);
          win.BayRigs.add(model);StudioSlots.invoke('actor',model);
        }
        await refresh();
        d.close();S().render();show(result.id);
        info('Пак «'+result.title+'» в библиотеке');
      }),null,'primary');
      apply.id='packInstall';
      bar.append(button('Отмена',()=>d.close()),apply);
    });
  }
  function pick() {
    const f=el('input');f.type='file';f.accept='.baypack';
    f.onchange=()=>{if(f.files.length)installReview(f.files[0]);};
    f.click();
  }
  function show(selected) {
    const {d,body,bar}=dialog('packLibrary','Паки и панели');
    const create=button('＋ Собрать пак',()=>{d.close();builder();},null,'primary');create.id='packNew';
    const install=button('Открыть .baypack',()=>{d.close();pick();});install.id='packOpen';
    bar.append(install,create);
    if (!library.length) {
      body.append(el('h3','Один архив для целого мира'),note('Объедините сцены, блоки, события и персонажей. Добавьте свою панель управления для часто используемых настроек.'));
    }
    for (const pack of [...library,...official]) {
      const group=details(pack.title+(pack.builtin?' · встроенный':''),!pack.builtin&&(library.length===1||selected===pack.id));
      group.dataset.pack=pack.builtin?'builtin':pack.id;
      if(pack.author) group.append(note(pack.author));
      if(pack.description) group.append(el('p',pack.description));
      const link=(text,action,style)=>button(text,()=>{d.close();action();},null,style);
      for(const panel of pack.panels||[]) group.append(link('Панель · '+panel.title,()=>openPanel((pack.builtin?'builtin/':'')+pack.id+'/'+panel.id),'primary'));
      for(const id of pack.templates) {
        const scene=win.BayBlocks.templates.get(id);
        if (scene) group.append(link('Открыть · '+scene.title,()=>S().replace(scene)));
      }
      for(const part of pack.events) group.append(link('＋ '+part.title,()=>appendEvent(part)));
      if(pack.blocks.length) group.append(details('Добавить блок · '+pack.blocks.length,false,...pack.blocks.filter(blockOf).map(id=>link(blockOf(id).title,()=>S().add(id)))));
      if(pack.characters.length) group.append(details('Персонажи · '+pack.characters.length,false,...pack.characters.map(id=>link(win.BayRigs?.models.get(id)?.name||id,()=>BlockFiles.actor(id)))));
      group.append(link('Собрать свою версию',()=>builder(pack)));
      body.append(group);
    }
  }
  function builder(prior) {
    const ctx=dialog('packBuilder','Сборка пака',true);
    const p=copy(S().project());p.id??=BlockFiles.uid('scene');
    const scenes=new Map([[p.id,p]]);
    for (const q of win.BayBlocks.templates.values()) if(q.id&&!scenes.has(q.id)) scenes.set(q.id,q);
    const events=new Map((p.events||[]).map(e=>[e.id,{...BlockFiles.eventSubset(p,e),id:e.id}]));
    if(p.layers.some(l=>blockOf(l.block)?.renderer==='stories')) {
      for(const id of Object.keys(rules())){
        const part=BlockFiles.storySubset(id);
        part.id=('story-'+id.toLowerCase()).slice(0,64);
        if(!events.has(part.id))events.set(part.id,part);
      }
    }
    for (const part of prior?.events||[]) events.set(part.id,part);
    const base=prior?{id:prior.id,title:prior.title,author:prior.author,description:prior.description,panels:copy(prior.panels||[])}:
      {id:BlockFiles.uid('pack'),title:p.title,author:'',description:'',panels:[]};
    const values={blocks:[...win.BayBlocks.records.values()],characters:[...(win.BayRigs?.models.values() || [])],scenes:[...scenes.values()],events:[...events.values()]};
    const picked={blocks:new Set(prior?.blocks),characters:new Set(prior?.characters),
      scenes:new Set(prior?.templates||[p.id]),events:new Set(prior?.events.map(v=>v.id))};
    const model={base,values,picked,ctx};
    PackAuthor.mount(model);
  }
  return {init,show,selector,profilePanel,installReview,controlList,
    hasCover:id=>official.some(b=>b.templates.includes(id)),
    groupName:id=>official.find(b=>Object.hasOwn(b.groups||{},id))?.groups[id]||id,
    metadata:id=>official.find(b=>b.id===id)?.data,
    get active(){return active;},clear(){active=null;}};
})();

'use strict';
// A tab provider belongs to a verified local content package. Untrusted web
// panels use the opaque frame and never register functions in this registry.
window.StudioSlots=(()=>{
  const providers=[], entries=new Map(), tools=new Map();
  function extend(names,extension) {
    for(const id of names.split(' ')) {
      if(tools.has(id)) throw Error('Повторное расширение · '+id);
      tools.set(id,extension);
    }
  }
  const tool=id=>tools.get(id);
  function invoke(method,...args) {
    for(const provider of providers) {
      const result=provider[method]?.(...args);
      if(result!==undefined)return result;
    }
  }
  function controls() {
    const current=settings().project;
    const types=new Set();
    for(const l of current?.layers||[]){
      types.add(l.block);
      types.add(win.BayBlocks.records.get(l.block)?.renderer);
    }
    return {project:current,types};
  }
  function register(provider) {
    providers.push(provider);
    for(const [id,title,match] of provider.tabs) {
      if(entries.has(id))throw Error('Повторная вкладка «'+id+'»');
      const b=document.createElement('button');
      b.dataset.tab=id;b.textContent=title;
      b.dataset.pack=provider.id;
      if(id==='scene')$('tabs').insertBefore(b,$('charactersOpen'));
      else $('tabs').append(b);
      entries.set(id,{b,provider,match});
    }
  }
  function refresh(tab) {
    const context=controls();
    for(const {b,provider,match} of entries.values())b.hidden=!provider.supports(match,context);
    return entries.get(tab)?.b.hidden || (tab!=='blocks'&&!entries.has(tab)) ? 'blocks':tab;
  }
  function start() {
    for(const p of providers)p.start?.();
    for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>switchTab(b.dataset.tab);
    $('charactersOpen').hidden=!win.BayRigs;
    tab=refresh(tab);
  }
  function prepare(tab) {
    for(const p of providers)p.before?.();
    return refresh(tab);
  }
  function change(next) {
    next=refresh(next);
    for(const p of providers)p.change?.(next);
    return next;
  }
  function preview(current,scene) {
    for(const p of providers)scene=p.preview?.(current,scene)??scene;
    return scene;
  }
  const draw=tab=>entries.get(tab)?.provider.draw(tab);
  const onView=tab=>entries.get(tab)?.provider.onView?.(tab);
  function supports(id,mode) {
    return !!providers.find(p=>p.id===id)?.supports(mode,controls());
  }
  return {register,extend,tool,invoke,start,prepare,refresh,draw,change,preview,onView,supports};
})();

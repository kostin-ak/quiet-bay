'use strict';
// Imported templates have no trusted static cover. Render visible cards in
// one disposable, paused preview. Keep the active editor and its time intact.
window.SceneCards=(()=>{
  const {el,row,note,button}=BlockFields;
  const previews=new WeakMap();
  const plural=new Intl.PluralRules('ru');
  function count(n,one,few,many){
    return n+' '+({one,few}[plural.select(n)]||many);
  }
  const layers=n=>count(n,'слой','слоя','слоёв');
  const events=n=>count(n,'событие','события','событий');
  function open(templates,replace) {
    const dialog=el('dialog',null,'bb-dialog bb-templates');
    dialog.id='blockTemplates';
    const list=el('div',null,'bb-template-grid');
    const pending=new Map(), render=new Set();
    let preview, timer,ready=false,revision=0;
    function put(target,src) {
      const img=el('img');
      img.alt='';
      img.src=src;
      img.onerror=()=>{img.remove();target.append(el('span','◇'));};
      target.replaceChildren(img);
    }
    function close(){
      clearTimeout(timer);
      revision++;
      observer.disconnect();
      preview?.remove();
      dialog.remove();
    }
    const observer=new IntersectionObserver(rows=>{
      for(const row of rows) {
        if(row.isIntersecting)render.add(row.target);
        else render.delete(row.target);
      }
      schedule();
    },{root:dialog,rootMargin:'90px'});
    function schedule(){
      if(timer||!dialog.open||!render.size||preview&&!ready)return;
      timer=setTimeout(paint,55);
    }
    function paint(){
      timer=null;
      if(!dialog.open||!render.size)return;
      if(!preview) {
        preview=el('iframe');
        preview.className='bb-sampler';
        preview.tabIndex=-1;
        preview.ariaHidden='true';
        preview.title='Миниатюры проектов';
        preview.onload=()=>{
          if(!dialog.open || !preview.contentWindow?.BayEditor)return;
          const client=preview.contentWindow;
          client.wallpaperPropertyListener.setPaused(true);
          client.BayStandalone=true;
          ready=true;
          schedule();
        };
        preview.src='../index.html?editor=1&forecast=clear&season=7&hour=15&happenings=false&quotes=false&aurora=false';
        dialog.append(preview);
        return;
      }
      const target=render.values().next().value;
      const scene=pending.get(target);
      observer.unobserve(target);
      render.delete(target);
      if(!scene||!target.isConnected){schedule();return;}
      const client=preview.contentWindow;
      const token=++revision;
      try{
        client.BayEditor.set({project:scene,view:'normal',forecast:'clear',season:7,hour:15,
          interactive:false,happenings:false,aurora:false,widgets:{quotes:false}},null,0);
        client.BayEditor.time(3);
        // Let local SVGs finish decoding before reading a reduced-size frame.
        timer=setTimeout(()=>{
          if(!dialog.open||token!==revision)return;
          timer=null;
          try{
            const tile=el('canvas');
            tile.width=384;tile.height=216;
            const c=tile.getContext('2d',{alpha:false});
            for(const id of ['land','motion']){
              const canvas=client.document.getElementById(id);
              c.drawImage(canvas,0,0,tile.width,tile.height);
            }
            const src=tile.toDataURL('image/jpeg',.9);
            put(target,src);
            previews.set(scene,src);
          }catch{target.replaceChildren(el('span','◇'));}
          pending.delete(target);
          schedule();
        },75);
      }catch{target.replaceChildren(el('span','◇'));schedule();}
    }
    const heading=row(el('strong','Выберите проект'),button('×',()=>dialog.close(),'Закрыть','bb-icon'));
    dialog.append(heading);
    const all=[...templates,win.BayBlocks.blank('Чистый холст')];
    const search=el('input');
    const empty=note('Проектов с таким названием нет.');
    empty.hidden=true;
    if(all.length>8){
      search.type='search';search.placeholder='Название или идентификатор проекта';
      search.ariaLabel='Найти проект';
      search.id='templateSearch';
      search.oninput=()=>{
        const q=search.value.trim().toLocaleLowerCase();
        let hits=0;
        for(const card of list.children){
          card.hidden=!!q&&!((card.title+' '+card.dataset.template).toLocaleLowerCase().includes(q));
          if(!card.hidden)hits++;
        }
        empty.hidden=hits>0;
      };
      dialog.append(search,empty);
    }
    dialog.append(list);
    for(const p of all){
      const card=button('',()=>{dialog.close();replace(p);},p.title,'bb-template');
      card.dataset.template=p.id||'blank';
      const n=el('div',null,'bb-shot');
      if(!p.id)n.append(el('span','＋'));
      else if(BlockPacks.hasCover(p.id))put(n,'blocks/covers/'+encodeURIComponent(p.id)+'.jpg');
      else if(previews.has(p))put(n,previews.get(p));
      else {
        n.append(el('span','…'));
        pending.set(n,p);
        observer.observe(n);
      }
      card.append(n,el('b',p.title),el('small',layers(p.layers.length)+' · '+events(p.events?.length||0)));
      list.append(card);
    }
    dialog.append(note('Выбор меняет только активный профиль. Вернуть предыдущую сцену можно через Ctrl+Z.'));
    dialog.onkeydown=event=>{
      if(event.key!=='Escape')return;
      event.stopPropagation();
      event.preventDefault();
      dialog.close();
    };
    dialog.onclose=close;
    document.body.append(dialog);
    dialog.showModal();
    if(search.isConnected)search.focus();
  }
  return {open,layers,events};
})();

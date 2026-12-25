'use strict';
window.PackWeb=(()=>{
  // Permissions last only for this exact in-memory panel in this Studio session.
  // Never send the profile, server URL, token or full scene over the port.
  const allowed=new WeakSet();
  const {el,row,stack,note,button,details}=BlockFields;
  const transforms=new Set(['x','y','scaleX','scaleY','rotation','opacity','visible']);
  let close;
  function detach(){close?.();close=null;}
  function valueAllowed(def,value) {
    if(!def)return false;
    if(def.type==='select') return def.options.some(([option])=>value===option);
    if(def.type==='toggle'||def.key==='visible') return typeof value==='boolean';
    if(def.type==='color')return typeof value==='string'&&/^#[a-f0-9]{6}(?:[a-f0-9]{2})?$/i.test(value);
    if(def.type==='text')return typeof value==='string'&&value.length<=1024;
    const edge=def.key==='scaleX'||def.key==='scaleY'?32:100000;
    return Number.isFinite(value)&&value>=(def.min??-edge)&&value<=(def.max??edge);
  }
  function link(item) {
    const b=win.BayBlocks.records.get(item.block);
    if(!b)return;
    const def=BlockPacks.controlList(b).find(d=>d.key===item.property);
    const candidates=BlockStudio.project().layers.filter(l=>l.block===item.block);
    const l=item.layer?candidates.find(l=>l.id===item.layer):
      candidates.find(l=>l.id===BlockStudio.selection)||candidates[0];
    if(!l||l.locked||!def)return;
    const key=item.property;
    let value=l[key]??l.params?.[key]??win.BayComposer.plan.items.get(l.id)?.base[key]??def.value;
    if(!valueAllowed(def,value))value=def.value;
    return {def,id:l.id,key,value};
  }
  function sourceList(panel) {
    const files=details('Исходные файлы',false);
    for(const [name,source] of Object.entries(panel.web)) {
      const area=el('textarea');
      area.className='bp-code';area.rows=9;area.readOnly=true;area.value=source;
      files.append(details('panel.'+name,false,area));
    }
    return files;
  }
  function mount(pack,panel,invoke) {
    detach();
    const frameBox=el('div',null,'bp-frame-box');
    const status=el('div','','bp-web-status');
    status.setAttribute('role','status');
    const pending=el('div');
    const bindings=new Map((panel.bindings||[]).map(item=>[item.key,item]));
    const rights=details('Привязки · '+bindings.size,!allowed.has(panel));
    for (const [key,item] of bindings) rights.append(el('div',key+' · '+item.label+' · '+
      (item.scene||item.event||item.block)+(item.property?'.'+item.property:''),'bp-part'));
    const warning=note('Панель содержит сторонний JavaScript. Запускайте только знакомый код. Он увидит время, сезон, погоду и перечисленные параметры и сможет изменять черновик. Для сохранения потребуется «Применить».');
    const enable=button('Запустить на этот сеанс',()=>{allowed.add(panel);BlockStudio.render();pane.parentNode.scrollTop=0;},null,'primary');
    enable.id='packWebEnable';
    if(!allowed.has(panel)){
      pane.append(stack(warning,rights,sourceList(panel),enable));
      return;
    }
    const stop=button('Остановить панель',()=>{allowed.delete(panel);detach();BlockStudio.render();pane.parentNode.scrollTop=0;});
    stop.id='packWebStop';
    pane.append(frameBox,status,pending,stop,rights,sourceList(panel));
    const frame=el('iframe');
    frame.title=panel.title;
    frame.className='bp-frame';
    frame.setAttribute('sandbox','allow-scripts');
    frame.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'; display-capture 'none'; autoplay 'none'");
    frame.referrerPolicy='no-referrer';
    const owner=profile;
    const channel=new MessageChannel(),port=channel.port1;
    let ready=false,closed=false,buffer=null,timer,updateTimer,windowStart=0,ops=0,last='',loaded=false;
    const valid=()=>!closed&&frame.isConnected&&allowed.has(panel)&&owner===profile&&tab==='blocks';
    close=()=>{
      closed=true;port.close();clearTimeout(timer);clearInterval(updateTimer);frame.remove();
    };
    const stopWith=msg=>{
      close?.();status.textContent=msg;allowed.delete(panel);
    };
    const state=()=>{
      const values=Object.create(null),keys=[];
      for(const [key,item] of bindings) {
        if(item.kind==='control'||item.kind==='preset'){
          const res=link(item);
          if(!res)continue;
          if(item.kind==='control')values[key]=res.value;
        }
        keys.push(key);
      }
      const {season,weather,time,month,hours,ground,frozen}=win.BayComposer.plan.env;
      return {values,keys,env:{season,weather,time,month,hours,ground,frozen,...win.BaySkyPreview?.()}};
    };
    function notify(force=false) {
      if(!valid()){close?.();return;}
      if(!ready)return;
      const snapshot=state(),next=JSON.stringify(snapshot);
      if(force||next!==last)port.postMessage({type:'state',state:snapshot});
      last=next;
    }
    function queue(changes,kind) {
      if(!changes||typeof changes!=='object'||Array.isArray(changes)||Object.keys(changes).length>64) return;
      const accepted=[];
      for(const [key,value] of Object.entries(changes)) {
        const item=bindings.get(key);
        const binding=item?.kind===kind&&link(item);
        if(!binding||!valueAllowed(binding.def,value)){
          status.textContent='Отклонено изменение. Проверьте привязку и диапазон параметра.';
          return;
        }
        accepted.push({...binding,value});
      }
      buffer??=new Map();
      for(const result of accepted)buffer.set(result.id+'/'+result.key,result);
      // Coalesce slider and gesture samples. Preview can rebuild at most 25 times/second.
      if(timer)return;
      timer=setTimeout(()=>{
        timer=null;
        if(!valid())return;
        const batch=Array.from(buffer.values());
        buffer=null;
        const current=BlockStudio.project();
        const edits=batch.filter(change=>{
          const l=current.layers.find(l=>l.id===change.id);
          return l&&!l.locked&&(transforms.has(change.key)?l[change.key]:l.params?.[change.key])!==change.value;
        });
        if(!edits.length)return;
        BlockStudio.change(next=>{
          for(const {id,key,value} of edits) {
            const l=next.layers.find(v=>v.id===id);
            if(transforms.has(key))l[key]=value;
            else (l.params??={})[key]=value;
          }
        },false,'web-'+panel.id);
        status.textContent='';
        notify();
      },40);
    }
    function ask(item) {
      pending.replaceChildren(stack(note('Запрос панели · '+item.label),
        row(button('Отмена',()=>pending.replaceChildren()),button('Выполнить',()=>{
          if(valid()){pending.replaceChildren();invoke(pack,item);}
        },null,'primary'))));
    }
    port.onmessage=({data})=>{
      if(!valid()||!data||typeof data!=='object')return;
      const now=performance.now();
      if(now-windowStart>1000){windowStart=now;ops=0;}
      if(++ops>240){stopWith('Панель остановлена из-за частых запросов');return;}
      switch(data.op) {
        case 'ready': ready=true;notify(true);break;
        case 'patch':queue(data.patch,'control');break;
        case 'invoke': {
          const item=bindings.get(data.key);
          if(item?.kind==='preset')queue({[item.key]:item.value},'preset');
          else if(item&&['add','scene','event'].includes(item.kind))ask(item);
          break;
        }
        case 'resize':
          if(Number.isFinite(data.height))frame.style.height=Math.round(Math.max(80,Math.min(1600,data.height)))+'px';
          break;
        case 'error':
          if(typeof data.message==='string')status.textContent=data.message.slice(0,320);
          break;
      }
    };
    frame.onload=()=>{
      if(!valid())return;
      if(loaded){stopWith('Страница панели изменилась. Выполнение остановлено.');return;}
      loaded=true;
      frame.contentWindow.postMessage({type:'bay-panel',state:state(),source:panel.web},'*',[channel.port2]);
      updateTimer=setInterval(()=>notify(),600);
    };
    frame.src='blocks/panel-frame.html';
    frameBox.append(frame);
  }
  return {mount,detach,sourceList};
})();

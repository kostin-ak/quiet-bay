'use strict';
// All values from an archive are rendered as text, never as markup.
window.BlockFields = (() => {
  function el(tag, text, cls, ...children) {
    const n=document.createElement(tag);
    if (text!==null && text!==undefined) n.textContent=text;
    if (cls) n.className=cls;
    n.append(...children.filter(Boolean));
    return n;
  }
  const row=(...children)=>el('div',null,'bb-row',...children);
  const stack=(...children)=>el('div',null,'bb-stack',...children);
  const note=(text)=>el('div',text,'hint');
  function button(label, fn, title, cls='') {
    const n=el('button',label,cls);
    n.type='button';
    if (title) { n.title=title; n.setAttribute('aria-label',title); }
    n.onclick=fn;
    return n;
  }
  function input(value,fn,opts={}) {
    const n=el('input');
    const {type='text',live=false,...attrs}=opts;
    n.type=type;
    Object.assign(n,attrs);
    const numeric=['range','number'].includes(type);
    if (type==='checkbox') n.checked=!!value;
    else n.value=value ?? '';
    n[live?'oninput':'onchange']=()=>{
      if (!n.checkValidity() || (numeric && !Number.isFinite(n.valueAsNumber))) return;
      fn(type==='checkbox'?n.checked:numeric?n.valueAsNumber:n.value,n);
    };
    return n;
  }
  const number=(v,fn,min=-100000,max=100000,step='any')=>input(v,fn,{type:'number',min,max,step});
  function select(list,value,fn,aria) {
    const n=el('select');
    if (aria) n.setAttribute('aria-label',aria);
    for (const [v,label] of list) n.add(new Option(label,v));
    if (value !== undefined) n.value=String(value);
    n.onchange=()=>fn(list.find(([v])=>String(v)===n.value)?.[0] ?? n.value,n);
    return n;
  }
  function check(title,value,fn) {
    return el('label',null,'bb-check',input(value,fn,{type:'checkbox'}),el('span',title));
  }
  function field(title,node) {
    return el('label',null,'bb-field',el('span',title),node);
  }
  function details(title,open,...children) {
    const n=el('details',null,'bb-group',el('summary',title),...children);
    n.open=open;
    return n;
  }
  function textArea(value,fn,rows=4) {
    const n=el('textarea');
    n.spellcheck=false; n.rows=rows; n.value=value;
    n.onchange=()=>fn(n.value,n);
    return n;
  }
  function color(value,fn) {
    const normal=/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(value)?value:'#ffffff';
    const swatch=input(normal.slice(0,7),v=>{
      raw.value=v + (raw.value.length===9 ? raw.value.slice(-2):'');
      fn(raw.value);
    },{type:'color',live:true});
    const raw=input(normal,(v,n)=>{
      if (!/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(v)) {
        n.setCustomValidity('Введите #RRGGBB или #RRGGBBAA');
        n.reportValidity();
        return;
      }
      swatch.value=v.slice(0,7); fn(v);
    },{maxLength:9});
    raw.oninput=()=>raw.setCustomValidity('');
    return row(swatch,raw);
  }
  function slider(value,fn,min,max,step) {
    const range=input(value,(v)=>{ raw.value=v; fn(v); },{type:'range',min,max,step,live:true});
    const raw=number(value,v=>{range.value=v;fn(v);},min,max);
    const box=row(range,raw);
    box.classList.add('bb-slider');
    return box;
  }
  function editor(def,val,fn) {
    if (def?.type==='range') return slider(val,fn,def.min,def.max,def.step);
    if (def?.type==='toggle' || typeof val==='boolean') return select([[true,'Да'],[false,'Нет']],val,fn);
    if (def?.type==='select') return select(def.options,val,fn);
    if (def?.type==='color' || /^#[0-9a-f]{6}(?:[a-f0-9]{2})?$/i.test(val)) return color(val,fn);
    if (typeof val==='number') return number(val,fn);
    return input(val,fn,{maxLength:256});
  }
  const names={
    visible:'Показывать',opacity:'Непрозрачность',x:'Сдвиг X',y:'Сдвиг Y',scaleX:'Масштаб X',
    scaleY:'Масштаб Y',rotation:'Поворот', blend:'Наложение',
  };
  function props(block) {
    const controls=new Map((block.controls||[]).map(d=>[d.key,d]));
    const all={visible:true,opacity:1,x:0,y:0,scaleX:1,scaleY:1,rotation:0,...block.defaults};
    return Object.entries(all).filter(([k])=>k!=='item'&&!k.startsWith('bind_')&&!k.startsWith('group_'))
      .map(([key,value])=>({key,value,label:names[key]||key,...controls.get(key)}));
  }
  function formulas(script,fn,example='y = 6 * sin(time * 1.5)') {
    const help=note('Одна формула на строку. Доступны time, hour, minute, second, wind, night, rain, snow, pointerX и pointerY.');
    const feedback=el('div','','bb-issue');
    const area=textArea(Object.entries(script||{}).map(([k,v])=>k+' = '+v).join('\n'),()=>{},4);
    area.placeholder=example;
    const run=button('Проверить и применить',()=>{
      try {
        const out=Object.create(null);
        for (const line of area.value.split('\n').map(l=>l.trim()).filter(Boolean)) {
          const m=line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/);
          if (!m || !win.BlockExpressions.isName(m[1])) throw Error('Нужны имя и формула через знак =');
          if (Object.hasOwn(out,m[1])) throw Error('Повторяется переменная '+m[1]);
          win.BlockExpressions.compile(m[2]);
          out[m[1]]=m[2];
        }
        if (Object.keys(out).length>48) throw Error('В одном скрипте можно задать до 48 формул');
        feedback.textContent='';
        fn(out);
      } catch(err) { feedback.textContent=err.message; }
    },'Применить формулы');
    return stack(help,area,feedback,run);
  }
  function axes() {
    return {
      season:['Сезон',[['winter','Зима'],['spring','Весна'],['summer','Лето'],['autumn','Осень']]],
      time:['Свет',[['dawn','Рассвет'],['day','День'],['dusk','Сумерки'],['night','Ночь']]],
      weather:['Погода',weather], month:['Месяц',months], holiday:['Праздник',holidays],
      weekday:['День недели',['Вс','Пн','Вт','Ср','Чт','Пт','Сб'].map((v,i)=>[i,v])],
      hours:['Время, ч',null,[8,18],0,24],temp:['Температура, °C',null,[-10,10],-150,150],
      wind:['Ветер, м/с',null,[0,8],0,400],ground:['Снег, 0…1',null,[.1,1],0,1],
      frozen:['Лёд',[[true,'Есть'],[false,'Нет']]],
    };
  }
  function conditions(when={},fn) {
    const types=axes();
    const box=stack();
    const edit=(key,value)=>{
      const next=copy(when);
      if (value?.length) next[key]=value;
      else delete next[key];
      fn(next);
    };
    for (const [k,values] of Object.entries(when)) {
      const [title,list,,min,max]=types[k]||[k];
      box.append(row(el('strong',title),button('×',()=>edit(k),'Убрать условие «'+title+'»','bb-icon')));
      if (list) {
        const pills=el('div',null,'bb-pills');
        for (const [v,label] of list) {
          const on=values.includes(v);
          const btn=button(label,()=>edit(k,on?values.filter(x=>x!==v):[...values,v]),null,on?'is-on':'');
          btn.setAttribute('aria-pressed',String(on));
          pills.append(btn);
        }
        box.append(pills);
      } else {
        const range=(index)=>number(values[index],v=>{
          const next=[...values];next[index]=v;
          if (k!=='hours') next.sort((a,b)=>a-b);
          edit(k,next);
        },min,max);
        box.append(row(range(0),el('span','до'),range(1)));
      }
    }
    const available=Object.keys(types).filter(k=>!when[k]);
    if (available.length) box.append(select([['','＋ Условие'],...available.map(k=>[k,types[k][0]])],'',k=>{
      if (k) edit(k,types[k][2]||[types[k][1][0][0]]);
    },'Добавить условие'));
    return box;
  }
  function propertyList(block,set,onChange) {
    const list=props(block);
    const holder=stack();
    for (const [key,val] of Object.entries(set)) {
      const def=list.find(d=>d.key===key);
      const n=editor(def,val,value=>{set[key]=value;onChange({...set},false);});
      holder.append(field(def?.label||key,row(n,button('×',()=>{
        const next={...set};delete next[key];onChange(next,true);
      },'Убрать значение','bb-icon'))));
    }
    const available=list.filter(d=>!Object.hasOwn(set,d.key));
    if (available.length) holder.append(select([['','＋ Свойство'],...available.map(d=>[d.key,d.label])],'',k=>{
      const def=list.find(d=>d.key===k);
      if (def) onChange({...set,[k]:def.value},true);
    },'Изменить свойство'));
    return holder;
  }
  return {el,row,stack,note,button,input,number,select,check,field,details,textArea,color,slider,editor,
    formulas,conditions,props,propertyList};
})();

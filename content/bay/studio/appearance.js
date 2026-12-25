'use strict';
// Capture only the explicitly selected groups. The server validates each leaf
// against the same schema inside the verified pack before accepting an archive.
const BayAppearance = (() => {
  const schema=()=>BlockPacks.metadata('quiet-bay')?.appearance;
  const color=value=>typeof value==='string' && /^#[\da-f]{6}$/i.test(value);
  function clean(type,value) {
    if (value==null)return;
    if (type==='color')return color(value)?value:undefined;
    if (type==='bool')return typeof value==='boolean'?value:undefined;
    if (type==='colors4')return Array.isArray(value)&&value.length===4&&value.every(color)?value.slice():undefined;
    if (Array.isArray(type)) {
      if(typeof type[0]==='string')return type.includes(value)?value:undefined;
      return Number.isFinite(value)&&value>=type[0]&&value<=type[1]?value:undefined;
    }
    const result={};
    for (const [k,v] of Object.entries(type)) {
      const match=clean(v,value[k]);
      if(match!==undefined)result[k]=match;
    }
    return Object.keys(result).length ? result : undefined;
  }
  function capture(key,prefs) {
    const defaults=win.BayRigs?.models.get('cat')?.profile;
    const breed=prefs.cat?.breed || defaults?.pet?.breed || 'tabby';
    const value=key==='cat' ? {
      breed,temper:'auto',size:1,activity:1,...defaults?.pet,...prefs.cat,
      colors:{...defaults?.breeds?.[breed]?.colors,...prefs.cat?.colors},
    } : key==='widgets' ? {...WidgetDefaults,...prefs.widgets}
      : key==='ornaments' ? {...win.Ornaments.defaults,...prefs.ornaments}
      : key==='theme' ? Theme.normalize(prefs.theme) : prefs[key]??yardDefaults[key];
    return clean(schema()[key],value);
  }
  function patch(project,delta) {
    const spec=schema();
    if(!spec)return;
    const appearance={...project.appearance};
    // A project may override some settings while names, personal calendar
    // entries, etc. keep using the display profile. Preserve its original
    // design too, so removing an override actually restores the local look.
    const local={...db['*'],...db[profile]};
    const write={...delta};
    let changed=false;
    for (const key of Object.keys(delta)) {
      if (!Object.hasOwn(appearance,key)||!Object.hasOwn(spec,key))continue;
      const next=capture(key,delta);
      delete write[key];
      const input=delta[key];
      if(input && typeof input==='object' && !Array.isArray(input)) {
        const personal=Object.entries(input).filter(([field])=>!Object.hasOwn(spec[key],field));
        if(personal.length) write[key]={...local[key],...Object.fromEntries(personal)};
      }
      if(next!==undefined)appearance[key]=next;
      else delete appearance[key];
      changed=true;
    }
    if (changed) {
      const updated={...project,appearance};
      if (!Object.keys(appearance).length) delete updated.appearance;
      return {...write,project:updated};
    }
  }
  function inspect(pane,project) {
    const spec=schema();
    if(!spec)return;
    const {details,check,note}=BlockFields;
    const current=project.appearance||{};
    const groups=[
      ['theme','Палитра пейзажа','landscape'],
      ['ornaments','Украшения ёлки','festive-fir ornaments'],
      ['cat','Порода, окрас и характер кота','stories actor-cat'],
      ['yard','Сад, огород и зимние занятия','orchard garden path-snow'],
      ['widgets','Положение и оформление виджетов','widget'],
    ];
    const box=details('Оформление в архиве',true);
    box.id='projectAppearance';
    box.append(note('Отметьте настройки, которые нужно сохранить вместе со сценой. Последующие правки этих групп тоже попадут в проект.'));
    let count=0;
    for (const [key,label,match] of groups) {
      const keys=key==='yard'?Object.keys(yardDefaults).filter(id=>Object.hasOwn(spec,id)):[key];
      const active=keys.some(id=>Object.hasOwn(current,id));
      if(!active&&!StudioSlots.supports('quiet-bay',match))continue;
      const input=check(label,active,on=>{
        const prefs=settings();
        BlockStudio.change(next=>{
          const values={...next.appearance};
          for(const id of keys){
            if(!on)delete values[id];
            else {
              const value=capture(id,prefs);
              if(value!==undefined) values[id]=value;
            }
          }
          if (Object.keys(values).length)next.appearance=values;
          else delete next.appearance;
        });
      });
      input.firstChild.id='appearance-'+key;
      box.append(input);
      count++;
    }
    box.append(note('Кличка, заметки, календарные события и местоположение останутся в профиле. Снимите отметку, чтобы использовать оформление текущего экрана.'));
    if(count)pane.append(box);
  }
  return {patch,inspect};
})();

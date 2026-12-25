'use strict';
StudioSlots.register({
  id:'quiet-bay',
  tabs: [
    ['scene','Сценарии','stories'],
    ['style','Стили','landscape'],
    ['weather','Пейзаж','landscape'],
    ['yard','Участок','garden orchard'],
    ['cat','Кот','stories actor-cat'],
    ['tree','Ёлка','festive-fir ornaments'],
    ['screens','Экраны','*'],
    ['widgets','Виджеты','widget'],
  ],
  supports(match,{project,types}){
    if(match==='*'||!project)return true;
    if(match==='landscape')return ['cabin','sky','bridge','lake','village','peaks'].some(id=>types.has(id));
    return match.split(' ').some(id=>types.has(id));
  },
  inspectProject:(target,p)=>BayAppearance.inspect(target,p),
  patch:(project,delta)=>BayAppearance.patch(project,delta),
  preferredLayer:p=>p.layers.find(q=>q.block==='cabin')?.id,
  commands({box,action,event,save}){
    const {el,row,stack,note,button,input,number,select,field,details,check}=BlockFields;
    const p=BlockStudio.project();
    const options=[['','Анимация свойств'],['trail','Оставлять след'],['story','Запустить историю'],['prop','Изменить предмет']];
    const choice=select(options,action.command||'',v=>{
      if(v){
        action.command=v;
        action.args=v==='trail'?{kind:'boot',spacing:14,size:2,gap:5}:v==='story'?{id:'train'}:{item:'lantern',mode:'place'};
      }else{delete action.command;delete action.args;}
      save(true);
    },'Действие в мире');
    box.append(field('Действие в мире',choice));
    if(!action.command)return;
    const args=action.args??={};
    const dependency={prop:'objects',trail:'tracks',story:'stories'}[action.command];
    const layer=p.layers.find(l=>win.BayBlocks.records.get(l.block)?.renderer===dependency);
    if(!layer){
      const def=win.BayBlocks.records.get(dependency);
      box.append(button('＋ Нужен слой «'+(def?.title||dependency)+'»',()=>{
        BlockStudio.add(dependency);BlockStudio.event(event.id);
      }));
    }
    const option=(label,k,items,initial,live=false)=>field(label,select(items,args[k]??initial,v=>{args[k]=v;save(live);}));
    const numeric=(key,d,low,hi)=>number(args[key]??d,v=>{args[key]=v;save();},low,hi);
    if(action.command==='story'){
      const list=[...new Set([...catalog.filter(d=>!d.trip).map(d=>d.id),...Object.keys(rules()).filter(k=>k.startsWith('user_'))])];
      const choices=list.map(id=>[id,name(id)]);
      const picker=option('История','id',choices,'train');
      const search=input('',v=>{
        const node=picker.lastChild;
        node.replaceChildren(...choices.filter(([id,label])=>(id+' '+label).toLowerCase().includes(v.toLowerCase())).map(([id,label])=>new Option(label,id)));
        node.value=args.id;
      },{placeholder:'Поиск истории',live:true});
      box.append(search,picker,note('Запрос действует 30 секунд. Условия истории, отдых и занятость персонажей сохраняются.'));
      return;
    }
    if(action.command==='prop'){
      box.append(option('Предмет','item',Object.entries(win.Props.items),'lantern'),option('Операция','mode',[
        ['place','Поставить'],['remove','Убрать'],['toggle','Включить или погасить']],'place'));
    }else{
      const names={auto:'Авто · снег или трава',boot:'Ботинки',paw:'Лапы',ski:'Лыжи',sled:'Полозья',skate:'Коньки',grass:'Примять траву'};
      const extra=win.BayBlocks.records.get(layer?.block)?.imprints||{};
      box.append(option('Кисть следа','kind',[...new Set([...Object.keys(names),...Object.keys(extra)])].map(k=>[k,names[k]||k]),'boot',true));
      if(args.kind==='auto')box.append(check('Обувь',!!args.boot,v=>{args.boot=v;save();}));
      box.append(row(field('Шаг',numeric('spacing',14,.25,300)),field('Размер',numeric('size',2,.1,128)),field('Колея',numeric('gap',0,0,128))));
    }
    box.append(details('Контакт с поверхностью',false,
      row(field('По ширине',numeric('anchorX',.5,-10,10)),field('По высоте',numeric('anchorY',1,-10,10))),
      note('Координаты внутри слоя. Для точки под ногами используйте 0,5 по ширине и 1 по высоте.')));
  },
  presets:()=>[['trail','Путь со следами'],['story','Вызов истории'],['prop','Поставить предмет']],
  preset({preset,track,item,layer}){
    if(preset==='trail'){
      track.command='trail';track.args={kind:'boot',gap:5,spacing:14,size:2};
      track.ease='linear';item.duration=track.end=9;
    }
    if(['story','prop'].includes(preset)){
      item.trigger='click';item.source=layer.id;
      track.from=track.to={};track.command=preset;
      track.args=preset==='story'?{id:'train'}:{item:'lantern',mode:'place'};
    }
  },
  story:()=> 'seeds',
  model:()=> route()?.actor || 'cat',
  actor(model){ actors[model.id]=model.name; },
  library:()=>library(),
  showRoute(id){switchTab('scene');choose(id);},
  map:()=>drawMap(),
  seek:t=>win.World.seek(t),
  progress:()=>win.World.progress(),
  dragging:()=>!!drag,
  point:()=>route()?.points[index],
  coordinates:e=>pos(e),
  append(point){
    if (!route()) return;
    if (route().points.length >= 80) return info('Не более 80 точек', true);
    modify((s) => {
      index = s.points.push(newPoint(point.x, point.y)) - 1;
    });
  },
  shortcuts({group,bind,press}){
  group('Персонажи');
  const scene = (fn) => () => {
    if (tab === 'scene' && !playing) fn();
  };
  bind('KeyA', 'A', 'Добавить персонажа', scene(press('addLane')));
  bind('KeyL', 'L', 'Связи и предметы', scene(press('links')));
  bind('KeyC', 'C', 'Настроить кота', () => switchTab('cat'));
  bind('Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8', '1…8', 'Выбрать дорожку', (e) => {
    const i = +e.code.at(-1) - 1;
    if (tab === 'scene' && tracks()[i] && !playing) pickTrack(i);
  });
  group('Точки маршрута');
  const point = (fn) => (e) => {
    if (tab === 'scene' && !playing && section === 'route' && route()?.points[index]) fn(e);
  };
  bind(
    'BracketLeft BracketRight',
    '[  /  ]',
    'Предыдущая или следующая',
    point((e) => {
      index = Math.max(0, Math.min(route().points.length - 1, index + (e.code === 'BracketLeft' ? -1 : 1)));
      render();
    }),
    true,
  );
  const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  for (const scale of [1, 10])
    bind(
      Object.keys(delta)
        .map((k) => (scale === 1 ? '' : 'Shift+') + k)
        .join(' '),
      scale === 1 ? '← ↑ ↓ →' : 'Shift + стрелки',
      'Сдвинуть на ' + scale + ' ед.',
      point((e) => {
        const [dx, dy] = delta[e.code];
        modify((spec) => {
          const p = spec.points[index];
          p.x = Math.max(0, Math.min(1920, p.x + dx * scale * (api.mirror ? -1 : 1)));
          p.y = Math.max(0, Math.min(1080, p.y + dy * scale));
        });
      }),
      true,
    );
  bind(
    'Ctrl+KeyD',
    'Ctrl + D',
    'Дублировать точку',
    point(() => {
      if (route().points.length >= 80) return;
      modify((spec) => {
        const p = copy(spec.points[index]);
        p.x += p.x <= 1900 ? 20 : -20;
        spec.points.splice(++index, 0, p);
      });
    }),
  );
  bind('Delete', 'Del', 'Удалить точку', point(press('remove')));
  },
  status(){
    if ($('magneticStatus') && $('auroramode').value === 'real') {
      const s = win.previewState;
      const m = s?.magnetic;
      const stamp =
        m?.forecast &&
        new Date(m.forecast).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
      const status = !s?.aurora
        ? 'Сияние выключено'
        : s.previewAurora
          ? 'Принудительный предпросмотр'
          : !stamp
            ? m?.failed
              ? 'Нет свежей карты NOAA. Повтор через 5 минут.'
              : 'Загрузка прогноза NOAA…'
            : 'NOAA · прогноз на ' +
              stamp +
              ' · Kp ' +
              (m.kp ?? 'нет данных') +
              ' · ' +
              (m.strength === 0
                ? 'Слабая активность в этой точке'
                : s.lights
                  ? 'Сияние видно'
                  : 'Мешает погода или дневной свет');
      if ($('magneticStatus').textContent !== status) $('magneticStatus').textContent = status;
    }
    const msg = api.check(selected);
    if ($('reason')) $('reason').textContent = msg;
    const ids = win.World.active.map(name);
    return ids;
  },
  start(){
  const quick=$('panel');
  quick.href='../content/bay/studio/quick/panel.html'+location.search;
  quick.textContent='Быстрые настройки ↗';
  quick.hidden=false;
  catalog = win.World.catalog();
  byId = new Map(catalog.map((d) => [d.id, d]));
  Object.assign(actors, win.Fauna.names);
  for (const id of [...Object.keys(actors), ...Object.keys(win.People.faces)]) nativeIds.add(id);
  for (const m of win.BayRigs.models.values()) actors[m.id] ??= m.name;
  Object.assign(actions, win.Visitors.actions, win.Pastimes.actions);
  templates = api.templates;
  for (const d of catalog) if (d.sample) presets[d.id] = d.sample;
  for (const [k, title] of Object.entries(win.Props.items))
    fields['has_' + k] = [
      'На сцене · ' + title,

      [
        [true, 'Да'],
        [false, 'Нет'],
      ],
    ];

  },
  before(){
    closeObjects();
    WidgetPane.close();
  },
  change(next){
  if (['tree', 'yard'].includes(tab) && next !== tab && priorView) view = priorView;
  if (next === 'yard' && tab !== next) {
    priorView = view;
    const [season, hour] = presets[yardScene];
    view = { season, hour, forecast: 'clear', festival: 'none' };
  }
  if (next === 'tree' && tab !== 'tree') {
    priorView = view;
    view = { season: 12, hour: 20, forecast: 'snow' };
  }

  },
  onView(tab) { if(tab==='weather')environment();if(tab==='scene' && section==='clothes')render(); },
  preview(current,scene) {
  if (scene === 'auroraarc') current.previewAurora = true;
  current.cabinColor ??= ['#874538', '#346d6c', '#996937', '#586091', '#7c435f'][
    Math.max(0, $('screen').selectedIndex - 1) % 5
  ];
  if (current.view === 'auto' || !current.view)
    current.view = !current.project && $('screen').selectedIndex > 1 && $('screen').selectedIndex % 2 === 0 ? 'mirror' : 'normal';
  if (tab === 'tree') current.festival = 'winter';
  if (tab === 'yard') {
    current.happenings = true;
    if (scene === null) scene = yardScene;
  }
  if (scene) current.happenings = true;

    return scene;
  },
  draw(tab) {
  if (!catalog.some((d) => d.id === selected) && !rules()[selected]) selected = 'seeds';
  if (lane >= tracks().length) lane = 0;

  index = Math.max(0, Math.min(index, (route()?.points.length || 1) - 1));
  $('caption').textContent = tab === 'scene' ? name(selected) : 'Живой предпросмотр';
  $('inspector').textContent =
    {
      screens: 'Экраны и соседи',
      cat: 'Домашний кот',
      yard: 'Участок',
      tree: 'Новогодняя ёлка',
      style: 'Палитра пейзажа',
      widgets: 'Виджеты',
      weather: 'Пейзаж и погода',
    }[tab] || '';
  if (tab === 'scene') {
    library();
    if (section === 'clothes' && !human(route()?.actor)) section = 'route';
    scene();
  }
  if (tab === 'style') {
    const sets = settings().palettes || [];
    const holder = document.createElement('div');
    pane.innerHTML =
      '<div class="row"><input placeholder="Название палитры" id="paletteName" maxlength="36">' +
      btn('storePalette', '＋ Сохранить') +
      '</div>' +
      (sets.length
        ? '<div class="row">' +
          select('palettes', [['', 'Мои палитры'], ...sets.map((s, i) => [i, s.title])], '') +
          btn('dropPalette', 'Удалить') +
          '</div>'
        : '');
    click('storePalette', () => {
      const title = $('paletteName').value.trim();
      if (!title) return info('Введите название палитры', true);
      patch({
        palettes: [...sets.filter((s) => s.title !== title), { title, theme: copy(settings().theme || {}) }],
      });
      render();
    });
    if (sets.length) {
      val('palettes', (v) => {
        if (v !== '') {
          patch({ theme: copy(sets[+v].theme) });
          render();
          $('palettes').value = v;
        }
      });
      click('dropPalette', () => {
        const v = $('palettes').value;
        if (v !== '') {
          patch({ palettes: sets.filter((_, i) => i !== +v) });
          render();
        }
      });
    }
    pane.appendChild(holder);
    StylePane.render(holder, settings().theme || {}, (v) => patch({ theme: v }, 'theme'));
  }
  if (tab === 'weather') environment();
  if (tab === 'screens') {
    screenPane(pane);
    if(StudioSlots.supports('quiet-bay','landscape'))screenObjects(pane);
  }
  if (tab === 'tree') treePane();
  if (tab === 'yard') yardPane();
  if (tab === 'cat') {
    CatPane.render(pane, win, settings().cat || {}, (v) => patch({ cat: copy(v) }, 'cat'));
    const scenes = catalog.filter((d) => d.id.startsWith('cat_'));
    if (scenes.length) {
      pane.insertAdjacentHTML(
        'beforeend',
        '<hr><strong>Сценарии с котом · ' +
          scenes.length +
          '</strong>' +
          select(
            'catStory',
            scenes.map((d) => [d.id, name(d.id)]),
            scenes[0].id,
          ) +
          btn('catEdit', 'Открыть сценарий'),
      );
      click('catEdit', () => {
        const id = $('catStory').value;
        switchTab('scene');
        choose(id);
        pickTrack(
          Math.max(
            0,
            tracks().findIndex((t) => t.actor === 'cat'),
          ),
        );
      });
    }
  }
  if (tab === 'widgets')
    WidgetPane.render(pane, settings().widgets || {}, (v) => patch({ widgets: copy(v) }, 'widgets'), frame);
  if (tab !== 'scene') $('inspector').insertAdjacentHTML('beforeend', btn('inherit', 'Наследовать', 'small'));
  if (tab !== 'scene')
    click('inherit', () => {
      checkpoint();
      const obj = db[profile] || {};
      for (const k of tab === 'screens'
        ? [
            'neighbours',
            'visitMinutes',
            'neighbourTarget',
            'residentLook',
            'neighbourSuit',
            'visitChoice',
            'cabinColor',
            'decorations',
          ]
        : tab === 'weather'
          ? [
              'view',
              'hour',
              'forecast',
              'festival',
              'lake',
              'season',
              'breeze',
              'snow',
              'wildlife',
              'interactive',
              'aurora',
              'costume',
              'pumpkincount',
              'hallowdecor',
              'haunting',
              'auroramode',
              'latitude',
              'longitude',
              'auroranights',

              'lightning',
              'passes',
              'flashStyle',
              'flashInterval',
              'flashPower',
              'flashBranches',
              'dryMinutes',
              'regrow',
              'skateSeconds',
              'skateLength',
              'traceStrength',
              'frequency',
              'happenings',
            ]
          : tab === 'yard'
            ? Object.keys(yardDefaults)
            : [tab === 'cat' ? 'cat' : tab === 'tree' ? 'ornaments' : tab === 'style' ? 'theme' : 'widgets']) {
        delete obj[k];
        if (obj.project?.appearance) delete obj.project.appearance[k];
      }
      if (obj.project?.appearance && !Object.keys(obj.project.appearance).length)
        delete obj.project.appearance;
      view = {};
      updateView();
      render();
      applyPreview();
    });

    trackBar();
    drawMap();
    tray();
  },
});
let priorView;

function tray() {
  const spec = route(),
    box = $('tray');
  if (tab === 'yard') return yardTray(box);
  if (tab !== 'scene') {
    box.innerHTML =
      '<div class="bar"><strong>Быстрый просмотр</strong><div class="grow"></div>' +
      btn('live', 'Сбросить просмотр') +
      '</div><div class="row">' +
      ['Снегопад', 'Цветение', 'Летнее утро', 'Осенний дождь', 'Северное сияние', 'Хэллоуин']
        .map((v, i) => btn('preset' + i, v))
        .join('') +
      '</div><div class="hint">Кнопки и списки под пейзажем меняют только предпросмотр.</div>';
    [
      [12, 15, 'snow'],
      [4, 14, 'clear'],

      [7, 6, 'clear'],
      [10, 16, 'rain'],
      [1, 22, 'clear'],
      [10, 21, 'clear'],
    ].forEach(([season, hour, forecast], i) =>
      click('preset' + i, () => {
        view = { season, hour, forecast };
        if (i === 4) view.previewAurora = true;
        if (i === 5) view.festival = 'pumpkins';
        updateView();
        applyPreview();
      }),
    );
    click('live', () => {
      view = {};
      updateView();
      applyPreview();
    });

    return;
  }
  box.innerHTML =
    '<div class="bar"><strong>' +
    (spec ? 'Маршрут · ' + spec.points.length : 'Анимация') +
    '</strong><div class="grow"></div><span class="hint">' +
    (spec
      ? 'Клик добавляет точку. Правая кнопка на номере открывает действие.'
      : 'Задайте темп и условия в свойствах.') +
    '</span></div>' +
    (spec
      ? '<div id="strip">' +
        spec.points
          .map(
            (p, i) =>
              '<button class="point ' +
              (i === index ? 'selected' : '') +
              '" data-index="' +
              i +
              '">' +
              (i + 1) +
              ' · ' +
              esc(
                actions[p.action] ||
                  win.BayRigs.models.get(route().actor)?.clips.get(p.action)?.title ||
                  p.action,
              ) +
              (p.event ? ' · ' + esc(win.Props.items[p.event.item]) : '') +
              '<small>' +
              p.x +
              ', ' +
              p.y +
              (p.wait ? ' · ' + p.wait + ' с' : '') +
              '</small></button>',
          )
          .join('') +
        '</div>'
      : '<p class="hint">' + esc(catalog.find((d) => d.id === selected)?.condition) + '</p>');
  box.querySelectorAll('[data-index]').forEach(
    (b) =>
      (b.onclick = () => {
        index = +b.dataset.index;
        section = 'route';
        render();
      }),
  );
  box.querySelector('.selected')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

StudioSlots.extend('stories',{
  inspect({layer:l,block:b,project,setParam,label}){
    const {details,select,field,button}=BlockFields;
      const links=details('Связь историй с объектами',false);
      for (const [key,v] of Object.entries(b.defaults)) if (/^(bind_|group_)/.test(key)) {
        const id=key.slice(key.indexOf('_')+1),orig=key.startsWith('group_');
        const trigger=orig?({lake:'Все истории на озере',resident:'Жители и гости'})[id]:name(id);
        links.append(field(trigger||id,select([['','Свободно'],...project.layers.filter(o=>o.id!==l.id).map(o=>[o.id,label(o)])],l.params?.[key]??v,value=>setParam(l.id,key,value))));
      }
      links.append(button('Открыть маршруты',()=>switchTab('scene')));
    return links;
  },
});

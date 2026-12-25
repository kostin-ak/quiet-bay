'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const studio=require('./isolated-studio.cjs');

studio(async({page:p,temp})=>{
  const click=selector=>p.locator(selector).click();
  const project=()=>p.evaluate(()=>BlockStudio.project());
  const issues=()=>p.evaluate(()=>win.BayComposer.diagnostics.issues);
  const template=async id=>{
    await click('#blockProject');
    await click('[data-template="'+id+'"]');
    assert.deepEqual(await issues(),[],id);
  };
  const drag=async(selector,x1,y1,x2,y2)=>{
    const box=await p.locator(selector).boundingBox();
    const pos=(x,y)=>[box.x+x*box.width/1920,box.y+y*box.height/1080];
    await p.mouse.move(...pos(x1,y1));await p.mouse.down();
    await p.mouse.move(...pos(x2,y2),{steps:4});
    await p.mouse.up();
    await p.waitForTimeout(100);
  };
  const download=async(selector,ext)=>{
    const [item]=await Promise.all([p.waitForEvent('download'),click(selector)]);
    assert.ok(item.suggestedFilename().endsWith(ext));
    const file=path.join(temp,'download-'+Date.now()+ext);
    await item.saveAs(file);assert.ok(fs.statSync(file).size>10);
    return file;
  };
  const load=async file=>{
    await click('#blockFileMenu');
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),click('#blockFiles button:text-is("Открыть архив")')]);
    await p.evaluate(()=>info('Импорт'));
    const [response]=await Promise.all([
      p.waitForResponse(r=>r.url().endsWith('/api/scenes/unpack')),
      chooser.setFiles(file)
    ]);
    assert.ok(response.ok());
    await p.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Загружено'));
  };
  const fire=async(x,y)=>{
    const box=await p.locator('#view').boundingBox();
    await p.mouse.click(box.x+x*box.width/1920,box.y+y*box.height/1080);
  };
  await click('[data-tab=blocks]');
  const check=await p.evaluate(()=>{
    const b=win.BayBlocks, problems=[];
    for(const block of b.records.values()){
      if(block.renderer!=='vector'&&!win.BayEngine.renderers.has(block.renderer))problems.push('Missing '+block.renderer);
      for(const error of win.BlockVector.validate(block))problems.push(block.id+' '+error);
    }
    return {problems,layers:BlockStudio.project().layers.length,diagnostics:win.BayComposer.diagnostics};
  });
  assert.deepEqual(check.problems,[]);
  assert.ok(check.layers>=100);
  assert.deepEqual(check.diagnostics.issues,[]);
  assert.equal(check.diagnostics.cachePixels,0);
  assert.equal(await p.locator('#tabs [data-pack=quiet-bay]:visible').count(),8);
  await click('#blockTest');
  await fire(1116,694);
  await p.waitForFunction(()=>win.BayComposer.plan.items.get('clock-lantern').alpha>.1);
  await click('#blockTest');
  await click('[data-event=bridge-express]');
  const bridge=await download('#pane button:text-is("Скачать .bayevent")','.bayevent');
  await click('#blockFileMenu');
  const bay=await download('#blockFiles button:text-is("Сохранить проект · .bayscene")','.bayscene');
  await template('blank');
  assert.equal(await p.locator('[data-tab=cat]:visible').count(),0);
  await load(bridge);
  assert.equal((await project()).layers.filter(l=>l.block.startsWith('train-')).length,5);
  assert.ok((await project()).layers.some(l=>l.block==='bridge'));
  assert.deepEqual(await issues(),[]);
  await load(bay);
  assert.equal((await project()).layers.length,check.layers);

  await p.selectOption('#screen','0,0');
  await template('orbit');
  await p.selectOption('#screen','1600,0');
  await template('dunes');
  await p.selectOption('#screen','3200,0');
  await template('town');
  await template('blank');
  await click('[data-block=actor-cat]');
  await p.waitForFunction(()=>win.BayComposer.plan.items.has('actor-cat'));
  assert.equal(await p.locator('[data-tab=cat]:visible').count(),1);
  await drag('#blockSurface',960,855,1080,755);
  let layer=(await project()).layers[0];
  assert.ok(Math.abs(layer.x-120)<5&&Math.abs(layer.y+100)<5,'move layer');
  await p.locator('#blockSurface').focus();
  await p.keyboard.press('Control+d');
  assert.equal((await project()).layers.length,2);
  await p.keyboard.press('Control+z');
  assert.equal((await project()).layers.length,1);
  await click('[data-layer=actor-cat] .bb-label');
  await p.selectOption('#blockEffectPreset','move');
  await click('#addBlockEvent');
  await p.waitForFunction(()=>win.BayComposer.plan.signals.length===1);
  await p.locator('#blockScrub').evaluate(n=>{n.value=18;n.dispatchEvent(new Event('input'));});
  const mid=await p.evaluate(()=>win.BayComposer.plan.items.get('actor-cat').values.x);
  assert.ok(Math.abs(mid-layer.x-175)<.01,'move midpoint');
  await click('.bb-record button:text-is("Конец на холсте")');
  await drag('#blockSurface',1430,755,1470,705);
  const act=(await project()).events[0].actions[0];
  assert.ok(Math.abs(act.to.x-layer.x-390)<6&&Math.abs(act.to.y-layer.y+50)<6,'edit keyframe');
  assert.equal(act.from.y,layer.y);
  await click('[aria-label="Снять фиксацию кадра"]');
  await click('[data-layer=actor-cat] .bb-label');
  await click('#inspector button:text-is("Проект")');
  await click('#pane summary:text-is("Условия на этом экране")');
  await p.selectOption('#blockEnv_forecast','rain');
  await p.waitForFunction(()=>win.BayComposer.plan.env.weather==='rain');
  assert.deepEqual(await issues(),[]);
  const [saved]=await Promise.all([
    p.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/api/settings')),
    click('#save')
  ]);
  assert.equal((await saved.json()).installed,true);
  const source=fs.readFileSync(path.join(temp,'installed','settings.local.js'),'utf8');
  const data=JSON.parse(source.trim().slice('window.BaySettings('.length,-2));
  assert.equal(data['0,0'].project.id,'orbit');
  assert.equal(data['1600,0'].project.id,'dunes');
  assert.equal(data['3200,0'].project.events[0].actions[0].to.x,act.to.x);
  assert.equal(data['3200,0'].forecast,'rain');
  assert.equal(data['0,0'].forecast,undefined);
  await p.reload();
  await p.waitForFunction(()=>document.querySelector('#screen').onchange);
  await p.selectOption('#screen','3200,0');
  assert.equal((await project()).layers[0].id,'actor-cat');
  assert.deepEqual(await issues(),[]);
  console.log('Composer OK · templates, click, imports, gestures, timeline, save and reload for three equal-size displays');
}).catch(error=>{console.error(error);process.exitCode=1;});

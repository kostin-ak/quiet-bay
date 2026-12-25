'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const studio=require('./isolated-studio.cjs');
studio(async({page:p,temp})=>{
  const shot=async label=>{if(process.env.QB_SHOTS)await p.screenshot({path:'previews/pack-'+label+'.jpg',quality:90});};
  const get=sel=>p.locator(sel);
  try{
    await p.click('[data-tab=blocks]');
    await p.click('#blockPacks');await p.click('#packNew');
    await shot('create');
    await p.click('#packBuilder [data-group=characters]');
    await get('#packBuilder [data-id=cat] input').check();
    await p.click('#packBuilder [data-page=panels]');
    await p.click('#packAddPanel');
    await p.click('.bp-add-control');
    await get('.bp-edit-item [aria-label="Блок панели"]').selectOption('cabin');
    await get('.bp-edit-item [aria-label="Свойство панели"]').selectOption('windows');
    await p.click('.bp-add-control');
    await get('.bp-edit-item [aria-label="Тип элемента"]').last().selectOption('preset');
    await get('.bp-edit-item [aria-label="Свойство панели"]').last().selectOption('customWood');
    await get('.bp-edit-item').last().locator('select').last().selectOption('true');
    await shot('panel');
    await p.click('#packBuilder [data-page=about]');
    await p.fill('#packName','Управление домом');
    await p.fill('#packId','lakeside');
    const [download]=await Promise.all([p.waitForEvent('download'),p.click('#packDownload')]);
    assert.equal(download.suggestedFilename(),'lakeside.baypack');
    const file=path.join(temp,'lakeside.baypack');
    await download.saveAs(file);
    const open=async()=>{
      await p.click('#blockPacks');
      const [chooser]=await Promise.all([p.waitForEvent('filechooser'),p.click('#packOpen')]);
      await chooser.setFiles(file);
      await p.waitForSelector('#packInstall');
    };
    await open();await shot('review');
    assert.match(await p.innerText('#packReview'),/Управление домом/);
    await p.click('#packInstall');
    await p.waitForSelector('#packLibrary');
    await shot('shelf');
    await get('#packLibrary .bb-group button.primary').first().click();
    const slider=get('[data-panel-property=windows] input[type=number]');
    await slider.fill('0.45');await slider.press('Tab');
    await p.waitForFunction(()=>win.BayComposer.plan.items.get('cabin')?.values.windows===.45);
    await get('.bb-group button').filter({hasText:'Свой цвет дерева'}).first().click();
    await p.waitForFunction(()=>win.BayComposer.plan.items.get('cabin')?.values.customWood);
    await shot('installed');
    assert.equal(await get('#packPanelSelector option[value^="lakeside/"]').count(),1);
    assert.ok(fs.existsSync(path.join(temp,'blocks/local/packs/lakeside.json')));
    await open();await p.click('#packInstall');await p.waitForSelector('#packLibrary');
    assert.equal(await get('#packLibrary .bp-body > .bb-group:not([data-pack=builtin])').count(),1);
    await p.click('#packLibrary .bb-icon');

    // One explicit model, two dependencies and an unrelated model that must stay local.
    const expected=['own_extra','own_guest','own_pet'];
    const models=[...expected,'own_unused'].map(id=>{
      const svg='<svg xmlns="http://www.w3.org/2000/svg" data-id="'+id+'" data-name="Guest" viewBox="0 0 90 60">'+
        '<g data-bone="body" data-pivot="12 15"><rect width="32" height="44" fill="#abc"/></g></svg>';
      fs.writeFileSync(path.join(temp,'characters',id+'.svg'),svg);
      return svg;
    });
    await p.evaluate(models=>{
      for(const svg of models)win.BayRigs.add(win.BayRigs.parse(svg));
      BlockStudio.replace({version:1,id:'visitors',title:'Guests',
        layers:[{id:'pet',block:'actor-cat',params:{item:'own_pet'}},{id:'stories',block:'stories'}],
        rules:{user_visit:{route:{actor:'own_guest',speed:40,points:[{x:12,y:88,action:'walk',wait:0}]}}}});
    },models);
    const sent=[];
    p.on('request',r=>{if(new URL(r.url()).pathname==='/api/packs/export')sent.push(r.postDataJSON());});
    await p.click('#blockPacks');await p.click('#packNew');
    await p.click('#packBuilder [data-group=characters]');
    await p.check('#packBuilder [data-id=own_extra] input');
    await p.click('#packDownload');
    await p.waitForSelector('#packPrivateActors');
    assert.deepEqual(await get('#packPrivateActors [data-model]').evaluateAll(nodes=>nodes.map(n=>n.dataset.model)),expected);
    await p.click('#packPrivateActors button:not(.primary)');
    await p.waitForSelector('#packPrivateActors',{state:'detached'});
    assert.equal(sent.length,0);
    await p.click('#packDownload');
    const [approved]=await Promise.all([p.waitForEvent('download'),p.click('#packPrivateActors button.primary')]);
    assert.deepEqual(sent.map(v=>v.include_characters),[expected]);
    const guests=path.join(temp,'guests.baypack');
    await approved.saveAs(guests);
    const result=await p.evaluate(archive=>BlockFiles.post('packs/unpack',{archive}),fs.readFileSync(guests,'base64'));
    assert.deepEqual(result.characters.map(c=>c.id).filter(k=>k.startsWith('own_')),expected);
    console.log('Collection export, panels, repeat import and private character consent passed');
  }catch(e){
    console.error(await get('#status,.bp-message').allTextContents());
    await shot('failure');throw e;
  }
}).catch(e=>{console.error(e.message);process.exitCode=1;});

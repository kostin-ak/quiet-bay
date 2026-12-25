'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const studio=require('./isolated-studio.cjs');
studio(async({page:p,temp})=>{
  const shot=async label=>{if(process.env.QB_SHOTS)await p.screenshot({path:'previews/web-'+label+'.jpg',quality:92});};
  let requests=[];
  p.on('request',req=>{
    if(req.url().includes('panel-frame.html'))requests.push(new URL(req.url()).search);
  });
  const locate=selector=>p.locator(selector);
  try{
    await p.click('[data-tab=blocks]');
    await p.click('#blockPacks');await p.click('#packNew');
    await locate('[data-id=bay] input').uncheck();
    await p.click('[data-page=panels]');
    await p.click('#packAddWeb');
    await p.click('[data-ext=js]');
    await shot('source');
    assert.match(await locate('textarea.bp-code').inputValue(),/SceneHarbor.bind/);
    await p.click('[data-page=about]');await p.fill('#packName','Панель для бухты');await p.fill('#packId','paneltest');
    const [download]=await Promise.all([p.waitForEvent('download'),p.click('#packDownload')]);
    const file=path.join(temp,'paneltest.baypack');
    await download.saveAs(file);
    await p.click('#blockPacks');
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),p.click('#packOpen')]);
    await chooser.setFiles(file);await p.click('#packInstall');
    await p.click('#packLibrary [data-pack=paneltest] button.primary');
    await p.waitForSelector('#packWebEnable');
    assert.equal(requests.length,0);
    await shot('consent');
    await p.click('#packWebEnable');
    const host=p.frameLocator('iframe.bp-frame');
    await host.locator('#amount').waitFor();
    assert.deepEqual(requests,['']);
    assert.equal(await host.locator('output').innerText(),'100%');
    const panel=p.frames().find(frame=>frame.url().endsWith('/panel-frame.html'));
    assert.equal(await locate('iframe.bp-frame').getAttribute('sandbox'),'allow-scripts');
    assert.ok(await panel.evaluate(()=>window.SceneHarbor===window.QuietBay));
    const keys=await panel.evaluate(()=>[self.origin,document.referrer,Object.keys(QuietBay.values),Object.keys(QuietBay.env)]);
    assert.equal(keys[0],'null');assert.equal(keys[1],'');
    assert.deepEqual(keys[2],['amount']);
    assert.ok(!keys[3].includes('latitude'));
    await host.locator('#amount').fill('0.4');
    await p.waitForFunction(()=>win.BayComposer.plan.items.get('cabin').alpha===.4);
    await shot('running');
    await panel.evaluate(()=>QuietBay.patch({amount:.2,undeclared:5}));
    await p.waitForFunction(()=>document.querySelector('.bp-web-status').textContent.length);
    assert.equal(await p.evaluate(()=>BlockStudio.project().layers.find(v=>v.id==='cabin').opacity),.4);
    await p.click('#packWebStop');
    await p.waitForSelector('#packWebEnable');
    assert.equal(await locate('iframe.bp-frame').count(),0);
    console.log('HTML/CSS/JS panel round trip, consent, opaque origin, scoped API, validation and stop passed');
  }catch(e){
    console.error(await locate('#status,.bp-message,.bp-web-status').allTextContents());
    await shot('fail');throw e;
  }
}).catch(e=>{console.error(e.message);process.exitCode=1;});

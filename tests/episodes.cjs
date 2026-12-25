'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const root=pathToFileURL(path.resolve(__dirname,'../docs/gallery')).href+'/';

(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    const p=await browser.newPage({viewport:{width:1290,height:840},timezoneId:'America/New_York'});
    p.setDefaultTimeout(7500);
    const faults=[];
    p.on('pageerror',e=>faults.push(e.message));
    await p.route(/^https?:/,r=>{faults.push('Remote resource');return r.abort();});
    await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.sharedEpisode=text;}}}));
    await p.goto(root+'index.html?lang=ru&world=rail&episode=green-signal&light=dusk&weather=clear&season=summer#world-fjord');
    const frame=()=>p.frames().find(f=>f.url().startsWith(root+'player/'));
    const loaded=async(world,episode)=>{
      await p.frameLocator('#live-stage iframe').locator('html[data-world="'+world+'"][data-episode="'+episode+'"]').waitFor({state:'attached'});
      return frame();
    };
    const f=await loaded('rail','green-signal');
    await f.waitForFunction(()=>BayComposer.time>.1);
    await p.click('#live-pause');
    await p.waitForTimeout(100);
    const time=await f.evaluate(()=>BayComposer.time);
    await p.waitForTimeout(230);
    assert.equal(await f.evaluate(()=>BayComposer.time),time);
    assert.ok(await f.evaluate(()=>document.body.classList.contains('inspecting')));
    await p.click('#live-focus');
    await f.waitForFunction(()=>!document.body.classList.contains('inspecting'));
    await p.click('#live-pause');
    await f.waitForFunction(t=>BayComposer.time>t,time);
    await p.click('#live-share');
    const link=new URL(await p.evaluate(()=>sharedEpisode));
    assert.equal(link.hostname,'kostin-ak.github.io');
    assert.equal(link.searchParams.get('episode'),'green-signal');
    assert.equal(link.hash,'#world-fjord');
    const catalogue=await p.evaluate(()=>window.harborEpisodes);
    let count=0;
    for(const [world,shows] of Object.entries(catalogue)){
      await p.selectOption('#live-world',world);
      await loaded(world,'');
      for(const [episode,settings] of Object.entries(shows)){
        await p.selectOption('#live-episode',episode);
        const stage=await loaded(world,episode);
        await stage.waitForFunction(()=>BayComposer.time>0.075);
        if(settings.story)await stage.waitForFunction(id=>World.active.includes(id),episode,{timeout:3500})
          .catch(()=>{throw Error('Missing story '+episode);});
        const data=await stage.evaluate(id=>{
          const plan=BayComposer.plan;
          const signal=plan.signals.find(s=>s.event.id===id);
          const s=window.previewState;
          return {issues:BayComposer.diagnostics.issues,world:plan.project.id,month:s.month,light:plan.env.time,
            age:signal?.age,active:signal?.active,holiday:s.holiday,feast:s.feast,festive:s.tree,eggs:s.eggs,fireworks:s.fireworks,
            camera:document.body.classList.contains('inspecting')};
        },episode);
        const label=world+'/'+episode;
        assert.deepEqual(data.issues,[],label);
        assert.equal(data.world,world,label);
        assert.equal(data.camera,!!settings.focus,label);
        assert.equal(data.month,settings.month||{winter:1,spring:4,summer:7,autumn:10}[settings.season||'summer'],label);
        assert.equal(data.light,settings.light||'day',label);
        if(settings.event||Number.isFinite(settings.at))assert.ok(data.active&&data.age>=0,label+' '+JSON.stringify(data));
        if(settings.festival)assert.ok([data.holiday,data.feast].includes(settings.festival),label+' '+JSON.stringify(data));
        count++;
      }
    }
    await p.setViewportSize({width:328,height:630});
    await p.selectOption('#live-world','attic');
    await p.selectOption('#live-episode','cat-wakes');
    await loaded('attic','cat-wakes');
    const modal=p.locator('#live-dialog');
    assert.ok(await modal.evaluate(e=>e.scrollWidth<=e.clientWidth));
    await p.click('#live-share');
    const copied=new URL(await p.evaluate(()=>sharedEpisode));
    assert.equal(copied.searchParams.get('episode'),'cat-wakes');
    await p.click('#live-close');
    await p.waitForFunction(()=>!document.querySelector('#live-stage iframe'));
    assert.deepEqual(faults,[]);
    console.log(count+' gallery episodes, direct links, pause, camera, mobile and iframe cleanup passed.');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

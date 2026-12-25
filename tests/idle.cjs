'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    const p=await browser.newPage({viewport:{width:1200,height:675}});
    const faults=[];
    p.on('pageerror',e=>faults.push(e.message));
    await p.route('**/settings.local.js*',r=>r.fulfill({contentType:'application/javascript',
      body:'window.BaySettings({"*":{"project":{"version":1,"id":"blank","background":"#aabbcc","layers":[]}}});'}));
    await p.route(/^https?:/,r=>r.abort());
    await p.addInitScript(()=>{window.BayStandalone=true;});
    await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    await p.waitForFunction(()=>window.BayComposer?.plan);
    await p.evaluate(()=>{
      window.paints=0;
      const base=BayComposer.motion;
      BayComposer.motion=function(...args){paints++;return base.apply(this,args);};
    });
    const still=async()=>{
      await p.waitForTimeout(140);
      const n=await p.evaluate(()=>paints);
      await p.waitForTimeout(320);
      assert.equal(await p.evaluate(()=>paints),n);
    };
    await still();
    const status=await p.evaluate(()=>{
      window.changeScene=id=>BaySettings({'*':{project:structuredClone(BayBlocks.templates.get(id))}});
      changeScene('orbit');
      return BayComposer.plan.project.id;
    });
    assert.equal(status,'orbit');
    await p.waitForFunction(()=>window.paints>=10,null,{timeout:4000});
    // A settings poll can supply a new object for exactly the same project.
    const before=await p.evaluate(()=>{
      const previous=BayComposer.plan.project;
      const time=BayComposer.time;
      changeScene('orbit');
      wallpaperPropertyListener.applyUserProperties({forecast:{value:'rain'}});
      return {time,stable:BayComposer.plan.project===previous};
    });
    assert.ok(before.time>.1&&before.stable);
    await p.setViewportSize({width:1224,height:690});
    await p.waitForTimeout(100);
    assert.ok(await p.evaluate(()=>BayComposer.time)>before.time);
    await p.evaluate(()=>BaySettings({'*':{project:{version:1,id:'still',layers:[],background:'#001122'}}}));
    await still();
    assert.deepEqual(await p.evaluate(()=>[...document.getElementById('land').getContext('2d').getImageData(10,10,1,1).data]),[0,17,34,255]);
    assert.deepEqual(faults,[]);
    console.log('Static scenes idle, motion resumes, polling and resizes preserve the timeline');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

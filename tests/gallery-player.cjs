'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

const base = pathToFileURL(path.resolve(__dirname,'../docs/gallery/player')).href+'/';
const cases = [
  ['orbit','dusk','clear','station','call-courier'],
  ['reef','night','clouds','lantern','flare'],
  ['town','day','clear','clock-tower','show-clockwork'],
  ['attic','night','rain','cat','cat-wakes'],
  ['rail','dawn','snow','signal','green-signal'],
  ['dunes','dusk','fog','palm-front','rustle'],
  ['bay','dusk','clear','belfry','bell-touch'],
  ['attic','day','storm','lamp','lampshade'],
  ['rail','day','clear','station','station-lights'],
  ['reef','night','storm','fish','shoal-break'],
  ['attic','dawn','fog','turntable','play-record']
];

async function test(browser, [id,light,weather,object,event], index) {
  const page=await browser.newPage({viewport:{width:896,height:504},timezoneId:['Asia/Omsk','Europe/Berlin','America/New_York','Asia/Kathmandu','Pacific/Auckland'][index%5]});
  const requests=[], faults=[];
  page.on('pageerror', e=>faults.push(e.message));
  page.on('requestfailed', r=>faults.push(r.url().slice(base.length)));
  page.on('console', m=>{if(m.type()==='error')faults.push(m.text())});
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(!url.startsWith(base)){faults.push('External resource');return route.abort();}
    requests.push(url.slice(base.length));
    return route.continue();
  });
  await page.goto(base+'index.html?world='+id+'&lang=ru&weather='+weather+'&light='+light);
  assert.deepEqual(faults,[],id);
  await page.waitForFunction(id=>document.documentElement.dataset.world===id && BayComposer.time>0.1,id,{timeout:6500})
    .catch(async err=>{throw Error([id, err.message,await page.locator('body').innerText(),...faults].join(' · '))});
  const view=await page.evaluate(layer=>{
    const plan=BayComposer.plan;
    const source=plan.items.get(layer);
    const [x,y,w,h]=source.block.bounds, [px,py]=BayBlocks.point(source.matrix,x+w/2,y+h/2);
    return {
      point:[px/1920*innerWidth,py/1080*innerHeight],
      visible:source.visible,
      id:plan.project.id,light:plan.env.time,weather:plan.env.weather,errors:BayComposer.diagnostics.issues,
      widgets:document.querySelectorAll('.widget:not([hidden])').length,
      time:BayComposer.time,actors:typeof World!=='undefined',scripts:[...BayBlocks.templates.keys()],
    };
  },object);
  assert.deepEqual(view.errors,[],id);
  assert.equal(view.id,id);
  assert.equal(view.weather,weather,id);
  assert.equal(view.light,light,id);
  assert.equal(view.visible,true,id);
  assert.equal(view.actors,id==='bay',id);
  assert.deepEqual(view.scripts,[id]);
  assert.ok(requests.length<=6 && !requests.some(name=>/local\.js|studio|\.baypack|character-downloads/.test(name)),id+' '+requests.join(', '));
  await page.mouse.click(...view.point);
  await page.waitForFunction(({event,prev})=>BayComposer.plan.signals.some(s=>s.event.id===event&&s.active&&s.start>=prev),{event,prev:view.time},{timeout:2000});
  assert.deepEqual(faults,[],id);
  assert.deepEqual(await page.evaluate(()=>BayComposer.diagnostics.issues),[],id);
  await page.close();
  console.log(id,light,weather,event,'OK');
}

(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    for(const [index,c] of cases.entries())await test(browser,c,index);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

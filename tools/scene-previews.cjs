'use strict';
const { chromium }=require('playwright-core');
const path=require('node:path'),fs=require('node:fs');
const { pathToFileURL }=require('node:url');
async function scenePage(browser, width=960) {
  const page=await browser.newPage({viewport:{width,height:width*9/16}, timezoneId:'Asia/Omsk'});
  const faults=[];
  page.on('pageerror',e=>faults.push(e.message));
  await page.route('**/settings.local.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.BaySettings({});'}));
  await page.route('https://**',r=>r.abort());
  await page.goto(pathToFileURL(path.resolve(__dirname,'..','index.html')).href+'?editor=1&season=7&forecast=clear&hour=15&time=false&date=false&weather=false&spectrum=false');
  return async function capture(file, options){
    const diagnostics=await page.evaluate(async opts=>{
      const {id,season=7,hour=15,forecast='clear',festival='none',event,zoom,layer,scene}=opts;
      const data=BayBlocks.templates.get(id);
      if(!data) throw Error('Missing template '+id);
      BayEditor.set({project:data,view:'normal',forecast,season,hour,festival},scene||null);
      if(Number.isFinite(opts.seconds)) BayEditor.time(opts.seconds);
      if (event) BayComposer.play(event);
      if (zoom) BayEditor.camera(...zoom);else BayEditor.camera(1,0,0);
      if(layer) {
        const e=BayComposer.plan.items.get(layer);
        if(!e) throw Error('Missing layer '+layer);
        const [l,t,w,h]=e.block.bounds;
        const [x,y]=BayBlocks.point(e.matrix,l+w/2,t+h/2);
        const z=opts.scale||3;
        BayEditor.camera(z,(.5-x/1920)*z,(.5-y/1080)*z);
      }
      await new Promise(resolve=>setTimeout(resolve,opts.wait??450));
      return BayComposer.diagnostics;
    },options);
    if(faults.length||diagnostics.issues.length) throw Error(JSON.stringify([...faults,...diagnostics.issues]));
    fs.mkdirSync(path.dirname(file),{recursive:true});
    await page.screenshot({path:file,type:'jpeg',quality:92,omitBackground:false});
  };
}
module.exports={scenePage};
if (require.main===module) (async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    const capture=await scenePage(browser,576);
    for(const id of process.argv.slice(2).length?process.argv.slice(2):['bay','orbit','dunes','town','rail','reef','attic'])
      await capture('studio/blocks/covers/'+id+'.jpg', {id,...({
        bay:{season:12,hour:17,forecast:'snow',festival:'winter'},
        rail:{season:7,hour:21.75,seconds:0},
        attic:{season:10,hour:19,forecast:'rain'},
        reef:{season:7,hour:13,seconds:1}
      })[id]});
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

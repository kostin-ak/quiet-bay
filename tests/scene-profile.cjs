// npm run profile:scenes -- [template ...]. No live weather, personal settings or screen capture.
'use strict';
const {chromium}=require('playwright-core');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu']});
  try {
    const p=await browser.newPage({viewport:{width:1920,height:1080},timezoneId:'Asia/Omsk'});
    const faults=[];
    p.on('pageerror',err=>faults.push(err.message));
    await p.route('**/settings.local.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.BaySettings({});'}));
    await p.route(/^https?:/,r=>r.abort());
    await p.addInitScript(()=>{
      let seed=147;
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    });
    const target=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
    await p.goto(target+'?editor=1&season=7&forecast=clouds&hour=15');
    const chosen=process.argv.slice(2);
    const list=chosen.length?chosen:['stock',...await p.evaluate(()=>[...BayBlocks.templates.keys()])];
    console.log('1920x1080 · 24 FPS · ms spent in the motion callback, including canvas submission');
    console.log('scene        frames/s  median   p95   cache (MP)    passes');
    for(const id of list) {
      const row=await p.evaluate(async name=>{
        const project=name==='stock'?null:BayBlocks.templates.get(name);
        if(name!=='stock'&&!project)throw Error('Missing template '+name);
        const setup={project,view:'normal',season:7,hour:15,forecast:'clouds',interactive:true};
        BayEditor.set(setup,name==='stock'||name==='bay'?'train':null);
        const samples=[], original=BayComposer.motion;
        let begin,finish;
        const measurements=new Promise(resolve=>{
          BayComposer.motion=function(...args){
            const start=performance.now();
            const r=original.apply(this,args);
            const end=performance.now();
            if(args[3]<=0)return r;
            if(samples.length===18)begin=start;
            samples.push(end-start);
            if(samples.length>=90){finish=start;BayComposer.motion=original;resolve();}
            return r;
          };
        });
        await Promise.race([measurements,new Promise((_,reject)=>setTimeout(()=>reject(Error(name+' frame timeout')),16000))]);
        const sort=samples.slice(18).sort((a,b)=>a-b);
        const percentile=p=>sort[Math.floor(sort.length*p)];
        return {fps:(sort.length-1)*1000/(finish-begin),median:percentile(.5),p95:percentile(.95),...BayComposer.diagnostics};
      },id);
      assert.deepEqual(row.issues,[],id);
      assert.deepEqual(faults,[],id);
      console.log([id.padEnd(12),row.fps.toFixed(1),row.median.toFixed(2),row.p95.toFixed(2),(row.cachePixels/1e6).toFixed(2),row.animated].join('     '));
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

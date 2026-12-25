'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright-core');

// A clean Studio instance with a second display and no connection to the installed wallpaper.
module.exports = async function isolatedStudio(run, {width=1480,height=900,prepare,omit=[]}={}) {
  const root=path.resolve(__dirname,'..');
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'bay-composer-'));
  for(const name of ['src','content','scenarios','studio','characters','blocks','index.html','project.json','preview.jpg','NOTICE','LICENSE','manager.pyw']) {
    fs.cpSync(path.join(root,name),path.join(temp,name),{
      recursive:true,filter:f=>!['__pycache__','local',...omit].includes(path.basename(f))
    });
  }
  if (prepare) await prepare(temp);
  fs.mkdirSync(path.join(temp,'installed'));
  fs.writeFileSync(path.join(temp,'installed','.quiet-bay'),'');
  fs.writeFileSync(path.join(temp,'settings.local.js'),'window.BaySettings({});');
  const script="import runpy;from pathlib import Path;make=runpy.run_path('manager.pyw')['make_server'];"+
    "make.__globals__['monitors']=lambda:[dict(id=f'{i*1600},0',label=f'Screen {i+1}',width=1600,height=900) for i in range(3)];"+
    "s=make(Path.cwd(),Path.cwd()/'installed');print(s.panel_url,flush=True);s.serve_forever()";
  let browser,server;
  try {
    server=spawn('python',['-B','-u','-c',script],{cwd:temp,windowsHide:true});
    server.stderr.pipe(process.stderr);
    const url=await new Promise((resolve,reject)=>{
      server.stdout.once('data',data=>resolve(String(data).trim()));
      server.once('error',reject);server.once('exit',()=>reject(Error('Studio exited')));
    });
    browser=await chromium.launch({channel:'msedge'});
    const page=await browser.newPage({viewport:{width,height},timezoneId:'Asia/Omsk',acceptDownloads:true});
    page.setDefaultTimeout(16000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message,e.stack?.split('\n').slice(1,3).map(s=>s.split('?')[0]));});
    page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+new URL(r.url()).pathname);});
    await page.route('https://**',r=>r.abort());
    await page.goto(url);
    await page.waitForFunction(()=>window.BlockStudio&&typeof win!=='undefined'&&win?.BayComposer?.plan&&
      document.getElementById('screen')?.onchange && document.querySelector('[data-tab=blocks]')?.onclick);
    await run({page,errors,temp,browser});
    if(errors.length) throw Error(errors.join('\n'));
  }finally{
    await browser?.close();
    if(server?.exitCode===null){
      const ended=new Promise(resolve=>server.once('close',resolve));
      server.kill();await ended;
    }
    fs.rmSync(temp,{recursive:true,force:true,maxRetries:5,retryDelay:120});
  }
};

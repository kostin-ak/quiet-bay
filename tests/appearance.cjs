'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const studio=require('./isolated-studio.cjs');

studio(async({page:p,temp})=>{
  const appearance=()=>p.evaluate(()=>BlockStudio.project().appearance);
  const inspect=async()=>{
    await p.click('[data-tab=blocks]');
    await p.evaluate(()=>BlockStudio.choose(null));
  };
  await inspect();
  await p.evaluate(()=>patch({
    cat:{name:'PRIVATE_NAME',breed:'fold',colors:{fur:'#ffffff'}},
    theme:{preset:'copper',water:'#192b4a'},
    ornaments:{mode:'always',top:'bow'},
    gardenStyle:'roots',
    widgets:{caption:'PRIVATE_NOTE',eventtitle:'PRIVATE_EVENT',timex:71,seconds:true},
  }));
  for (const group of ['cat','theme','ornaments','yard','widgets'])
    await p.locator('#appearance-'+group).check();
  const design=await appearance();
  assert.equal(design.cat.breed,'fold');
  assert.equal(design.cat.colors.fur,'#ffffff');
  assert.equal(design.ornaments.top,'bow');
  assert.equal(design.theme.preset,'copper');
  assert.equal(design.widgets.timex,71);
  assert.equal(design.gardenStyle,'roots');
  assert.doesNotMatch(JSON.stringify(design),/PRIVATE_/);
  await p.click('[data-tab=cat]');
  await p.selectOption('.cat-pane [name=breed]','mainecoon');
  assert.equal((await appearance()).cat.breed,'mainecoon');
  const current=await p.evaluate(()=>({
    name:settings().cat.name, local:db[profile].cat.breed,
    displayed:win.BayBlocks.appearance({...db[profile]}).cat.breed,
  }));
  assert.deepEqual(current,{name:'PRIVATE_NAME',local:'fold',displayed:'mainecoon'});
  await inspect();
  await p.click('#blockFileMenu');
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#blockFiles button:has-text(".bayscene")')]);
  const archive=path.join(temp,'appearance.bayscene');
  await file.saveAs(archive);
  const project=execFileSync('python',['-B','-c',
    'import sys,zipfile;sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read("scene.json"))',archive],
    {cwd:temp,windowsHide:true,encoding:'utf8'});
  assert.doesNotMatch(project,/PRIVATE_/);
  assert.deepEqual(JSON.parse(project).appearance, await appearance());
  await p.selectOption('#screen','1600,0');
  await inspect();
  await p.uncheck('#appearance-cat');
  assert.equal((await appearance()).cat,undefined);
  assert.equal(await p.evaluate(()=>settings().cat.breed),'fold');
  await p.selectOption('#screen','0,0');
  assert.equal((await appearance()).cat.breed,'mainecoon');
  await p.click('[data-tab=cat]');
  await p.click('#inherit');
  // No local project yet, so the common project remains untouched.
  assert.equal((await appearance()).cat.breed,'mainecoon');
  await inspect();
  await p.evaluate(()=>BlockStudio.change(p=>{p.title='Local copy';}));
  await p.click('[data-tab=cat]');
  await p.click('#inherit');
  assert.equal((await appearance()).cat,undefined);
  await p.click('#save');
  await p.waitForFunction(()=>!busy&&!dirty());
  const saved=await p.evaluate(async()=>(await request()).settings);
  assert.equal(saved['*'].project.appearance.cat.breed,'mainecoon');
  assert.equal(saved['*'].cat.name,'PRIVATE_NAME');
  assert.equal(saved['0,0'].project.appearance.cat,undefined);
  assert.equal(saved['1600,0'].project.appearance.cat,undefined);
  console.log('Optional scene appearance, panel edits, export privacy, display inheritance and reset passed');
}).catch(e=>{console.error(e);process.exitCode=1;});

'use strict';
const assert=require('node:assert/strict');
const studio=require('./isolated-studio.cjs');

// The optional Studio integration for the lake can be taken out without
// removing the block editor, timeline, hotkeys or other packs.
studio(async ({page:p})=>{
  assert.equal(await p.locator('#tabs [data-pack]').count(),0);
  assert.ok(await p.locator('#panel').isHidden());
  await p.click('#blockProject');
  await p.click('[data-template="reef"]');
  await p.waitForFunction(()=>win.BayComposer.plan.project.id==='reef');
  assert.deepEqual(await p.evaluate(()=>win.BayComposer.diagnostics.issues),[]);
  assert.equal(await p.locator('#tabs [data-tab="blocks"].active').count(),1);
  await p.selectOption('#blockEffectPreset','move');
  await p.click('#addBlockEvent');
  await p.waitForSelector('#blockScrub');
  await p.keyboard.press('Escape');
  await p.keyboard.press('b');
  await p.click('#zoom');
  assert.ok(await p.evaluate(()=>zoom>1));
  await p.click('#save');
  await p.waitForFunction(()=>document.getElementById('status').textContent.includes('Применено'));
  await p.reload();
  await p.waitForFunction(()=>typeof win!=='undefined' && win?.BayComposer?.plan.project.id==='reef');
  assert.equal(await p.locator('#tabs [data-pack]').count(),0);
  assert.equal(await p.evaluate(()=>BlockStudio.project().events.length),9);
  console.log('Studio opens, edits, zooms and reloads a reef project with the bay tools omitted.');
},{omit:['quiet-bay.baypack']}).catch(e=>{console.error(e);process.exitCode=1;});

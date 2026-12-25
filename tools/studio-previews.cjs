'use strict';
// Capture the editor with three synthetic displays, no personal assets or account.
const studio=require('../tests/isolated-studio.cjs');
const assert=require('node:assert/strict');

studio(async({page})=>{
  const change=async id=>{
    await page.click('#blockProject');
    await page.click('[data-template="'+id+'"]');
    await page.waitForFunction(id=>win.BayComposer.plan.project.id===id,id);
  };
  const capture=async name=>{
    await page.waitForTimeout(600);
    assert.deepEqual(await page.evaluate(()=>win.BayComposer.diagnostics.issues),[]);
    await page.screenshot({path:'docs/images/studio-'+name+'.jpg',quality:94});
  };
  await page.click('[data-tab=blocks]');
  await change('rail');
  await page.selectOption('#month','9');
  await page.selectOption('#hour','19');
  await page.selectOption('#sky','clear');
  await page.evaluate(()=>BlockStudio.choose('express'));
  await page.waitForSelector('#railPane');
  await capture('rail');
  await change('reef');
  await page.selectOption('#month','7');
  await page.selectOption('#hour','15');
  await page.evaluate(()=>BlockStudio.choose('lantern'));
  await page.click('#blockCatalog');
  await capture('reef');
  await page.click('#blockProject');
  await capture('worlds');
},{width:1536,height:940}).catch(err=>{console.error(err);process.exitCode=1;});

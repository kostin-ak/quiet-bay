'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const data = require('../content/worlds/rail.cjs');
const root = path.resolve(__dirname, '..');
const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'rail-interlock-check-'));
const pack = String.raw`
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZipFile
from studio.blockpack import dependencies, pack_wallpaper

root = Path.cwd()
data = json.load(sys.stdin.buffer)
blocks = {block['id']: block for block in data['blocks']}
scene = data['scene']
for key in dependencies(scene) - blocks.keys():
    with ZipFile(root / 'blocks/library' / (key + '.bayblock')) as archive:
        blocks[key] = json.loads(archive.read('block.json'))
with ZipFile(BytesIO(pack_wallpaper(root, scene, {}, list(blocks.values())))) as archive:
    archive.extractall(sys.argv[1])
`;

async function check(frame) {
  await frame.evaluate(({ scene }) => {
    BayEditor.set({ project: scene, forecast: 'clear', season: 8, hour: 12, view: 'normal', interactive: true }, '', 0);
    BayEditor.time(0);
  }, data);
  await frame.waitForFunction(() => BayComposer.plan.project.id === 'rail');
  const results = await frame.evaluate(() => {
    const active = BayComposer.plan;
    const s = active.items.get('express').state;
    const real = Object.getPrototypeOf(s);
    const plan = BayBlocks.build(active.project, real);
    const history = new Map(), errors = [];
    const error = (item, message) => errors.push(`${item.id}: ${message}`);
    const ids = ['express','night-train','steam-train','freight-train'];
    let click = 0;
    function advance(t, pressed = false) {
      const scope = BlockVector.scope(real, t, 1/30);
      if (pressed) click++;
      BayBlocks.trigger(plan, t, scope, history, { click, inside: e => e?.item.id === 'signal-input' && e.visible }, error);
      BayBlocks.update(plan, t, scope, error, !plan.items.get('express').values);
      return Object.fromEntries(ids.map(id => {
        const {visible,values,alpha} = plan.items.get(id);
        return [id,{ position: values.progress, visible, alpha }];
      }));
    }
    const spans = {}, collisions = [], fades = [], jumps = [];
    const probes = new Set([0,19,24,31,33,38,45,70,84,114,133,137,147]);
    function onRails(item) { return item.visible && item.position > .012 && item.position < .988; }
    let previous;
    for (let i=0;i<=1470;i++) {
      const t=i/10, pose=advance(t);
      if (probes.has(t)) spans[t] = Object.fromEntries(ids.map(id=>[id, Number(pose[id].position.toFixed(3))]));
      if (onRails(pose.express) && onRails(pose['freight-train'])) collisions.push(['main',t]);
      if (onRails(pose['night-train']) && onRails(pose['steam-train'])) collisions.push(['distant',t]);
      for (const id of ids) {
        if (pose[id].visible && pose[id].alpha !== 1) fades.push([id,t]);
        if (previous && (onRails(previous[id]) || onRails(pose[id])) && Math.abs(previous[id].position-pose[id].position) > .035) jumps.push([id,t]);
      }
      previous=pose;
    }
    history.clear();
    advance(0);
    const clicked=advance(16,true);
    const middle=advance(21);
    const repeated=advance(21,true);
    const chronological = [clicked.express.position,middle.express.position,repeated.express.position,history.get('green-signal').start];
    const whileAuto = advance(39).express.position, atRelease = advance(46).express.position;
    advance(53);
    advance(55,true);
    const nextClick = history.get('green-signal').start;
    return { spans, collisions, fades, jumps, chronological, whileAuto, atRelease, nextClick, errors };
  });
  assert.deepEqual(results.errors, []);
  assert.deepEqual(results.collisions, []);
  assert.deepEqual(results.fades, []);
  assert.deepEqual(results.jumps, []);
  assert.equal(results.spans[0].express, .49);
  assert.equal(results.spans[19].express, .49);
  assert.ok(results.spans[24].express > .49);
  assert.equal(results.spans[31].express, 1);
  assert.ok(results.spans[33].express < results.spans[38].express && results.spans[38].express < .49);
  assert.equal(results.spans[45].express, .49);
  assert.ok(results.spans[70]['steam-train'] > .3 && results.spans[84]['night-train'] < .37);
  assert.ok(results.spans[114]['freight-train'] > .4 && results.spans[133].express < .49);
  assert.equal(results.spans[137].express, .49);
  assert.deepEqual(results.spans[147], results.spans[0]);
  assert.ok(results.chronological[1] > .49);
  assert.equal(results.chronological[1], results.chronological[2]);
  assert.equal(results.chronological[3], 16);
  assert.equal(results.whileAuto, .49);
  assert.equal(results.atRelease, .49);
  assert.equal(results.nextClick, 55);

  const edgePixels = await frame.evaluate(() => {
    const c = document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    c.canvas.width=1920; c.canvas.height=1080;
    function measure(id,t){
      BayEditor.time(t);
      const e=BayComposer.plan.items.get(id);
      c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,1920,1080);
      if (e.visible) {
        c.transform(...e.matrix);
        Railway.paint(c,e.state,t,e);
      }
      const data=c.getImageData(0,640,1920,440).data;
      let n=0,left=1920,right=-1;
      for(let i=3;i<data.length;i+=4) if (data[i]>35) {
        const x=((i-3)/4)%1920;
        n++; left=Math.min(left,x); right=Math.max(right,x);
      }
      return { t,n,left,right };
    }
    return {
      express:[31.5,32.5,33.6,35].map(t=>measure('express',t)),
      night:[62.2,78.95,79.7,81.7].map(t=>measure('night-train',t)),
      steam:[62.6,64.1,65,78.3].map(t=>measure('steam-train',t)),
      freight:[104.2,104.6,105.6,107.6,124.8].map(t=>measure('freight-train',t)),
      freightClear:[104.2,124.4,125.3].map(t=>measure('express',t)),
    };
  });
  for (const id of ['express','night','steam','freight']) {
    const movement = edgePixels[id].filter(pose=>pose.n);
    const west = id === 'night' || id === 'freight';
    assert.equal(movement.length,2,`${id} has two visible entry samples: ${JSON.stringify(edgePixels[id])}`);
    assert.ok(west ? movement[0].left>1740 && movement[1].left<movement[0].left : movement[0].right<180 && movement[1].right>movement[0].right,
      `${id} enters from its designated edge: ${JSON.stringify(movement)}`);
  }
  assert.deepEqual(edgePixels.freightClear.map(pose=>pose.n), [0,0,0], 'express clears the main track during the freight crossing');

  const precipitation = await frame.evaluate(() => {
    const nodes = BayComposer.plan.items.get('weather').block.nodes;
    const streak = nodes[1].children.find(node=>node.type==='line');
    const coordinates = ['x1','y1','x2','y2'].map(key=>BlockExpressions.compile(streak[key].slice(1)));
    return [-190,190].map(cross=>{
      const poses = [];
      for (let frame=0;frame<=800;frame++) {
        poses.push(coordinates.map(read=>read({index:2,cross,time:frame/40,speed:550})));
      }
      let horizontal = 0, vertical = 0;
      const inside = (a,b,edge) => Math.max(a,b)>=0 && Math.min(a,b)<edge;
      for (let i=1;i<poses.length;i++) {
        const [x0,y0,tipX0,tipY0] = poses[i-1], [x1,y1,tipX1,tipY1] = poses[i];
        if (Math.abs(x1-x0)>1000 && !inside(x0,tipX0,1920) && !inside(x1,tipX1,1920)) horizontal++;
        if (Math.abs(y1-y0)>500 && !inside(y0,tipY0,1080) && !inside(y1,tipY1,1080)) vertical++;
      }
      return { cross, horizontal, vertical, direction:Math.sign(poses[1][0]-poses[0][0]) };
    });
  });
  for (const { cross, horizontal, vertical, direction } of precipitation) {
    assert.equal(direction,Math.sign(cross));
    assert.ok(horizontal>=1 && vertical>=10,`rain remains outside the viewport during wraps at crosswind ${cross}`);
  }
  await frame.evaluate(() => { document.body.classList.remove('edit'); BayEditor.time(0); });
  const clickAtSignal = () => frame.evaluate(() => {
    const position = {button:0,clientX:1630/1920*innerWidth,clientY:735/1080*innerHeight};
    window.dispatchEvent(new PointerEvent('pointerdown', position));
    window.dispatchEvent(new PointerEvent('pointerup', position));
    BayEditor.time(BayComposer.time);
  });
  await clickAtSignal();
  await frame.waitForFunction(() => !BayComposer.plan.items.get('signal-input').visible);
  await frame.evaluate(() => BayEditor.time(4));
  const position = await frame.evaluate(() => BayComposer.plan.items.get('express').values.progress);
  await clickAtSignal();
  await frame.evaluate(() => BayEditor.time(4));
  assert.equal(await frame.evaluate(() => BayComposer.plan.items.get('express').values.progress), position);
  await frame.evaluate(() => BayEditor.time(11.9));
  assert.ok(await frame.evaluate(() => BayComposer.plan.items.get('express').values.progress > 0 && BayComposer.plan.items.get('express').values.progress < .49));
  assert.deepEqual(await frame.evaluate(() => BayComposer.diagnostics.issues), []);
  console.log('Fjord: 147-second schedule, opposing traffic, track edges, repeat signal clicks and both wind directions passed.');
}

(async () => {
  let browser;
  try {
    const result = spawnSync('python', ['-B','-c',pack,sandbox],{cwd:root,input:Buffer.from(JSON.stringify(data),'utf8'),encoding:'utf8'});
    assert.equal(result.status,0,result.stderr);
    browser = await chromium.launch({channel:'msedge',headless:true});
    const page = await browser.newPage({viewport:{width:1440,height:810}});
    await page.route(/https?:\/\//,route=>route.abort());
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(pathToFileURL(path.join(sandbox,'index.html')).href+'?rail-test=1');
    await page.waitForFunction(()=>window.BayEditor);
    await check(page);
    assert.deepEqual(errors,[]);
  } finally {
    await browser?.close();
    const resolved = fs.realpathSync(sandbox);
    if(path.dirname(resolved)===fs.realpathSync(os.tmpdir()) && path.basename(resolved).startsWith('rail-interlock-check-')) {
      fs.rmSync(resolved,{recursive:true,force:true});
    }
  }
})().catch(error=>{ console.error(error); process.exitCode=1; });

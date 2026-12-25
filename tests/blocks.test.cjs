'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');

function setup(){
  const env=vm.createContext({window:{}});
  for(const name of ['expressions','vector','model']){
    const file=require.resolve('../src/blocks/'+name+'.js');
    vm.runInContext(fs.readFileSync(file,'utf8'),env,{filename:file});
  }
  const b=env.window.BayBlocks;
  const block={version:1,id:'tile',phase:'land',renderer:'vector',bounds:[20,40,120,80],
    defaults:{shade:'#001122',amount:3},variants:[{when:{season:['winter']},set:{amount:4}}]};
  b.load({blocks:[block]});
  const state={date:new Date(2026,0,5,21,30),night:.9,dusk:0,kind:'snow',month:1,
    holiday:'none',feast:'star',temp:-8,wind:7,frozen:true,ground:.6};
  const history=new Map();
  function frame(plan,time,options={}){
    const scope={hour:21,time,snow:1,...options.scope};
    const fail=(item,msg)=>assert.fail(item.id+' · '+msg);
    b.trigger(plan,time,scope,history,{click:0,active:[],...options},fail);
    b.update(plan,time,scope,fail,true);
    if(!options.preview)b.perform(plan,options.handlers||new Map(),{time,delta:.05},fail);
    return plan.entries[0].values;
  }
  return {b,block,state,frame};
}

test('Combined calendar, snow, ice, local time and manual settings have stable precedence',()=>{
  const {b,state,block}=setup(),env=b.climate(state);
  assert.ok(b.matches({season:['winter'],weather:['snow'],holiday:['star'],temp:[-15,-2],hours:[19,5],
    ground:[.1,.8],weekday:[1],frozen:[true],month:[1]},env));
  assert.equal(b.matches({hours:[16,21.5]},env),false);
  assert.equal(b.matches({temp:[-5,1]},env),false);
  assert.equal(b.resolve(block,{},env).amount,4);
  assert.equal(b.resolve(block,{params:{useVariants:false}},env).amount,3);
  assert.equal(b.resolve(block,{params:{amount:6}},env).amount,6);
  assert.equal(b.resolve(block,{params:{amount:7},variants:[{when:{time:['night']},set:{amount:8}}]},env).amount,8);
});

test('Hierarchy works out of order. Mirror and rotation invert; a hidden parent hides a child',()=>{
  const {b,state,frame}=setup();
  const project={layers:[{id:'door',block:'tile',parent:'base',x:10,y:-22,opacity:.8},
    {id:'base',block:'tile',x:31,rotation:62,scaleX:-2.3,scaleY:1.75,opacity:.5}]};
  const plan=b.build(project,state);
  frame(plan,0);
  const child=plan.items.get('door');
  const xy=b.point(child.inverse,...b.point(child.matrix,45,87));
  assert.ok(Math.abs(xy[0]-45)<1e-8&&Math.abs(xy[1]-87)<1e-8);
  assert.equal(child.alpha,.4);
  project.layers[1].visible=false;
  const second=b.build(project,state);
  frame(second,0); assert.equal(second.entries[0].visible,false);
  project.layers[1].parent='door';
  const loop=b.build(project,state);frame(loop,0);
  assert.ok(loop.issues.length);
});

test('Time clips interpolate, respect formula gates, and return to rest',()=>{
  const {b,state,frame}=setup();
  const plan=b.build({layers:[{id:'key',block:'tile'}],events:[{
    id:'glow',trigger:'timer',interval:18,duration:4,offset:1,condition:'snow > 0',
    actions:[{target:'key',from:{x:10,shade:'#0000ff'},to:{x:30,shade:'#ff0000'},
      script:{y:'age + 100 * progress'}}],
  }]},state);
  const v=frame(plan,3);
  assert.equal(v.x,20);assert.equal(v.shade,'#800080');assert.equal(v.y,52);
  assert.equal(frame(plan,8).x,0);
  assert.equal(frame(plan,21).x,20);
  assert.equal(frame(plan,21,{scope:{snow:0}}).x,0);
});

test('Pointer, hour, weather and scenario starts fire once. Scrubbing has no side effects',()=>{
  const {b,state,frame}=setup();
  const triggers=['click','enter','hour','weather','scenario'];
  const project={layers:[{id:'key',block:'tile'}],events:triggers.map(trigger=>({
    id:trigger,trigger,source:trigger==='scenario'?'walk':'key',duration:1,
    actions:[{target:'key',command:'record'}],
  }))};
  const calls=[];
  const h=new Map([['record',({event})=>calls.push(event.id)]]);
  const plan=b.build(project,state);
  frame(plan,0,{handlers:h,inside:()=>false});
  frame(plan,.1,{handlers:h,preview:{id:'click',age:.2}});
  assert.equal(calls.length,0);
  const opt={handlers:h,inside:()=>true,click:1,scope:{hour:22},active:['walk']};
  const wet=b.build(project,{...state,kind:'rain'});
  frame(wet,1,opt);frame(wet,1.3,opt);
  assert.deepEqual(calls,triggers);
  frame(wet,2,{...opt,click:2});
  assert.deepEqual(calls.slice(5),['click']);
});

test('A weather-dependent command cannot shift another command’s execution history',()=>{
  const {b,state,frame}=setup();
  const project={layers:[{id:'key',block:'tile'}],events:['extra','main'].map((id,i)=>({
    id,trigger:'load',when:i?{}:{weather:['rain']},duration:10,
    actions:[{target:'key',command:'stamp'}],
  }))};
  const calls=[];
  const handlers=new Map([['stamp',({event})=>calls.push(event.id)]]);
  frame(b.build(project,state),0,{handlers});
  frame(b.build(project,{...state,kind:'rain'}),1,{handlers});
  assert.deepEqual(calls,['main','extra']);
});

test('Categorical pulses have a visible middle and steps hold their original state',()=>{
  const {b,state,frame}=setup();
  const plan=b.build({layers:[{id:'key',block:'tile'}],events:[{
    id:'light',trigger:'load',duration:4,actions:[
      {target:'key',from:{visible:true,mode:'on'},to:{visible:false,mode:'off'},ease:'pulse'},
      {target:'key',from:{sign:'A'},to:{sign:'B'},ease:'step'},
    ],
  }]},state);
  const mid=frame(plan,2.1);
  assert.equal(mid.mode,'off');
  assert.equal(mid.visible,false);
  assert.equal(mid.sign,'A');
  assert.equal(frame(plan,3.8).mode,'on');
  assert.equal(frame(plan,4).sign,'B');
});
test('Bounding boxes match the four corners after reflection and rotation',()=>{
  const {b}=setup(),bounds=[10,20,110,92];
  for(const angle of [0,45,90,120,190,-38]){
    const m=b.matrix(bounds,{rotation:angle,scaleX:-1.43,scaleY:.8,y:-34});
    const result=b.box(m,bounds),corners=b.corners(m,bounds);
    for(let i=0;i<4;i++){
      const expected=(i<2?Math.min:Math.max)(...corners.map(p=>p[i%2]));
      assert.ok(Math.abs(result[i]-expected)<1e-8);
    }
  }
});

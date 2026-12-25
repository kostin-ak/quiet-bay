'use strict';
// Extra verbs for scenes that opt into the inhabitants, inventory or tracks modules.
(() => {
  const B=BayBlocks,n=B.number;
  function location(entry,args,destination) {
    const [left,top,w,h]=entry.block.bounds;
    const x=left+w*n(args.anchorX,.5,-10,10);
    const y=top+h*n(args.anchorY,1,-10,10);
    const [a,b]=B.point(entry.matrix,x,y);
    return destination?.inverse ? B.point(destination.inverse,a,b) : [a,b];
  }
  function trail({entry,action,memo,state,event}) {
    const layer=BayComposer.first('tracks');
    if(!layer || !state.happenings)return;
    const args=action.args||{};
    const [x,y]=location(entry,args,layer);
    const kind=args.kind||'boot';
    const segment=Imprints.preset(kind)?.mode==='segment';
    if(memo.x==null){memo.x=x;memo.y=y;if(segment)return;}
    const dx=x-memo.x,dy=y-memo.y;
    const distance=Math.hypot(dx,dy);
    const step=n(args.spacing,segment?4:14,.25,300);
    if(memo.printed&&distance<step)return;
    // A teleported object or a discontinuity between clips cannot cut across the whole scene.
    if(distance>Math.max(145,step*4)){memo.x=x;memo.y=y;memo.printed=false;return;}
    const heading=distance>.01?Math.atan2(dy,dx):n(args.angle)*Math.PI/180;
    const size=n(args.size,2,.1,128);
    const gap=n(args.gap,0,0,128);
    const count=Math.max(1,Math.min(16,Math.floor(distance/step)));
    const fromX=memo.x,fromY=memo.y;
    for(let i=1;i<=count;i++) {
      const k=distance===0||count===16?i/count:Math.min(1,step*i/distance);
      const a=fromX+dx*k,b=fromY+dy*k;
      const side=memo.alternate?-1:1;
      const source=event.id+'/'+entry.item.id;
      for(const sign of !gap?[0]:segment?[-1,1]:[side]){
        const shiftX=-Math.sin(heading)*gap*.5*sign,shiftY=Math.cos(heading)*gap*.5*sign;
        const u=a+shiftX,v=b+shiftY;
        if(kind==='auto')Journal.foot(u,v,heading,size,!!args.boot,state.ground,source+sign);
        else Journal.emit(kind,u,v,heading,size,{fromX:memo.x+shiftX,fromY:memo.y+shiftY,source:source+sign});
      }
      memo.x=a;memo.y=b;memo.printed=true;memo.alternate=!memo.alternate;
    }
  }
  trail.continuous=true;
  BayEngine.command('trail',trail);
  BayEngine.command('story',({action})=>{
    if(!BayComposer.present('stories'))throw Error('Для запуска истории нужен слой «Жизнь бухты»');
    World.request(action.args?.id);
  });
  BayEngine.command('prop',({entry,action})=>{
    const layer=BayComposer.first('objects');
    if(!layer)throw Error('Для работы с предметами нужен слой «Предметы историй»');
    const args=action.args||{};
    if(!['place','toggle','remove'].includes(args.mode)||!Object.hasOwn(Props.items,args.item))throw Error('Проверьте предмет и действие');
    const [x,y]=location(entry,args,layer);
    Props.change(args.item,args.mode,x,y);
  });
})();

const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const evaluate=async expression=>{const v=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(JSON.stringify(v.exceptionDetails));return v.result.value;};
 const setup=`const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.suspended=true;g.run.time=35;g.run.spawnIn=9999;g.run.nextBossAt=9999;g.autoEnabled=false;for(let i=0;i<6;i++){const x=65+i%3*130;g.world.create({position:{x,y:210+Math.floor(i/3)*170},collider:{radius:20},balloon:{type:['red','green','blue'][i%3],hp:99,layered:false,phase:i,baseX:x}});}`;
 const cards=`for(const id of ['absolute-winter','leech-circle','stone-prison','trick-clown'].slice(0,count))g.giveCard(id);for(const c of g.run.active.hand)c.age=1;g.run.handOffset=count?-95:0;`;
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await new Promise(resolve=>setTimeout(resolve,100));
 for(const count of[0,1,2,3,4])await shot('card-fan-'+count,`(()=>{${setup}const count=${count};${cards}r.draw(g,0);return true;})()`);
 const click=async p=>{await call('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1});};
 const point=async uid=>evaluate(`(()=>{const r=__app.renderer,a=r.actions.find(a=>a.action==='active:${uid}'),angle=a.angle||0,xx=-a.w/2+7,yy=-a.h/2+13;return{x:(a.x+a.w/2+xx*Math.cos(angle)-yy*Math.sin(angle))*r.scale+r.offsetX,y:(a.y+a.h/2+xx*Math.sin(angle)+yy*Math.cos(angle))*r.scale+r.offsetY};})()`);
 const ids=await evaluate('__app.game.run.active.hand.map(c=>c.uid)');let selected=0;
 for(const uid of ids){
  await click(await point(uid));const selection=await evaluate(`(()=>{const g=__app.game;g.suspended=true;g.run.active.pickAge=.2;__app.renderer.draw(g,0);return g.run.active.selection;})()`);if(selection!==uid)throw Error('Wrong overlapping card: '+selection+' expected '+uid);selected++;
  if(uid===ids[0])await shot('card-fan-selected','__app.renderer.draw(__app.game,0)');
  await click({x:5,y:835});const count=await evaluate(`(()=>{const g=__app.game;g.suspended=true;__app.renderer.draw(g,0);if(g.run.active.selection)throw Error('Cancel failed');return g.run.active.hand.length;})()`);if(count!==4)throw Error('Cancel consumed a card');
 }
 const p=await point(ids[0]);await call('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:245,y:340,button:'left',buttons:1});
 await shot('card-fan-drag',`(()=>{const g=__app.game;g.suspended=true;g.run.active.pickAge=.2;__app.renderer.draw(g,0);return true;})()`);
 await evaluate('__app.game.suspended=false');await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:245,y:340,button:'left',clickCount:1});
 const report=await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;const hand=g.run.active.hand.length,effects=g.world.query('activeEffect').map(([,e])=>e.activeEffect.kind);r.draw(g,0);g.pause();r.draw(g,0);const before=r.canvas.toDataURL();for(let i=0;i<10;i++)g.update(.05);r.draw(g,0);return{hand,effects,pauseFrozen:before===r.canvas.toDataURL(),removedGlove:!r.art.entries.card_hand};})()`);
 if(report.hand!==3||!report.effects.includes('winter')||!report.pauseFrozen||!report.removedGlove)throw Error(JSON.stringify(report));
 for(const[width,height,name]of[[768,1024,'ipad'],[390,600,'short']]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});await new Promise(resolve=>setTimeout(resolve,100));
  await shot('card-fan-'+name,`(()=>{${setup}const count=4;${cards}r.draw(g,0);return true;})()`);
 }
 report.selected=selected;fs.writeFileSync(path.join(root,'vfx/previews/card-fan-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

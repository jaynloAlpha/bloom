const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,root){
 const evaluate=async(expression,awaitPromise=false)=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise});if(r.exceptionDetails)throw Error(expression.slice(0,180)+' '+JSON.stringify(r.exceptionDetails));return r.result.value;};
 const draw=async(name,code='')=>{await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;${code}r.draw(g,0);return true;})()`);const jpg=await evaluate("__app.renderer.canvas.toDataURL('image/jpeg',.95).split(',')[1]");fs.writeFileSync(path.join(root,'vfx/previews/'+name+'.jpg'),Buffer.from(jpg,'base64'));};
 const point=async(x,y)=>evaluate(`({x:__app.renderer.offsetX+${x}*__app.renderer.scale,y:__app.renderer.offsetY+${y}*__app.renderer.scale})`);
 const event=async(type,p)=>{if(type!=='mousePressed')await evaluate('__app.game.suspended=false');return call('Input.dispatchMouseEvent',{type,...p,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});};
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
 await evaluate('(async()=>{await new Promise(resolve=>setTimeout(resolve,350));return true;})()',true);
 await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;g.reset();g.world.clear();g.run.level=999;g.run.spawnIn=g.run.nextBossAt=1e9;r.resize({width:390,height:844,top:8,bottom:8,dpr:1});g.resize(r.height,r.pullGain);g.run.active.hand=[];g.cardArtReady=true;r.draw(g,0);return true;})()`);
 let from=await point(55,180),to=await point(55,250);await event('mousePressed',from);await event('mouseMoved',to);
 const aim=await evaluate('__app.game.aim');if(!aim||aim.y<60||aim.x!==0)throw Error('Relative anywhere pull failed '+JSON.stringify({aim,state:await evaluate('({mode:__app.game.mode,origin:__app.game.aimOrigin,suspended:__app.game.suspended,blocked:__app.renderer.resourceBlocked,offset:__app.renderer.offsetY,scale:__app.renderer.scale})'),from,to}));await draw('v28-anywhere-aim');await event('mouseReleased',to);
 if(await evaluate('__app.game.run.shots')!==1)throw Error('Swipe did not shoot once');
 await draw('v28-hand',`g.run.cooldown=0;g.giveCard('ninja-pair');g.giveCard('spike-car');g.giveCard('hammer-fall');g.giveCard('absolute-winter');for(const card of g.run.active.hand)card.age=1;`);
 const card=await evaluate(`(()=>{const r=__app.renderer,a=r.actions.find(a=>a.action.startsWith('active:'));return{uid:Number(a.action.slice(7)),x:a.x+a.w/2,y:a.y+a.h/2};})()`);
 from=await point(card.x,card.y);await event('mousePressed',from);
 await evaluate('(async()=>{await new Promise(resolve=>setTimeout(resolve,430));return true;})()',true);await draw('v28-card-longpress');
 const held=await evaluate('__app.game.run.active.pickAge');if(held<.32)throw Error('Long press did not advance '+JSON.stringify(await evaluate('({mode:__app.game.mode,suspended:__app.game.suspended,blocked:__app.renderer.resourceBlocked,drag:__app.game.run.active.drag,age:__app.game.run.active.pickAge})')));
 to=await point(card.x,card.y-125);await event('mouseMoved',to);await draw('v28-card-summon');
 await event('mouseMoved',from);await event('mouseReleased',from);
 if(await evaluate('__app.game.run.active.hand.length')!==4)throw Error('Return gesture consumed card');
 await draw('v28-card-return');
 await event('mousePressed',from);await event('mouseMoved',to);await event('mouseReleased',to);
 if(await evaluate('__app.game.run.active.hand.length')!==3)throw Error('Upward release did not consume one');
 // Make a second ninja preview explicit even when the topmost card was another spell.
 await draw('v28-ninja-summon',`g.run.active.hand=[];const ninja=g.giveCard('ninja-pair');ninja.age=1;g.run.active.selection=ninja.uid;g.run.active.pickAge=.5;g.run.active.drag={uid:ninja.uid,startX:195,startY:g.layout.height-70,x:195,y:g.layout.height-215,moved:true};`);
 await draw('v28-coins',`g.run.active.selection=null;g.run.active.drag=null;g.metaRng=()=>0;g.coinFlights=Array.from({length:12},(_,i)=>({x:50+i*23,y:250+i%3*100,age:.1+i*.055,life:.85,side:i%2?1:-1,value:4}));`);
 // Exercise exchange through the actual menu action.
 await draw('v28-exchange',`g.mode='ready';g.profile.coins=1800;g.profile.tokens=0;g.profile.pendingLottery=null;g.lotteryShow=null;g.homePanel={kind:'lottery'};g.lotteryCount=1;g.treasureArtReady=true;`);
 const xchg=await evaluate(`(()=>{const r=__app.renderer,a=r.actions.find(a=>a.action==='lottery-exchange');return{x:r.offsetX+(a.x+a.w/2)*r.scale,y:r.offsetY+(a.y+a.h/2)*r.scale};})()`);await event('mousePressed',xchg);await event('mouseReleased',xchg);
 if(await evaluate('__app.game.profile.coins')!==900||await evaluate('__app.game.profile.tokens')!==2)throw Error('Exchange transaction failed');
 await draw('v28-field-guide',`g.homePanel={kind:'builds',page:0};`);
 const report={passed:true,relativeSwipe:true,longPress:true,returnCancels:true,upCastsOnce:true,exchange:true,browserOnly:true};fs.writeFileSync(path.join(root,'docs/interaction-visual-qa.json'),JSON.stringify(report,null,2)+'\n');return report;
};

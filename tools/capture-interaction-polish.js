const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,root){
 const evaluate=async(expression,awaitPromise=false)=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const shot=async(name,code='')=>{await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;${code}r.draw(g,0);return true;})()`);const data=await evaluate("__app.renderer.canvas.toDataURL('image/jpeg',.95).split(',')[1]");fs.writeFileSync(path.join(root,'vfx/previews/polish-'+name+'.jpg'),Buffer.from(data,'base64'));};
 const point=(x,y)=>evaluate(`({x:__app.renderer.offsetX+${x}*__app.renderer.scale,y:__app.renderer.offsetY+${y}*__app.renderer.scale})`);
 const event=(type,p)=>call('Input.dispatchMouseEvent',{type,...p,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
 const click=async action=>{const p=await evaluate(`(()=>{const r=__app.renderer,a=r.actions.find(a=>a.action===${JSON.stringify(action)});if(!a)throw Error('Missing '+${JSON.stringify(action)});return{x:r.offsetX+(a.x+a.w/2)*r.scale,y:r.offsetY+(a.y+a.h/2)*r.scale};})()`);await event('mousePressed',p);await event('mouseReleased',p);};
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
 await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.run.level=999;g.run.spawnIn=g.run.nextBossAt=1e9;g.run.active.hand=[];r.resize({width:390,height:844,top:0,bottom:0,dpr:1});g.resize(r.height,r.pullGain);g.suspended=false;g.__update=g.update;g.update=()=>{};r.draw(g,0);return true;})()`);
 const from=await point(55,180),to=await point(55,255);
 for(let i=0;i<2;i++){await event('mousePressed',from);const aim=await evaluate('__app.game.aim');if(!aim)throw Error('Fast next touch rejected');await event('mouseMoved',to);await event('mouseReleased',to);}
 const buffered=await evaluate(`(()=>{const g=__app.game,state={shots:g.run.shots,pending:g.pendingShots.length};g.update=g.__update;delete g.__update;for(let i=0;i<60;i++)g.update(1/120);g.suspended=true;state.after=g.run.shots;return state;})()`);
 if(buffered.shots!==1||buffered.pending!==1||buffered.after!==2)throw Error('Rapid native release lost '+JSON.stringify(buffered));
 await shot('coins-pop',`g.metaRng=()=>0;for(const [x,y]of[[95,260],[185,350],[270,440]]){const f={x,y,age:.08,life:1.05,side:x<195?-1:1,value:4};g.coinFlights.push(f);}g.profile.coins=12;`);
 await shot('coins-flight',`for(const f of g.coinFlights)f.age=.43;`);
 await shot('coins-bag',`g.suspended=false;for(const f of g.coinFlights)f.age=f.life-.01;g.update(.02);g.suspended=true;`);
 // The real pause menu must lead through the lottery and back to the same run.
 await click('pause');await shot('pause');
 await evaluate(`(()=>{const g=__app.game;g.__retained={run:g.run,time:g.run.time,shots:g.run.shots,lives:g.run.lives};return true;})()`);
 await click('pause-home');await shot('home-retained');await click('home-lottery');await shot('lottery-from-pause');await click('home-close');await click('resume-run');
 const resumed=await evaluate(`(()=>{const g=__app.game,b=g.__retained;delete g.__retained;return{sameRun:g.run===b.run,mode:g.mode,shots:g.run.shots,lives:g.run.lives,expectedShots:b.shots,expectedLives:b.lives,settled:!!g.run.settled};})()`);
 if(!resumed.sameRun||resumed.mode!=='running'||resumed.shots!==resumed.expectedShots||resumed.lives!==resumed.expectedLives||resumed.settled)throw Error('Home return lost run '+JSON.stringify(resumed));
 const windows=[];
 for(const info of[{width:320,height:568,top:24,bottom:20,dpr:1},{width:440,height:956,top:62,bottom:34,dpr:1},{width:1180,height:820,top:48,bottom:20,dpr:1}]){
  await call('Emulation.setDeviceMetricsOverride',{width:info.width,height:info.height,deviceScaleFactor:1,mobile:false});
  await shot('pause-'+info.width,`g.mode='paused';r.resize(${JSON.stringify(info)});g.resize(r.height,r.pullGain);`);
  await evaluate(`(()=>{const r=__app.renderer;for(const name of['pause-home','resume','pause-settings','build-open:all']){const a=r.actions.find(a=>a.action===name);if(!a||a.y<0||a.y+a.h>r.height)throw Error('Clipped pause control '+name);if(r.actionAt(a.x+a.w/2,a.y+a.h/2)!==name)throw Error('Blocked pause control '+name);}return true;})()`);windows.push([info.width,info.height]);
 }
 const report={passed:true,source:'dist/release',nativeRapidSwipe:buffered,homeResume:resumed,windows,coinFeedback:true};fs.writeFileSync(path.join(root,'docs/interaction-polish-qa.json'),JSON.stringify(report,null,2)+'\n');return report;
};

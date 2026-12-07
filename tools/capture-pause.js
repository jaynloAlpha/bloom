const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,root){
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const shot=async name=>{const png=await evaluate(`(()=>{const {game:g,renderer:r}=__app;g.suspended=true;const before=JSON.stringify([g.run,g.profile]);r.draw(g,0);if(before!==JSON.stringify([g.run,g.profile]))throw Error('Pause render changed game');return r.canvas.toDataURL('image/png').split(',')[1];})()`);fs.writeFileSync(path.join(root,'vfx/previews/pause-'+name+'.png'),Buffer.from(png,'base64'));};
 const click=async action=>{const p=await evaluate(`(()=>{const r=__app.renderer,a=r.actions.find(a=>a.action===${JSON.stringify(action)});if(!a)throw Error('Missing '+${JSON.stringify(action)});return{x:r.offsetX+(a.x+a.w/2)*r.scale,y:r.offsetY+(a.y+a.h/2)*r.scale};})()`);for(const type of['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...p,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});};
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
 await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.reset();g.run.level=2;g.run.score=130;g.run.build={fire:1};g.run.spawnIn=g.run.nextBossAt=99999;g.suspended=false;g.pause();r.resize({width:390,height:844,top:0,bottom:0,dpr:1});g.resize(r.height,r.pullGain);g.__run=g.run;r.draw(g,0);return true;})()`);
 await shot('main');
 const main=await evaluate('__app.renderer.actions.map(a=>a.action)');if(main.length!==4||main.some(a=>a==='restart'||a==='auto-bow'||a.startsWith('difficulty:')))throw Error('Pause main is cluttered');
 await click('pause-settings');await shot('settings');await click('difficulty:relaxed');
 if(await evaluate('__app.game.difficultyId')!=='relaxed')throw Error('Difficulty change failed');
 await click('auto-bow');if(!await evaluate('__app.game.autoEnabled'))throw Error('Auto switch failed');await click('auto-bow');if(await evaluate('__app.game.autoEnabled'))throw Error('Auto did not turn off');
 await click('sound');if(!await evaluate('__app.game.soundMuted'))throw Error('Sound switch failed');await click('sound');
 await click('pause-performance');await shot('performance');await click('pause-settings');await click('pause-restart');await shot('restart');
 if(!await evaluate('__app.game.run===__app.game.__run&&__app.game.mode==="paused"'))throw Error('Restart happened without confirming');await click('pause-menu');
 await click('build-open:all');await shot('builds');const item=await evaluate('__app.renderer.actions.find(a=>a.action.startsWith("build-item:")).action');await click(item);await shot('build-detail');await click('build-list');await click('build-close');
 if(!await evaluate('__app.game.run===__app.game.__run&&__app.game.mode==="paused"'))throw Error('Inspection lost run');
 await evaluate(`(()=>{const g=__app.game;g.run.level=18;g.run.build=Object.fromEntries(${JSON.stringify(require('../src/config/upgrades').slice(0,24).map(u=>u.id))}.map(id=>[id,1]));g.run.bosses=6;g.performance={fps:47.5,cpuP95:5.1,homing:12,entities:72};return true;})()`);await shot('many-builds');
 const windows=[];
 for(const info of[{width:320,height:568,top:24,bottom:20,dpr:1},{width:440,height:956,top:62,bottom:34,dpr:1},{width:1180,height:820,top:48,bottom:20,dpr:1}]){
  await call('Emulation.setDeviceMetricsOverride',{width:info.width,height:info.height,deviceScaleFactor:1,mobile:false});
  for(const view of['main','settings','restart','performance']){
   await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.pauseView=${JSON.stringify(view)};g.loadoutView=null;r.resize(${JSON.stringify(info)});g.resize(r.height,r.pullGain);r.draw(g,0);for(const a of r.actions){if(a.x<0||a.x+a.w>390||a.y<0||a.y+a.h>r.height)throw Error('Clipped action '+a.action);const p=r.toLogical(r.offsetX+(a.x+a.w/2)*r.scale,r.offsetY+(a.y+a.h/2)*r.scale);if(r.actionAt(p.x,p.y)!==a.action)throw Error('Touch overlap '+a.action);}return true;})()`);await shot(view+'-'+info.width);
  }windows.push([info.width,info.height]);
 }
 await evaluate(`__app.game.pauseView='restart';__app.renderer.draw(__app.game,0);true`);await click('restart');if(!await evaluate('__app.game.mode==="running"&&__app.game.run!==__app.game.__run'))throw Error('Confirmed restart failed');
 const report={passed:true,source:'dist/release',mainActions:main,nativeSettings:true,nativeSoundAndAuto:true,restartConfirmation:true,buildInspection:true,windows,performanceScreenshotUsesFixture:true};fs.writeFileSync(path.join(root,'docs/pause-visual-qa.json'),JSON.stringify(report,null,2)+'\n');return report;
};

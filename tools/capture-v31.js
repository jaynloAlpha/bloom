const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,root){
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const files=[],click=async action=>{const p=await evaluate(`(()=>{const r=__app.renderer,a=[...r.priority,...r.actions].find(a=>a.action===${JSON.stringify(action)});if(!a)throw Error('No action '+${JSON.stringify(action)});return{x:r.offsetX+(a.x+a.w/2)*r.scale,y:r.offsetY+(a.y+a.h/2)*r.scale};})()`);for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...p,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});await evaluate('__app.game.suspended=true');};
 async function draw(name,code=''){await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;${code}r.draw(g,0);return true;})()`);const data=await evaluate("__app.renderer.canvas.toDataURL('image/png').split(',')[1]"),file='vfx/previews/v31-'+name+'.png';fs.writeFileSync(path.join(root,file),Buffer.from(data,'base64'));files.push(file);}
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
 await evaluate(`(async()=>{const{game:g,renderer:r}=__app;g.suspended=true;r.art.release=function(){};await r.art.loadAll();const original=r.draw;r.draw=function(g,dt){return g.suspended&&dt>0?undefined:original.call(this,g,dt);};r.resize({width:390,height:844,top:54,bottom:34,dpr:2});g.resize(r.height,r.pullGain);g.reset();g.mode='ready';g.profile.compliance={version:3,at:1};g.profile.coins=240;g.profile.training={points:0,allocation:{}};g.cardArtReady=true;r.draw(g,0);return true;})()`);
 await click('home-training');await draw('training-wallet716',`g.profile.coins=716;`);await draw('training-before',`g.profile.coins=240;`);await click('train-buy');await click('train-buy');await click('train-plus:damage');await click('train-plus:hearts');await draw('training-allocated');
 await evaluate(`(()=>{const g=__app.game;if(g.profile.coins!==0||g.profile.training.points!==2||g.profile.training.allocation.damage!==1||g.profile.training.allocation.hearts!==1)throw Error('Purchase/allocation native path');return true;})()`);
 await click('train-reset');await click('train-plus:haste');await click('home-close');await click('start');
 await evaluate(`(()=>{const g=__app.game;g.suspended=true;g.world.clear();g.run.spawnIn=g.run.nextBossAt=1e9;if(Math.abs(g.run.training.cooldown-.98)>1e-8)throw Error('Next-run bonus missing');g.pause();__app.renderer.draw(g,0);return true;})()`);
 await click('pause-home');await click('home-training');await click('train-reset');await evaluate(`(()=>{if(Math.abs(__app.game.run.training.cooldown-.98)>1e-8)throw Error('Paused run mutated');return true;})()`);await click('home-close');await click('resume-run');
 await draw('pellet-idle',`g.run.skin='classic';g.aim=null;g.run.active.hand=[];`);
 await draw('pellet-pull',`g.aim={x:0,y:90};`);
 await draw('invincible',`g.aim=null;g.run.skin='violet';g.run.active.invulnerable=3.6;r.time=2.2;`);
 await draw('victory',`g.run.active.invulnerable=0;g.run.settled=false;g.run.score=19670;g.run.bosses=15;g.finish('won');g.resultAge=3.8;`);await click('result-home');
 await draw('defeat',`g.mode='running';g.run.settled=false;g.run.bosses=4;g.finish('lost');g.resultAge=3.8;`);await click('result-home');
 await draw('new-relics',`g.profile.unlocked.push('penny-magnet','study-lens','bottomless-purse','last-match','devil-contract');g.homePanel={kind:'traits',page:2};`);await click('home-next');await draw('last-relic');
 await draw('prize-pool-2',`g.homePanel={kind:'lottery',pool:true,poolPage:1};`);
 for(const [id,info]of [['small',{width:320,height:568,top:24,bottom:20,dpr:2}],['ipad',{width:1032,height:1376,top:56,bottom:20,dpr:2}],['ipad-landscape',{width:1180,height:820,top:48,bottom:20,dpr:2}]]){
  await draw('training-'+id,`r.resize(${JSON.stringify(info)});g.resize(r.height,r.pullGain);g.homePanel={kind:'training'};g.profile.coins=1000;`);
  await evaluate(`(()=>{const r=__app.renderer;for(const [i,a]of r.actions.entries()){if(a.y<0||a.y+a.h>r.height+.1||a.x<0||a.x+a.w>390.1)throw Error('Training action clipped '+a.action);if(r.actionAt(a.x+a.w/2,a.y+a.h/2)!==a.action)throw Error('Training hit mismatch '+a.action);for(const b of r.actions.slice(i+1))if(Math.min(a.x+a.w,b.x+b.w)>Math.max(a.x,b.x)&&Math.min(a.y+a.h,b.y+b.h)>Math.max(a.y,b.y))throw Error('Training actions overlap '+a.action+'/'+b.action);}return true;})()`);
 }
 await draw('privacy-top',`g.homePanel=null;r.resize({width:390,height:844,top:54,bottom:34,dpr:2});g.resize(r.height,r.pullGain);g.compliance={kind:'privacy',scroll:0};`);
 await draw('privacy-bottom',`g.compliance.scroll=g.compliance.maxScroll;`);await click('compliance-close');
 await draw('terms',`g.compliance={kind:'terms',scroll:0};`);await click('compliance-close');
 const report={passed:true,purchaseAndAllocation:true,freeReset:true,nextRunOnly:true,pausedSnapshot:true,results:true,newRelics:5,devices:4,files};fs.writeFileSync(path.join(root,'docs/v31-visual-qa.json'),JSON.stringify(report,null,2)+'\n');return report;
};

// Real browser input + deterministic snapshots of the actual home renderer.
module.exports=async function(call,shot,root){
 const fs=require('node:fs'),path=require('node:path');
 async function evaluate(expression){const out=await call('Runtime.evaluate',{returnByValue:true,expression});if(out.exceptionDetails)throw Error(JSON.stringify(out.exceptionDetails));return out.result.value;}
 async function click(action){
  const p=await evaluate(`(()=>{const r=__app.renderer,a=r.actions.find(a=>a.action===${JSON.stringify(action)});if(!a)throw Error('Missing action');return{x:r.offsetX+(a.x+a.w/2)*r.scale,y:r.offsetY+(a.y+a.h/2)*r.scale};})()`);
  await call('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1});
 }
 const loaded=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{const{game:g,renderer:r}=__app;g.suspended=true;r.art.ensure(['lobby_motion']);for(let i=0;i<200&&!r.art.ready('lobby_motion');i++)await new Promise(resolve=>setTimeout(resolve,30));if(!r.art.ready('lobby_motion'))throw Error('Home motion did not restore');return true;})()`});
 if(loaded.exceptionDetails)throw Error(JSON.stringify(loaded.exceptionDetails));
 await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;g.reset();g.mode='ready';g.homePanel=null;r.time=.02;r.draw(g);return true;})()`);
 await shot('home-idle-open',`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;r.time=.02;r.draw(g);return true;})()`);
 await shot('home-idle-blink',`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;r.time=1.05;r.draw(g);return true;})()`);
 await click('home-mascot');
 const clicked=await evaluate(`(()=>{const{game:g,renderer:r}=__app;if(!g.homePerformance||g.mode!=='ready')throw Error('Mascot click failed');g.suspended=true;return{mode:g.mode,shots:g.run.shots,lives:g.run.lives};})()`);
 for(const[name,age]of [['home-angry',.16],['home-aim',.49],['home-ball-approach',.855],['home-screen-crack',1.28],['home-crack-fade',2.62]])await shot(name,`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;g.homePerformance.age=${age};r.draw(g);return true;})()`);
 // Screenshot actual sequence frames for an animated preview of the real UI.
 const frameDir=path.join(root,'vfx/previews/home-motion-frames');fs.mkdirSync(frameDir,{recursive:true});
 for(let i=0;i<36;i++){
  const png=await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.homePerformance=${i/12}<2.85?{age:${i/12}}:null;r.draw(g);return r.canvas.toDataURL('image/png').split(',')[1];})()`);
  fs.writeFileSync(path.join(frameDir,'frame-'+String(i).padStart(3,'0')+'.png'),Buffer.from(png,'base64'));
 }
 for(const[name,width,height,top,bottom]of [['small',320,568,0,0],['ipad',768,1024,56,20],['ipad-landscape',1180,820,48,20]]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
  await shot('home-motion-'+name,`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;r.resize({width:${width},height:${height},top:${top},bottom:${bottom},dpr:1});g.resize(r.height,r.pullGain);g.homePerformance={age:1.28};r.draw(g);if(r.actions.some(a=>a.y<0||a.y+a.h>r.height))throw Error('Home action outside viewport');return true;})()`);
 }
 await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.homePerformance.age=1.28;r.draw(g);return true;})()`);
 await click('start');
 const startedResult=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{const{game:g,renderer:r}=__app;g.suspended=false;await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);g.suspended=true;if(g.mode!=='running'||g.homePerformance)throw Error('Crack blocked start or leaked into combat');if(r.art.ready('lobby_motion'))throw Error('Home motion still resident in combat');return{mode:g.mode,homePerformance:g.homePerformance,homeMotionReleased:true,art:r.art.snapshot()};})()`});
 if(startedResult.exceptionDetails)throw Error(JSON.stringify(startedResult.exceptionDetails));const started=startedResult.result.value;
 const report={clicked,started,frames:36,viewportCases:3,art:await evaluate(`({ready:__app.renderer.art.ready('lobby_motion'),sheets:__app.renderer.art.total})`)};
 fs.writeFileSync(path.join(root,'docs/home-performance-browser.json'),JSON.stringify(report,null,2)+'\n');return report;
};

const fs=require('node:fs'),path=require('node:path');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
module.exports=async function(call,held,root){
 const evaluate=async expression=>{
  const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));return result.result.value;
 };
 const until=async predicate=>{for(let i=0;i<150;i++){if(await predicate())return;await wait(100);}throw Error('Timed out waiting for prefetch QA');};
 const shot=async name=>{const result=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(root,'vfx/previews/'+name+'.png'),Buffer.from(result.data,'base64'));};
 await until(()=>held.length>0);
 const title=await evaluate(`(()=>{const{game:g,renderer:r}=__app;return{mode:g.mode,start:r.actions.some(a=>a.action==='start'),futureRequested:!!r.art.entries.capybara,futureReady:r.art.ready('capybara')};})()`);
 if(title.mode!=='ready'||!title.start||!title.futureRequested||title.futureReady)throw Error('Title prefetch gate failed');
 const point=await evaluate(`(()=>{const r=__app.renderer,a=r.actions.find(a=>a.action==='start');return{x:(a.x+a.w/2)*r.scale+r.offsetX,y:(a.y+a.h/2)*r.scale+r.offsetY};})()`);
 await call('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});
 const before=await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.run.time=71.85;g.run.lives=99;g.autoEnabled=false;globalThis.__smoothQA={blockedFrames:0,loadingLabels:0};const draw=r.draw.bind(r),text=r.text.bind(r);r.draw=(...args)=>{if(r.resourceBlocked)__smoothQA.blockedFrames++;return draw(...args);};r.text=(label,...args)=>{if(['准备下一幕','准备资源'].includes(label))__smoothQA.loadingLabels++;return text(label,...args);};return g.run.time;})()`);
 await call('Fetch.failRequest',{requestId:held[0].requestId,errorReason:'Failed'});
 await wait(800);
 const waiting=await evaluate(`(()=>{const{game:g,renderer:r}=__app;return{time:g.run.time,bosses:g.world.query('boss').length,blocked:r.resourceBlocked,balloons:g.world.query('balloon').length,failed:r.art.failed(['capybara'])};})()`);
 if(waiting.time<=before||waiting.bosses||waiting.blocked||!waiting.failed)throw Error('Slow connection interrupted play: '+JSON.stringify(waiting));
 await shot('v8-prefetch-playing');
 await until(()=>held.length>1);
 await call('Fetch.continueRequest',{requestId:held.at(-1).requestId});
 await until(()=>evaluate(`__app.renderer.art.ready('capybara')`));
 const recovered=await evaluate(`({untilBoss:__app.game.run.nextBossAt-__app.game.run.time,time:__app.game.run.time})`);
 if(recovered.untilBoss<3.1)throw Error('Recovery skipped the boss warning');
 await until(()=>evaluate(`__app.game.world.query('boss').length>0`));
 const live=await evaluate(`(()=>{const{game:g,renderer:r}=__app;return{kind:g.world.query('boss')[0][1].boss.kind,nextBossPrefetch:!!r.art.entries.giraffe_spin,...__smoothQA};})()`);
 if(live.kind!=='masked-capybara'||!live.nextBossPrefetch||live.blockedFrames||live.loadingLabels)throw Error('Continuous boss transition failed: '+JSON.stringify(live));
 await wait(600);
 const futureDelayed=await evaluate(`(()=>{const{game:g,renderer:r}=__app;return{kind:g.world.query('boss')[0]?.[1].boss.kind,nextReady:r.art.available(['giraffe_idle','giraffe_spin','giraffe_cast']),...__smoothQA};})()`);
 if(futureDelayed.kind!=='masked-capybara'||futureDelayed.nextReady||futureDelayed.blockedFrames||futureDelayed.loadingLabels)throw Error('Next boss prefetch blocked the current fight: '+JSON.stringify(futureDelayed));
 await shot('v8-boss-seamless');
 const resumed=new Set();
 await until(async()=>{
  for(const request of held.filter(v=>v.request.url.includes('/art/giraffe/')))if(!resumed.has(request.requestId)){resumed.add(request.requestId);await call('Fetch.continueRequest',{requestId:request.requestId});}
  return evaluate(`__app.renderer.art.available(['giraffe_idle','giraffe_spin','giraffe_cast'])`);
 });
 await evaluate(`(()=>{const{game:g}=__app;g.world.clear();g.run.encounters=1;g.run.nextBossAt=g.run.time;return true;})()`);
 await until(()=>evaluate(`__app.game.world.query('boss')[0]?.[1].boss.kind==='giraffe'`));
 const placement=await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;const e=g.world.query('boss')[0][1];e.boss.phase='idle';e.boss.phaseTime=1;r.time=g.run.time;r.draw(g);return{bodyY:e.position.y,scale:e.boss.artScale,dangerY:g.layout.dangerY};})()`);
 await shot('v8-giraffe-raised');
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:600,deviceScaleFactor:2,mobile:true});await wait(100);
 await evaluate(`(()=>{const{game:g,renderer:r}=__app;const e=g.world.query('boss')[0][1];e.boss.phase='neck-spin';e.boss.phaseTime=4;e.boss.neckAngle=Math.PI*1.5;g.suspended=false;g.update(1/120);g.suspended=true;r.draw(g);return true;})()`);
 await shot('v8-giraffe-short');
 const report={title,waiting,recovered,live,futureDelayed,placement};
 fs.writeFileSync(path.join(root,'vfx/previews/v8-prefetch-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

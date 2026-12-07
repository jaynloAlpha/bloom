const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const setup=`const{game:g,renderer:r}=__app;g.suspended=true;g.mode='ready';g.homePanel=null;g.loadoutView=null;`;
 async function click(action){
  const value=await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const r=__app.renderer,a=r.actions.find(a=>a.action===${JSON.stringify(action)});if(!a)throw Error('Missing lobby action '+${JSON.stringify(action)});return{x:r.offsetX+(a.x+a.w/2)*r.scale,y:r.offsetY+(a.y+a.h/2)*r.scale};})()`});
  if(value.exceptionDetails)throw Error(JSON.stringify(value.exceptionDetails));
  const p=value.result.value;await call('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1});
 }
 await shot('lobby-home',`(()=>{${setup}g.reset();g.mode='ready';r.draw(g);return true;})()`);
 await click('home-lottery');await shot('lobby-lottery',`(()=>{__app.renderer.draw(__app.game);return true;})()`);
 await click('lottery-draw');await shot('lobby-lottery-result',`(()=>{__app.renderer.draw(__app.game);return true;})()`);
 await click('home-close');await click('home-traits');await shot('lobby-traits',`(()=>{__app.renderer.draw(__app.game);return true;})()`);
 await click('home-next');await shot('lobby-traits-locked',`(()=>{__app.renderer.draw(__app.game);return true;})()`);
 await click('home-close');await click('home-skins');await shot('lobby-skins',`(()=>{__app.renderer.draw(__app.game);return true;})()`);
 await shot('lobby-win',`(()=>{${setup}g.mode='won';g.lastRun={result:'won',bosses:15,score:128000,tokens:8};r.draw(g);return true;})()`);
 await shot('lobby-loss',`(()=>{${setup}g.mode='lost';g.lastRun={result:'lost',bosses:6,score:37000,tokens:3};r.draw(g);return true;})()`);
 const build={mage:2,corrode:3,fire:1,pierce:2,'corrosion-cloud':2,acidfire:1};
 await shot('lobby-pause-build',`(()=>{${setup}g.mode='paused';g.run.build=${JSON.stringify(build)};r.draw(g);return true;})()`);
 await click('build-open:all');await shot('lobby-build-list',`(()=>{__app.renderer.draw(__app.game);return true;})()`);
 await click('build-item:corrode');await shot('lobby-build-detail',`(()=>{__app.renderer.draw(__app.game);return true;})()`);
 await shot('lobby-upgrade-inspector',`(()=>{${setup}g.mode='upgrade';g.run.build=${JSON.stringify(build)};g.run.choices=['acidfire','electrolysis','fire'];g.loadoutView={role:'element',page:0};r.draw(g);return true;})()`);
 await call('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:true});
 await shot('lobby-small-home',`(()=>{${setup}r.resize({width:320,height:568,dpr:1});g.resize(r.height,r.pullGain);r.draw(g);const shift=(r.height-844)/2;if(r.actions.some(a=>a.y<0||a.y+a.h>r.height))throw Error('Lobby hot zone outside small screen');return true;})()`);
 await call('Emulation.setDeviceMetricsOverride',{width:1180,height:820,deviceScaleFactor:1,mobile:false});
 await shot('ipad-lobby-home',`(()=>{${setup}r.resize({width:1180,height:820,top:48,bottom:20,dpr:1});g.resize(r.height,r.pullGain);r.draw(g);return true;})()`);
 // Isolated RAF stress fixture: retained 42 targets and a replenished budget of
 // 80 homing projectiles. Wall intervals include browser presentation; CPU
 // time is separately measured. Neither measurement claims device GPU timing.
 const perf=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.mode='running';g.suspended=true;g.autoEnabled=false;g.run.level=99999;g.run.spawnIn=g.run.nextBossAt=1e9;g.run.build={mage:1,fire:1,ice:1,electric:1,multi:3};
 for(let i=0;i<42;i++){const x=35+i%7*53,y=120+Math.floor(i/7)*70;g.world.create({position:{x,y},collider:{radius:18},balloon:{type:'stone',hp:1e6,maxHp:1e6,baseX:x,layered:false,phase:i,age:0}});}
 const intervals=[],cpu=[];let previous=null;
 for(let i=0;i<240;i++){const stamp=await new Promise(requestAnimationFrame);if(previous!==null)intervals.push(stamp-previous);previous=stamp;const begin=performance.now();
  const missing=80-g.world.query('projectile').length;for(let j=0;j<missing;j++)g.world.create({position:{x:50+j%8*42,y:g.layout.slingY-20},velocity:{x:0,y:-650},collider:{radius:6},projectile:{homing:true,age:0,life:3,remaining:1,hit:new Set(),damage:.1,build:{mage:1},secondary:true,proc:{remaining:1}},appearance:{build:g.run.build}});
  g.suspended=false;g.update(1/60);g.suspended=true;r.time+=1/60;r.draw(g,0);cpu.push(performance.now()-begin);
 }
 const sorted=[...intervals].sort((a,b)=>a-b),times=[...cpu].sort((a,b)=>a-b);return{frames:240,fps:1000/(intervals.reduce((a,b)=>a+b,0)/intervals.length),frameP95:sorted[Math.floor(sorted.length*.95)],cpuP95:times[Math.floor(times.length*.95)],longFrames:intervals.filter(n=>n>33.4).length,targets:42,homingBudget:80,note:'Desktop headless Chromium RAF stress; not iPhone/iPad GPU or temperature measurement'};})()`});
 if(perf.exceptionDetails)throw Error(JSON.stringify(perf.exceptionDetails));
 fs.writeFileSync(path.join(root,'docs/lobby-browser-performance.json'),JSON.stringify(perf.result.value,null,2)+'\n');
 await shot('lobby-homing-stress',`(()=>{__app.renderer.draw(__app.game);return true;})()`);
 return{scenes:15,performance:perf.result.value};
};

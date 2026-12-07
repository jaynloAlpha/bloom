const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const evaluate=async expression=>{const v=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(JSON.stringify(v.exceptionDetails));return v.result.value;};
 const setup=`const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.suspended=true;g.run.time=40;g.run.level=99;g.run.spawnIn=9999;g.run.nextBossAt=9999;g.autoEnabled=false;r.resourceBlocked=false;`;
 const balls=`for(let i=0;i<15;i++){const x=45+(i%5)*75,y=170+Math.floor(i/5)*140;g.world.create({position:{x,y},collider:{radius:21},balloon:{type:['red','green','blue'][i%3],rank:1,hp:1000,maxHp:1000,xp:0,layered:false,age:1,phase:i,baseX:x}});}`;
 const cast=id=>`const card=g.giveCard('${id}');g.suspended=false;g.useCard(card.uid,195,300);if(['frost-volley','glacial-arrow','magma-trail'].includes('${id}')){g.beginAim(g.slingX,g.layout.slingY);g.moveAim(g.slingX,g.layout.slingY+80);g.releaseAim();}`;
 const ids=['frost-haven','shatter-sword','frost-volley','glacial-arrow','leech-circle','taiji-circle','ancient-swords','stone-prison','tidal-mouth','scarlet-moon','magma-trail','thorn-twins','trick-clown'];
 for(const id of ids){const seconds=id==='glacial-arrow'||id==='frost-volley'?.2:id==='tidal-mouth'?.2:.6;
  await shot('v11-'+id,`(()=>{${setup}${balls}g.run.lives=2;${cast(id)}for(let i=0;i<${Math.round(seconds*60)};i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g,0);return true;})()`);
 }
 await shot('v11-clown-boxes',`(()=>{${setup}${balls}${cast('trick-clown')}const e=g.world.query('decoy')[0][1];for(const[id,b]of g.world.query('balloon'))if(b.position.y>250)g.world.destroy(id);e.position={x:195,y:370};for(let i=0;i<3;i++){g.world.create({position:{x:e.position.x,y:e.position.y+48},velocity:{x:0,y:-600},collider:{radius:6},projectile:{age:0,damage:1,remaining:1,bounce:0,blast:0,hit:new Set(),build:{speed:1},proc:{remaining:8,fieldReady:false}},appearance:{build:{}}});g.update(.05);g.update(.05);}for(let i=0;i<12;i++)g.update(1/60);g.suspended=true;r.draw(g,0);if(e.activeEffect.kind!=='clown-boxes')throw Error('Clown real shots failed: '+JSON.stringify({hits:e.decoy?.hits,kind:e.activeEffect.kind,shots:g.world.query('projectile').length}));return true;})()`);
 for(const age of[.08,.28,.6])await shot('v11-hand-'+age,`(()=>{${setup}${balls}for(const id of ['frost-volley','ancient-swords','stone-prison','trick-clown'])g.giveCard(id);g.suspended=false;for(let i=0;i<${Math.ceil(age*60)};i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g,0);return true;})()`);
 const point=await evaluate(`(()=>{const r=__app.renderer,a=r.actions.find(a=>a.action.startsWith('active:'));return{x:(a.x+a.w/2)*r.scale+r.offsetX,y:(a.y+a.h/2)*r.scale+r.offsetY};})()`);
 await evaluate('__app.game.suspended=false');await call('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:245,y:430,button:'left',buttons:1});
 await shot('v11-hand-drag',`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;g.run.active.pickAge=.2;r.draw(g,0);return true;})()`);
 await evaluate('__app.game.suspended=false');await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:245,y:430,button:'left',clickCount:1});
 const input=await evaluate(`(()=>{const g=__app.game;g.suspended=true;return{hand:g.run.active.hand.length,effects:g.world.query('activeEffect').map(([,e])=>e.activeEffect.kind)};})()`);if(input.hand!==3)throw Error('New hand input failed');
 for(const phase of['idle','waltz','gallop','encore'])await shot('v11-carousel-'+phase,`(()=>{${setup}g.run.encounters=4;g.run.nextBossAt=0;g.suspended=false;g.update(.02);const e=g.world.query('boss')[0][1];Object.assign(e.boss,{phase:'${phase}',turn:'${phase}'==='waltz'?1:'${phase}'==='gallop'?2:3,phaseTime:10,skillAge:0,safeLane:1,stored:0,emitIn:0,emitted:0});g.run.nextBossAt=9999;for(let i=0;i<48;i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g,0);return true;})()`);
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await new Promise(resolve=>setTimeout(resolve,100));
 const video=await evaluate(`(async()=>{
  ${setup}const stream=r.canvas.captureStream(30),chunks=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1300000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start(100);
  for(const type of ['hand','bomb','carousel','formations']){
   g.reset();g.world.clear();g.run.time=40;g.run.level=99;g.run.spawnIn=9999;g.run.nextBossAt=9999;g.autoEnabled=false;g.suspended=false;
   if(type==='hand')for(const id of ['frost-volley','ancient-swords','stone-prison','trick-clown'])g.giveCard(id);
   if(type==='bomb'){${balls}const card=g.giveCard('bounce-bomb');g.useCard(card.uid,250,300);}
   if(type==='carousel'){g.run.encounters=4;g.run.nextBossAt=0;g.update(.02);const e=g.world.query('boss')[0][1];Object.assign(e.boss,{phase:'waltz',phaseTime:5,skillAge:0,emitIn:0,emitted:0});g.run.nextBossAt=9999;}
   if(type==='formations'){${balls}for(const id of ['leech-circle','ancient-swords']){const card=g.giveCard(id);g.useCard(card.uid,195,300);}}
   for(let i=0;i<58;i++){g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g,0);await new Promise(resolve=>setTimeout(resolve,33));}
  }
  rec.stop();await Promise.race([done,new Promise((_,reject)=>setTimeout(()=>reject(Error('Recorder timeout')),3000))]);stream.getTracks().forEach(t=>t.stop());const data=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));
  g.pause();r.draw(g,0);const before=r.canvas.toDataURL();for(let i=0;i<20;i++)g.update(.05);r.draw(g,0);return{video:btoa(binary),pauseFrozen:before===r.canvas.toDataURL()};
 })()`);
 fs.writeFileSync(path.join(root,'vfx/previews/v11-gameplay.webm'),Buffer.from(video.video,'base64'));delete video.video;
 if(!video.pauseFrozen)throw Error('Pause changed new animations');
 await call('Emulation.setDeviceMetricsOverride',{width:768,height:1024,deviceScaleFactor:1,mobile:true});await new Promise(resolve=>setTimeout(resolve,100));
 await shot('v11-ipad',`(()=>{${setup}${balls}for(const id of ['frost-volley','ancient-swords','stone-prison','trick-clown'])g.giveCard(id);g.suspended=false;for(let i=0;i<45;i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g,0);return true;})()`);
 const report={cards:ids.length,input,...video};fs.writeFileSync(path.join(root,'vfx/previews/v11-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

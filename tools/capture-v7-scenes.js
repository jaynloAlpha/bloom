const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const setup=`const{game:g,renderer:r}=globalThis.__app;g.reset();g.world.clear();g.run.level=40;g.run.lives=99;g.run.encounters=3;g.run.time=400;g.run.nextBossAt=0;g.run.spawnIn=9999;g.autoEnabled=false;g.suspended=false;g.update(1/60);g.suspended=true;const e=g.world.query('boss')[0][1];g.run.build={mage:1,fire:1,ice:1,wind:1,electric:1,tornado:1,inferno:1,freeze:1,conduit:1,multi:1,bounce:1,ward:1};g.run.stats.projectiles=2;g.run.stats.bounce=1;g.run.nextBossAt=9999;`;
 const targets=`for(const[type,x,y]of [['kabutack',80,350],['monkey',280,350],['thunder-fighter',86,463],['dolphin',283,463]]){const hp={kabutack:30,monkey:33,'thunder-fighter':37,dolphin:40}[type];g.world.create({position:{x,y},collider:{radius:22},balloon:{type,hp,maxHp:hp,rank:12,xp:5,layered:true,age:.3,phase:0,baseX:x}});}`;
 for(const[name,turn,seconds]of [['sonic',1,.75],['wind',2,.65],['seal',3,.65]]){
  await shot('v7-bat-'+name,`(()=>{${setup}Object.assign(e.boss,{phase:'tell',turn:${turn},phaseTime:0});g.suspended=false;for(let i=0;i<${Math.ceil(seconds*60)};i++)g.update(1/60);g.suspended=true;${targets}r.time=g.run.time;r.draw(g);return true;})()`);
 }
 await shot('v7-auto-pause',`(()=>{${setup}g.pause();g.setAuto(true);r.draw(g);return true;})()`);
 const video=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
  ${setup}${targets}g.autoEnabled=true;
  const stream=r.canvas.captureStream(30),chunks=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:2000000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start();
  const modes=[];for(let i=0;i<300;i++){
   if(i===0)Object.assign(e.boss,{phase:'tell',turn:1,phaseTime:0});
   if(i===100)Object.assign(e.boss,{phase:'tell',turn:2,phaseTime:0});
   if(i===200)Object.assign(e.boss,{phase:'tell',turn:3,phaseTime:0});
   g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g,0);if(modes.at(-1)!==g.auto.phase)modes.push(g.auto.phase);await new Promise(resolve=>setTimeout(resolve,33));
  }
  rec.stop();await done;stream.getTracks().forEach(t=>t.stop());const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  const report={video:btoa(binary),autoStates:modes,shots:g.run.shots,sealCount:g.run.seal?.ids.length||0,balloons:g.world.query('balloon').length,sheets:r.art.total};
  g.pause();r.draw(g);const before=r.canvas.toDataURL();for(let i=0;i<30;i++)g.update(.05);r.draw(g);report.pauseFrozen=before===r.canvas.toDataURL();return report;
 })()`});
 if(video.exceptionDetails)throw Error(JSON.stringify(video.exceptionDetails));const data=video.result.value;
 fs.writeFileSync(path.join(root,'vfx/previews/v7-auto-bat.webm'),Buffer.from(data.video,'base64'));delete data.video;
 if(!data.pauseFrozen||!data.shots||data.sealCount!==10||!data.autoStates.includes('draw'))throw Error(JSON.stringify(data));
 fs.writeFileSync(path.join(root,'vfx/previews/v7-report.json'),JSON.stringify(data,null,2)+'\n');return data;
};

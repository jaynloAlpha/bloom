const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const evaluate=async expression=>{const v=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(JSON.stringify(v.exceptionDetails));return v.result.value;};
 const setup=`const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.suspended=true;g.run.time=40;g.run.level=99;g.run.spawnIn=9999;g.run.nextBossAt=9999;g.autoEnabled=false;r.resourceBlocked=false;`;
 const balls=`for(let i=0;i<15;i++){const x=45+(i%5)*75,y=170+Math.floor(i/5)*150;g.world.create({position:{x,y},collider:{radius:21},balloon:{type:['red','green','blue'][i%3],rank:1,hp:1000,maxHp:1000,xp:0,layered:false,age:1,phase:i,baseX:x}});}`;
 const cast=id=>`const card=g.giveCard('${id}');g.suspended=false;g.useCard(card.uid,195,330);if('${id}'==='shock-trail'){g.beginAim(g.slingX,g.layout.slingY);g.moveAim(g.slingX+8,g.layout.slingY+70);g.releaseAim();}`;
 const samples=[['absolute-winter',.18],['sword-rain',.23],['shock-trail',.7],['heal-one',.2],['heal-two',.2],['heal-three',.2],['aegis',.6],['forget-five',.2],['black-hole',.45],['spike-car',.85],['wind-cut',.48],['hurricane',1.12],['ninja-pair',.5],['thorn-root',.58],['bounce-bomb',.85],['echo-thunder',.08],['ice-plow',1.1],['blood-oath',.18],['last-heart',.18]];
 const prepare=`g.run.lives=1;for(const id of ['fire','ice','wind','electric','pierce'])g.run.build[id]=1;`;
 for(const[id,seconds]of samples){
  await shot('v10-'+id,`(()=>{${setup}${balls}${prepare}${cast(id)}for(let i=0;i<${Math.ceil(seconds*60)};i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g,0);return true;})()`);
 }
 await shot('v10-thunder-trace',`(()=>{${setup}${balls}${cast('echo-thunder')}for(let i=0;i<40;i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g,0);return true;})()`);
 await shot('v10-thunder-return',`(()=>{const{game:g,renderer:r}=__app;g.suspended=false;for(let i=0;i<24;i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g,0);return true;})()`);
 await shot('v10-bomb-explosion',`(()=>{${setup}${balls}${cast('bounce-bomb')}for(let i=0;i<96;i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g,0);return true;})()`);
 if(process.argv.includes('--stills-only'))return{cards:samples.length,stillsOnly:true};
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await new Promise(resolve=>setTimeout(resolve,100));
 const video=await evaluate(`(async()=>{
  ${setup}
  const stream=r.canvas.captureStream(30),chunks=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1400000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start(100);
  for(const id of ['hurricane','black-hole','thorn-root','ice-plow','echo-thunder','bounce-bomb']){
   g.reset();g.world.clear();g.run.time=40;g.run.level=99;g.run.spawnIn=9999;g.run.nextBossAt=9999;g.autoEnabled=false;${balls}
   const card=g.giveCard(id);g.suspended=false;g.useCard(card.uid,195,330);
   for(let i=0;i<(id==='bounce-bomb'?61:46);i++){g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g,0);await new Promise(resolve=>setTimeout(resolve,33));}
  }
  rec.stop();await Promise.race([done,new Promise((_,reject)=>setTimeout(()=>reject(Error('Recorder timeout')),3000))]);stream.getTracks().forEach(t=>t.stop());const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  g.pause();r.draw(g,0);const before=r.canvas.toDataURL();for(let i=0;i<20;i++)g.update(.05);r.draw(g,0);return{video:btoa(binary),pauseFrozen:before===r.canvas.toDataURL()};
 })()`);
 fs.writeFileSync(path.join(root,'vfx/previews/v10-card-fx.webm'),Buffer.from(video.video,'base64'));delete video.video;
 for(const id of ['thorn-root','hurricane'])for(const frame of [3,10,18,40])await shot('v10-motion-'+id+'-'+frame,`(()=>{${setup}${balls}${cast(id)}for(let i=0;i<${frame*2};i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g,0);return true;})()`);
 const report={cards:samples.length,...video};if(!report.pauseFrozen)throw Error('Paused VFX moved');
 await call('Emulation.setDeviceMetricsOverride',{width:768,height:1024,deviceScaleFactor:1,mobile:true});await new Promise(resolve=>setTimeout(resolve,100));
 await shot('v10-ipad-hurricane',`(()=>{${setup}${balls}${cast('hurricane')}for(let i=0;i<55;i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g,0);return true;})()`);
 fs.writeFileSync(path.join(root,'vfx/previews/v10-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

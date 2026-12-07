const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const evaluate=async expression=>{const v=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(JSON.stringify(v.exceptionDetails));return v.result.value;};
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await new Promise(resolve=>setTimeout(resolve,100));
 const setup=`const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.suspended=true;g.run.level=99;g.run.time=35;g.run.spawnIn=9999;g.run.nextBossAt=9999;g.autoEnabled=false;`;
 const balls=`for(let i=0;i<9;i++){const x=65+i%3*130,y=180+Math.floor(i/3)*140;g.world.create({position:{x,y},collider:{radius:21},balloon:{type:['red','green','blue'][i%3],hp:1000,maxHp:1000,xp:0,layered:false,phase:i,baseX:x}});}`;
 const deck=`for(const id of ['hammer-fall','butterfly-circle','black-hole','spike-car'])g.giveCard(id);for(const c of g.run.active.hand)c.age=1;g.run.handOffset=-95;`;
 const cast=id=>`const card=g.giveCard('${id}');g.suspended=false;g.useCard(card.uid,195,350);g.suspended=true;`;
 await shot('v15-top-transparent',`(()=>{${setup}g.run.scenery.chapter=1;g.run.time=200;for(let i=0;i<4;i++){const x=65+i*80;g.world.create({position:{x,y:22+i*13},collider:{radius:21},balloon:{type:['red','green','blue','stone'][i],hp:100,layered:false,baseX:x,phase:i}});}r.draw(g,0);return true;})()`);
 await shot('v15-split-bottom',`(()=>{${setup}${balls}${deck}g.aim={x:20,y:80};r.time=g.run.time;r.draw(g,0);return true;})()`);
 for(const id of['black-hole','leech-circle','taiji-circle','ancient-swords','stone-prison','tidal-mouth','scarlet-moon','butterfly-circle','hammer-fall','spike-car']){
  const times=id==='hammer-fall'?[.2,.39,.44,.65]:id==='black-hole'?[.3,.7]:[id==='spike-car'?.7:.6];
  for(const time of times)await shot('v15-'+id+'-'+time,`(()=>{${setup}${balls}${cast(id)}g.suspended=false;for(let i=0;i<${Math.round(time*120)};i++)g.update(1/120);g.suspended=true;r.time=g.run.time;r.draw(g,0);return true;})()`);
 }
 await shot('v15-middle-flow',`(()=>{${setup}g.run.spawnIn=0;g.autoEnabled=true;g.suspended=false;for(let i=0;i<1200;i++)g.update(1/120);g.suspended=true;${deck}r.time=g.run.time;r.draw(g,0);return true;})()`);
 const report=await evaluate(`(async()=>{
  ${setup}const stream=r.canvas.captureStream(30),chunks=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1500000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start(100);
  for(const id of ['black-hole','ancient-swords','hammer-fall','spike-car','butterfly-circle']){
   g.reset();g.world.clear();g.run.level=99;g.run.time=35;g.run.spawnIn=9999;g.run.nextBossAt=9999;g.autoEnabled=false;g.suspended=false;${balls}const card=g.giveCard(id);g.useCard(card.uid,195,350);
   for(let i=0;i<48;i++){g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g,0);await new Promise(resolve=>setTimeout(resolve,33));}
  }
  rec.stop();await Promise.race([done,new Promise((_,reject)=>setTimeout(()=>reject(Error('Recorder timeout')),3000))]);stream.getTracks().forEach(t=>t.stop());const data=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));
  g.pause();r.draw(g,0);const before=r.canvas.toDataURL(),state=JSON.stringify([...g.world.entities]);for(let i=0;i<10;i++)g.update(.05);r.draw(g,0);return{video:btoa(binary),pauseFrozen:before===r.canvas.toDataURL()&&state===JSON.stringify([...g.world.entities]),sheets:Object.keys(r.art.entries).length};
 })()`);
 fs.writeFileSync(path.join(root,'vfx/previews/v15-effects.webm'),Buffer.from(report.video,'base64'));delete report.video;if(!report.pauseFrozen)throw Error('New VFX did not freeze');
 for(const[width,height,name]of[[390,600,'short'],[768,1024,'ipad']]){await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});await new Promise(resolve=>setTimeout(resolve,100));await shot('v15-'+name,`(()=>{${setup}${balls}${deck}r.draw(g,0);return true;})()`);}
 fs.writeFileSync(path.join(root,'vfx/previews/v15-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

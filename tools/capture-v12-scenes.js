const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const evaluate=async expression=>{const v=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(JSON.stringify(v.exceptionDetails));return v.result.value;};
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await new Promise(resolve=>setTimeout(resolve,100));
 const setup=`const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.suspended=true;g.run.time=40;g.run.level=99;g.run.spawnIn=9999;g.run.nextBossAt=9999;g.autoEnabled=false;r.resourceBlocked=false;`;
 const balls=`for(let i=0;i<12;i++){const x=55+(i%4)*93,y=170+Math.floor(i/4)*140;g.world.create({position:{x,y},collider:{radius:21},status:{burn:i%3===0?3:0},balloon:{type:['red','green','blue'][i%3],rank:1,hp:1000,maxHp:1000,xp:0,layered:false,age:1,phase:i,baseX:x}});}`;
 const field=`g.world.create({position:{x:123,y:490},field:{kind:'inferno',radius:65,age:.6,life:3,total:4}});g.world.create({position:{x:278,y:495},field:{kind:'firestorm',radius:62,age:.7,life:3,total:4}});`;
 const cast=id=>`const card=g.giveCard('${id}');g.suspended=false;g.useCard(card.uid,195,320);for(let i=0;i<18;i++)g.update(1/60);g.suspended=true;`;
 for(const id of ['leech-circle','taiji-circle','ancient-swords','stone-prison','tidal-mouth','scarlet-moon','frost-haven','magma-trail']){
  await shot('v12-'+id,`(()=>{${setup}${balls}${cast(id)}${id==='magma-trail'?`g.suspended=false;g.beginAim(g.slingX,g.layout.slingY);g.moveAim(g.slingX+30,g.layout.slingY+80);g.releaseAim();for(let i=0;i<36;i++)g.update(1/60);g.suspended=true;`:''}r.time=g.run.time;r.draw(g,0);return true;})()`);
 }
 for(const mode of ['before','after'])await shot('v12-material-'+mode,`(()=>{${setup}${balls}${field}${cast('leech-circle')}const ready=r.art.ready.bind(r.art);${mode==='before'?`r.art.ready=id=>id==='energy'?false:ready(id);`:''}r.time=g.run.time;r.draw(g,0);r.art.ready=ready;return true;})()`);
 await shot('v12-hand-and-sling',`(()=>{${setup}${balls}for(const id of ['frost-volley','leech-circle','stone-prison'])g.giveCard(id);for(const c of g.run.active.hand)c.age=1;g.run.active.grip=0;g.aim={x:20,y:85};r.time=g.run.time;r.draw(g,0);return true;})()`);
 const report=await evaluate(`(async()=>{
  ${setup}${balls}${field}${cast('leech-circle')}g.aim=null;
  const stream=r.canvas.captureStream(30),chunks=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1500000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start(100);
  const state=JSON.stringify([...g.world.entities]),rng=g.rng;g.rng=()=>{throw Error('Renderer consumed RNG');};
  for(let i=0;i<90;i++){r.time=40+i/30;for(const[,e]of g.world.query('field'))e.field.age=.3+i/30;for(const[,e]of g.world.query('activeEffect'))e.activeEffect.age=.3+i/30;r.draw(g,0);await new Promise(resolve=>setTimeout(resolve,33));}
  g.rng=rng;rec.stop();await Promise.race([done,new Promise((_,reject)=>setTimeout(()=>reject(Error('Recorder timeout')),3000))]);stream.getTracks().forEach(t=>t.stop());const data=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));
  g.pause();r.draw(g,0);const before=r.canvas.toDataURL(),beforeState=JSON.stringify([...g.world.entities]);for(let i=0;i<10;i++)g.update(.05);r.draw(g,0);const pauseFrozen=before===r.canvas.toDataURL()&&beforeState===JSON.stringify([...g.world.entities]);
  const glowCache=r.energyLights?.size||0;
  const ready=r.art.ready.bind(r.art),times={};
  for(const mode of ['fallback','material']){r.art.ready=id=>id==='energy'&&mode==='fallback'?false:ready(id);const costs=[];for(let i=0;i<90;i++){const t=performance.now();r.draw(g,0);if(i>=30)costs.push(performance.now()-t);}costs.sort((a,b)=>a-b);times[mode]={medianSubmitMs:+costs[30].toFixed(3),p95SubmitMs:+costs[57].toFixed(3)};}r.art.ready=ready;
  return{video:btoa(binary),pauseFrozen,glowCache,cosmeticReady:r.art.ready('energy'),times,note:'Desktop software Canvas submission only; not mobile GPU/temperature.'};
 })()`);
 fs.writeFileSync(path.join(root,'vfx/previews/v12-materials.webm'),Buffer.from(report.video,'base64'));delete report.video;
 if(!report.pauseFrozen||report.glowCache>6||!report.cosmeticReady)throw Error(JSON.stringify(report));
 await call('Emulation.setDeviceMetricsOverride',{width:768,height:1024,deviceScaleFactor:1,mobile:true});await new Promise(resolve=>setTimeout(resolve,100));
 await shot('v12-ipad',`(()=>{${setup}${balls}${field}${cast('taiji-circle')}for(const id of ['frost-volley','leech-circle','stone-prison'])g.giveCard(id);for(const c of g.run.active.hand)c.age=1;r.time=g.run.time;r.draw(g,0);return true;})()`);
 fs.writeFileSync(path.join(root,'vfx/previews/v12-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

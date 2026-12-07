const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const setup=`const {game:g,renderer:r}=globalThis.__app;g.reset();g.world.clear();g.run.spawnIn=9999;g.run.nextBossAt=9999;g.run.level=30;g.run.lives=99;g.suspended=true;g.aim=null;`;
 const advance=`function advance(seconds){g.suspended=false;for(let i=0;i<Math.ceil(seconds*60);i++)g.update(1/60);g.suspended=true;r.time=g.run.time;}`;
 const targets=`for(let i=0;i<5;i++){const x=65+i%3*130;g.world.create({position:{x,y:190+Math.floor(i/3)*160},collider:{radius:21},balloon:{type:['red','green','blue','pirate','chick'][i],hp:i+1,maxHp:i+1,layered:true,xp:1,age:.1,baseX:x,phase:i}});}`;
 for(const [name,time,warmup]of [['flow',18,3],['pressure',32,3],['breathe',45,3],['dusk',630,7]]){
  await shot('scenery-'+name,`(()=>{${setup}${advance}g.run.time=${time};advance(${warmup});${targets}r.draw(g);return true;})()`);
 }
 await shot('scenery-warning',`(()=>{${setup}${advance}g.run.time=68;g.run.nextBossAt=72;advance(3);${targets}r.draw(g);return true;})()`);
 await shot('scenery-boss',`(()=>{${setup}${advance}g.run.time=72;g.run.nextBossAt=72;g.run.encounters=2;advance(3);r.draw(g);return true;})()`);
 await shot('scenery-recovery',`(()=>{const {game:g,renderer:r}=globalThis.__app;${advance}const e=g.world.query('boss')[0][1];e.boss.phase='idle';g.world.create({position:{...e.position},velocity:{x:0,y:0},collider:{radius:6},projectile:{damage:9999,remaining:1,bounce:0,blast:0,build:{speed:1},age:0,hit:new Set()}});advance(2);r.draw(g);return true;})()`);
 const capture=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
  ${setup}${advance}${targets}
  const stream=r.canvas.captureStream(30),chunks=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:2000000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start();
  const phases=[];
  for(let i=0;i<360;i++){
   if(i===0)g.run.time=18;
   if(i===75)g.run.time=32;
   if(i===150){g.run.time=68.8;g.run.nextBossAt=72;}
   if(i===300&&g.world.query('boss').length){const e=g.world.query('boss')[0][1];e.boss.phase='idle';g.world.create({position:{...e.position},velocity:{x:0,y:0},collider:{radius:6},projectile:{damage:9999,remaining:1,bounce:0,blast:0,build:{speed:1},age:0,hit:new Set()}});}
   advance(1/30);r.draw(g);if(phases[phases.length-1]!==g.run.scenery.phase)phases.push(g.run.scenery.phase);await new Promise(resolve=>setTimeout(resolve,33));
  }
  rec.stop();await done;stream.getTracks().forEach(t=>t.stop());
  g.pause();r.draw(g);const paused=r.canvas.toDataURL('image/png');for(let i=0;i<10;i++)g.update(.05);r.draw(g);const frozen=paused===r.canvas.toDataURL('image/png');
  const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return{video:btoa(binary),phases,frozen,scenery:g.run.scenery};})()`});
 if(capture.exceptionDetails)throw Error(JSON.stringify(capture.exceptionDetails));
 const value=capture.result.value;if(!value.frozen)throw Error('Paused scenery changed');
 if(!['flow','pressure','warning','boss','recovery'].every(p=>value.phases.includes(p)))throw Error('Missing rhythm phase: '+JSON.stringify(value.phases));
 fs.writeFileSync(path.join(root,'vfx/previews/scenery-rhythm.webm'),Buffer.from(value.video,'base64'));delete value.video;
 fs.writeFileSync(path.join(root,'vfx/previews/scenery-report.json'),JSON.stringify(value,null,2)+'\n');return value;
};

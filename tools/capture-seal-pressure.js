const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const setup=`const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.run.level=99;g.run.time=400;g.run.nextBossAt=0;g.run.encounters=3;g.run.spawnIn=9999;g.autoEnabled=false;g.suspended=false;g.update(1/120);g.suspended=true;const e=g.world.query('boss')[0][1];e.position.x=195;Object.assign(e.boss,{phase:'tell',phaseTime:0,turn:3,hp:10000,maxHp:10000});g.run.build={fire:1,wind:1,ice:1,electric:1,mage:1,multi:1,pierce:1,bounce:1,tornado:1,inferno:1,conduit:1,freeze:1};g.run.stats.projectiles=2;g.run.stats.pierce=1;g.run.stats.bounce=1;g.run.nextBossAt=9999;`;
 const advance=`function advance(s){g.suspended=false;for(let i=0;i<Math.round(s*120);i++)g.update(1/120);g.suspended=true;}`;
 for(const[name,seconds]of[['seal-pressure-tell',.7],['seal-pressure-guards',3.2]])await shot(name,`(()=>{${setup}${advance}advance(${seconds});r.draw(g,0);return true;})()`);
 const result=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
  ${setup}${advance}const chunks=[],stream=r.canvas.captureStream(30),rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1600000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start();let peak=0,counter=false;
  for(let i=0;i<255;i++){if([120,140,160,180].includes(i)){g.suspended=false;g.aim={x:0,y:96};g.releaseAim();g.suspended=true;}advance(1/30);peak=Math.max(peak,g.world.query('balloon').length);if(e.boss.phase==='stunned')counter=true;r.draw(g,0);await new Promise(resolve=>setTimeout(resolve,33));}
  rec.stop();await done;stream.getTracks().forEach(t=>t.stop());const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return{video:btoa(binary),peakGuards:peak,sealCleared:!g.run.seal,counter,shots:g.run.shots};})()`});
 if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));const report=result.result.value;
 if(report.peakGuards<4||!report.sealCleared||!report.counter)throw Error('Seal pressure/counter failed '+JSON.stringify({...report,video:undefined}));
 fs.writeFileSync(path.join(root,'vfx/previews/bat-seal-pressure.webm'),Buffer.from(report.video,'base64'));delete report.video;
 fs.writeFileSync(path.join(root,'vfx/previews/bat-seal-pressure.json'),JSON.stringify(report,null,2)+'\n');return report;
};

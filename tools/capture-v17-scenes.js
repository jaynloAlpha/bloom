const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const setup=`const {game:g,renderer:r}=__app;g.reset();g.world.clear();g.suspended=true;g.run.level=99;g.run.spawnIn=g.run.nextBossAt=9999;g.autoEnabled=false;`;
 const balls=`for(let i=0;i<9;i++){const x=65+(i%3)*130,y=155+Math.floor(i/3)*145;g.world.create({position:{x,y},collider:{radius:21},balloon:{type:['red','green','blue'][i%3],hp:1000,maxHp:1000,layered:false,xp:0,age:0,baseX:x,phase:i}});}`;
 const advance=`function advance(s){g.suspended=false;for(let i=0;i<Math.round(s*120);i++)g.update(1/120);g.suspended=true;}`;
 const cast=id=>`const card=g.giveCard('${id}');g.suspended=false;g.useCard(card.uid,195,320);g.suspended=true;`;
 for(const age of [.12,.4,.72])await shot('v17-thrust-'+String(age).replace('.','-'),`(()=>{${setup}${balls}${advance}${cast('wind-cut')}advance(${age});r.draw(g,0);return true;})()`);
 await shot('v17-sword-rain',`(()=>{${setup}${balls}${advance}${cast('sword-rain')}advance(.24);r.draw(g,0);return true;})()`);
 await shot('v17-ancient-swords',`(()=>{${setup}${balls}${advance}${cast('ancient-swords')}advance(.27);r.draw(g,0);return true;})()`);
 await shot('v17-ninja-impact',`(()=>{${setup}${balls}g.world.create({position:{x:195,y:350},pulse:{kind:'slash',radius:25,total:.45,life:.37,angle:0}});r.draw(g,0);return true;})()`);
 const clown=`${cast('trick-clown')}const e=g.world.query('decoy')[0][1];e.position={x:195,y:350};for(let i=0;i<3;i++){g.world.create({position:{...e.position},velocity:{x:0,y:-1},collider:{radius:6},projectile:{damage:1,remaining:1,bounce:0,blast:0,build:{speed:1},age:0,hit:new Set(),proc:{remaining:0,fieldReady:false}}});advance(1/120);}if(!g.world.query('activeEffect').some(([,e])=>e.activeEffect.kind==='clown-boxes'))throw Error('Clown did not transform');`;
 await shot('v17-clown-triangle',`(()=>{${setup}${balls}${advance}${clown}advance(.45);r.draw(g,0);return true;})()`);
 for(let chapter=0;chapter<4;chapter++)await shot('v17-scene-'+chapter,`(()=>{${setup}${balls}${advance}g.run.scenery.chapter=${chapter};g.run.scenery.pending=${(chapter+1)%4};advance(3.6);if(g.run.scenery.transition?.kind!=='dissolve'||!g.beginAim(g.slingX,g.layout.slingY+30))throw Error('Transition blocked input');r.draw(g,0);return true;})()`);
 const video=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
  ${setup}${advance}const chunks=[],stream=r.canvas.captureStream(30),rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1600000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start();
  for(const kind of ['thrust','rain','ancient','clown']){
   g.reset();g.world.clear();g.run.level=99;g.run.spawnIn=g.run.nextBossAt=9999;g.autoEnabled=false;g.suspended=true;${balls}
   if(kind==='thrust'){${cast('wind-cut')}}else if(kind==='rain'){${cast('sword-rain')}}else if(kind==='ancient'){${cast('ancient-swords')}}else{${clown}}
   for(let i=0;i<60;i++){advance(1/30);r.draw(g,0);await new Promise(resolve=>setTimeout(resolve,33));}
  }
  rec.stop();await done;stream.getTracks().forEach(t=>t.stop());const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return{video:btoa(binary),continuousRoutes:4};})()`});
 if(video.exceptionDetails)throw Error(JSON.stringify(video.exceptionDetails));const report=video.result.value;fs.writeFileSync(path.join(root,'vfx/previews/v17-thrust-triangle.webm'),Buffer.from(report.video,'base64'));delete report.video;
 fs.writeFileSync(path.join(root,'vfx/previews/v17-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

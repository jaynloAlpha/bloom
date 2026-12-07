const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const evaluate=async expression=>{const v=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(JSON.stringify(v.exceptionDetails));return v.result.value;};
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await new Promise(resolve=>setTimeout(resolve,100));
 const setup=`const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.suspended=true;g.run.time=35;g.run.level=99;g.run.spawnIn=9999;g.run.nextBossAt=9999;g.autoEnabled=false;const card=g.giveCard('shatter-sword');g.suspended=false;g.useCard(card.uid,195,320);g.suspended=true;const e=g.world.query('activeEffect')[0][1];`;
 for(const age of[.08,.18,.24,.32,.45,.68,1.1,2.88])await shot('screen-fracture-'+age,`(()=>{${setup}e.activeEffect.age=${age};e.activeEffect.life=3-${age};r.time=35+${age};r.draw(g,0);return true;})()`);
 const report=await evaluate(`(async()=>{
  ${setup}const stream=r.canvas.captureStream(30),chunks=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1500000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start(100);
  for(let i=0;i<81;i++){g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g,0);await new Promise(resolve=>setTimeout(resolve,33));}
  rec.stop();await Promise.race([done,new Promise((_,reject)=>setTimeout(()=>reject(Error('Recorder timeout')),3000))]);stream.getTracks().forEach(t=>t.stop());const data=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));
  const segments=[];for(const age of[.18,.24,.32,.45,.68]){e.activeEffect.age=age;e.activeEffect.life=3-age;r.draw(g,0);segments.push({age});}g.pause();r.draw(g,0);const before=r.canvas.toDataURL(),state=JSON.stringify([...g.world.entities]);for(let i=0;i<20;i++)g.update(.05);r.draw(g,0);
  return{video:btoa(binary),pauseFrozen:before===r.canvas.toDataURL()&&state===JSON.stringify([...g.world.entities]),timeline:segments};
 })()`);
 fs.writeFileSync(path.join(root,'vfx/previews/screen-fracture.webm'),Buffer.from(report.video,'base64'));delete report.video;if(!report.pauseFrozen)throw Error('Fracture changed during pause');
 await call('Emulation.setDeviceMetricsOverride',{width:768,height:1024,deviceScaleFactor:1,mobile:true});await new Promise(resolve=>setTimeout(resolve,100));
 await shot('screen-fracture-ipad',`(()=>{${setup}e.activeEffect.age=.68;e.activeEffect.life=2.32;r.time=35.68;for(const[x,y]of[[65,200],[310,215],[75,450],[320,480]])g.world.create({position:{x,y},collider:{radius:20},balloon:{type:'red',hp:100,layered:false,baseX:x,phase:0}});r.draw(g,0);return true;})()`);
 fs.writeFileSync(path.join(root,'vfx/previews/screen-fracture-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

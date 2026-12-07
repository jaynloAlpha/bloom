const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const setup=`const {game:g,renderer:r}=__app;g.reset();g.world.clear();g.run.level=99;g.run.spawnIn=g.run.nextBossAt=9999;g.autoEnabled=false;g.suspended=true;`;
 for(let chapter=0;chapter<4;chapter++)await shot('journey-continuous-'+chapter,`(()=>{${setup}g.run.scenery.chapter=${chapter};g.run.scenery.pending=${(chapter+1)%4};g.suspended=false;for(let i=0;i<432;i++)g.update(1/120);g.suspended=true;if(g.run.scenery.transition?.kind!=='dissolve')throw Error('Non-continuous transition');r.draw(g,0);return true;})()`);
 const result=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
  ${setup}g.run.scenery.pending=1;const chunks=[],stream=r.canvas.captureStream(30),rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1500000});
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start();
  for(let i=0;i<480;i++){if(i===240)g.run.scenery.pending=2;g.suspended=false;g.update(1/30);g.suspended=true;r.draw(g,0);await new Promise(resolve=>setTimeout(resolve,33));}
  rec.stop();await done;stream.getTracks().forEach(t=>t.stop());
  const data=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));return{video:btoa(binary),chapter:g.run.scenery.chapter,gameTime:g.run.time,frames:480,curtain:false};})()`});
 if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));const report=result.result.value;
 if(report.chapter!==2||report.gameTime<15.9)throw Error('Continuous scenery stopped gameplay time');
 fs.writeFileSync(path.join(root,'vfx/previews/scene-journey.webm'),Buffer.from(report.video,'base64'));delete report.video;
 await call('Emulation.setDeviceMetricsOverride',{width:1180,height:820,deviceScaleFactor:1,mobile:false});
 await shot('ipad-landscape-journey-continuous',`(()=>{${setup}r.resize({width:1180,height:820,top:48,bottom:20,dpr:1});g.resize(r.height,r.pullGain);g.run.scenery.chapter=1;g.run.scenery.transition={from:1,to:2,kind:'dissolve',age:3.6,total:7.2,initial:.12};r.draw(g,0);return true;})()`);
 fs.writeFileSync(path.join(root,'vfx/previews/scene-journey-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const setup=(encounter,phase)=>`const {game:g,renderer:r}=globalThis.__app;g.reset();g.world.clear();g.run.encounters=${encounter-1};g.run.time=72;g.run.nextBossAt=72;g.suspended=false;g.update(.02);g.suspended=true;g.run.spawnIn=999;g.run.lives=99;g.run.level=30;g.aim=null;const e=g.world.query('boss')[0][1],b=e.boss;Object.assign(b,{phase:'${phase}',phaseTime:20,turn:${phase==='paw'?2:1},spinAge:1,neckAngle:Math.PI/2,skillAge:.3,emitIn:0,emitted:0});`;
 await shot('enemies-v6',`(()=>{const {game:g,renderer:r}=globalThis.__app;g.reset();g.world.clear();g.suspended=true;g.aim=null;for(const [i,t]of ${JSON.stringify(require('../src/config/balloons').filter(t=>['pirate','longcat','chick','apple','vulture','splash'].includes(t.id)))}.entries()){const x=75+i%3*120;g.world.create({position:{x,y:200+Math.floor(i/3)*190},collider:{radius:27},balloon:{type:t.id,hp:t.hp,maxHp:t.hp,layered:true,xp:t.xp,age:1.1,phase:i,baseX:x}});}r.draw(g);return true;})()`);
 await shot('bear-paw-v6',`(()=>{${setup(3,'paw')}r.time=g.run.time;r.draw(g);return true;})()`);
 await shot('bear-roll-v6',`(()=>{${setup(3,'roll')}for(let i=0;i<35;i++){g.suspended=false;g.update(1/30);g.suspended=true;}r.time=g.run.time;r.draw(g);return true;})()`);
 await shot('giraffe-fan-v6',`(()=>{${setup(2,'neck-spin')}for(let i=0;i<17;i++){g.suspended=false;g.update(1/60);g.suspended=true;}r.time=g.run.time;r.draw(g);return true;})()`);
 async function record(name,encounter,phase,count){
  const result=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
   ${setup(encounter,phase)}
   const stream=r.canvas.captureStream(30),chunks=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1800000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start();
   const converted=new Set();
   for(let i=0;i<${count};i++){
    if(${encounter}===3&&i===90)Object.assign(b,{phase:'paw',phaseTime:20,skillAge:0});
    if(i%10===0){
      g.run.cooldown=0;const pull=64/r.scale,dy=g.layout.slingY-(e.position.y+31),flight=(1008-Math.sqrt(1008*1008-440*dy))/220;
      const nextPaw=Math.floor((b.skillAge+flight)*4)%4;
      const targetX=${encounter}===2?e.position.x+32:195+Math.sin((b.age+flight)*.8)*56+(nextPaw===2?58:-43);
      const dx=(195-targetX)/dy*pull;
      g.beginAim(195,g.layout.slingY);g.moveAim(195+dx,g.layout.slingY+pull);g.releaseAim();
    }
    g.suspended=false;g.update(1/30);g.suspended=true;
    for(const [id,e]of g.world.query('balloon'))if(e.balloon.returning)converted.add(id);
    r.time=g.run.time;r.draw(g);await new Promise(resolve=>setTimeout(resolve,33));
   }
   rec.stop();await done;stream.getTracks().forEach(t=>t.stop());const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return{video:btoa(binary),converted:converted.size,balloons:g.world.query('balloon').length};})()`});
  if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));
  const value=result.result.value;fs.writeFileSync(path.join(root,'vfx/previews',name+'.webm'),Buffer.from(value.video,'base64'));delete value.video;return value;
 }
 const fan=await record('giraffe-fan-v6',2,'neck-spin',105),bear=await record('bear-skills-v6',3,'roll',180);
 if(!fan.converted||!bear.converted)throw Error('Expected real converted balloons in both encounter recordings: '+JSON.stringify({fan,bear}));
 const devices=[];
 for(const [name,width,height,dpr]of [['first-person-v6',390,844,2],['small-first-person-v6',320,568,2],['ipad-first-person-v6',1180,820,1]]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:true});
  await new Promise(resolve=>setTimeout(resolve,200));
  await shot(name,`(()=>{const {game:g,renderer:r}=globalThis.__app;g.reset();g.suspended=true;g.beginAim(195,g.layout.slingY);g.moveAim(187,g.layout.slingY+64/r.scale);r.draw(g);return true;})()`);
  const info=await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const {game:g,renderer:r}=globalThis.__app;return{name:'${name}',charge:g.pullStrength(),dangerY:g.layout.dangerY,slingY:g.layout.slingY,fullPullPx:96/g.pullGain*r.scale,bottomClearancePx:r.info.height-(r.offsetY+(g.layout.slingY+96/g.pullGain)*r.scale)};})()`});
  if(info.result.value.charge<.999||info.result.value.fullPullPx>64.1||info.result.value.bottomClearancePx<32)throw Error('Full-pull device check failed: '+JSON.stringify(info.result.value));devices.push(info.result.value);
 }
 const report={fan,bear,devices};fs.writeFileSync(path.join(root,'vfx/previews/v6-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

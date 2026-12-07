const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const evaluate=async expression=>{const v=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(JSON.stringify(v.exceptionDetails));return v.result.value;};
 const setup=`const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.suspended=true;g.run.time=40;g.run.level=99;g.run.spawnIn=9999;g.run.nextBossAt=9999;g.autoEnabled=false;r.resourceBlocked=false;`;
 const balls=`for(const[type,x,y]of [['red',80,220],['green',195,260],['blue',310,215],['stone',130,360],['rocket',270,390]])g.world.create({position:{x,y},collider:{radius:21},balloon:{type,color:'#A89978',rank:1,hp:8,maxHp:8,xp:1,layered:false,age:1,phase:0,baseX:x}});`;
 await shot('v9-hand',`(()=>{${setup}${balls}for(const id of ['absolute-winter','wind-cut','heal-two','bounce-bomb'])g.giveCard(id);for(const card of g.run.active.hand)card.age=1;g.run.handOffset=-38;r.draw(g);return true;})()`);
 const point=await evaluate(`(()=>{const r=__app.renderer,a=r.actions.find(a=>a.action==='active:4');return{x:(a.x+a.w/2)*r.scale+r.offsetX,y:(a.y+a.h/2)*r.scale+r.offsetY};})()`);
 await call('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});
 await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:230,y:430,button:'left',buttons:1});
 await shot('v9-drag',`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;r.draw(g);return true;})()`);
 await evaluate(`__app.game.suspended=false`);
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:230,y:430,button:'left',clickCount:1});
 const input=await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;r.draw(g);return{hand:g.run.active.hand.length,effects:g.world.query('activeEffect').map(([,e])=>e.activeEffect.kind),slingX:g.slingX};})()`);
 if(input.hand!==3||!input.effects.includes('bounce-bomb'))throw Error('Pointer cast failed: '+JSON.stringify(input));
 for(const chapter of[0,1,2,3])await shot('v9-scene-'+chapter,`(()=>{${setup}${balls}g.run.scenery.chapter=${chapter};g.run.scenery.dusk=.1;r.draw(g);return true;})()`);
 await shot('v9-boss-tension',`(()=>{${setup}${balls}g.run.nextBossAt=0;g.suspended=false;for(let i=0;i<100;i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g);return true;})()`);
 for(const[id,seconds]of [['black-hole',.4],['hurricane',.5],['ninja-pair',.4],['thorn-root',.6],['ice-plow',.5],['echo-thunder',.08]]){
  await shot('v9-'+id,`(()=>{${setup}${balls}const c=g.giveCard('${id}');g.suspended=false;g.useCard(c.uid,195,220);for(let i=0;i<${Math.ceil(seconds*60)};i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g);return true;})()`);
 }
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await new Promise(resolve=>setTimeout(resolve,100));
 const victory=await evaluate(`(async()=>{
  ${setup}g.run.nextBossAt=0;g.suspended=false;g.update(.02);const boss=g.world.query('boss')[0][1];boss.boss.hp=.01;g.run.nextBossAt=9999;
  const card=g.giveCard('echo-thunder');g.useCard(card.uid,195,200);g.update(1/120);g.suspended=true;
  if(!g.run.defeat)throw Error('Boss did not enter its defeat animation');
  const stream=r.canvas.captureStream(30),chunks=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:900000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start(100);const frames={};
  for(let i=0;i<88;i++){g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g,0);if([15,40,57,84].includes(i))frames[i]=r.canvas.toDataURL('image/png').split(',')[1];await new Promise(resolve=>setTimeout(resolve,33));}
  rec.stop();await Promise.race([done,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Recorder stop timeout')),3000))]);stream.getTracks().forEach(t=>t.stop());const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  const report={video:btoa(binary),frames,chapter:g.run.scenery.chapter,bosses:g.run.bosses,hand:g.run.active.hand.length};
  g.pause();r.draw(g);const before=r.canvas.toDataURL();for(let i=0;i<20;i++)g.update(.05);r.draw(g);report.pauseFrozen=before===r.canvas.toDataURL();return report;
 })()`);
 fs.writeFileSync(path.join(root,'vfx/previews/v9-victory.webm'),Buffer.from(victory.video,'base64'));delete victory.video;
 for(const[name,b64]of Object.entries(victory.frames))fs.writeFileSync(path.join(root,'vfx/previews/v9-victory-'+name+'.png'),Buffer.from(b64,'base64'));delete victory.frames;
 if(victory.chapter!==1||victory.bosses!==1||!victory.pauseFrozen)throw Error(JSON.stringify(victory));
 await call('Emulation.setDeviceMetricsOverride',{width:768,height:1024,deviceScaleFactor:1,mobile:true});
 await new Promise(resolve=>setTimeout(resolve,100));
 await shot('v9-ipad-hand',`(()=>{${setup}${balls}for(const id of ['ninja-pair','last-heart','heal-three','black-hole'])g.giveCard(id);for(const card of g.run.active.hand)card.age=1;g.run.handOffset=-38;r.draw(g);return true;})()`);
 const report={input,victory};fs.writeFileSync(path.join(root,'vfx/previews/v9-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const setup=`const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.run.spawnIn=g.run.nextBossAt=9999;g.autoEnabled=false;g.suspended=true;function take(id){g.run.pending=1;g.mode='upgrade';g.run.choices=[id];if(!g.choose(id))throw Error('Invalid fixture '+id);}function advance(s){g.suspended=false;for(let i=0;i<Math.round(s*120);i++)g.update(1/120);g.suspended=true;}`;
 const prepared=`for(const id of['ninja','wind','fire','multi','pierce','ward','tornado'])take(id);`;
 const balls=`for(let i=0;i<9;i++){const x=65+i%3*130,y=200+Math.floor(i/3)*130;g.world.create({position:{x,y},collider:{radius:21},balloon:{type:['red','green','blue'][i%3],hp:1000,maxHp:1000,layered:false,xp:0,age:0,baseX:x,phase:i}});}`;
 await shot('rogue-branches',`(()=>{${setup}${prepared}g.run.pending=1;g.mode='upgrade';g.run.choices=['wind-anchor','wind-hunter','firestorm'];r.draw(g,0);return true;})()`);
 await shot('rogue-rare',`(()=>{${setup}${prepared}g.run.draft.opportunities=1;g.run.draft.guaranteed=true;g.run.pending=1;g.mode='running';advance(1/120);r.draw(g,0);return true;})()`);
 const complete=`for(const id of['ninja','wind','electric','multi','multi','pierce','pierce','ward','tornado','conduit','wind-anchor','chain-relay','thunderstorm'])take(id);`;
 await shot('rogue-replacement',`(()=>{${setup}${complete}let found=false;for(let i=0;i<80&&!found;i++){g.run.draft.opportunities=1;g.run.pending=1;g.mode='running';advance(1/120);found=g.run.choices.some(id=>g.run.draft.meta[id]?.replace);}if(!found)throw Error('No replacement shown');r.draw(g,0);return true;})()`);
 await shot('rogue-keepsakes',`(()=>{${setup}for(const id of['mage','fire','blast','wind','ward','inferno','tornado']){if(id==='tornado'){take('pierce');}take(id);}g.mode='ready';r.draw(g,0);return true;})()`);
 await shot('rogue-victory',`(()=>{${setup}g.run.bosses=5;g.mode='running';advance(1/120);if(g.mode!=='won')throw Error('Victory missing');r.draw(g,0);return true;})()`);
 await call('Emulation.setDeviceMetricsOverride',{width:1180,height:820,deviceScaleFactor:1,mobile:false});
 await shot('ipad-landscape-rogue',`(()=>{${setup}${prepared}r.resize({width:1180,height:820,top:48,bottom:20,dpr:1});g.resize(r.height,r.pullGain);g.mode='upgrade';g.run.pending=1;g.run.choices=['wind-anchor','wind-hunter','firestorm'];r.draw(g,0);if(r.actions.some(a=>a.y<0||a.y+a.h>r.height))throw Error('Out of bounds card controls');return true;})()`);
 await call('Emulation.setDeviceMetricsOverride',{width:430,height:920,deviceScaleFactor:2,mobile:true});
 const video=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
  ${setup}r.resize({width:430,height:920,top:0,bottom:0,dpr:2});g.resize(r.height,r.pullGain);const chunks=[],stream=r.canvas.captureStream(30),rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1600000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>rec.onstop=resolve);rec.start();
  for(const kind of ['hunter','nova','relay','eye']){
   g.reset();g.world.clear();g.run.level=99;g.run.spawnIn=g.run.nextBossAt=9999;g.autoEnabled=false;g.suspended=true;${balls}
   if(kind==='hunter')g.world.create({position:{x:195,y:390},field:{kind:'tornado',radius:42,life:1.6,total:1.6,age:0,tick:0,damage:2,fuel:4.8,build:{'wind-hunter':1}}});
   if(kind==='nova')g.world.create({position:{x:195,y:390},field:{kind:'inferno',radius:46,life:2.4,total:2.4,age:0,tick:0,damage:2,fuel:5.6,build:{'fire-nova':1}}});
   if(kind==='eye')g.world.create({position:{x:195,y:390},field:{kind:'tornado',radius:42,life:1.6,total:1.6,age:0,tick:0,damage:2,fuel:4.8,build:{'borrowed-eye':1}}});
   for(let i=0;i<60;i++){
    if((kind==='relay'&&i%10===0)||(kind==='eye'&&i===9))g.world.create({position:{x:kind==='eye'?195:65,y:kind==='eye'?490:460},velocity:{x:0,y:-700},collider:{radius:6},projectile:{damage:1,remaining:1,bounce:0,blast:0,charge:1,age:0,hit:new Set(),build:kind==='eye'?{wind:1}:{electric:1,conduit:1,'chain-relay':1,'relay-nail':1},cast:{fieldReady:false},proc:{remaining:8,fieldReady:false}}});
    advance(1/30);r.draw(g,0);await new Promise(resolve=>setTimeout(resolve,33));
   }
  }
  rec.stop();await done;stream.getTracks().forEach(t=>t.stop());const data=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));return{video:btoa(binary),scenes:4};})()`});
 if(video.exceptionDetails)throw Error(JSON.stringify(video.exceptionDetails));const report=video.result.value;fs.writeFileSync(path.join(root,'vfx/previews/rogue-abilities.webm'),Buffer.from(report.video,'base64'));delete report.video;fs.writeFileSync(path.join(root,'vfx/previews/rogue-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

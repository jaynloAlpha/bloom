// Capture the actual renderer, including its full-height background transform.
const fs=require('node:fs'),path=require('node:path'),{themes,artVersion}=require('../src/config/boss-scenes');
module.exports=async function(call,root){
 async function evaluate(expression){const out=await call('Runtime.evaluate',{returnByValue:true,expression});if(out.exceptionDetails)throw Error(JSON.stringify(out.exceptionDetails));return out.result.value;}
 const rows=[];
 async function shot(name,chapter,age,info,home=false,transition=false,actors=false){
  if(process.argv.includes('--trace'))console.log('QA: '+name);
  const result=await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;g.reset();g.world.clear();const info=${JSON.stringify(info)};if(!r.sceneQaSize||r.sceneQaSize!==JSON.stringify(info)){r.resize(info);r.sceneQaSize=JSON.stringify(info);}g.resize(r.height,r.pullGain);g.mode=${JSON.stringify(home?'ready':'running')};g.run.spawnIn=g.run.nextBossAt=9999;g.run.scenery.chapter=${chapter};g.run.scenery.age=${age};r.time=${age};${transition?`g.run.scenery.transition={from:${chapter},to:${(chapter+1)%15},kind:'dissolve',age:3.6,total:7.2,initial:.12};`:''}r.draw(g,0);
   ${actors?`g.run.scenery.threat=1;g.run.scenery.dusk=.2;for(let i=0;i<10;i++){const x=55+(i%4)*93,y=r.height*(.34+Math.floor(i/4)*.14);g.world.create({position:{x,y},collider:{radius:21},balloon:{type:['mint','coral','blue'][i%3],hp:1,maxHp:1,age:.7,phase:i,baseX:x}});}g.world.create({position:{x:195,y:142},collider:{radius:55},boss:{kind:${JSON.stringify(themes[chapter].boss)},phase:'idle',age:.7,skillAge:.7,hp:1000,maxHp:1000,flash:0,enraged:false,shield:false,artScale:1}});r.draw(g,0);`:''}
   const sample=y=>Array.from(r.ctx.getImageData(Math.floor((r.offsetX+195*r.scale)*r.info.dpr),y,1,1).data);
   const top=sample(0),bottom=sample(r.canvas.height-1);if(!top.slice(0,3).some(Boolean)||!bottom.slice(0,3).some(Boolean)||top[3]!==255||bottom[3]!==255)throw Error('Black or transparent vertical bar');
   const side=r.offsetX>3?Array.from(r.ctx.getImageData(1,Math.floor(r.canvas.height/2),1,1).data):null;if(side&&side.slice(0,3).some(Boolean))throw Error('Tablet side margin was painted');
   for(const a of r.actions){const p=r.toLogical(r.offsetX+(a.x+a.w/2)*r.scale,r.offsetY+(a.y+a.h/2)*r.scale);if(r.actionAt(p.x,p.y)!==a.action)throw Error('Misaligned button '+a.action);}
   return{top,bottom,side,height:r.height,offsetY:r.offsetY,actions:r.actions.length};})()`);
  // Keep the pixel assertions above lossless. A high-quality JPEG transports
  // visual proofs without multi-megabyte PNG strings retaining CDP buffers.
  if(process.argv.includes('--trace'))console.log('QA: rendered '+name);
  const pixels=await evaluate("__app.renderer.canvas.toDataURL('image/jpeg',.95).split(',')[1]");
  fs.writeFileSync(path.join(root,'vfx/previews/'+name+'.jpg'),Buffer.from(pixels,'base64'));return result;
 }
 const phone={width:440,height:956,top:104,bottom:34,dpr:2};
 for(let i=0;i<themes.length;i++){
  const name='scene-'+artVersion+'-'+String(i+1).padStart(2,'0');const report=await shot(name,i,.7,phone);
  await shot(name+'-motion',i,2.5,phone);const a=fs.readFileSync(path.join(root,'vfx/previews/'+name+'.jpg')),b=fs.readFileSync(path.join(root,'vfx/previews/'+name+'-motion.jpg'));
  if(a.equals(b))throw Error('Static theme '+themes[i].id);rows.push({boss:themes[i].boss,theme:themes[i].name,...report,motion:true});
 }
 const home=await shot('scene-'+artVersion+'-iphone-home',0,.7,phone,true);
 const ipad=await shot('scene-'+artVersion+'-ipad',2,.7,{width:1180,height:820,top:48,bottom:20,dpr:1});
 await shot('scene-'+artVersion+'-dissolve',5,2,phone,false,true);
 for(const chapter of [0,3,5])await shot('scene-'+artVersion+'-combat-'+chapter,chapter,.7,phone,false,false,true);
 const report={themes:rows,phone,home,ipad,passed:true};fs.writeFileSync(path.join(root,'docs/boss-scenes-visual-qa.json'),JSON.stringify(report,null,2)+'\n');return{themes:rows.length,animated:rows.every(r=>r.motion),home,ipad,passed:true};
};

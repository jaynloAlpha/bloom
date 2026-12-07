// Visual fixtures use real game updates, original cels, and production renderer.
module.exports=async function(call,shot){
 const actors=require('../src/config/festival-balloons').filter(a=>!a.artPending),bosses=require('../src/config/festival-bosses');
 const setup=`const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.mode='running';g.run.level=100000;g.run.spawnIn=g.run.nextBossAt=99999;g.run.endless=true;g.autoEnabled=false;g.suspended=true;g.run.bosses=5;g.run.time=800;g.run.buildPicks=25;r.time=.6;`;
 for(let page=0;page<Math.ceil(actors.length/8);page++){
  const rows=actors.slice(page*8,page*8+8);
  await shot('festival-actors-'+(page+1),`(()=>{${setup}const actors=${JSON.stringify(rows)};for(let i=0;i<actors.length;i++){const a=actors[i],x=92+i%2*200,y=170+Math.floor(i/2)*135;g.world.create({position:{x,y},collider:{radius:28},balloon:{type:a.id,hp:10,maxHp:10,color:a.color,phase:i,baseX:x,age:.6,layered:false}});}r.draw(g,0);for(let i=0;i<actors.length;i++)r.text(actors[i].rank+' '+actors[i].name,92+i%2*200,220+Math.floor(i/2)*135,11,'#F1DEB5','center');return true;})()`);
 }
 for(let i=0;i<bosses.length;i++){
  const skill=i===0?3:i===2?2:i===8?0:i===9?4:0;
  await shot('festival-boss-'+bosses[i].id,`(()=>{${setup}g.suspended=false;g.run.time=0;g.run.bosses=0;g.run.encounters=${i+5};g.run.nextBossAt=0;g.update(.02);g.run.nextBossAt=99999;const e=g.world.query('boss')[0][1];e.boss.phaseTwo=true;e.boss.hp=e.boss.maxHp*.45;e.boss.phase='tell';e.boss.phaseTime=0;e.boss.nextSkill=${skill};for(let n=0;n<120;n++)g.update(1/120);g.suspended=true;g.aim={x:-15,y:85};r.draw(g,0);return true;})()`);
 }
 await shot('festival-boss-outro',`(()=>{${setup}g.run.defeat={kind:'emperor-seal',age:1.1,total:1.75,entity:{position:{x:195,y:174},collider:{radius:50},boss:{kind:'emperor-seal',phase:'idle',phaseTwo:true,age:2,skillAge:0}}};r.draw(g,0);return true;})()`);
 await call('Emulation.setDeviceMetricsOverride',{width:1180,height:820,deviceScaleFactor:1,mobile:false});
 await shot('ipad-landscape-festival',`(()=>{${setup}r.resize({width:1180,height:820,top:48,bottom:20,dpr:1});g.resize(r.height,r.pullGain);g.world.create({position:{x:195,y:174},collider:{radius:50},boss:{kind:'elegant-penguin',phase:'sing',skillAge:1,phaseTime:3,phaseTwo:true,hp:200,maxHp:800}});for(let i=0;i<6;i++){const a=${JSON.stringify(actors.slice(0,6))}[i];g.world.create({position:{x:70+i%3*125,y:330+Math.floor(i/3)*130},collider:{radius:24},balloon:{type:a.id,hp:10,maxHp:10,color:a.color,phase:i,baseX:70+i%3*125,age:.3,layered:false}});}g.giveCard('freeze-all');g.giveCard('spike-car');g.aim={x:-10,y:80};r.draw(g,0);return true;})()`);
 return{actorForms:actors.length,bosses:bosses.length,scenes:Math.ceil(actors.length/8)+12,pendingArt:require('../src/config/festival-art-state').pending};
};

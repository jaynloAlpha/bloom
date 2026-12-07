const {difficulty}=require('../config/difficulties');
const ordinary={offset:0,speed:1};
function step(game,e,dt){
 const festival=require('./festival-enemies').step(game,e,dt);if(festival)return festival;
 if(!['kabutack','monkey','thunder-fighter','dolphin'].includes(e.balloon.type))return ordinary;
 const b=e.balloon,t=b.age||0,d=difficulty(game);let offset=0,speed=1;
 if(b.type==='kabutack'){
  const u=t%4;b.abilityTell=u>2.6&&u<3.25?3.25-u:0;
  if(u>=3.25)offset=Math.sin((u-3.25)/.75*Math.PI)*34*Math.cos(b.phase);
 }
 if(b.type==='monkey'){
  const u=t%3.5;b.abilityTell=u>2.3&&u<2.8?2.8-u:0;
  if(u>=2.8)offset=Math.sin((u-2.8)/.7*Math.PI)*45*Math.sin(b.phase+.8);
 }
 if(b.type==='thunder-fighter'){
  const u=t%4.8;b.abilityTell=u>2.25&&u<3?3-u:0;
  speed=u>=3&&u<4.2?2:1;
  const serial=Math.floor(t/4.8);
  if(u>=3&&b.volleySerial!==serial){
   b.volleySerial=serial;
   if(game.world.query('balloon').filter(([,a])=>a.balloon.type==='bullet').length<Math.max(1,Math.round(4*d.bossCount))){
    const id=require('./factory').spawnBalloon(game,e.position.x,e.position.y+28,require('./balloon-rules').spec('bullet'));
    if(id!==null){game.world.get(id).balloon.launch={x:0,y:22,life:.3,total:.3};game.sound('release_soft');}
   }
  }
 }
 if(b.type==='dolphin'){
  b.escortIn=(b.escortIn===undefined?1.4:b.escortIn)-dt;b.auraFlash=Math.max(0,(b.auraFlash||0)-dt);
  if(b.escortIn<=0){b.escortIn=4;b.auraFlash=.8;
   for(const[,near]of game.world.query('balloon'))if(near!==e&&Math.hypot(near.position.x-e.position.x,near.position.y-e.position.y)<88)near.balloon.airBoost=Math.max(near.balloon.airBoost||0,1.3);
  }
  offset=Math.sin(t*2+b.phase)*23;
 }
 return{offset,speed};
}
module.exports={step};

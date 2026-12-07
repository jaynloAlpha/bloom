const {difficulty}=require('../config/difficulties'),rules=require('./balloon-rules');
const TAU=Math.PI*2;
function pose(b){const active=b.phase==='waltz'?4:b.phase==='gallop'?8:b.phase==='encore'?12:0,index=b.encounter?.move?({waltz:4,gallop:8,encore:12}[b.encounter.move]||0)+require('./boss-acting').sample({boss:b}).frame:active+Math.floor((b.skillAge||b.age||0)*(active===4?15:active?9:5))%4;return{index,angle:Math.sin((b.age||0)*1.5)*.035};}
function emit(game,e,x,y,rank,vx=0,vy=55){
 const id=require('./factory').spawnBalloon(game,Math.max(30,Math.min(360,x)),y,rules.rankSpec(rank));
 if(id!==null){const b=game.world.get(id).balloon;b.launch={x:vx,y:vy,life:.65,total:.65};}return id;
}
function skill(game,e,tempo){
 const b=e.boss,d=difficulty(game);b.skillAge=(b.skillAge||0)+tempo;
 if(b.phase==='waltz'){
  b.emitIn-=tempo;
  if(b.emitIn<=0&&b.emitted<Math.max(4,Math.round((b.enraged?12:9)*d.bossCount))){
   const angle=b.emitted*2.399+b.skillAge*2.2,x=e.position.x+Math.cos(angle)*75,y=e.position.y+35+Math.sin(angle)*14;
   emit(game,e,x,y,(game.run.endless?5:4)+b.emitted%3,Math.cos(angle)*130,50);b.emitIn=.31;b.emitted++;game.sound('release_soft',.6);
  }
 }
 if(b.phase==='gallop'){
  b.emitIn-=tempo;
  if(b.emitIn<=0&&b.emitted<Math.max(2,Math.round(3*d.bossCount))){
   for(let lane=0;lane<3;lane++)if(lane!==b.safeLane)emit(game,e,65+lane*130,e.position.y+68,(game.run.endless?6:5)+(lane+b.emitted)%3,0,72);
   b.emitted++;b.emitIn=.63;game.sound('gust',.45);
  }
 }
 if(b.phase==='encore'){
  if(b.skillAge<1.15){
   for(const[id,target]of game.world.query('balloon')){
    if(b.stored>=3)break;
    if(target.status?.frozen>0||target.balloon.cardHold>0)continue;
    const dx=e.position.x-target.position.x,dy=e.position.y+38-target.position.y,dist=Math.hypot(dx,dy);
    if(dist>150)continue;target.position.x+=dx*Math.min(1,tempo*4);target.balloon.baseX=target.position.x;target.position.y+=dy*Math.min(1,tempo*4);
    if(dist<28){game.world.destroy(id);b.stored++;}
   }
  }else if(!b.released){
   b.released=true;const count=Math.max(2,Math.round((2+b.stored)*d.bossCount));
   for(let i=0;i<count;i++){const side=i-(count-1)/2;emit(game,e,e.position.x+side*28,e.position.y+70,(game.run.endless?7:6)+i%3,side*60,80);}game.sound('ghost',.7);
  }
 }
 if(b.phaseTime>0)return;
 b.skillAge=0;
 if(b.phase==='tell'){
  b.phase=['waltz','gallop','encore'][(b.turn-1)%3];b.phaseTime=b.phase==='waltz'?3.7:b.phase==='gallop'?2.6:2.3;b.emitIn=0;b.emitted=0;b.stored=0;b.coreHits=0;b.released=false;
  game.sound(b.phase==='encore'?'ghost_tell':'gust',.8);
 }else if(['enter','idle','stunned'].includes(b.phase)){
  b.turn++;b.phase='tell';b.phaseTime=b.enraged?1:1.25;b.safeLane=(b.turn+1)%3;game.sound('boss_tell');
 }else{b.phase='idle';b.phaseTime=b.enraged?.9:1.45;}
}
function hit(game,e,charge){
 const b=e.boss;if(b.phase!=='encore'||b.released)return;
 b.coreHits=(b.coreHits||0)+(charge>=.85?2:1);
 const needed=difficulty(game).id==='companion'?3:6;
 if(b.coreHits>=needed){b.phase='stunned';b.phaseTime=1.7;b.skillAge=0;b.stored=0;b.released=true;game.sound('shield_break');}
}
module.exports={skill,hit,pose};

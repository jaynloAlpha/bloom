const {difficulty}=require('../config/difficulties'),rules=require('./balloon-rules');
const seal=require('./build-seal'),sealConfig=require('../config/bat-seal');
function sealProfile(game){return sealConfig.profiles[difficulty(game).id];}
function sealTell(game,e){
 const a=e.boss.sealAttack,p=sealProfile(game);
 if(!a||game.run.seal?.source!==e||a.volley>=p.volleys)return[];
 const t=(a.age-a.next+p.tell)/p.tell;if(t<0||t>=1)return[];
 const sides=p.count===2?[-1,1]:[a.volley%2?-1:1];
 return sides.map(side=>({side,t,rank:p.rank,x:Math.max(32,Math.min(358,e.position.x+side*68)),y:e.position.y+36}));
}
function sealAssault(game,e,dt){
 const b=e.boss,a=b.sealAttack,p=sealProfile(game);if(!a)return;
 if(game.run.seal?.source!==e){b.sealAttack=null;return;}
 a.age+=dt;
 if(a.volley>=p.volleys||a.age<a.next)return;
 const sides=p.count===2?[-1,1]:[a.volley%2?-1:1];
 for(const side of sides){
  const x=Math.max(32,Math.min(358,e.position.x+side*68)),y=e.position.y+36;
  const id=require('./factory').spawnBalloon(game,x,y,rules.rankSpec(p.rank));
  if(id!==null){const target=game.world.get(id);target.balloon.launch={x:side*90,y:60,life:.7,total:.7};target.balloon.converted=.35;}
 }
 a.volley++;a.next=a.age+p.interval;game.sound('release_mid');
 // A short late gust pressures the side guards, without combining the seal
 // with high-tier sonic conversion or filling the central countershot lane.
 if(a.volley===p.volleys&&p.wind){wind(game,e,sealConfig.gustSeconds,p.wind);game.run.downburst.sealAssault=true;}
}
function wind(game,source,seconds,strength){game.run.downburst={source,left:seconds,total:seconds,strength};}
function batPose(b){
 const t=b.skillAge||0,tell=b.phase==='tell',next=(b.turn-1+3)%3;
 const row=b.phase==='sonic'||tell&&next===0?4:b.phase==='downburst'||tell&&next===1?8:b.phase==='seal'||tell&&next===2?12:0;
 let index=row===12&&b.phase==='seal'?14+Math.floor(t*6)%2:row+Math.floor(t*(row?8:6))%4;
 if(b.encounter?.move)index=({sonic:4,downburst:8,seal:12}[b.encounter.move]||0)+require('./boss-acting').sample({boss:b}).frame;
 return{index,width:210,angle:Math.sin((b.age||0)*1.4)*.035};
}
function batSystem(game,e,tempo){
 const b=e.boss,d=difficulty(game);b.skillAge=(b.skillAge||0)+tempo;
 if(b.phase==='seal'){
  sealAssault(game,e,tempo/d.bossTempo);
  if(game.run.seal?.source!==e){b.sealAttack=null;b.phase='idle';b.phaseTime=sealConfig.recovery*d.bossTempo;return;}
 }
 if(b.phase==='sonic'){
  b.emitIn-=tempo;
  if(b.emitIn<=0&&b.emitted<(b.enraged?3:2)&&game.world.query('sonic').length<3){
   const limit=d.id==='companion'?1:d.id==='relaxed'?2:d.id==='carnival'?4:3;
   b.sonicBudget=b.sonicBudget||{remaining:limit};
   game.world.create({position:{x:e.position.x,y:e.position.y+48},sonic:{source:e,budget:b.sonicBudget,age:0,total:2.4,radius:18,previous:18,limit,converted:0}});
   b.emitIn=1.05;b.emitted++;game.sound('ghost');
  }
 }
 if(b.phaseTime>0)return;
 b.skillAge=0;
 if(b.phase==='tell'){
  b.phase=['sonic','downburst','seal'][(b.turn-1)%3];b.phaseTime=b.phase==='sonic'?3.4:b.phase==='downburst'?3.6:2.5;b.emitIn=0;b.emitted=0;b.sonicBudget=null;
  if(b.phase==='downburst'){wind(game,e,3.6/d.bossTempo,d.id==='companion'?.25:d.id==='relaxed'?.4:b.enraged?.85:.65);game.sound('gust');}
  if(b.phase==='seal'){
   b.cageHits=0;const p=sealProfile(game),applied=seal.apply(game,e,p.duration);
   b.phaseTime=(applied?p.duration:sealConfig.recovery)*d.bossTempo;
   b.sealAttack=applied?{age:0,volley:0,next:sealConfig.firstVolley}:null;
  }
 }else if(b.phase==='enter'||b.phase==='idle'){b.turn++;b.phase='tell';b.phaseTime=b.enraged?1:1.25;game.sound('boss_tell');}
 else{b.phase='idle';b.phaseTime=b.enraged?.8:1.25;}
}
function advanceHazards(game,dt){
 const live=new Set(game.world.query('boss').map(([,e])=>e));
 for(const e of live)if(e.boss.sealAttack&&game.run.seal?.source!==e)e.boss.sealAttack=null;
 for(const[id,e]of game.world.query('sonic')){
  const s=e.sonic;s.previous=s.radius;s.age+=dt;s.radius=18+s.age*155*difficulty(game).bossTempo;
  if(s.age>s.total||!live.has(s.source))game.world.destroy(id);
 }
 const w=game.run.downburst;if(w){w.left-=dt;if(w.left<=0||!live.has(w.source)||w.sealAssault&&game.run.seal?.source!==w.source)game.run.downburst=null;}
}
function intercept(game,shot,from,to,waves=game.world.query('sonic')){
 for(const[,wave]of waves){
  const s=wave.sonic;if(s.source.boss.hp<=0||s.converted>=s.limit||s.budget?.remaining<=0)continue;
  const a=Math.hypot(from.x-wave.position.x,from.y-wave.position.y)-s.previous;
  const b=Math.hypot(to.x-wave.position.x,to.y-wave.position.y)-s.radius;
  if(a*b>0&&Math.min(Math.abs(a),Math.abs(b))>7)continue;
  const u=Math.max(0,Math.min(1,a/(a-b||1))),x=from.x+(to.x-from.x)*u,y=from.y+(to.y-from.y)*u;
  if(y>game.layout.dangerY-120)continue;
  const ranks=[8,9,10,11,12,13,14,15],weights=[8,6,4,3,2,1,.6,.4];let ticket=game.rng()*25,rank=15;
  for(let i=0;i<ranks.length;i++){ticket-=weights[i];if(ticket<0){rank=ranks[i];break;}}const type=rules.rankSpec(rank);
  const id=require('./factory').spawnBalloon(game,Math.max(32,Math.min(358,x)),Math.max(80,y),type);
  if(id===null)continue;
  const target=game.world.get(id);target.balloon.converted=.45;target.balloon.launch={x:(x-195)*.2,y:-40,life:.45,total:.45};s.converted++;if(s.budget)s.budget.remaining--;game.sound('ghost_tell');return true;
 }
 return false;
}
module.exports={batPose,batSystem,advanceHazards,intercept,wind,sealTell};

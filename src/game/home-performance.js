// A menu-only performance. It never creates combat entities or consumes RNG.
const homeModes=['ready','won','lost'];
const animation=require('../config/home-motion');
const releaseAt=.60,impactAt=.90,endAt=2.85;
function trigger(game){
 if(!homeModes.includes(game.mode)||game.homePanel||game.homePerformance)return false;
 game.homePerformance={age:0,released:false,impacted:false};game.sound('charge_ready');return true;
}
function update(game,dt){
 const act=game.homePerformance;if(!act)return;
 if(!homeModes.includes(game.mode)||game.homePanel){game.homePerformance=null;return;}
 if(game.suspended)return;
 act.age+=Math.max(0,Math.min(.05,Number.isFinite(dt)?dt:0));
 if(!act.released&&act.age>=releaseAt){act.released=true;game.sound('release_full');}
 if(!act.impacted&&act.age>=impactAt){act.impacted=true;game.sound('shield_break');}
 if(act.age>=endAt)game.homePerformance=null;
}
function pose(time,act){
 if(act){
  const frame=Math.min(animation.attackCount-1,Math.floor(act.age*animation.attackFps));
  return{index:animation.attackStart+frame,attack:true};
 }
 const frame=Math.floor(Math.max(0,time)*animation.idleFps)%animation.idleCount;
 return{index:frame,attack:false};
}
module.exports={trigger,update,pose,releaseAt,impactAt,endAt};

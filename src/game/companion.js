// Explicit preschool support rules. These never press, draw or release the bow.
const config=require('../config/game');
function enabled(game){return game.difficultyId==='companion';}
function state(game){return game.run.companion||(game.run.companion={rescues:0,assistHits:0,regen:0});}
function protect(game,count,position){
 if(!enabled(game))return count;
 const r=game.run;if(r.lives-count>=1)return count;
 const s=state(game);s.rescues++;s.regen=0;
 r.active.invulnerable=Math.max(r.active.invulnerable,1.5);game.sound('shield_break',.55);
 if(game.world.query('pulse').length<config.limits.pulses)game.world.create({position:{...position},pulse:{kind:'ward',radius:26,color:'#E8C878',life:.4,total:.4}});
 return Math.max(0,r.lives-1);
}
function step(game,dt){
 if(!enabled(game))return;
 const r=game.run,s=state(game);s.regen+=dt;
 if(s.regen>=8){s.regen=0;if(r.lives<r.maxLives){r.lives++;game.sound('charge_ready',.35);}}
}
function steer(game,pull){
 if(!enabled(game))return pull;
 const auto=require('./auto-bow'),target=auto.target(game);if(!target)return pull;
 const desired=auto.aim(game,target,{lead:.5,error:0,power:1}),a=Math.hypot(pull.x,pull.y),b=Math.hypot(desired.x,desired.y);
 // Retain deliberately different directions. In a forgiving 50-degree cone,
 // a real release snaps toward the visible target and gets full launch power.
 if((pull.x*desired.x+pull.y*desired.y)/(a*b||1)<Math.cos(Math.PI/3.6))return pull;
 const power=config.sling.maxPull/require('../config/difficulties').difficulty(game).pullPower;
 return{x:desired.x/b*power,y:Math.max(1,desired.y/b*power)};
}
function balloonDamage(game,b,amount,direct){
 if(!enabled(game)||!direct)return amount;
 b.companionHits=(b.companionHits||0)+1;
 return b.companionHits>=3?Math.max(amount,b.hp):amount;
}
function bossDamage(game,b,amount,direct){
 if(!enabled(game)||!direct||b.age<6||game.run.time-(b.companionHitAt??-Infinity)<.55)return amount;
 b.companionHitAt=game.run.time;const floor=b.maxHp/14;
 if(amount<floor){state(game).assistHits++;return floor;}return amount;
}
function xpForms(game,n,b){
 if(!enabled(game))return n;
 const paid=Math.min(n,Math.max(0,3-(b.companionXpForms||0)));b.companionXpForms=(b.companionXpForms||0)+paid;return paid;
}
module.exports={enabled,state,protect,step,steer,balloonDamage,bossDamage,xpForms};

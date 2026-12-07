// Capture the next deliberate release while the sling recovers. Input never
// waits for cooldown; the firing cadence (including fervor) remains unchanged.
const config=require('../config/game');
function fire(game,pull,meta){const fired=require('./factory').shoot(game,pull,meta||{manual:true});if(fired)require('./sling-guide').complete(game);return fired;}
function release(game,pull,meta={manual:true}){
 const r=game.run,d=require('../config/difficulties').difficulty(game),power=Math.hypot(pull.x,pull.y);
 if(game.mode!=='running'||game.suspended||require('./card-expansion').frozenBow(game)||power<d.minPull||pull.y<=0)return false;
 if(r.cooldown<=0)return fire(game,pull,meta);
 if(require('./build-seal').effective(r).build.focus&&power*d.pullPower/config.sling.maxPull<.88)return false;
 const queue=game.pendingShots||(game.pendingShots=[]);
 // A bounded short burst, not an unattended stream of attacks after leaving UI.
 if(queue.length>=2)return false;
 queue.push({pull:{...pull},meta:{...meta},chargeTime:r.chargeTime,fullChargeTime:r.fullChargeTime});return true;
}
function step(game){
 if(game.mode!=='running'||game.suspended||game.run.cooldown>1e-8||!game.pendingShots?.length)return;
 const r=game.run,shot=game.pendingShots.shift(),charge=r.chargeTime,full=r.fullChargeTime;
 r.cooldown=0;
 r.chargeTime=shot.chargeTime;r.fullChargeTime=shot.fullChargeTime;
 try{fire(game,shot.pull,shot.meta);}finally{r.chargeTime=charge;r.fullChargeTime=full;}
}
module.exports={release,step};

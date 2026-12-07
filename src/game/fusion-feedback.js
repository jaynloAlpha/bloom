const specs=require('../config/fusion-visuals'),limits=require('../config/game').limits;
function emit(game,kind,position,to){
 if(!specs[kind])return;
 const active=game.world.query('pulse');
 // Preserve readable focus: an event can refresh its own nearby effect, but
 // never grows the screen or adds camera shake for sustained damage.
 const same=active.find(([,e])=>e.pulse.kind==='fusion:'+kind&&Math.hypot(e.position.x-position.x,e.position.y-position.y)<28);
 if(same&&same[1].pulse.life>same[1].pulse.total*.5)return;
 if(active.length>=limits.pulses){const low=active.find(([,e])=>!e.pulse.kind?.startsWith('fusion:'));if(!low)return;game.world.destroy(low[0]);}
 game.world.create({position:{...position},pulse:{kind:'fusion:'+kind,life:.52,total:.52,radius:27,color:specs[kind].color,...(to?{to:{...to}}:{})}});
}
module.exports={emit};

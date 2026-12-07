const cfg=require('../config/rogue');
function markFormation(game,ids){
 const r=game.run,d=r.draft;if(!d||r.time<45||r.formation%cfg.eliteEvery||d.eliteChapter===r.bosses)return;
 const entry=ids.map(id=>game.world.get(id)).find(e=>e&&!e.balloon.ghost);if(!entry)return;
 d.eliteChapter=r.bosses;entry.balloon.encounter={kind:game.rng()<.5?'treasure':'escort',used:false};
}
function step(game,e,dt){
 const event=e.balloon.encounter;if(!event)return;
 if(event.kind==='escort'){
  event.in=(event.in||0)-dt;if(event.in<=0){event.in=.5;for(const[,b]of game.world.query('balloon'))if(b!==e&&Math.hypot(b.position.x-e.position.x,b.position.y-e.position.y)<90)b.balloon.airBoost=Math.max(b.balloon.airBoost||0,.6);}
 }
}
function reward(game,e){const event=e.balloon.encounter;if(!event||event.used)return;event.used=true;require('./rogue-progress').opportunity(game,'elite');require('./active-cards').draw(game,undefined,true,'elite',e.position);}
module.exports={markFormation,step,reward};

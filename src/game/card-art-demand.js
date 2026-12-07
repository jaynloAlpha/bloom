// A held card needs its own complete preview/cast family, not every card in
// the game. This also warms the next reserve card before it enters the hand.
const cfg=require('../config/active-cards'),formations=require('../config/formation-seals');
const extra={
 'bomb-volley':['card_fx'],'bounce-bomb':['card_fx'],'ice-plow':['card_fx'],
 'black-hole':['rift'],'spike-car':['rush_car'],
 'sword-rain':['card_tall_fx'],'wind-cut':['card_tall_fx'],
 'thorn-root':['card_tall_fx'],
 'frost-volley':['ice_arrow'],'glacial-arrow':['ice_arrow'],
 'thorn-twins':['rituals'],'trick-clown':['rituals'],
 'hammer-fall':['hammer'],'butterfly-circle':['arcana'],
 'ancient-swords':['card_tall_fx'],'leech-circle':['card_art']
};
const aliases={winter:'absolute-winter','clown-boxes':'trick-clown','thorn-seed':'thorn-twins','ice-lane':'glacial-arrow','lava-lane':'magma-trail'};
function forCard(id){id=aliases[id]||id;const card=cfg.byId(id);if(!card)return[];return[card.sheet||'card_art',...(extra[id]||[]),...(formations[id]?[formations[id].sheet]:[])];}
function current(game){const a=game.run.active;if(!a)return[];const ids=[...a.hand.map(c=>c.id),...(a.queue||[]).map(q=>q.item.id)];
 if(a.nextShot)ids.push(a.nextShot);if(a.nextWake)ids.push('shock-trail');
 for(const[,e]of game.world.query('activeEffect'))ids.push(e.activeEffect.kind);
 for(const[,e]of game.world.query('projectile')){if(e.appearance?.spell)ids.push(e.appearance.spell);}
 return ids.length?[...new Set(['fields','impacts','sigils',...ids.flatMap(forCard)])]:[];
}
function reserve(game){return forCard(game.run.active?.reserve[0]?.id);}
module.exports={forCard,current,reserve};

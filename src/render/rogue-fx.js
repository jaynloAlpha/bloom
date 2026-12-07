const art=require('./painted-art'),energy=require('./energy-material');
function under(r,game){
 for(const[,e]of game.world.query('relayNode')){
  const n=e.relayNode,alpha=Math.min(1,n.age/.1,n.life/.35),c=r.ctx;c.save();c.globalAlpha*=alpha;
  energy.glow(r,e.position.x,e.position.y,12,18,'#E2C384',.15);art.sigil(r,'electric',e.position.x,e.position.y,19,0,.8);c.restore();
 }
 for(const[,e]of game.world.query('field')){
  const f=e.field,b=f.build||{};if(b['fire-nova']&&f.age<.9){const t=f.age/.9;energy.glow(r,e.position.x,e.position.y,10+14*t,9+14*t,'#F7A84F',.1+t*.18);art.sigil(r,'blast',e.position.x,e.position.y,12+t*12,0,.15+t*.45);}
  if(b['borrowed-eye'])art.sigil(r,'glass',e.position.x,e.position.y,14,0,f.borrowedUsed?.2:.6);
 }
}
function enemy(r,e){const event=e.balloon.encounter;if(!event)return;art.sigil(r,event.kind==='treasure'?'crit':'wind',e.position.x,e.position.y-e.collider.radius*.9,13,0,.8);}
module.exports={under,enemy};

const {bearPose}=require('../game/bear-director');
function drawBear(r,e){
 const c=r.ctx,p=bearPose(e),b=e.boss;
 c.save();
 c.translate(e.position.x,e.position.y);c.rotate(p.angle);
 if(b.flash>0)c.globalAlpha*=.72;
 r.art.frame(c,'bear',p.index,0,0,p.width,p.width);
 c.restore();
 if(b.phase==='tell'){
  c.save();c.globalAlpha*=.35+.15*Math.sin((b.age||0)*12);
  r.art.frame(c,'impacts',b.turn%2?18:26,e.position.x+(b.turn%2?0:-60)*(b.artScale||1),e.position.y+48,28,28);c.restore();
 }
}
module.exports={drawBear};

const {pose}=require('../game/carousel-director');
function draw(r,e){
 const b=e.boss,c=r.ctx,p=pose(b),tell=b.phase==='tell',next=(b.turn-1)%3;
 const enter=b.phase==='enter'?Math.min(1,(b.age||0)/1.4):1,scale=.82+.18*enter;
 c.save();c.translate(e.position.x,e.position.y-(1-enter)*80);c.rotate(p.angle);c.scale(scale,scale);
 if(b.flash>0)c.globalAlpha*=.74;r.art.frame(c,'carousel',p.index,0,0,238,238);c.restore();
 if(tell&&next===1){
  c.save();c.globalAlpha*=.13+Math.sin((b.age||0)*6)*.035;
  for(let lane=0;lane<3;lane++)if(lane!==b.safeLane){c.fillStyle='#BE8E58';c.fillRect(27+lane*130,e.position.y+88,76,Math.max(0,r.sceneGame.layout.dangerY-e.position.y-165));}
  c.restore();
 }
 if(b.phase==='encore'||tell&&next===2){
  c.save();c.globalAlpha*=b.phase==='encore'?.32:.12;
  r.art.sequence(c,'fields',0,8,b.skillAge||0,12,e.position.x,e.position.y+66,120,160);c.restore();
  for(let i=0;i<3;i++){const filled=i<Math.floor((b.coreHits||0)/2);r.art.frame(c,'impacts',filled?27:31,e.position.x+(i-1)*16,e.position.y+104,filled?15:8);}
 }
}
module.exports={draw};

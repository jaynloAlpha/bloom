const geometry = require('../game/boss-geometry');
function drawGiraffe(r,e) {
  const p=geometry.giraffePose(e),s=e.boss.artScale||1,c=r.ctx;
  c.save();
  if(e.boss.flash>0)c.globalAlpha*=.7;
  if(!e.boss.encounter&&e.boss.phase==='neck-spin'&&(e.boss.spinAge||0)>.2){
    // Whole-cel exposure echoes make the fast fan readable without assembling parts.
    for(const [lag,alpha]of [[.6,.09],[.3,.18]]){
      const ghost=geometry.giraffePose({...e,boss:{...e.boss,neckAngle:e.boss.neckAngle-lag}});
      c.save();c.globalAlpha*=alpha;r.art.frame(c,ghost.sheet,ghost.index,e.position.x,e.position.y,180*s,180*s);c.restore();
    }
  }
  // One complete painted cel. Frame pivots are calibrated body landmarks.
  const width=p.width;
  r.art.frame(c,p.sheet,p.index,e.position.x,e.position.y,width,width);
  c.restore();
}
module.exports={drawGiraffe};

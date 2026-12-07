const specs=require('../config/formation-seals');
function layer(r,sheet,index,size,angle,alpha){const c=r.ctx;c.save();c.rotate(angle);c.globalAlpha*=alpha;r.art.frame(c,sheet,index,0,0,size,size);c.restore();}
function circle(r,id,size,age,options={}){const s=specs[id];if(!s||!r.art.ready(s.sheet))return false;const c=r.ctx,preview=!!options.preview||!!r.cardPreview;
 c.save();const breath=id==='stone-prison'?1:1+Math.sin(age*2.2)*.008;c.scale(breath,breath);
 layer(r,s.sheet,s.outer,size,age*s.outerSpeed,preview?.95:.86);
 layer(r,s.sheet,s.core,size*.63,age*s.coreSpeed,preview?.84:s.coreAlpha);
 c.restore();return true;
}
module.exports={circle,specs};

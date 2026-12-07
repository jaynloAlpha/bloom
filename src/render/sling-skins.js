const skins=require('../config/collection').skins;
function stamp(r,index,x,y,w,h,alpha,angle=0){if(!r.art.ready('treasure_fx')||alpha<.003)return;const c=r.ctx;c.save();c.globalAlpha*=alpha;c.translate(x,y);c.rotate(angle);r.art.frame(c,'treasure_fx',index,0,0,w,h);c.restore();}
function sling(r,g){const skin=skins.find(s=>s.id===g.run.skin),age=g.run.skinPulseAge??1;if(!skin||!skin.tier)return;
 const x=g.slingX,y=g.layout.slingY;
 if(age<.4){const u=age/.4,pulse=Math.sin(u*Math.PI);
  if(skin.tier===3)stamp(r,u<.17?13:14,x,y+18,240+u*100,150+u*40,pulse*.34);
  else stamp(r,8,x,y,skin.tier===2?94:48,skin.tier===2?94:48,pulse*(skin.tier===2?.23:.13),u*.3);
 }
 stamp(r,8,x+23,y+65,12,12,(.04+.035*Math.sin(r.time*2.5))*(skin.tier+1));
}
function projectile(r,e){const a=e.appearance,skin=skins.find(s=>s.id===a?.skin);if(!skin||skin.tier<1||!a.skinFeatured)return;
 const t=e.projectile.age,x=e.position.x,y=e.position.y,angle=Math.atan2(e.velocity?.y||-1,e.velocity?.x||0)+Math.PI/2;
 if(skin.tier===3&&t<.32)stamp(r,t<.07?13:14,x,y+8,48+t*60,28+t*30,Math.sin(t/.32*Math.PI)*.21,angle);
 else if(t<.35)stamp(r,8,x,y+10,skin.tier===2?30:18,skin.tier===2?30:18,(1-t/.35)*(skin.tier===2?.23:.12),angle);
}
module.exports={sling,projectile};

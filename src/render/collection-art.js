const C=require('../config/collection');
const colors=['#B89465','#86C3BB','#E3B85C','#F5E1A0'];
function item(r,spec,x,y,size,options={}){
 const c=r.ctx;c.save();c.globalAlpha*=options.alpha??1;
 if(spec.type==='coins'){require('./economy').coin(r,x,y,size*.8,0);c.restore();return;}
 if(spec.type==='retry'){for(const side of[-1,1])r.art.frame(c,'treasure_chest',6,x+side*size*.19,y,size*.65,size*.65);c.restore();return;}
 if(spec.type==='coupon'){r.art.frame(c,'relic_art',0,x,y,size*.8,size*.8);r.text('7折',x,y+size*.37,size*.19,'#F3D894','center',true);c.restore();return;}
 if(options.frame!==false){r.box(x-size*.4,y-size*.4,size*.8,size*.8,9,'#263E43',null);r.art.frame(c,'treasure_fx',spec.tier,x,y,size,size);}
 const id=spec.type==='skin'?'skin_art':'relic_art',w=spec.type==='skin'?size*.48:size*.64,h=spec.type==='skin'?size*.76:size*.64;
 if(!r.art.frame(c,id,spec.art,x,y,w,h))require('./upgrade-cards').icon(r,spec.icon,x,y,spec.color||colors[spec.tier],size/100);
 c.restore();
}
function byId(r,type,id,x,y,size,options){const spec=C.find(type,id);if(spec)item(r,spec,x,y,size,options);}
module.exports={item,byId,colors};

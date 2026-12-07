const rig=require('../config/sling-rigs');
function ties(r,id){const c=r.ctx,style=require('./sling-bands').styles[id]||require('./sling-bands').styles.classic;
 for(const [side,uv]of [rig.get(id).left,rig.get(id).right].entries()){const p=rig.point(uv);c.save();c.translate(p.x,p.y);c.rotate(side?.12:-.12);for(const y of[-2,2]){c.beginPath();c.ellipse(0,y,7.5,2.4,0,0,Math.PI*2);c.fillStyle=style[1];c.fill();c.strokeStyle=style[0];c.lineWidth=1.4;c.stroke();}r.circle(side?-5:5,1,2.4,style[2]);c.restore();}
}
function hand(r){const c=r.ctx;if(r.art.ready('sling_glove')&&r.art.frame(c,'sling_glove',0,0,-26,116,103))return;
 // Retain a gripping silhouette if optional texture is unavailable.
 c.save();r.box(-39,-59,75,68,25,'#EFE3C6','#342820');for(let i=0;i<3;i++)r.line([[10,-39+i*14],[33,-43+i*14]],'#534333',1.6);c.restore();
}
module.exports={ties,hand};

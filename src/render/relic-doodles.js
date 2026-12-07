// Training-badge fallback only. All 13 relics use generated raster art.
const ink='#352C28',cream='#F8E8BF',gold='#DEAD4F',red='#BA5841';
function draw(r,kind,x,y,size){const c=r.ctx;c.save();c.translate(x,y);c.scale(size/64,size/64);c.lineJoin='round';c.lineCap='round';
 if(kind==='training'){r.box(-20,-24,40,48,5,'#C39B62',ink);r.line([[-11,15],[11,15]],ink,3);for(let i=0;i<3;i++){r.circle(-10+i*10,-9+i*5,4,i===1?red:cream);r.line([[-10+i*10,-19],[-10+i*10,6]],ink,1.5);}r.line([[0,14],[0,27]],ink,4);}
 c.restore();}
module.exports={draw};

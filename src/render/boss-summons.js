// All silhouettes are generated RGBA cels. Only HP/countdown UI is drawn here.
const C=require('../config/boss-summons');
function emerging(e){const b=e.balloon?.summon?.birth;return !!b&&b.age<b.duration;}
function balloon(r,e){const b=e.balloon,a=b.summon,t=C.types.find(t=>t.id===b.type);if(!t)return;const s=C.spec(t.bossOwner);if(!r.art?.ready(s.sheet))return;
 const c=r.ctx,age=a.age||0,enter=Math.min(1,age/.22),normal=(Math.floor(age*4)+a.slot)%4,frame=s.cell+a.variant*2+(normal===1?1:0),size=e.collider.radius*3.1;
 const u=a.birth?Math.min(1,a.birth.age/a.birth.duration):null,grow=u===null?.55+enter*.45:.16+.84*(1-(1-u)*(1-u));
 c.save();c.translate(e.position.x,e.position.y);c.rotate(Math.sin(age*2.2+b.phase)*.06);c.scale(grow,grow);if(b.shellFlash>0)c.globalAlpha*=.65;if(!require('./vfx-materials').draw(r,s.sheet,frame,0,0,size,size,{kind:'boss',time:age,hit:b.shellFlash>0?1:0,color:t.color,strength:a.variant?1:.65}))r.art.frame(c,s.sheet,frame,0,0,size,size);c.restore();
 if(!emerging(e)&&(a.counter||a.children||a.producer||b.maxHp>3)){const w=e.collider.radius*1.5,y=e.position.y+e.collider.radius+10;r.line([[e.position.x-w/2,y],[e.position.x+w/2,y]],'#322F2A',3.5);r.line([[e.position.x-w/2,y],[e.position.x-w/2+w*Math.max(0,b.hp/b.maxHp),y]],a.armor?'#C8E0D7':'#E9C267',2);}
}
function lanes(r,g){if(!r.art?.ready('boss_lanes'))return;const c=r.ctx;for(const[,e]of g.world.query('bossLane')){const a=e.bossLane;if(a.broken)continue;const live=a.age>=a.warning,alpha=live?.72:.32+.15*Math.sin(a.age*7),height=a.bottom-a.top;if(height<=0)continue;c.save();c.globalAlpha*=alpha;
 // Complete raster rail segments share the exact gameplay width and stop well
 // above the defense line. Arrows march down the preannounced channel.
 const n=Math.ceil(height/110);for(let i=0;i<n;i++){const yy=a.top+(i+.5)*height/n;if(!require('./vfx-materials').draw(r,'boss_lanes',a.style,e.position.x,yy,a.width+14,height/n+4,{kind:'lane',time:a.age,strength:live?1:.3}))r.art.frame(c,'boss_lanes',a.style,e.position.x,yy,a.width+14,height/n+4);}
 for(let i=0;i<3;i++){const u=(i/3+a.age*(live?.48:.12))%1;r.art.frame(c,'boss_lanes',3+a.style,e.position.x,a.top+u*height,26,28);}c.restore();}
}
module.exports={balloon,lanes,emerging};



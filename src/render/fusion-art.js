const specs=require('../config/fusion-visuals');
const energy=require('./energy-material');
const ready=(r,id)=>!!r.art?.ready(specs[id]?.sheet||'fusion_fx');
function cel(r,id,index,x,y,w,h=w,alpha=1,angle=0){
 if(!specs[id]||!ready(r,id))return false;
 const c=r.ctx;c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;
 r.art.frame(c,specs[id].sheet||'fusion_fx',specs[id].row*4+Math.max(0,Math.min(3,index)),0,0,w,h);
 c.restore();return true;
}
function pick(build){return Object.keys(build).reverse().find(k=>build[k]>0&&specs[k]&&!['meteor','thousand','starvault'].includes(k));}
function sigil(r,id,x,y,size,angle=0,alpha=1){return cel(r,id,2,x,y,size,size,alpha,angle);}
function breathe(r,id,x,y,w,h,age,alpha,angle=0){
 const mix=(1-Math.cos(age*Math.PI*2.5))*.5;
 cel(r,id,1,x,y,w,h,alpha*(1-mix),angle);cel(r,id,2,x,y,w,h,alpha*mix,angle);
}
function projectile(r,radius,build,time,options){
 const id=options.fusion|| (options.meteor?'meteor':pick(build));if(!specs[id]||!ready(r,id))return false;
 const loaded=!!options.loaded,featured=loaded||options.featured!==false;
 if(featured)energy.glow(r,0,0,radius*2.1,radius*1.8,specs[id].color,.18);
 // One dominant fusion per projectile, rather than eight equally bright layers.
 const angle=['meteor','thousand','starvault'].includes(id)&&options.velocity?Math.atan2(options.velocity.y,options.velocity.x)+Math.PI/4:0;
 breathe(r,id,0,0,radius*(loaded?4.3:3.7),radius*(loaded?4.3:3.7),time,.9,angle);
 return true;
}
function field(r,e,layer){
 const f=e.field,b=f.build||{},id=f.kind==='thunderstorm'?'thunderstorm':f.kind==='lava'?'lavastone':f.kind==='icewall'?'icewall':f.root==='corrosion'&&b.miasma?'miasma':f.root==='stone'&&b.sandstorm?'sandstorm':null;
 if(!id||!ready(r,id))return false;
 const age=f.fusionAge??f.age??0,enter=1-Math.pow(1-Math.min(1,age/.22),3),fade=Math.min(1,f.life/.32)*(f.fuel<=0?.45:1),c=r.ctx,rad=f.radius;
 if(layer==='front')return true; // Preserve balloon visibility above the field.
 c.save();c.translate(e.position.x,e.position.y);c.scale(.72+.28*enter,.72+.28*enter);
 const sway=id==='sandstorm'?Math.sin(age*Math.PI/.35)*.13:id==='miasma'?Math.sin(age*2)*.08:0;
 const w=rad*2.35,h=rad*(id==='icewall'?1.5:id==='lavastone'?1.75:id==='thunderstorm'?2.35:1.9);
 energy.glow(r,0,rad*.15,rad,rad*.5,specs[id].color,.12*fade);
 breathe(r,id,0,id==='icewall'?-rad*.2:0,w,h,age,.68*fade,sway);
 c.restore();return true;
}
function impact(r,e){
 const p=e.pulse;if(!p.kind?.startsWith('fusion:')&&p.kind!=='link:frostshock')return false;
 const id=p.kind==='link:frostshock'?'frostshock':p.kind.slice(7);if(!specs[id]||!ready(r,id))return false;
 const elapsed=p.total-p.life-(p.delay||0);if(elapsed<0)return true;
 const t=Math.min(1,Math.max(0,elapsed/(p.duration||p.total))),index=t<.13?0:t<.3?1:t<.65?2:3;
 const alpha=Math.min(1,t/.08,(1-t)/.28),size=p.radius*2.4,c=r.ctx;
 const to=p.to||e.position,dx=to.x-e.position.x,dy=to.y-e.position.y,length=Math.hypot(dx,dy);
 if(['electrolysis','frostshock'].includes(id)&&length>3){
  const travel=1-Math.pow(1-Math.min(1,t/.25),3);c.save();c.translate(e.position.x,e.position.y);c.rotate(Math.atan2(dy,dx));
  cel(r,id,index,length*travel/2,0,length*travel+12,23,alpha);c.restore();
 }else{
  const u=length>3?1-Math.pow(1-Math.min(1,t/.35),3):1;
  cel(r,id,index,e.position.x+dx*u,e.position.y+dy*u,size,size,alpha);
 }
 return true;
}
function status(r,e){
 const s=e.status||{},b=s.corrodeSource?.build||{},id=b.cryocorrode&&s.frozen>0?'cryocorrode':b.acidfire&&s.burn>0?'acidfire':b.shatterstone&&s.massMark?'shatterstone':null;
 if(!id||!ready(r,id))return false;
 const rad=e.collider?.radius||20;
 cel(r,id,id==='cryocorrode'?0:1,e.position.x,e.position.y+rad*.28,rad*2.1,rad*1.9,.35+Math.min(.25,(s.corrodeFlash||0)));
 return true;
}
function preview(r,id,x,y,left){
 if(!specs[id]||!ready(r,id))return;
 const age=1.6-left,t=Math.max(0,age),a=Math.min(1,t/.18,left/.35);
 cel(r,id,Math.min(3,Math.floor(t*5)%4),x,y,76,76,.75*a);
}
module.exports={cel,pick,sigil,projectile,field,impact,status,preview};

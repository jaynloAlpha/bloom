const M=require('./energy-material'),S=require('./vfx-shapes');
function circle(r,id,size,age,cel){
 return require('./formation-seals').circle(r,id,size,age);
}
function butterfly(r,e,layer,cel){
 if(layer!=='back')return;
 const f=e.activeEffect,c=r.ctx;c.save();c.translate(e.position.x,e.position.y);const enter=S.smooth(f.age/.3);c.scale(.7+.3*enter,.7+.3*enter);circle(r,'butterfly-circle',f.radius*2.2,f.age,cel);
 // Quiet orbiters keep the spell alive when the circle has no targets.
 for(let i=0;i<(r.vfxDense?2:4);i++){if(!M.extra(r))break;const a=f.age*(.5+i*.08)+i*2.4,radius=35+i*12;cel(r,'arcana',8+[0,1,2,1][Math.floor(f.age*11+i)%4],Math.cos(a)*radius,Math.sin(a)*radius,13,13,a*.1,.75);}c.restore();
 for(const s of f.swarm||[]){
  const angle=Math.atan2(s.y-e.position.y,s.x-e.position.x)+Math.PI/2,index=8+[0,1,2,1][Math.floor(s.age*14+s.phase)%4];
  if(!r.vfxDense&&M.extra(r))cel(r,'arcana',index,s.x-Math.cos(angle-1.57)*8,s.y-Math.sin(angle-1.57)*8,10,10,angle,.18);
  cel(r,'arcana',index,s.x,s.y,18,18,angle,Math.min(1,s.life*4));
 }
}
function hammer(r,e,layer,cel){
 const f=e.activeEffect,x=e.position.x,y=e.position.y,c=r.ctx,hit=require('../game/card-v15').impact,u=Math.min(1,f.age/hit);
 if(layer==='back'){
  c.save();c.globalAlpha*=f.age<hit?.3+.35*u:Math.max(0,.65-(f.age-hit)*1.2);c.setLineDash(f.age<hit?[5,6]:[]);
  r.box(x-f.width/2,y-f.height/2,f.width,f.height,18,null,f.age<hit?'#65B7C7':'#D19450');c.setLineDash([]);
  if(f.age<hit){for(let i=0;i<3;i++){const yy=y+(i-1)*29;r.line([[x-45,yy],[x-22,yy-14],[x+22,yy-14],[x+45,yy]],'#A4D2CD',.8);}}
  else{const t=Math.min(1,(f.age-hit)/.3);r.box(x-f.width/2-12*t,y-f.height/2-12*t,f.width+24*t,f.height+24*t,20,null,'#E5AE60');}c.restore();return;
 }
 const index=require('../game/card-v15').hammerPose(f.age),fade=f.age>.86?Math.max(0,(1.1-f.age)/.24):1;
 // Authored complete mallet cels supply the accelerating arc and impact.
 cel(r,'hammer',index,x,y+18,182,182,0,fade,{x:.5,y:.88});
}
module.exports={circle,butterfly,hammer};

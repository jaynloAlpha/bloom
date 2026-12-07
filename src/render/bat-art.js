const {batPose,sealTell}=require('../game/bat-director'),catalog=require('../config/upgrades');
function drawBat(r,e){
 const c=r.ctx,b=e.boss,p=batPose(b),seal=r.sceneGame?.run.seal;
 c.save();c.translate(e.position.x,e.position.y);c.rotate(p.angle);c.scale(1+Math.sin((b.age||0)*2.5)*.018,1-Math.sin((b.age||0)*2.5)*.018);
 if(b.flash>0)c.globalAlpha*=.74;r.art.frame(c,'bat',p.index,0,0,p.width);c.restore();
 if(seal?.source===e){
  for(const p of sealTell(r.sceneGame,e)){
   c.save();c.globalAlpha*=.2+p.t*.5;
   require('./energy-material').glow(r,p.x,p.y,18,18,'#B79BDE',.16+p.t*.2);
   // The faint guard silhouette grows at the exact location of the real spawn.
   const size=22+p.t*13;r.art.frame(c,'balloons',p.rank-1,p.x,p.y,size,size,{x:.5,y:.43});c.restore();
  }
  c.save();
  seal.ids.forEach((id,i)=>{const u=catalog.find(u=>u.id===id),a=i/Math.max(1,seal.ids.length)*Math.PI*2+(b.age||0)*.24,x=e.position.x+Math.cos(a)*86,y=e.position.y+Math.sin(a)*34-14;
   c.globalAlpha=.28;r.line([[e.position.x,e.position.y+34],[x,y]],'#AE91B5',1);c.globalAlpha=.72;require('./painted-art').sigil(r,u?.icon||id,x,y,14);c.globalAlpha=.55;r.circle(x+6,y+5,2.5,'#D4B870');
  });
  const count=r.sceneGame.difficultyId==='companion'?2:r.sceneGame.difficultyId==='carnival'?4:3;c.globalAlpha=.9;
  for(let i=0;i<count;i++)r.circle(e.position.x+(i-(count-1)/2)*9,e.position.y+83,2.5,i<(b.cageHits||0)?'#E3BD59':'#85728A');
  c.restore();
 }
 if(b.phase==='stunned')for(let i=0;i<3;i++){const a=(b.age||0)*3+i*Math.PI*2/3;require('./painted-art').sigil(r,'crit',e.position.x+Math.cos(a)*26,e.position.y+46+Math.sin(a)*8,10);}
}
function hazards(r,game){
 const c=r.ctx;
 for(const[,e]of game.world.query('sonic')){
  const s=e.sonic,fade=Math.min(1,s.age/.16,(s.total-s.age)/.35);c.save();c.globalAlpha*=Math.max(0,fade)*(s.converted>=s.limit||s.budget?.remaining<=0?.15:.65);
  for(const [offset,width,color]of [[0,6,'#514156'],[0,3.2,'#B9A8DC'],[-2,1,'#F7EBCB'],[-10,1.2,'#9F8BB9']]){c.beginPath();c.arc(e.position.x,e.position.y,Math.max(1,s.radius+offset),0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke();}c.restore();
 }
 const w=game.run.downburst;
 if(w?.left>0){
  for(let i=0;i<6;i++){const u=(r.time*.8+i*.173)%1,x=47+i%3*147,y=92+u*(game.layout.dangerY-130);c.save();c.globalAlpha*=Math.sin(u*Math.PI)*.2;c.translate(x,y);c.rotate(Math.PI/2);r.art.frame(c,'impacts',Math.floor(r.time*12+i)%8,0,0,70,23);c.restore();}
 }
}
module.exports={drawBat,hazards};

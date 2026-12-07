const fracture=require('../game/screen-fracture');
function glass(r,age,alpha=1){
 const c=r.ctx,segments=fracture.visible(age);c.save();c.globalAlpha*=alpha;
 // Six batched strokes, rather than one draw call per branch. Thin dark gaps
 // with an offset paper edge suggest a split surface without a neon aura.
 for(let bucket=0;bucket<3;bucket++){
  const group=segments.filter(s=>(s.width>.95?2:s.width>.55?1:0)===bucket);if(!group.length)continue;
  for(const light of[false,true]){
   c.beginPath();for(const s of group){const dx=s.b.x-s.a.x,dy=s.b.y-s.a.y,len=Math.hypot(dx,dy)||1,offset=light?.65:0,nx=-dy/len*offset,ny=dx/len*offset;c.moveTo(s.a.x+nx,s.a.y+ny);c.lineTo(s.b.x+nx,s.b.y+ny);}
   c.lineCap='round';c.lineJoin='miter';c.lineWidth=light?.42:[.4,.75,1.45][bucket];c.strokeStyle=light?'#FFF1D6A0':['#2D303FA8','#292C39CC','#252837E8'][bucket];c.stroke();
  }
 }
 c.restore();
}
function draw(r,e){
 const c=r.ctx,age=e.activeEffect.age,pose=fracture.pose(age);
 glass(r,age);
 if(pose.contact){
  // A narrow ragged slit stays in front of the buried blade at the contact.
  c.beginPath();c.moveTo(-10,-2);c.lineTo(-5,-5);c.lineTo(0,-3);c.lineTo(5,-4);c.lineTo(10,1);c.lineTo(3,4);c.lineTo(-3,3);c.closePath();c.fillStyle='#252735';c.fill();
 }
 // Clip against the screen plane. At rest about half the authored sword is
 // buried; its axis always crosses the puncture, even while tilted.
 c.save();c.beginPath();c.rect(-110,-430,220,430);c.clip();
 if(pose.contact){c.save();c.globalAlpha*=.14;c.translate(5,3);c.rotate(pose.angle);r.art.frame(c,'rituals',8,0,pose.tip,pose.width,pose.height,{x:.5,y:1});c.restore();}
 c.rotate(pose.angle);r.art.frame(c,'rituals',8,0,pose.tip,pose.width,pose.height,{x:.5,y:1});c.restore();
 if(pose.contact){
  r.line([[-8,1],[-3,2],[2,1],[8,2]],'#E9DFCB',.8);
  const u=(age-fracture.contact)/.26;
  if(u<1)for(let i=0;i<5;i++){
   const a=i*2.4+.3,d=6+u*(14+i*2),x=Math.cos(a)*d,y=Math.sin(a)*d*.55+u*u*14;
   c.save();c.globalAlpha*=1-u;c.translate(x,y);c.rotate(a+u*2);c.beginPath();c.moveTo(-2,-3);c.lineTo(3,0);c.lineTo(-1,2);c.closePath();c.fillStyle=i%2?'#F3E9D3':'#55535C';c.fill();c.restore();
  }
 }
}
module.exports={draw,glass};

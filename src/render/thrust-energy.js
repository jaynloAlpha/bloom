// One authored, straight energy silhouette for every sword-energy effect.
// Width/length/alpha convey strength; direction never oscillates within a thrust.
const clamp=x=>Math.max(0,Math.min(1,x));
function draw(r,x,y,width,length,angle=0,alpha=1,pivot={x:.5,y:.5}){
 if(alpha<=0||width<=0||length<=0)return;
 const c=r.ctx;c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;
 if(r.art&&r.art.state!=='disabled'&&(!r.art.ready||r.art.ready('card_tall_fx')))r.art.frame(c,'card_tall_fx',11,0,0,width,length,pivot);
 else{
  // Loading/accessibility fallback preserves the same sharp axis, never a crescent.
  const top=-length*pivot.y,bottom=length*(1-pivot.y);
  c.beginPath();c.moveTo(0,top);c.lineTo(width*.12,bottom);c.lineTo(-width*.12,bottom);c.closePath();c.fillStyle='#B1DDEB';c.fill();
 }
 c.restore();
}
function impact(r,e){
 const p=e.pulse,age=Math.max(0,p.total-p.life),duration=.27;
 if(age>=duration)return true;
 const angle=p.angle||0,u=clamp(age/duration),drive=1-Math.pow(1-clamp(age/.075),3);
 const length=Math.min(106,Math.max(48,p.radius*3))*(.3+.7*drive),alpha=clamp(age/.018)*Math.pow(1-u,1.3);
 const travel=drive*8,x=e.position.x+Math.sin(angle)*travel,y=e.position.y-Math.cos(angle)*travel;
 draw(r,x,y,Math.min(36,p.radius*1.25),length,angle,alpha);
 // A small contact glint is secondary to the long main edge. Dense mode keeps
 // only the main silhouette; no blur, full-screen flash, entities or RNG.
 if(age<.07&&!r.vfxDense&&require('./energy-material').extra(r))draw(r,e.position.x,e.position.y,5,18,angle+Math.PI/2,(1-age/.07)*.46);
 return true;
}
module.exports={draw,impact};

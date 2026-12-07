// Gameplay state is the animation clock. No renderer mutation, RNG, filters or
// full-screen intermediate canvases; authored actor cels remain the silhouettes.
const {designs}=require('../config/boss-designs');
const catalog=require('../config/festival-bosses');
const sheets=new Map(catalog.map(c=>[c.id,c]));
const ink='#38322B',cream='#F8E8BA';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function line(c,points,color=ink,width=2){c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();}
function ellipse(c,x,y,rx,ry,fill,stroke=ink,w=2){c.save();c.translate(x,y);c.scale(Math.max(.01,rx),Math.max(.01,ry));c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.restore();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}}
function cel(r,id,index,x,y,w,h=w,angle=0,alpha=1){if(!r.art?.ready(id))return false;const c=r.ctx;c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;r.art.frame(c,id,index,0,0,w,h);c.restore();return true;}
function pose(e){
 if(!sheets.has(e.boss.kind)||!e.boss.encounter)return null;
 const p=require('../game/boss-acting').actor(e);return{sheet:p.sheet,index:p.index,size:p.width};
}
function boss(r,e,base){
 const b=e.boss,s=b.encounter;if(!s){base();return;}
 const c=r.ctx,d=designs[b.kind],p=pose(e),u=clamp(s.clock/(s.phaseTotal||1));
 const response=s.response,v=clamp(s.vulnerable||0);
 if(p){
  const{sx,sy,angle}=require('../game/boss-acting').transform(e);
  c.save();c.translate(e.position.x,e.position.y);c.rotate(angle);c.scale(sx,sy);
  if(b.flash>0)c.globalAlpha*=.76;
  cel(r,p.sheet,p.index,0,0,p.size,p.size);
  if(b.kind==='vintage-car')for(const side of[-1,1])if(s.broken['tire'+side])require('./boss-skill-player').cel(r,b.kind,12,side*60,48,48,30);
  c.restore();
 }else base();
 if(v>0){c.save();c.globalAlpha*=.45;for(const side of[-1,1])line(c,[[e.position.x+side*69,e.position.y-10],[e.position.x+side*77,e.position.y-18]],cream,2);c.restore();}
 if(response)require('./boss-skill-player').response(r,e,response);
 if(s.stage==='tell'){

  // Countdown ticks inhabit the boss silhouette, never a big opaque overlay.
  for(let i=0;i<5;i++){const a=-Math.PI*.86+i*Math.PI*.18,lit=i/5<=u;ellipse(c,e.position.x+Math.cos(a)*88,e.position.y+Math.sin(a)*88,lit?3.2:2,lit?3.2:2,lit?d.color:cream,ink,1);}
 }
}
const player=require('./boss-skill-player');
module.exports={boss,pose,part:player.part,hazard:player.hazard,scenery:player.scenery};


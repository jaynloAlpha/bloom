const {segmentCircle}=require('../core/math');
// Extend the real shapes/timing of area cards to physical boss mechanisms.
// This is not a second full-damage pass on bosses already handled by the card.
function step(game,e,before,damage){
 const f=e.activeEffect,id=f.kind;
 const area=['sword-rain','black-hole','spike-car','wind-cut','hurricane','thorn-root','bounce-bomb','echo-thunder','ice-plow','shock-trail','leech-circle','ancient-swords','shatter-sword','ice-lane','lava-lane','stone-prison','taiji-circle','scarlet-moon','tidal-mouth','hammer-fall','butterfly-circle'];
 if(!area.includes(id))return;
 const parts=game.world.query('stageProp').filter(([,a])=>a.stageProp.encounter);
 if(!parts.length)return;
 const periodic=['black-hole','thorn-root','shock-trail','leech-circle','ancient-swords','shatter-sword','ice-lane','lava-lane','stone-prison','taiji-circle','scarlet-moon','tidal-mouth','butterfly-circle'].includes(id);
 if(periodic&&(f.mechanismNext||0)>f.age)return;
 if(periodic)f.mechanismNext=f.age+.25;
 const visited=f.mechanismHits||(f.mechanismHits=new Set());
 for(const[key,a]of parts){
  if(!game.world.get(key))continue;
  const dx=Math.abs(a.position.x-e.position.x),dy=Math.abs(a.position.y-e.position.y),radius=a.collider.radius;
  let touch=false,n=2,token=key;
  if(id==='sword-rain'){touch=a.position.x<Math.min(3,Math.floor(f.age/.16)+1)*130;n=6;}
  else if(['spike-car','wind-cut','hurricane'].includes(id))touch=dx<f.width/2+radius&&a.position.y>=e.position.y-radius&&a.position.y<=before.y+radius;
  else if(id==='echo-thunder'){touch=dx<f.width/2+radius;token=key+':'+(f.age>=1?1:0);n=4;}
  else if(id==='bounce-bomb'){touch=f.exploded&&Math.hypot(dx,dy)<f.radius+radius;n=f.volley?3:8;}
  else if(id==='ice-plow')touch=a.position.y+radius>=e.position.y&&a.position.y-radius<=before.y+15;
  else if(id==='thorn-root'){const top=game.layout.slingY-Math.min(1,f.age/.55)*(game.layout.slingY-75);touch=dx<f.width/2&&a.position.y>top;}
  else if(['shock-trail','ice-lane','lava-lane'].includes(id)){touch=f.points.some((p,i)=>i&&segmentCircle(f.points[i-1],p,a.position,(f.width||24)/2+radius)!==null);n=.8;}
  else if(id==='shatter-sword'){touch=require('./card-expansion').cracks(e).some(([from,to])=>segmentCircle(from,to,a.position,radius+5)!==null);}
  else if(id==='ancient-swords'){
   const {angle}=require('./sword-formation').pose(f.age,f.radius);touch=[angle,angle+Math.PI].some(q=>segmentCircle(e.position,{x:e.position.x+Math.cos(q)*f.radius,y:e.position.y+Math.sin(q)*f.radius},a.position,radius+12)!==null);
  }else if(id==='hammer-fall')touch=f.age>=.55&&Math.hypot(dx,dy)<(f.radius||90)+radius;
  else{touch=Math.hypot(dx,dy)<(f.radius||100)+radius;n=id==='leech-circle'?1:id==='tidal-mouth'?3:1.5;}
  if(!touch||!periodic&&visited.has(token))continue;
  if(!periodic)visited.add(token);
  if(['ice-plow','ice-lane','stone-prison','taiji-circle','scarlet-moon'].includes(id)){
   const s=a.status||(a.status={});s.frost=Math.max(s.frost||0,.5);s.ice=1;
   if(a.stageProp.role==='attack'&&!a.stageProp.threatFront){a.velocity.y*=.65;a.velocity.x*=.65;}
   n=id==='ice-plow'?1:.4;
  }
  damage(game,key,n,0,false,f);
 }
}
module.exports={step};

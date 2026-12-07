const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const impact=.4;
function cast(game,id,x,y){
 const C=require('./active-cards');
 if(id==='hammer-fall'){C.effect(game,id,{x:clamp(x,86,304),y:clamp(y,140,game.layout.dangerY-84),life:1.1,width:156,height:136});return true;}
 if(id==='butterfly-circle'){C.effect(game,id,{x:195,y:(64+game.layout.dangerY)/2,life:4,radius:118,swarm:[],serial:0});return true;}
 return false;
}
function step(game,e,dt,damage,mark){
 const f=e.activeEffect;
 if(f.kind==='hammer-fall'){
  if(f.age>=impact&&!f.slammed){
   f.slammed=true;game.sound('shield_break',.65);
   for(const[id,b]of game.world.query('balloon'))if(Math.abs(b.position.x-e.position.x)<=f.width/2+b.collider.radius*.3&&Math.abs(b.position.y-e.position.y)<=f.height/2+b.collider.radius*.3){
    damage(game,id,10,0,false);mark(f,b.position,'fire',30);if(game.world.get(id)){b.position.y=Math.max(70,b.position.y-24);b.balloon.baseX=b.position.x;}
   }
   for(const[id,b]of game.world.query('boss'))if(Math.abs(b.position.x-e.position.x)<f.width/2+30&&Math.abs(b.position.y-e.position.y)<f.height/2+30)damage(game,id,8,0,false);
  }return;
 }
 if(f.kind!=='butterfly-circle')return;
 const inside=game.world.query('balloon').filter(([,b])=>Math.hypot(b.position.x-e.position.x,b.position.y-e.position.y)<f.radius+b.collider.radius*.2);
 if(f.tick<=0){
  f.tick=.65;
  for(let i=0;i<2&&f.swarm.length<6&&inside.length;i++){
   const serial=f.serial++,a=serial*2.4,target=inside[serial%inside.length];
   f.swarm.push({x:e.position.x+Math.cos(a)*26,y:e.position.y+Math.sin(a)*26,age:0,life:1.4,target:target[0],phase:a});
  }
 }
 for(const s of f.swarm){
  s.age+=dt;s.life-=dt;let target=game.world.get(s.target);
  if(!target?.balloon||Math.hypot(target.position.x-e.position.x,target.position.y-e.position.y)>f.radius+30){const next=inside.find(([id])=>game.world.get(id)?.balloon);target=next?.[1];s.target=next?.[0];}
  if(!target)continue;
  const dx=target.position.x-s.x,dy=target.position.y-s.y,dist=Math.hypot(dx,dy)||1,speed=100+250*Math.min(1,s.age/.35)**2,move=Math.min(dist,speed*dt),curve=Math.sin(s.age*13+s.phase)*Math.max(0,1-s.age/.5)*22*dt;
  s.x+=dx/dist*move-dy/dist*curve;s.y+=dy/dist*move+dx/dist*curve;
  if(dist<target.collider.radius+5&&s.age>.08){damage(game,s.target,1.5,0,false);mark(f,target.position,'arcane',22);s.life=0;}
 }
 f.swarm=f.swarm.filter(s=>s.life>0);
}
function hammerPose(age){return age<impact?Math.min(3,Math.floor((age/impact)**2*4)):Math.min(7,4+Math.floor((age-impact)/.16));}
module.exports={cast,step,hammerPose,impact};

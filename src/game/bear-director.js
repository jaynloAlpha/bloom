const {spawnBalloon}=require('./factory');
const {difficulty}=require('../config/difficulties');
const {spec}=require('./balloon-rules');
function bearPose(e){
 const b=e.boss,t=b.skillAge||0,scale=b.artScale||1;
 let index=Math.floor((b.age||0)*7)%4;
 if(b.phase==='roll')index=4+Math.floor(t*7)%4;
 else if(b.phase==='paw')index=8+Math.floor(t*4)%4;
 else if(b.phase==='tell')index=b.turn%2?4:8;
 if(b.encounter?.move)index=({roll:4,paw:8}[b.encounter.move]||0)+require('./boss-acting').sample(e).frame;
 const landmarks=[[-43,25],[-43,25],[-43,25],[-43,25],[-40,20],[-40,20],[45,20],[45,20],[-70,0],[-43,31],[58,27],[55,4]];
 const [x,y]=landmarks[index],u=Math.min(1,t/3.5),angle=b.phase==='roll'?Math.PI*4*u*u*(3-2*u):0;
 const transform=(x,y)=>({x:e.position.x+(x*Math.cos(angle)-y*Math.sin(angle))*scale,y:e.position.y+(x*Math.sin(angle)+y*Math.cos(angle))*scale});
 return{index,angle,width:200*scale,head:transform(28,52),paw:{...transform(x,y),radius:(index===9||index===10?37:23)*scale},active:b.phase==='paw'&&(index===9||index===10)};
}
function bearSystem(game,e,tempo){
 const b=e.boss,d=difficulty(game);b.skillAge=(b.skillAge||0)+tempo;
 if(b.phase==='roll'){
  b.emitIn-=tempo;
  if(b.emitIn<=0&&b.emitted<Math.max(4,Math.round((b.enraged?16:12)*d.bossCount))){
   const side=b.emitted%2?1:-1,x=Math.max(30,Math.min(360,e.position.x+side*70*(b.artScale||1)));
   const id=spawnBalloon(game,x,e.position.y+35,spec('splash'));
   if(id!==null)game.world.get(id).balloon.launch={x:side*(85+b.emitted%3*18),y:-65,life:.65,total:.65};
   b.emitted++;b.emitIn=.22;game.sound('release_soft');
  }
 }
 if(b.phaseTime>0)return;
 b.skillAge=0;
 if(b.phase==='tell'){b.phase=b.turn%2?'roll':'paw';b.phaseTime=b.phase==='roll'?3.5:3.8;b.emitIn=0;b.emitted=0;if(b.phase==='roll')require('./bat-director').wind(game,e,1.8/d.bossTempo,d.id==='companion'?.12:.3);game.sound('gust');}
 else if(b.phase==='enter'||b.phase==='idle'){b.turn++;b.phase='tell';b.phaseTime=b.enraged?1.1:1.4;game.sound('boss_tell');}
 else{b.phase='idle';b.phaseTime=b.enraged?.9:1.4;}
}
module.exports={bearPose,bearSystem};

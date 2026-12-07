const catalog=require('../config/festival-balloons'),byId=new Map(catalog.map(t=>[t.id,t]));
const rules=()=>require('./balloon-rules');
function spec(e){return byId.get(e.balloon?.type);}
function step(game,e,dt){
 const t=spec(e);if(!t)return null;const b=e.balloon,age=b.age||0,phase=age%4.8;
 b.festivalClock=(b.festivalClock||0)+dt;b.guardFlash=Math.max(0,(b.guardFlash||0)-dt);
 b.abilityTell=phase>2.5&&phase<3.25?3.25-phase:0;
 let offset=Math.sin(age*1.4+b.phase)*5,speed=1;
 if(t.behavior==='hang')speed=.68+.24*Math.sin(age*1.3)**2;
 if(t.behavior==='sway'||t.behavior==='chorus')offset=Math.sin(age*1.8)*13;
 if(['roam','feint','lure'].includes(t.behavior))offset=Math.sin(age*2.2+b.phase)*19+Math.sin(age*3.7)*6;
 if(t.behavior==='tumble'){speed=phase<1.1?.45:phase<1.7?1.35:1.05;offset=Math.sin(age*5)*17;}
 if(t.behavior==='burden')speed=phase<2.5?.65:1.05;
 if(t.behavior==='spirit')offset=Math.sin(age)*11;
 if(['shield','parry','armor','repel'].includes(t.behavior))b.festivalGuard=phase>=3.25&&phase<4.05;
 if(['tear','echo','ember','roar','coin','chess','handoff','steam','chorus'].includes(t.behavior)){
  const serial=Math.floor(age/4.8);if(phase>=3.25&&b.festivalVolley!==serial){
   b.festivalVolley=serial;
   // Specials share the ordinary enemy cap and a global eight-offspring cap.
   const specialCount=game.world.query('balloon').filter(([,a])=>a.balloon.festivalChild).length;
   if(specialCount<8&&e.position.y<game.layout.dangerY-160){
    const kind=t.behavior==='tear'||t.behavior==='echo'?'splash':t.behavior==='ember'?'bullet':t.behavior==='chess'?'stone':'red';
    const id=require('./factory').spawnBalloon(game,e.position.x+Math.sin(age)*18,e.position.y+18,rules().spec(kind));
    if(id!==null){const a=game.world.get(id).balloon;a.festivalChild=true;a.launch={x:Math.sin(age*2)*55,y:24,life:.6,total:.6};if(t.behavior==='chorus')a.airBoost=.7;}
   }
  }
 }
 if(t.behavior==='lure'&&phase>=3.25&&phase<4.05){
  const orb={x:e.position.x+Math.sin(age*3)*22,y:e.position.y-22};
  for(const[,p]of game.world.query('projectile')){if(p.projectile.secondary)continue;const dx=orb.x-p.position.x,dy=orb.y-p.position.y,l=Math.hypot(dx,dy);if(l>8&&l<75){p.velocity.x+=dx/l*dt*110;p.velocity.y+=dy/l*dt*65;}}
 }
 if(t.behavior==='repel'&&b.festivalGuard){
  for(const[,a]of game.world.query('balloon'))if(a!==e){const dx=a.position.x-e.position.x,dy=a.position.y-e.position.y;if(Math.hypot(dx,dy)<54){const move=Math.sign(dx||1)*dt*16;a.balloon.baseX=Math.max(30,Math.min(360,a.balloon.baseX+move));}}
 }
 return{offset,speed};
}
function multiplier(game,e,charge,direct){
 const t=spec(e),b=e.balloon;if(!t||!direct||!b.festivalGuard)return 1;
 if(charge>=.88){b.festivalGuard=false;b.guardFlash=.25;b.age=4.1;game.sound('shield_break',.45);return 1;}
 b.guardFlash=.14;return t.behavior==='parry'?.55:.65;
}
function shape(e){const t=spec(e);if(!t)return null;return{rx:e.collider.radius*t.rx,ry:e.collider.radius*t.ry,zones:t.rx>1?[[ -.6,0,.75],[.6,0,.75],[0,0,.7]]:t.ry>1?[[0,-.65,.8],[0,.5,.85]]:[[0,0,1]]};}
module.exports={spec,step,multiplier,shape};

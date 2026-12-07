const config=require('../config/game'),combat=require('../config/combat');
function echo(game,pos,velocity,damage,build,options={}){
 damage*=game.relicCastScale||game.relicStepScale||1;
 if(game.world.query('projectile').length>=config.limits.projectiles)return false;
 const inherited={...(build.fire?{fire:1}:{}),...(build.ice?{ice:1}:{}),...(build.freeze?{freeze:1}:{}),...(build.corrode?{corrode:1}:{}),...(build.stone?{stone:1}:{}),speed:1};
 const fusion=options.star&&build.starvault?'starvault':null;
 game.world.create({position:{...pos},velocity:{...velocity},collider:{radius:5},projectile:{damage,remaining:options.remaining||1,bounce:0,blast:0,hit:new Set(),age:0,build:inherited,secondary:true,fusion,proc:{remaining:options.remaining||1,fieldReady:false},life:options.life||1.2,homing:!!options.homing},appearance:{build:{...inherited,...(options.star?{mage:1}:['wind','acid','stone','cleric'].includes(options.visual)?{[options.visual==='acid'?'corrode':options.visual]:1}:{ninja:1})},extra:true,fusion}});
 return true;
}
function turn(e){
 const p=e.projectile;if(p.returned)return false;p.returned=true;p.returnBlocked=new Set(p.hit);p.hit=new Set();p.remaining=Math.min(2,p.returnHits||2);
 const dx=(p.returnX??config.sling.x)-e.position.x,dy=Math.max(80,(p.returnY||config.sling.y)-e.position.y),length=Math.hypot(dx,dy);
 e.velocity.x=dx/length*650;e.velocity.y=dy/length*650;return true;
}
function advance(game,id,e,dt){
 const p=e.projectile;
 if(p.capture)return true;
 if(p.secondary&&p.age>=p.life){game.world.destroy(id);return false;}
 if(p.homing){
  p.retargetIn=(p.retargetIn||0)-dt;
  if(p.retargetIn<=0||!game.world.get(p.homingTarget)){
   p.retargetIn=.08;
   if(game.homingFrame?.time!==game.run.time)game.homingFrame={time:game.run.time,targets:game.world.query('collider').filter(([,t])=>!t.balloon?.cashier&&(t.balloon||t.boss||t.stageProp?.encounter&&t.stageProp.role!=='locked'))};
   let best=Infinity,key=null;for(const[id,t]of game.homingFrame.targets){if(!game.world.get(id))continue;const d=(t.position.x-e.position.x)**2+(t.position.y-e.position.y)**2;if(d<best){best=d;key=id;}}
   p.homingTarget=key;
  }
  const target=game.world.get(p.homingTarget);if(target){const dx=target.position.x-e.position.x,dy=target.position.y-e.position.y,l=Math.hypot(dx,dy)||1,u=Math.min(1,dt*8);e.velocity.x+=(dx/l*650-e.velocity.x)*u;e.velocity.y+=(dy/l*650-e.velocity.y)*u;}
 }
 if(p.build?.boomerang&&!p.secondary){
  if(!p.returned&&(p.age>=(p.returnAt||.75)||e.position.y<=125))turn(e);
  if(p.returned&&e.position.y>=game.layout.slingY-8){game.world.destroy(id);return false;}
  if(p.returnBlocked)for(const targetId of p.returnBlocked){const target=game.world.get(targetId);if(!target?.collider||!target.position||Math.hypot(target.position.x-e.position.x,target.position.y-e.position.y)>target.collider.radius+e.collider.radius+2)p.returnBlocked.delete(targetId);}
 }
 return true;
}
function mirror(game,e){
 const p=e.projectile,cast=p.cast||p;
 if(!p.build?.mirror||p.secondary||cast.mirrorUsed)return;
 cast.mirrorUsed=true;const angle=Math.atan2(e.velocity.y,e.velocity.x),pos={x:Math.max(9,Math.min(381,e.position.x)),y:e.position.y};
 for(const off of[-.25,.25])echo(game,pos,{x:Math.cos(angle+off)*540,y:Math.sin(angle+off)*540},p.damage,{ice:1,freeze:p.build.freeze},{life:.95});
}
function clutch(game,pos,p){
 if(!p.build?.clutch||game.run.clutchCooldown>0||pos.y<game.layout.dangerY-110)return;
 let fired=false;for(const x of[-180,180])fired=echo(game,pos,{x,y:-650},p.damage,p.build,{life:1.1})||fired;
 if(fired)game.run.clutchCooldown=combat.clutchCooldown;
}
function step(game,dt){
 const r=game.run;r.clutchCooldown=Math.max(0,(r.clutchCooldown||0)-dt);
  for(const replay of r.replays||[])replay.left-=dt;
  const ready=(r.replays||[]).filter(s=>s.left<=0);r.replays=(r.replays||[]).filter(s=>s.left>0);
  for(const s of ready)echo(game,s.position,{x:0,y:-680},s.damage,s.build,{homing:true,star:true,life:1.2});
 if(require('./build-seal').has(r,'starvault')&&(r.stars||0)<combat.starLimit){r.starTime=(r.starTime||0)+dt;if(r.starTime>=combat.starCharge){r.starTime-=combat.starCharge;r.stars=(r.stars||0)+1;game.sound('charge_ready',.5);}}
}
function releaseStars(game,charge){
 const active=require('./build-seal').effective(game.run);if(!active.build.starvault||charge<.88)return;
 let spent=0;for(let i=0;i<(game.run.stars||0);i++)if(echo(game,{x:game.slingX+(i-1)*10,y:game.layout.slingY-8},{x:(i-1)*100,y:-650},active.stats.damage,active.build,{homing:true,star:true,life:1.5}))spent++;
 game.run.stars-=spent;
}
function queueReplay(game,charge,profile){if(charge<.88||!profile.build['afterimage'])return;const q=game.run.replays||(game.run.replays=[]);if(q.length<2)q.push({left:.25,position:{x:game.slingX,y:game.layout.slingY-10},damage:profile.damage,build:{...profile.build}});}
module.exports={echo,turn,advance,mirror,clutch,step,releaseStars,queueReplay};


// Bounded rank clauses. Additional attacks spend both the old per-projectile
// proc budget and a shared two-contact allowance across the complete cast.
const combat = require('../config/combat'), config = require('../config/game');
function context(p) {
 const owner=p.cast||p.proc||(p.proc={remaining:8,fieldReady:true});
 return owner.mastery||(owner.mastery={left:2,used:{}});
}
function spend(p,key,cost=1,prepay=true){
 const c=context(p),proc=p.proc||(p.proc={remaining:8,fieldReady:true});
 if(c.used[key]||c.left<cost||proc.remaining<cost)return false;
 c.used[key]=true;c.left-=cost;if(prepay)proc.remaining-=cost;return true;
}
function urgent(list){return list.slice().sort((a,b)=>b[1].position.y-a[1].position.y);}
function thick(list){return list.slice().sort((a,b)=>(b[1].balloon?.hp||b[1].boss?.hp||0)-(a[1].balloon?.hp||a[1].boss?.hp||0));}
function needle(game,pos,target,p,amount=p.damage,options={}){
 if(!target)return false;
 const dx=target.position.x-pos.x,dy=target.position.y-pos.y,l=Math.hypot(dx,dy)||1;
 return require('./abilities').echo(game,pos,{x:dx/l*650,y:dy/l*650},amount,p.build,{life:.8,...options});
}
function push(game,list,pulse){
 for(const[,e]of list.filter(([,e])=>e.balloon&&!(e.status?.windRecovery>0)).slice(0,3)){
  const s=e.status||(e.status={});e.position.y=Math.max(config.stream.top,e.position.y-combat.windPush);s.windRecovery=combat.windRecovery;
  pulse?.(game,e.position,18,'#9DDBC0','wind');
 }
}
function hit(game,id,pos,p,dead,wasFrozen,targets,damage,pulse){
 const b=p.build||{},e=game.world.get(id);
 if(b.ninja>=3&&dead&&(p.charge||0)>=.88){
  const target=targets(game,pos,155,id)[0]?.[1];
  if(target&&game.world.query('projectile').length+2<=config.limits.projectiles&&spend(p,'ninja-kill',2))
   for(const side of[-1,1])needle(game,{x:pos.x+side*14,y:pos.y},target,p,p.damage,{homing:true});
 }
 if(b.freeze>=2&&e?.status?.freezeResist>0&&!wasFrozen&&!(e.status.frozen>0)&&spend(p,'resist-frost')){
  for(const[,near]of targets(game,pos,80,id).slice(0,2)){const s=near.status||(near.status={});s.frost=Math.max(s.frost||0,1.8);s.ice=Math.max(s.ice||0,1);require('./elements').link(game,pos,near.position,'ice');}
 }
 if(b.freeze>=3&&wasFrozen&&e?.balloon&&e.status.frozen>0&&spend(p,'break-ice',2,false)){
  e.status.frozen=0; // thaw damage, if armed, resolves once on the next tick.
  pulse?.(game,pos,42,'#9ADAE7','ice');
  for(const[nearId]of targets(game,pos,70,id).slice(0,2))require('./elements').secondary(game,nearId,{...p,damage:p.damage*.5},damage);
 }
 if(p.bankShot){p.bankShot=false;push(game,targets(game,pos,80,id),pulse);}
}
function wall(game,e){
 const p=e.projectile,b=p.build||{};if(p.secondary)return;
 if(b.bounce>=3&&(p.wallHits||0)===1)p.bankShot=true;
 if(b.ninja>=2){
  const target=require('./elements').targets(game,e.position,175).find(([id])=>!p.hit.has(id))?.[1];
  if(target&&spend(p,'ninja-wall'))needle(game,e.position,target,p,p.damage,{homing:true});
 }
}
function exhausted(game,e,pos){
 const p=e.projectile;if(p.secondary||(p.build?.pierce||0)<3)return;
 const target=require('./elements').targets(game,pos,155).find(([id])=>!p.hit.has(id))?.[1];
 if(target&&spend(p,'pierce-end'))needle(game,pos,target,p,p.damage,{homing:true});
}
function field(game,e,targets,applyStatus){
 const f=e.field,b=f.build||{};
 if(b.inferno>=2&&!f.entryIgnited&&['inferno','firestorm'].includes(f.kind)&&f.fuel>=f.damage*.25){
  const target=targets(game,e.position,f.radius).find(([,t])=>t.balloon&&!(t.status?.burn>0));
  if(target){f.entryIgnited=true;f.fuel-=f.damage*.25;applyStatus(target[1],{damage:f.damage*.25,build:{fire:1}});}
 }
}
function expire(game,e,targets,damage,pulse){
 const f=e.field,b=f.build||{},near=targets(game,e.position,f.radius);
 if(f.nova)return;
 if(b.tornado>=2&&['tornado','firestorm','thunderstorm'].includes(f.kind))push(game,near,pulse);
 if(b.tornado>=3&&!f.reborn&&f.fuel>0&&['tornado','firestorm','thunderstorm'].includes(f.kind)){
  const target=near[0]?.[1],p={damage:f.damage,build:b,cast:f.cast,proc:f.proc};
  if(target&&spend(p,'wind-end')){const n=Math.min(f.fuel,f.damage*.6);if(needle(game,e.position,target,p,n,{homing:true,visual:'wind'}))f.fuel-=n;}
 }
 if(b.inferno>=3&&['inferno','firestorm'].includes(f.kind)&&f.fuel>0){
  const target=thick(near.filter(([,t])=>t.status?.burn>0))[0];
  if(target){const n=Math.min(f.fuel,f.damage*.8);f.fuel-=n;damage(game,target[0],n,0,false);require('./elements').link(game,e.position,target[1].position,'fire');}
 }
}
module.exports={context,spend,urgent,thick,needle,push,hit,wall,exhausted,field,expire};

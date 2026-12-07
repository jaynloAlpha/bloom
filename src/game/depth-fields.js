const D=require('./depth-runtime'),config=require('../config/game');
const E=()=>require('./elements');
function create(game,pos,kind,p,exclude){
 const b=p.build||{},cast=p.cast||(p.cast={fieldReady:true});if(!cast.fieldReady)return false;
 if(b['stone-well']&&b['corrosion-cloud']){
  const preferred=b.lavastone||b.icewall||b.sandstorm?'stone':b.miasma?'corrosion':((cast.id||game.run.shots||1)%2?'stone':'corrosion');
  if(kind!==preferred)return false;
 }
 const stone=kind==='stone',near=E().targets(game,pos,95,exclude).find(([,t])=>t.balloon);
 const center=stone&&b['stone-well']>=2&&near?{x:(pos.x+near[1].position.x)/2,y:(pos.y+near[1].position.y)/2}:{...pos};
 const fields=game.world.query('field'),same=fields.find(([,e])=>e.field.depth&&e.field.kind===kind&&Math.hypot(e.position.x-center.x,e.position.y-center.y)<25);
 cast.fieldReady=false;
 if(same)return true; // No refuelling, even when a new shot overlaps the cloud.
 if(fields.length>=config.limits.fields)game.world.destroy(fields[0][0]);
 const life=stone?(b['gravity-well']?1.9:b.lavastone||b.icewall?2:1.25):1.8;
 game.world.create({position:center,field:{depth:true,kind:stone?'stone':b.miasma?'miasma':'corrosion',radius:stone?45:46,life,total:life,age:0,tick:.45,damage:p.damage,fuel:p.damage*(stone?2:1.8),build:{...b},cast,proc:p.proc,visited:new Set(),root:kind}});
 return true;
}
function peel(game,id,target){
 for(const[,e]of game.world.query('field')){
  const f=e.field,b=f.build||{};
  if(!f.depth||f.root!=='corrosion'||!b['miasma-spread']||f.migrated||Math.hypot(e.position.x-target.position.x,e.position.y-target.position.y)>f.radius)continue;
  let pos=target.position;
  if(b['miasma-spread']>=2){const urgent=require('./build-mastery').urgent(E().targets(game,e.position,110,id).filter(([,t])=>t.status?.corrodeStacks>0))[0];if(urgent)pos=urgent[1].position;}
  f.migrated=true;f.move={from:{...e.position},to:{...pos},age:0};if(b['miasma-spread']>=3)f.acidTrail=[{...e.position},{...pos}];
 }
}
function strike(game,e,damage){
 const f=e.field,b=f.build,near=E().targets(game,e.position,f.radius*1.35);
 if(b['gravity-well']){if(b['gravity-well']>=3)require('./build-mastery').push(game,near);return;}
 if(['lava','icewall'].includes(f.kind))return;
 const pulses=game.world.query('pulse');if(pulses.length>=config.limits.pulses)game.world.destroy(pulses[0][0]);game.world.create({position:{...e.position},pulse:{kind:'stone',radius:f.radius,life:.4,total:.4}});
 for(const[id,t]of near.filter(([,t])=>t.status?.massMark>0).slice(0,3)){
  const n=Math.min(f.fuel,f.damage*.5);if(n<=0)break;f.fuel-=n;t.status.massMark=0;damage(game,id,n,0,false,f);E().link(game,e.position,t.position,'stone');
  if(b['stone-well']>=3&&game.world.get(id)){t.status.massMark=1;t.status.massTime=.7;}
 }
 if(b['shatter-ring']>=3&&f.fuel>0){const next=near.find(([id])=>game.world.get(id));const p={damage:f.damage,build:b,cast:f.cast,proc:f.proc};if(next&&D.enqueue(game,p,'ring-needle',{kind:'needle',target:next[0],position:{...e.position},amount:Math.min(f.fuel,f.damage*.5),visual:'stone'}))f.fuel-=Math.min(f.fuel,f.damage*.5);}
}
function step(game,id,e,dt,damage,pulled){
 const f=e.field,b=f.build;f.age+=dt;f.life-=dt;f.tick-=dt;if(f.fusionAge!==undefined)f.fusionAge+=dt;
 if(f.root==='corrosion'){
  if(f.move){const m=f.move;m.age=Math.min(.3,m.age+dt);const u=m.age/.3,t=u*u*(3-2*u);e.position.x=m.from.x+(m.to.x-m.from.x)*t;e.position.y=m.from.y+(m.to.y-m.from.y)*t;if(u>=1)delete f.move;}
  else if(b.miasma){const target=E().targets(game,e.position,140).find(([,t])=>t.balloon&&t.status?.corrodeStacks>0);if(target){const dx=target[1].position.x-e.position.x,dy=target[1].position.y-e.position.y,l=Math.hypot(dx,dy)||1;e.position.x+=dx/l*Math.min(l,dt*24);e.position.y+=dy/l*Math.min(l,dt*24);}}
  if(b['acid-rain']>=2&&!f.rainAimed&&f.age>=.3){f.rainAimed=true;const target=require('./build-mastery').thick(E().targets(game,e.position,f.radius))[0];if(target)e.position={...target[1].position};}
 }else{
  if(f.kind==='stone'&&(b.lavastone||b.icewall)&&f.age>=.65){f.kind=b.lavastone?'lava':'icewall';f.fusionAge=0;}
  if(b['shatter-ring']>=2&&!f.ringAimed&&f.age>=.6){f.ringAimed=true;const target=require('./build-mastery').thick(E().targets(game,e.position,f.radius).filter(([,t])=>t.status?.massMark))[0];if(target)e.position={...target[1].position};}
  if(b['shatter-ring']&&f.age>=.8&&f.kind==='stone'){strike(game,e,damage);game.world.destroy(id);return;}
 }
 if(f.life<=0){
  if(f.root==='stone')strike(game,e,damage);
  else if(b['corrosion-cloud']>=2&&f.fuel>0){const target=require('./build-mastery').thick(E().targets(game,e.position,f.radius).filter(([,t])=>t.status?.corrodeStacks>0))[0];if(target){const n=Math.min(f.fuel,f.damage*.6);f.fuel-=n;damage(game,target[0],n,0,false);E().link(game,e.position,target[1].position,'acid');}}
  game.world.destroy(id);return;
 }
 const near=E().targets(game,e.position,f.radius);
 if(f.root==='stone'&&f.kind==='stone')for(const[key,t]of near){
  if(!t.balloon||t.status?.frozen>0||pulled.has(key))continue;pulled.add(key);
  const direction=b.sandstorm&&Math.floor(f.age/.35)%2?-1:1,dx=e.position.x-t.position.x;
  const move=Math.sign(dx)*Math.min(Math.abs(dx),dt*32)*direction;
  const x=Math.max(27,Math.min(363,t.balloon.baseX+move));t.position.x+=x-t.balloon.baseX;t.balloon.baseX=x;
  if(b['gravity-well']>=2&&!f.visited.has(key)&&f.visited.size<2&&Math.abs(dx)<18){f.visited.add(key);t.balloon.cardHold=.2;}
 }
 if(f.kind==='icewall')for(const[key,t]of near){
  if(!t.balloon||f.visited.has(key)||t.position.y<e.position.y-t.collider.radius*.5)continue;
  f.visited.add(key);t.position.y=Math.min(t.position.y,e.position.y-t.collider.radius);t.balloon.cardHold=.35;const s=t.status||(t.status={});s.frost=Math.max(s.frost||0,1);s.ice=1;
 }
 if(f.tick>0)return;f.tick=b['acid-rain']?.6:.45;
 let candidates=near;
 if(f.acidTrail){const {segmentCircle}=require('../core/math');candidates=E().targets(game,e.position,190).filter(([,t])=>Math.hypot(t.position.x-e.position.x,t.position.y-e.position.y)<=f.radius||segmentCircle(f.acidTrail[0],f.acidTrail[1],t.position,12)!==null);}
 if(b['acid-rain']>=3&&f.age>=1.25)candidates=E().targets(game,e.position,f.radius*1.5).filter(([,t])=>Math.abs(t.position.x-e.position.x)<25).sort((a,b)=>(a[1].status?.corrodeStacks||0)-(b[1].status?.corrodeStacks||0));
 for(const[key,t]of candidates.filter(([,t])=>!(t.status?.fieldLock>0)).slice(0,2)){
  const s=t.status||(t.status={});s.fieldLock=.32;
  if(f.root==='corrosion'||f.kind==='lava'){
   const n=Math.min(f.fuel,f.damage*.22);if(n<=0)break;f.fuel-=n;
   E().applyStatus(t,{damage:n*.5,build:f.kind==='lava'?{fire:1}:{corrode:1},secondary:true});damage(game,key,n,0,false,f);
   if(b['acid-rain'])E().link(game,{x:t.position.x,y:e.position.y-f.radius},t.position,'acid');
  }else if(f.kind==='stone'){s.massMark=1;s.massTime=2.4;}
 }
}
module.exports={create,peel,step};

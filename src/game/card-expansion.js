const config=require('../config/game'),{segmentCircle}=require('../core/math');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
const formations=new Set(['leech-circle','taiji-circle','ancient-swords','stone-prison','tidal-mouth','scarlet-moon','shatter-sword','butterfly-circle']);
const armed=new Set(['frost-volley','glacial-arrow','magma-trail','bomb-volley']);
function frozenBow(game){return game.world.query('activeEffect').some(([,e])=>e.activeEffect.kind==='frost-haven');}
function cost(id){return id==='thorn-twins'?2:1;}
function cast(game,id,x,y){
 if(require('./card-v15').cast(game,id,x,y))return true;
 const C=require('./active-cards'),a=game.run.active,center={x:195,y:(64+game.layout.dangerY)/2};
 if(armed.has(id)){a.nextShot=id;return true;}
 if(formations.has(id)){
  const life={'leech-circle':3,'taiji-circle':5,'ancient-swords':2,'stone-prison':8,'tidal-mouth':1.5,'scarlet-moon':5,'shatter-sword':3}[id];
  C.effect(game,id,{...center,life,radius:id==='stone-prison'?106:118,visits:new Map(),drain:0});return true;
 }
 if(id==='frost-haven'){
  game.aim=null;require('./auto-bow').reset(game);C.effect(game,id,{x:game.slingX,y:game.layout.slingY,life:8,radius:92,healIn:.85});return true;
 }
 if(id==='thorn-twins'){
  for(const side of[-1,1])C.effect(game,id,{x:195+side*92,y:game.layout.dangerY-32,side,life:6,tick:side<0?.1:.38});return true;
 }
 if(id==='trick-clown'){
  const key=C.effect(game,id,{x:clamp(x,52,338),y:clamp(y,100,game.layout.dangerY-70),life:2});
  if(key!==null){const e=game.world.get(key);e.collider={radius:19};e.decoy={hits:0};if(game.autoEnabled){require('./auto-bow').reset(game);game.auto.wait=0;}}return true;
 }
 return false;
}
function hold(e){e.balloon.cardHold=.025;e.balloon.baseX=e.position.x;}
function freeze(e,seconds){const s=e.status||(e.status={});s.frozen=Math.max(s.frozen||0,seconds);s.frost=Math.max(s.frost||0,seconds);s.ice=Math.max(s.ice||0,1);}
function heal(game,n=1){const before=game.run.lives;game.run.lives=Math.min(game.run.maxLives,before+n);return game.run.lives-before;}
function cracks(e){
 return require('./screen-fracture').visible(e.activeEffect.age,e.position).map(s=>[s.a,s.b]);
}
function projectile(game,pos,velocity,kind,damage=2,extra={}){
 if(game.world.query('projectile').length>=config.limits.projectiles)return false;
 game.world.create({position:{...pos},velocity:{...velocity},collider:{radius:kind==='glacial-arrow'?97.5:5},projectile:{age:0,life:2.2,damage,remaining:kind==='glacial-arrow'?999:1,bounce:0,blast:0,hit:new Set(),build:{speed:1},secondary:true,spell:kind,proc:{remaining:0,fieldReady:false},...extra},appearance:{build:{},spell:kind}});return true;
}
function onShot(game,pull){
 const a=game.run.active,id=a.nextShot;if(!id)return false;
 if(!armed.has(id))return false;
 if(id==='bomb-volley'){
  const C=require('./active-cards');if(game.world.query('activeEffect').length+5>require('../config/active-cards').effectLimit)return false;
  const targetX=clamp(game.slingX-pull.x*2,95,295),targetY=clamp(game.layout.slingY-pull.y*4,150,game.layout.dangerY-110);
  for(let i=0;i<5;i++)C.effect(game,'bounce-bomb',{x:game.slingX,y:game.layout.slingY,originX:game.slingX,originY:game.layout.slingY,targetX:clamp(targetX+(i-2)*52,35,355),targetY:targetY+(i%2)*25,life:2.3,volley:true});
  a.nextShot=null;game.run.shots++;game.run.skinPulseAge=0;game.run.cooldown=require('./build').shotProfile(game.run).cooldown;game.sound('release');return true;
 }
 if(game.world.query('activeEffect').length>=require('../config/active-cards').effectLimit&&id!=='frost-volley')return false;
 const count=id==='frost-volley'?5:1;
 if(game.world.query('projectile').length+count>config.limits.projectiles)return false;
 const pos={x:game.slingX,y:game.layout.slingY},angle=Math.atan2(-pull.y,-pull.x),speed=750;
 const group=id==='frost-volley'?{hit:new Set(),required:5,rewarded:false}:null;
 for(let i=0;i<count;i++){
  const arc=angle+(i-(count-1)/2)*.16,velocity={x:Math.cos(arc)*speed,y:Math.sin(arc)*speed};
  projectile(game,pos,velocity,id,id==='glacial-arrow'?6:3,{cardGroup:group,arrow:i});
 }
 // Look up the newly created spell rather than relying on the world's ID API.
 const shots=game.world.query('projectile').filter(([,e])=>e.projectile.spell===id&&e.projectile.age===0);
 const source=shots[shots.length-1];
 if(source&&id!=='frost-volley')require('./active-cards').effect(game,id==='glacial-arrow'?'ice-lane':'lava-lane',{source:source[0],points:[{...pos}],life:3,width:id==='glacial-arrow'?195:38});
 if(a.nextWake&&source&&game.world.query('activeEffect').length<require('../config/active-cards').effectLimit){require('./active-cards').effect(game,'shock-trail',{source:source[0],points:[{...pos}],life:3});a.nextWake=false;}
 a.nextShot=null;game.run.shots++;game.run.skinPulseAge=0;game.run.cooldown=require('./build').shotProfile(game.run).cooldown;game.sound('release',1);return true;
}
function onProjectileHit(game,p,target){
 if(p.spell==='frost-volley'||p.spell==='glacial-arrow'){
  if(target.balloon){freeze(target,p.spell==='glacial-arrow'?1.2:.8);
   const group=p.cardGroup;if(group&&!group.rewarded){group.hit.add(p.arrow);if(group.hit.size===group.required){group.rewarded=true;require('./active-cards').draw(game,'glacial-arrow',true,'generated',target.position);}}
  }
 }
}
function decoyHit(game,e){
 if(!e.decoy||e.activeEffect.kind!=='trick-clown')return;
 e.decoy.hits++;e.activeEffect.lastHit=e.activeEffect.age;
 if(e.decoy.hits>=3){
  delete e.decoy;delete e.collider;const f=e.activeEffect;f.kind='clown-boxes';f.age=0;f.life=4;f.total=4;f.tick=0;f.marks=[];game.sound('shield_break',.7);
 }
}
function step(game,e,dt,damage,mark){
 const f=e.activeEffect,id=f.kind,C=require('./active-cards');
 if(id==='hammer-fall'||id==='butterfly-circle'){require('./card-v15').step(game,e,dt,damage,mark);return;}
 if(id==='frost-haven'){
  e.position.x=game.slingX;e.position.y=game.layout.slingY;
  const near=game.world.query('balloon').filter(([,b])=>Math.hypot(b.position.x-e.position.x,b.position.y-e.position.y)<f.radius+b.collider.radius);
  if(near.length){for(const[,b]of near){freeze(b,3);mark(f,b.position,'ice',45);}f.life=0;return;}
  f.healIn-=dt;if(f.healIn<=0){f.healIn+=.85;if(heal(game)){f.lastHeal=f.age;game.sound('charge_ready',.4);}}return;
 }
 if(formations.has(id)){
  if(id==='shatter-sword'&&f.age<=require('./screen-fracture').contact)return;
  if(['leech-circle','ancient-swords','shatter-sword'].includes(id)&&f.tick>0)return;
  const inside=game.world.query('balloon').filter(([,b])=>id==='stone-prison'?Math.abs(b.position.x-e.position.x)<f.radius&&Math.abs(b.position.y-e.position.y)<f.radius:Math.hypot(b.position.x-e.position.x,b.position.y-e.position.y)<f.radius);
  const inIds=new Set(inside.map(([key])=>key));for(const key of f.visits.keys())if(!inIds.has(key))f.visits.delete(key);
  if(id==='taiji-circle'||id==='stone-prison'||id==='scarlet-moon')for(const[key,b]of inside){
   if(b.status?.frozen>0)continue;
   if(id==='taiji-circle'){
    const dx=b.position.x-e.position.x,dy=b.position.y-e.position.y,angle=dt*(key%2?1:-1)*1.1;
    b.position.x=e.position.x+dx*Math.cos(angle)-dy*Math.sin(angle);b.position.y=e.position.y+dx*Math.sin(angle)+dy*Math.cos(angle);hold(b);
   }else if(id==='stone-prison'){
    const p=f.visits.get(key)||{...b.position};f.visits.set(key,p);b.position.x=p.x;b.position.y=p.y;hold(b);
   }else{
    let v=f.visits.get(key);const phase=Math.floor(f.age/.38);
    if(!v||v.phase!==phase){const angle=game.rng()*TAU;v={phase,x:Math.cos(angle)*84,y:Math.sin(angle)*84};f.visits.set(key,v);}
    b.position.x+=v.x*dt;b.position.y+=v.y*dt;
    const dx=b.position.x-e.position.x,dy=b.position.y-e.position.y,dist=Math.hypot(dx,dy);if(dist>f.radius-3){b.position.x=e.position.x+dx/dist*(f.radius-4);b.position.y=e.position.y+dy/dist*(f.radius-4);v.x*=-1;v.y*=-1;}hold(b);
   }
  }
  if(id==='tidal-mouth')for(const[key,b]of inside){const dx=e.position.x-b.position.x,dy=e.position.y-b.position.y,dist=Math.hypot(dx,dy)||1,move=Math.min(dist,dt*440);b.position.x+=dx/dist*move;b.position.y+=dy/dist*move;hold(b);if(dist<24){mark(f,b.position,'wind',25);C.erase(game,key,damage);}}
  if(f.tick<=0){
   f.tick=id==='leech-circle'?.15:.22;
   const targets=id==='shatter-sword'?game.world.query('balloon'):inside;
   const fracture=id==='shatter-sword'?cracks(e):null;
   let hits=0;
   for(const[key,b]of targets){
    if(hits>=8)break;
    let touch=id==='leech-circle';
    if(id==='ancient-swords'){
     const {angle}=require('./sword-formation').pose(f.age,f.radius);touch=[angle,angle+Math.PI].some(a=>segmentCircle(e.position,{x:e.position.x+Math.cos(a)*f.radius,y:e.position.y+Math.sin(a)*f.radius},b.position,b.collider.radius+12)!==null);
    }
    if(id==='shatter-sword')touch=fracture.some(([a,c])=>segmentCircle(a,c,b.position,b.collider.radius+5)!==null);
    if(!touch)continue;
    const before=b.balloon.hp;damage(game,key,id==='leech-circle'?1:2,0,false);hits++;
    if(before>b.balloon.hp){mark(f,b.position,id==='leech-circle'?'fire':id==='ancient-swords'?'slash':'wind',25,Math.atan2(b.position.y-e.position.y,b.position.x-e.position.x)+Math.PI/2);if(id==='leech-circle'&&++f.drain%20===0&&heal(game)){f.lastHeal=f.age;game.sound('charge_ready',.4);}}
   }
  }return;
 }
 if(id==='ice-lane'||id==='lava-lane'){
  const shot=game.world.get(f.source);if(shot&&(f.sample===undefined||f.age-f.sample>.04)){f.sample=f.age;f.points.push({...shot.position});if(f.points.length>48)f.points.shift();}
  if(f.tick<=0){f.tick=.2;let hits=0;for(const[key,b]of game.world.query('balloon')){
   if(!f.points.some((p,i)=>i>0&&segmentCircle(f.points[i-1],p,b.position,f.width/2+b.collider.radius)!==null))continue;
   if(id==='ice-lane')freeze(b,.45);else if(hits++<8){damage(game,key,.8,0,false);const s=b.status||(b.status={});s.burn=Math.max(s.burn||0,.35);s.burnDamage=Math.max(s.burnDamage||0,.4);s.burnTick=Number.isFinite(s.burnTick)?s.burnTick:.3;mark(f,b.position,'fire',25);}
  }}return;
 }
 if((id==='thorn-twins'||id==='clown-boxes')&&f.tick<=0){
  f.tick=id==='thorn-twins'?.5:.6;f.lastThrow=f.age;
  const count=id==='clown-boxes'?3:1;
  const boxes=id==='clown-boxes'?require('./clown-formation').poses(game,e):null;
  for(let i=0;i<count;i++){
   const pos=boxes?boxes[i].muzzle:{...e.position},balls=game.world.query('balloon'),targets=balls.length?balls:game.world.query('collider').filter(([,a])=>a.boss||a.stageProp?.encounter);
   const target=targets.length?targets[(i+Math.floor(f.age*3))%targets.length][1]:null;if(!target)continue;
   const dx=target.position.x-pos.x,dy=target.position.y-pos.y,len=Math.hypot(dx,dy)||1;
   projectile(game,pos,{x:dx/len*520,y:dy/len*520},id==='thorn-twins'?'thorn-seed':'clown-dart',id==='thorn-twins'?2:1.5);
  }return;
 }
}
module.exports={cast,step,cost,armed,formations,frozenBow,onShot,onProjectileHit,decoyHit,cracks,freeze};

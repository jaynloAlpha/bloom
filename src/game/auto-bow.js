const config=require('../config/game'),profiles=require('../config/auto-bow');
const {difficulty}=require('../config/difficulties'),{shotProfile}=require('./build');
const geometry=require('./boss-geometry');
function reset(game,manual=0){
 if(game.auto?.owns)game.aim=null;
 game.auto={phase:'scan',age:0,owns:false,target:null,wait:.2,manualUntil:(game.run?.time||0)+manual};
}
function counterWindow(game,e){
 const b=e.boss;
 if(b?.encounter)return 0;
 if(b?.kind==='bat'&&b.phase==='seal'&&game.run.seal)return game.run.lives>1?.05:1.25;
 if(b?.kind==='carousel'&&(b.phase==='encore'&&!b.released||b.phase==='tell'&&b.turn%3===0))return 2;
 return 0;
}
function target(game){
 const d=difficulty(game),r=game.run;
 const balls=game.world.query('balloon').filter(([,e])=>!e.balloon.cashier&&e.position.y>=config.stream.top-e.collider.radius&&e.position.y<game.layout.slingY-28).map(([id,e])=>{
  const speed=e.balloon.summon?Math.max(8,e.balloon.summon.vyObserved||28):e.balloon.ghost?.state==='rush'?d.ghostSpeed:Math.max(8,28*d.speed*(e.balloon.returning?2:1));
  return{id,e,urgency:(game.layout.dangerY-e.position.y)/speed-(e.balloon.ghost?.state==='rush'?.8:0)};
 }).sort((a,b)=>a.urgency-b.urgency);
 const boss=game.world.query('boss')[0];
 const decoy=game.world.query('decoy')[0];
 if(decoy&&(!balls.length||balls[0].urgency>1.4))return{id:decoy[0],e:decoy[1],kind:'decoy'};
 const counter=boss&&counterWindow(game,boss[1]);
 if(boss?.[1].boss.encounter){
  const mechanical=require('./boss-encounters').target(game,boss[1]);
  if(balls.length&&balls[0].urgency<1.8)return{...balls[0],kind:'balloon'};
  if(mechanical)return mechanical;
  if(!balls.length||balls[0].urgency>3)return{id:boss[0],e:boss[1],kind:'boss'};
 }
 if(counter&&(!balls.length||balls[0].urgency>counter))return{id:boss[0],e:boss[1],kind:'boss'};
 const profile=shotProfile(r),window=r.buildPicks>=8&&(r.stats.projectiles>=2||profile.pierce>=2)?2.8:5;
 if(balls.length&&(!boss||balls[0].urgency<window))return{...balls[0],kind:'balloon'};
 const props=game.world.query('stageProp').filter(([,e])=>e.stageProp.role==='counter').sort((a,b)=>a[1].stageProp.life-b[1].stageProp.life);
 if(props.length&&(!balls.length||balls[0].urgency>2.2))return{id:props[0][0],e:props[0][1],kind:'counter'};
 if(boss)return{id:boss[0],e:boss[1],kind:'boss'};
 return balls.length?{...balls[0],kind:'balloon'}:null;
}
function aim(game,t,p){
 const s={...config.sling,x:game.slingX},d=difficulty(game),profile=shotProfile(game.run),e=t.e;
 let x=e.position.x,y=e.position.y;
 if(e.boss?.kind==='giraffe'&&e.boss.phase!=='neck-spin'){const head=geometry.head(e);x=head.x;y=head.y;}
 if(e.boss?.kind==='swimming-bear'&&e.boss.phase==='paw'){const pose=require('./bear-director').bearPose(e);x+=pose.paw.x<e.position.x?27:-27;}
 const fly=Math.hypot(x-s.x,y-game.layout.slingY)/(s.maxPull*s.speed*profile.speed);
 if(t.kind==='boss'||t.kind==='mechanism'){
  // Observe motion during the draw. Lead only what was actually seen, rather
  // than aiming at the boss's old position throughout a half-second flight.
  const at=game.run.time,m=t.motion||(t.motion={x:e.position.x,y:e.position.y,at,vx:0,vy:0}),dt=at-m.at;
  if(dt>0){const u=1-Math.exp(-dt/.12);m.vx+=((e.position.x-m.x)/dt-m.vx)*u;m.vy+=((e.position.y-m.y)/dt-m.vy)*u;m.x=e.position.x;m.y=e.position.y;m.at=at;}
  x+=Math.max(-55,Math.min(55,m.vx*fly*p.lead));y+=Math.max(-18,Math.min(18,m.vy*fly*p.lead));
 }
 if(t.kind==='balloon'&&e.balloon.coinSurprise)y-=fly*e.balloon.coinSurprise.speed*p.lead;else if(t.kind==='balloon')y+=Math.min(65,fly*(e.balloon.ghost?.state==='rush'?d.ghostSpeed:28*d.speed)*p.lead);
 if(e.boss&&!e.boss.encounter&&geometry.inhaling(e.boss))x=x<195?12-x:768-x;
 const dx=x-s.x,dy=Math.min(-35,y-game.layout.slingY)-(profile.build.speed?0:s.gravity*fly*fly/2);
 const length=Math.hypot(dx,dy),error=Math.sin(game.run.shots*2.399)*p.error;
 const angle=Math.atan2(-dy,-dx)+error,pull=s.maxPull/d.pullPower*(p.power||1);
 return{x:Math.cos(angle)*pull,y:Math.max(1,Math.sin(angle)*pull)};
}
function step(game,dt){
 if(require('./card-expansion').frozenBow(game)){if(game.auto?.owns)reset(game);return;}
 const a=game.auto;if(!game.autoEnabled||!a||game.pendingShots?.length||game.run.time<a.manualUntil||game.aim&&!a.owns)return;
 let p=profiles[game.difficultyId]||profiles.standard;
 if(a.phase==='scan'){
  a.wait-=dt*(game.run.active?.fervor>0?2:1);if(a.wait>0)return;
  a.target=target(game);if(!a.target){a.wait=.12;return;}
  a.phase='draw';a.age=0;a.owns=true;game.aim={x:0,y:0};
 }
 if(!game.world.get(a.target.id)||a.target.kind==='decoy'&&!game.world.get(a.target.id)?.decoy){const next=target(game);if(!next){reset(game);return;}a.target=next;}
 // A clown needs three contacts rather than power. Quick short-time draws
 // leave enough flight time within its two-second fuse, with normal cooldown.
 if(a.target.kind==='decoy')p={...p,charge:.16,hold:.02,gap:.025};
 if(a.phase==='hold'&&a.target.kind==='boss'){
  a.retargetIn=(a.retargetIn||0)-dt;
  if(a.retargetIn<=0){a.retargetIn=.25;const urgent=target(game),counter=counterWindow(game,a.target.e);if(urgent?.kind==='balloon'&&urgent.urgency<(counter||2.8))a.target=urgent;}
 }
 const build=require('./build-seal').effective(game.run).build;
 const urgent=a.target.kind==='balloon'&&a.target.urgency<1.8,guardNeedsFull=build.cleric&&!game.run.depth?.clericReady;
 if(build['quick-string']&&!build.focus&&!guardNeedsFull&&!game.run.depth?.vials?.length&&a.target.kind==='balloon'&&!urgent)p={...p,power:.55,charge:Math.min(p.charge,.2),hold:.04};
 else if(build['fixed-string']&&!urgent&&a.target.kind!=='decoy')p={...p,hold:Math.max(p.hold,.34)};
 a.age+=dt*(game.run.active?.fervor>0?2:1);
 const u=Math.min(1,a.age/p.charge),desired=aim(game,a.target,p),ease=u*u*(3-2*u);
 const pull=a.vector||(a.vector={...desired}),blend=Math.min(1,dt*18);pull.x+=(desired.x-pull.x)*blend;pull.y+=(desired.y-pull.y)*blend;
 game.aim={x:pull.x*ease,y:pull.y*ease};
 if(u===1)a.phase='hold';
 if(a.age>=p.charge+p.hold){
  if(game.run.cooldown>0)return;
  const boss=a.target.kind==='boss'?a.target.e.boss:null;
  if(boss&&!boss.encounter&&['turn','transform'].includes(boss.phase))return;
  if(boss?.phase==='confirm'&&!boss.encounter){
   const fly=Math.hypot(a.target.e.position.x-game.slingX,a.target.e.position.y-game.layout.slingY)/(config.sling.maxPull*config.sling.speed*shotProfile(game.run).speed);
   if(((boss.skillAge||0)+fly*difficulty(game).bossTempo)%2.4>.4)return;
  }
  if(boss?.kind==='giraffe'&&boss.phase==='neck-spin'&&!boss.encounter)return;
  if(boss?.kind==='bat'&&!boss.encounter&&game.world.query('sonic').some(([,e])=>e.sonic.converted<e.sonic.limit&&!(e.sonic.budget?.remaining<=0)))return;
  game.releaseAim(true);reset(game);game.auto.wait=p.gap;
 }
}
module.exports={reset,step,target,aim};


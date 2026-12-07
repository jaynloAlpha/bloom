const {difficulty}=require('../config/difficulties');
const math=require('../core/math');
const art={coffee:0,steam:1,record:2,foam:3,black:4,white:5,loofah:6,note:7,speech:8,coin:9,stamp:10,trophy:11,tourist:12,noteShield:13,soldier:14,mirror:15,appeal:15,pink:7,lamb:13,heal:13,popup:8,drop:0,coldIngredient:5};
function rules(game){return game.run.stageRules||(game.run.stageRules={});}
function source(e){return e.boss?.stageId;}
function prop(game,e,kind,options={}){
 if(game.world.query('stageProp').length>=16)return null;
 if(options.encounter&&options.role!=='mechanism'&&game.world.query('stageProp').length>=12)return null;
 const d=difficulty(game),y=Math.min(game.layout.dangerY-160,options.y??e.position.y+58),x=Math.max(27,Math.min(363,options.x??e.position.x));
 return game.world.create({position:{x,y},velocity:{x:options.vx||0,y:(options.vy??52)*Math.max(.4,d.speed)},collider:{radius:options.radius||13},stageProp:{kind,frame:art[kind]??8,source:source(e),hp:options.hp??1,maxHp:options.hp??1,age:0,life:options.life||14,warning:options.warning||0,pattern:options.pattern||'fall',phase:0,bounces:options.bounces||0,gravity:options.gravity||0,role:options.role||'attack',counter:options.counter||null,group:options.group||null,rank:options.rank,trail:[],...options}});
}
function hazard(game,e,kind,options={}){
 if(game.world.query('stageHazard').length>=8)return null;
 return game.world.create({position:{x:options.x??e.position.x,y:options.y??e.position.y+65},stageHazard:{kind,source:source(e),age:0,life:options.life||2.8,total:options.life||2.8,warning:options.warning??.7,radius:options.radius||65,...options}});
}
function fan(game,e,kind,count,options={}){
 const n=Math.max(1,Math.round(count*difficulty(game).bossCount));
 for(let i=0;i<n;i++){const u=n===1?0:i/(n-1)*2-1;prop(game,e,kind,{x:e.position.x+u*28,vx:u*(options.spread||85),vy:options.vy||58,...options,phase:u*2});}
}
function wave(game,e,rank,count=3){
 const n=Math.max(1,Math.round(count*difficulty(game).bossCount));
 for(let i=0;i<n;i++){
  const x=55+(i+.5)*280/n,t=require('./balloon-rules').rankSpec(Math.min(65,rank+i%2)),id=require('./factory').spawnBalloon(game,x,e.position.y+55,t);
  if(id!==null)game.world.get(id).balloon.launch={x:(i-(n-1)/2)*28,y:22,life:.6,total:.6};
 }
}
function stun(game,e,seconds=2.5){
 const b=e.boss;b.phase='stunned';b.phaseTime=seconds;b.skillAge=0;b.stageCounter=0;b.stageVulnerable=seconds;
 if(b.shield){b.shield=false;b.shieldBurst=.65;}
 if(game.run.seal?.source===e)require('./build-seal').clear(game,true);
 cleanup(game,b.stageId);b.noteShields=0;game.sound('shield_break',.7);
}
function cleanup(game,id,reset=true,keepAttacks=false){
 for(const key of ['stageProp','stageHazard'])for(const[n,e]of game.world.query(key))if(e[key].source===id&&!(keepAttacks&&key==='stageProp'&&e[key].role==='attack'&&e[key].pattern!=='stationary'))game.world.destroy(n);
 if(reset){const r=rules(game);for(const[k,v]of Object.entries(r))if(v?.source===id)delete r[k];}
}
function rule(game,e,key,life){rules(game)[key]={life,total:life,source:source(e)};}
function hitProp(game,id,amount,charge,direct,context){
 if(require('./boss-encounters').hitPart(game,id,amount,charge,direct,context))return;
 const e=game.world.get(id);if(!e)return;const p=e.stageProp,boss=game.world.get(p.source);
 if(p.role==='locked'){p.flash=.12;return;}
 p.hp-=amount;if(direct)p.flash=.12;
 if(p.role==='counter'&&charge>=.88)p.hp=0;
 if(p.hp>0)return;game.world.destroy(id);game.sound(p.role==='counter'?'shield_break':'pop',.45);
 if(p.kind==='coldIngredient'&&boss&&(boss.boss.ingredientHeals||0)<2){boss.boss.ingredientHeals=(boss.boss.ingredientHeals||0)+1;boss.boss.hp=Math.min(boss.boss.maxHp,boss.boss.hp+boss.boss.maxHp*.008);hazard(game,boss,'foam',{x:e.position.x,y:e.position.y,radius:50,life:.8,warning:0});}
 if(p.smoke&&boss)hazard(game,boss,'foam',{x:e.position.x,y:e.position.y,radius:45,life:.7,warning:0});
 if(p.kind==='foam'&&boss){boss.boss.milkPopped=true;hazard(game,boss,'foam',{x:e.position.x,y:e.position.y+60,radius:80,life:1.1,warning:0});boss.position.x=boss.position.x<195?290:100;}
 if(p.role==='counter'&&boss&&(!p.expectedPhase||boss.boss.phase===p.expectedPhase)){
  boss.boss.stageCounter=(boss.boss.stageCounter||0)+1;
  if(p.counter==='appeal'){if(boss.boss.stageCounter>=2)stun(game,boss,3);}
  else if(p.counter==='shield'){boss.boss.noteShields=Math.max(0,(boss.boss.noteShields||0)-1);if(!boss.boss.noteShields)stun(game,boss,2.2);}
  else if(p.counter==='cage'){require('./build-seal').clear(game,true);stun(game,boss,2.1);}
  else stun(game,boss,2.5);
 }
 if(p.kind==='lamb'&&boss){
  boss.boss.lambLeft=Math.max(0,(boss.boss.lambLeft||1)-1);
  if(!boss.boss.lambLeft){if(!boss.boss.lambHealed){game.run.lives=Math.min(game.run.maxLives,game.run.lives+1);boss.boss.lambHealed=true;}stun(game,boss,3.2);}
 }
 if(p.kind==='heal')game.run.lives=Math.min(game.run.maxLives,game.run.lives+1);
}
function onContact(game,id,p){
 const e=game.world.get(id);if(!e?.boss||p.secondary)return;const b=e.boss;
 if(b.encounter)return;
 if(b.phase==='allow'){b.healBank=Math.min(b.maxHp*.025,(b.healBank||0)+Math.min(2,p.damage*.3));}
 if(b.phase==='ban'&&(p.charge||0)>=.88){
  const cast=p.cast||(p.cast={});const key='appeal:'+id;if(cast[key])return;cast[key]=true;b.stageCounter=(b.stageCounter||0)+1;if(b.stageCounter>=3)stun(game,e,3);
 }
}
function intercept(game,target,projectile){
 if(!target.boss)return false;const b=target.boss,p=projectile.projectile;
 if(b.encounter)return false;
 if(b.phase==='turn'||b.phase==='transform')return true;
 if(b.phase==='paint'&&!p.wallHits){
  if(!(b.mirrorIn>0)){b.mirrorIn=.45;prop(game,target,'mirror',{x:projectile.position.x,y:target.position.y+60,vx:-projectile.velocity.x*.08,vy:65});}
  b.paintCracks=Math.min(4,(b.paintCracks||0)+1);return true;
 }
 if(b.phase==='confirm'&&(b.skillAge||0)%2.4>.5)return true;
 return false;
}
function multiplier(e,direct){
 const b=e.boss;if(!b)return 1;
 if(b.encounter)return require('./boss-encounters').multiplier(e,direct);
 if(b.phase==='turn'||b.phase==='transform')return 0;
 if(b.phase==='confirm')return(b.skillAge||0)%2.4<=.5?1.5:.18;
 if(b.noteShields>0)return .5;
 if(b.phase==='sing')return 1.3;
 if(b.phase==='paint'&&!direct)return .45;
 return 1;
}
function step(game,dt){
 const r=rules(game);for(const[k,v]of Object.entries(r)){v.life-=dt;if(v.life<=0||!game.world.get(v.source))delete r[k];}
 const frozen=!!r.stasis;
 if(r['gather-left'])for(const[,a]of game.world.query('balloon')){const dx=Math.max(-18*dt,Math.min(18*dt,110-a.balloon.baseX));a.balloon.baseX+=dx;a.position.x+=dx;}
 if(r.reverse)for(const[,p]of game.world.query('projectile'))if(!p.projectile.stageReversed&&!p.projectile.secondary&&(p.projectile.charge||0)<.88&&!p.projectile.wallHits){p.projectile.stageReversed=true;p.velocity.y=Math.abs(p.velocity.y)*.65;p.projectile.age=Math.max(4.3,p.projectile.age||0);}
 for(const[id,e]of game.world.query('stageProp')){
  const p=e.stageProp;p.flash=Math.max(0,(p.flash||0)-dt);
  if(!game.world.get(p.source)){game.world.destroy(id);continue;}
  if(p.encounter&&(p.pattern==='anchor'||p.threatFront)){p.age+=dt;continue;}
  if(frozen)continue;
  p.age+=dt;p.life-=dt;if(p.life<=0){game.world.destroy(id);continue;}
  if(p.age<p.warning)continue;
  const previous={...e.position};
  if(p.pattern==='orbit'){
   const boss=game.world.get(p.source),a=p.phase+p.age*1.7;e.position.x=boss.position.x+Math.cos(a)*82;e.position.y=boss.position.y+50+Math.sin(a)*26;
   if(p.age>1.7){p.pattern='track';p.warning=0;e.velocity.y=65*difficulty(game).speed;}
  }else if(p.pattern==='stationary'){}
  else{
   if(p.pattern==='track'&&p.age<2){const target=game.slingX-Math.max(-55,Math.min(55,game.aim?.x||0));e.velocity.x+=(Math.max(-85,Math.min(85,(target-e.position.x)*.6))-e.velocity.x)*Math.min(1,dt*2);}
   if(p.pattern==='wave')e.velocity.x=Math.sin(p.age*3+p.phase)*65;
   e.velocity.y+=p.gravity*dt;const march=p.pattern==='march'&&p.age%1.2>.8?0:1;e.position.x+=e.velocity.x*dt*march;e.position.y+=e.velocity.y*dt*march;
  }
  if(e.position.x<22||e.position.x>368){e.position.x=Math.max(22,Math.min(368,e.position.x));e.velocity.x*=-1;
   if(p.kind==='white'&&!p.wallSplit){p.wallSplit=true;const boss=game.world.get(p.source);fan(game,boss,'white',3,{x:e.position.x,y:e.position.y,vy:45,radius:8,life:3});game.world.destroy(id);continue;}}
  if(p.bounces>0&&e.position.y>game.layout.dangerY-150){p.bounces--;e.position.y=game.layout.dangerY-150;e.velocity.y=-Math.max(35,Math.abs(e.velocity.y)*.6);p.gravity=75;
   if(p.kind==='loofah'&&p.bounces>0&&game.world.query('stageProp').length<12){const boss=game.world.get(p.source);prop(game,boss,'loofah',{x:e.position.x+22,y:e.position.y,bounces:p.bounces,gravity:70,vy:-35,radius:9,life:3});}}
  if(p.trail.length>=5)p.trail.shift();p.trail.push(previous);
  if(p.bomb&&!p.detonated&&p.age>1.5){p.detonated=true;hazard(game,game.world.get(p.source),'coin-crater',{x:e.position.x,y:e.position.y,radius:43,life:1.6,warning:.6});}
  if(e.position.y>=game.layout.dangerY){game.world.destroy(id);if(p.role==='attack'){
   if(p.encounter)require('./boss-encounters').leak(game,game.world.get(p.source),p,e.position);
   else game.loseLife({x:e.position.x,y:game.layout.dangerY},1,{type:'stage:'+p.kind});
  }}
 }
 const pushed=new Set();
 for(const[id,e]of game.world.query('stageHazard')){
  if(require('./boss-encounters').hazardStep(game,id,e,dt))continue;
  const h=e.stageHazard;h.age+=dt;h.life-=dt;
  if(h.life<=0||!game.world.get(h.source)){game.world.destroy(id);continue;}
  if(h.age<h.warning)continue;
  if(['laser','steam','spotlight','headlights'].includes(h.kind)){
   const boss=game.world.get(h.source),from=boss.position,progress=(h.age-h.warning)/(h.total-h.warning),to={x:30+(h.reverse?1-progress:progress)*330,y:Math.min(game.layout.dangerY-140,e.position.y+220)};h.from={...from};h.to=to;
   for(const[n,p]of game.world.query('projectile'))if(!p.projectile.stageBeam&&math.segmentCircle(from,to,p.position,10)!==null){p.projectile.stageBeam=true;const cast=p.projectile.cast||(p.projectile.cast={});if((cast.stageErased||0)<1){cast.stageErased=(cast.stageErased||0)+1;game.world.destroy(n);}}
  }
  if(h.kind==='vortex'){
   for(const[n,a]of game.world.query('balloon'))if(!pushed.has(n)&&!a.status?.frozen){const dx=e.position.x-a.position.x,dy=e.position.y-a.position.y,l=Math.hypot(dx,dy);if(l<h.radius){const move=Math.sign(dx)*Math.min(Math.abs(dx),dt*22);a.balloon.baseX=Math.max(28,Math.min(362,a.balloon.baseX+move));a.position.x+=move;pushed.add(n);}}
   for(const[,p]of game.world.query('projectile')){const dx=e.position.x-p.position.x,dy=e.position.y-p.position.y,l=Math.hypot(dx,dy);if(l>10&&l<h.radius){p.velocity.x+=dx/l*dt*100;p.velocity.y+=dy/l*dt*55;}}
  }
  if(['coffee-pool','ice','frame','replay','coin-crater'].includes(h.kind)){
   for(const[,p]of game.world.query('projectile')){const dx=Math.abs(p.position.x-e.position.x),dy=Math.abs(p.position.y-e.position.y),inside=h.kind==='frame'?dx>h.radius||dy>h.radius*.65:Math.hypot(dx,dy)<h.radius;if(inside&&!p.projectile.stageZone){p.projectile.stageZone=true;p.velocity.x*=h.kind==='ice'?.8:.85;p.velocity.y*=.85;}}
  }
  if(h.kind==='coin-crater'&&!h.burst&&h.age>=h.warning+.9){h.burst=true;const boss=game.world.get(h.source);fan(game,boss,'coin',3,{x:e.position.x,y:e.position.y,vy:-45,gravity:55,radius:8,life:2});}
 }
}
module.exports={art,rules,prop,hazard,fan,wave,rule,stun,cleanup,hitProp,onContact,intercept,multiplier,step};

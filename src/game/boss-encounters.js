const {designs,profiles}=require('../config/boss-designs');
const stage=()=>require('./festival-stage');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function profile(game){return profiles[game.difficultyId]||profiles.standard;}
function init(game,e){
 const b=e.boss;if(b.encounter)return b.encounter;
 b.encounter={version:30,stage:'enter',clock:0,phaseTotal:1.4,move:null,next:null,cycle:0,parts:{},broken:{},pressure:0,events:[],successes:0,misses:0,casts:0,phaseTwo:false,response:null};
 b.shield=false;b.phase='enter';b.phaseTime=1.4;b.skillAge=0;
 if(require('../config/festival-bosses').some(c=>c.id===b.kind))e.collider.radius=60;
 return b.encounter;
}
function record(e,event,detail){
 const s=e.boss.encounter;s.events.push({at:+e.boss.age.toFixed(3),event,detail});if(s.events.length>24)s.events.shift();
}
function signal(game,e,kind,position=e.position,seconds=.75){
 const s=e.boss.encounter;s.response={kind,position:{...position},age:0,total:seconds};
 game.sound(kind==='hit'?'boss_hit':'shield_break',.65);
}
function part(game,e,key,kind,x,y,options={}){
 const s=e.boss.encounter,old=s.parts[key];if(old&&game.world.get(old))return old;
 const p=profile(game),hp=options.hp??Math.max(2,Math.min(16,e.boss.maxHp*.012))*p.part;
 const id=stage().prop(game,e,kind,{x,y,role:'mechanism',pattern:'anchor',hp,radius:options.radius||20,life:1200,encounter:true,key,mechanic:options.mechanic||key,link:options.link??1,priority:options.priority??2,label:options.label||'',...options});
 if(id!==null){s.parts[key]=id;const a=game.world.get(id);a.stageProp.maxHp=a.stageProp.hp;a.stageProp.ownerMove=s.next||s.move;}
 return id;
}
function find(game,e,key){return game.world.get(e.boss.encounter.parts[key]);}
function removeParts(game,e,persistent=false){
 const s=e.boss.encounter;
 for(const[key,id]of Object.entries(s.parts)){const a=game.world.get(id);if(!a){delete s.parts[key];continue;}if(!persistent&&a.stageProp.persistent)continue;game.world.destroy(id);delete s.parts[key];}
}
function attack(game,e,kind,x,y,options={}){
 e.boss.encounter.lastAttack=e.boss.age;
 if(options.animate!==false)require('./boss-acting').cue(e);
 const p=profile(game),id=stage().prop(game,e,kind,{x,y,vy:options.vy??(85+e.boss.encounter.cycle*2)*Math.max(.5,p.threat),hp:options.hp??Math.max(1,Math.min(7,e.boss.maxHp*.004))*p.part,life:14,radius:options.radius||15,encounter:true,group:options.group||e.boss.encounter.move,warning:options.warning??.2,...options});
 if(id!==null)game.world.get(id).stageProp.maxHp=game.world.get(id).stageProp.hp;
 return id;
}
function volley(game,e,kind,count=3,options={}){
 const layers=profile(game).layers,n=Math.max(1,Math.min(count,layers===1?Math.round(count*.5):layers===2?count-1:count)),spread=options.spread??90;
 require('./boss-acting').cue(e);const origin=require('./boss-acting').origin(e);
 for(let i=0;i<n;i++){const u=n===1?0:i/(n-1)*2-1;attack(game,e,kind,origin.x,origin.y,{vx:u*spread,...options});}
}
function threat(game,e,kind,options={}){
 // A damaging wave always has a reachable, destructible physical target.
 // Telegraph + travel are real seconds, independent of the boss tempo.
 if(options.guard&&!find(game,e,options.guard))return null;
 const p=profile(game),origin=require('./boss-acting').origin(e),x=options.x??origin.x,y=Math.min(game.layout.dangerY-190,options.y??origin.y);
 const warning=Math.max(p.tell,options.warning||0),travel=(options.travel||2.4)/Math.max(.65,p.threat);
 const id=attack(game,e,options.art||'steam',x,y,{key:kind,pattern:'front',warning:0,vy:0,radius:options.radius||29,hp:options.hp??Math.max(2,Math.min(16,e.boss.maxHp*.009))*p.part,link:0,life:warning+travel+.4,threatFront:true,animate:false});
 if(id===null)return null;
 const hazardId=stage().hazard(game,e,kind,{encounter:true,x,y,warning,travel,life:warning+travel+.4,startY:y,front:id,trackSocket:options.x===undefined&&options.y===undefined,guard:options.guard??null,width:options.width||220,color:options.color||designs[e.boss.kind].color,group:options.group||kind,age:0,...options});
 if(hazardId===null){game.world.destroy(id);return null;}
 game.world.get(id).stageProp.hazard=hazardId;
 require('./boss-acting').cue(e,warning);
 record(e,'threat',kind);return hazardId;
}
function cancelHazards(game,e,guard){
 for(const[id,a]of game.world.query('stageHazard'))if(a.stageHazard.encounter&&a.stageHazard.source===e.boss.stageId&&(guard===undefined||a.stageHazard.guard===guard)){
  if(a.stageHazard.front)game.world.destroy(a.stageHazard.front);game.world.destroy(id);
 }
}
function hurt(game,e,amount,context,direct=false,charge=0){if(game.world.get(e.boss.stageId))require('./systems').damage(game,e.boss.stageId,amount,charge,direct,context);}
function reward(game,e,key,options={}){
 const s=e.boss.encounter;s.successes++;s.broken[key]=(s.broken[key]||0)+1;
 if(options.vulnerable)s.vulnerable=Math.max(s.vulnerable||0,options.vulnerable);
 if(options.damage)hurt(game,e,e.boss.maxHp*options.damage);
 signal(game,e,options.effect||key,options.position||e.position);record(e,'counter',key);
}
function warningTime(game,e,move){
 const a=designs[e.boss.kind].moves[move];
 // Average shot takes about 0.5–0.9 s to reach the upper arena. Long phones
 // reserve the extra distance rather than shrinking the input window.
 const flight=Math.max(0,(game.layout.slingY-e.position.y-420)/700);
 return Math.max(profile(game).tell,a[1])+Math.min(.55,flight);
}
function start(game,e,move,active=false){
 const b=e.boss,s=init(game,e),d=designs[b.kind],m=d.moves[move];if(!m)return false;
 removeParts(game,e);s.move=move;s.next=move;s.clock=0;s.fired={};s.stage=active?'active':'tell';s.casts++;s.gauge=0;s.response=null;s.actingCues=[];s.lastAttack=undefined;
 s.phaseTotal=active?m[0]:warningTime(game,e,move);b.phase=active?move:'tell';b.phaseTime=s.phaseTotal;b.skillAge=0;
 const catalog=require('../config/festival-bosses').find(c=>c.id===b.kind);b.nextSkill=Math.max(0,catalog?.skills.findIndex(c=>c.id===move)??0);
 if(b.kind==='masked-capybara')b.turn=move==='inhale'?3:move==='guard'?2:1;
 else if(b.kind==='swimming-bear')b.turn=move==='roll'?1:2;
 else if(b.kind==='carousel')b.turn=['waltz','gallop','encore'].indexOf(move)+1;
 else if(b.kind==='bat')b.turn=['sonic','downburst','seal'].indexOf(move)+1;
 else b.turn=s.cycle+1;
 require('./boss-mechanics').prepare(game,e,move);
 record(e,'tell',move);game.sound('boss_tell',.65);return true;
}
function once(s,key,at,fn){if(!s.fired[key]&&s.clock>=at){s.fired[key]=true;fn();}}
function repeat(s,key,at,interval,count,fn){
 const n=s.fired[key]||0;if(n<count){const next=at+n*interval;s.nextBeat=s.nextBeat==null?next:Math.min(s.nextBeat,next);if(s.clock>=next){s.fired[key]=n+1;fn(n);}}
}
function recover(game,e){
 const b=e.boss,s=b.encounter,d=designs[b.kind];s.stage='recover';s.clock=0;s.phaseTotal=d.moves[s.move][2];b.phase='idle';b.phaseTime=s.phaseTotal;b.skillAge=0;
 require('./boss-mechanics').finish(game,e,s.move);removeParts(game,e);record(e,'recover',s.move);
}
function step(game,e,dt){
 if(e.boss.encounter?.version===37)return require('./boss-summon-encounters').step(game,e,dt);
 const b=e.boss,s=init(game,e),p=profile(game),d=designs[b.kind];if(!d)return false;
 b.age+=dt;b.flash=Math.max(0,(b.flash||0)-dt);b.springTime=Math.min(1,(b.springTime??1)+dt);b.shieldBurst=Math.max(0,(b.shieldBurst||0)-dt);b.neckRelax=Math.max(0,(b.neckRelax||0)-dt);
 if(s.response){s.response.age+=dt;if(s.response.age>=s.response.total)s.response=null;}
 s.vulnerable=Math.max(0,(s.vulnerable||0)-dt);s.control=Math.max(0,(s.control||0)-dt);
 b.enraged=b.hp<=b.maxHp*.5;
 if(b.enraged&&!s.phaseTwo){
  s.phaseTwo=true;s.stage='transform';s.clock=0;s.phaseTotal=1.6;b.phaseTwo=true;b.legacyPhaseTwo=true;b.phase='transform';b.phaseTime=1.6;b.skillAge=0;
  removeParts(game,e);cancelHazards(game,e);require('./build-seal').clear(game,true);record(e,'transform',d.idea);signal(game,e,'transform',e.position,1.6);game.sound('boss_warning',.7);
  if(b.kind==='affirmation-sheep')removeParts(game,e,true);
 }
 const controlled=e.status?.frost>0?.9:1,rate=['tell','enter','transform'].includes(s.stage)?1:p.tempo*controlled*(s.late?1.1:1);
 s.clock+=dt*rate;b.skillAge=s.clock;b.phaseTime=Math.max(0,s.phaseTotal-s.clock);
 require('./boss-mechanics').position(game,e,dt);
 // Anchored parts and bars are updated even during warning/recovery.
 require('./boss-mechanics').tick(game,e,dt);
 if(s.stage==='enter'&&s.clock>=s.phaseTotal){start(game,e,d.first[0]);return true;}
 if(s.stage==='transform'&&s.clock>=s.phaseTotal){start(game,e,d.second[0]);return true;}
 if(s.stage==='tell'&&s.clock>=s.phaseTotal){s.stage='active';s.clock=0;s.fired={};s.phaseTotal=d.moves[s.move][0];b.phase=s.move;b.phaseTime=s.phaseTotal;b.skillAge=0;require('./boss-mechanics').begin(game,e,s.move);record(e,'attack',s.move);}
 else if(s.stage==='active'){
  s.nextBeat=null;
  require('./boss-mechanics').active(game,e,dt);
  if(s.clock>=s.phaseTotal)recover(game,e);
 }else if(s.stage==='recover'&&s.clock>=s.phaseTotal){
  s.cycle++;const sequence=s.phaseTwo?d.second:d.first;start(game,e,sequence[s.cycle%sequence.length]);
 }
 // No disappearing timeout counts as a win. A visible late tempo increase
 // keeps the encounter moving, without scaling health against current DPS.
 if(b.age>130&&game.difficultyId!=='companion')s.late=true;
 return true;
}
function hitPart(game,id,amount,charge,direct,context){
 const a=game.world.get(id),p=a?.stageProp;if(!p?.encounter)return false;
 const e=game.world.get(p.source);if(!e?.boss?.encounter){game.world.destroy(id);return true;}
 p.flash=direct?.13:p.flash||0;p.hp-=Math.max(0,amount);
 if(p.link>0)hurt(game,e,amount*p.link,context,direct,charge);
 // A child's successful defensive shot is still progress. It must be a real
 // direct hit; no idle damage, auto pull, status tick or field can trigger the
 // companion floor through a threat. The existing floor has its own cooldown.
 else if(direct&&game.difficultyId==='companion'&&p.role==='attack')hurt(game,e,amount*.25,context,true,charge);
 if(!game.world.get(e.boss.stageId))return true;
 if(p.hp>0)return true;
 game.world.destroy(id);
 if(p.hazard){const h=game.world.get(p.hazard);if(h)h.stageHazard.cancelled=true;}
 if(p.key)delete e.boss.encounter.parts[p.key];
 require('./boss-mechanics').broken(game,e,p,a.position);return true;
}
function leak(game,e,p,position){
 if(!e?.boss?.encounter)return false;
 const s=e.boss.encounter;if(p.role==='mechanism')return true;
 if(p.group&&s.lastLeakGroup===p.group&&game.run.time-(s.lastLeakAt||0)<profile(game).grace)return true;
 s.lastLeakGroup=p.group;s.lastLeakAt=game.run.time;s.misses++;
 const before=game.run.lives;game.loseLife({x:position.x,y:game.layout.dangerY},1,{type:'boss:'+e.boss.kind+':'+(p.group||p.kind)});
 s.lifeLost=(s.lifeLost||0)+Math.max(0,before-game.run.lives);record(e,'leak',p.group||p.kind);return true;
}
function hazardStep(game,id,a,dt){
 const h=a.stageHazard;if(!h.encounter)return false;
 const e=game.world.get(h.source);h.age+=dt;h.life-=dt;
 if(!e?.boss?.encounter||h.life<=0||h.cancelled){if(h.front)game.world.destroy(h.front);game.world.destroy(id);return true;}
 const front=game.world.get(h.front);if(!front){signal(game,e,'deflect',a.position,.55);game.world.destroy(id);return true;}
 const u=clamp((h.age-h.warning)/h.travel,0,1);h.progress=u;
 if(h.trackSocket&&!h.launched){const p=require('./boss-acting').origin(e);h.x=clamp(p.x,27,363);h.startY=Math.min(game.layout.dangerY-190,p.y);if(h.age>=h.warning)h.launched=true;}
 front.position.x=h.x??a.position.x;front.position.y=h.startY+(game.layout.dangerY-h.startY)*u;
 if(h.age<h.warning)front.stageProp.telegraph=true;else front.stageProp.telegraph=false;
 if(u>=1&&!h.resolved){h.resolved=true;leak(game,e,{group:h.group,kind:h.kind},front.position);game.world.destroy(h.front);game.world.destroy(id);}
 return true;
}
function multiplier(e,direct){
 const b=e.boss,s=b.encounter;if(!s)return null;
 if(s.version===37)return (s.stage==='recover'?1.18:1)*(s.vulnerable>0?1.4:1);
 let n=s.stage==='transform'?.7:s.stage==='recover'?1.18:1;
 if(s.vulnerable>0)n*=1.4;
 if(b.kind==='barista'&&s.stage==='active'&&s.move==='turn'&&!s.flags.filter&&!(s.vulnerable>0))n*=.65;
 if(b.kind==='affirmation-sheep'&&!s.phaseTwo){const count=['paper-left','paper-mid','paper-right'].filter(k=>s.parts[k]).length;n*=1-count*.12;}
 if(b.kind==='emperor-seal'&&s.move==='confirm'&&s.stage==='active')n*=s.buttonOpen?1.5:.65;
 return n;
}
function bodyBudget(e,amount,context){
 if(!context||!e.boss.encounter)return amount;
 const prior=context.bossImpact,at=e.boss.age,id=e.boss.stageId;
 const previous=prior&&prior.id===id&&prior.at===at?prior.amount:0;
 context.bossImpact={id,at,amount:Math.max(previous,amount)};return Math.max(0,amount-previous);
}
function target(game,e){return e.boss.encounter?.version===37?require('./boss-summon-balloons').target(game,e):require('./boss-mechanics').target(game,e);}
module.exports={profile,init,step,start,part,find,removeParts,attack,volley,threat,cancelHazards,hurt,reward,signal,record,once,repeat,hitPart,leak,hazardStep,multiplier,bodyBudget,target,clamp};

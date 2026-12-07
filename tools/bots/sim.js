const {Game}=require('../../src/game/game'),{threshold}=require('../../src/game/progression');
const {random,value,greedy}=require('./policies'),{controller}=require('./controller');
const STEP=1/120;
const clock=require('node:perf_hooks').performance;
function create(options={}){
 const g=new Game({difficulty:options.difficulty,auto:options.aim!=='novice',rng:random(options.seed??1),metaRng:random((options.seed??1)^0x6e59c1)});g.reset();
 g.bossArtReady=g.cardArtReady=g.sceneArtReady=true;
 // No sound device in headless simulation. Physics, particles and their RNG stay intact.
 g.sound=()=>{};g.botIndexed=options.indexed!==false;
 if(g.botIndexed)require('./world-index').indexWorld(g.world);return g;
}
function totalXp(g){let n=g.run.xp;for(let i=1;i<g.run.level;i++)n+=threshold(i);return n;}
function fork(g,seed){
 const copy=structuredClone({run:g.run,entities:g.world.entities,nextId:g.world.nextId,auto:g.auto,autoEnabled:g.autoEnabled,aim:g.aim,
  layout:g.layout,hurt:g.hurt,mode:g.mode,accumulator:g.accumulator,feedback:g.feedback,upgradeSelection:g.upgradeSelection,fusionNotice:g.fusionNotice,profile:g.profile});
 const clone=create({difficulty:g.difficultyId,seed,indexed:g.botIndexed});
 clone.world.entities=copy.entities;clone.world.nextId=copy.nextId;delete copy.entities;delete copy.nextId;
 clone.world.rebuildIndex?.();
 Object.assign(clone,copy);clone.pullGain=g.pullGain;return clone;
}
function pressure(g){
 let p=0;for(const[,e]of g.world.query('balloon')){const u=Math.max(0,(e.position.y-64)/(g.layout.dangerY-64));p+=Math.min(12,e.balloon.hp)*(u*u+.08);}
 return p;
}
function lookahead(g,seed,options={}){
 const horizon=options.horizon??4,samples=options.samples??1,rank=[];
 for(const id of options.choices||g.run.choices){
  const heuristic=value(g,id);
  if(g.run.draft?.meta[id]?.replace&&heuristic<4){rank.push({id,score:-10000+heuristic,heuristic});continue;}
  let utility=0;
  for(let sample=0;sample<samples;sample++){
   // Independent hypothetical futures, shared across candidates; never copy
   // the live RNG state or reveal its future sequence to the choosing bot.
   const sim=fork(g,(seed+sample*65537)>>>0),before={xp:totalXp(sim),popped:sim.run.popped,bosses:sim.run.bosses,lives:sim.run.lives,pressure:pressure(sim)};
   const boss=sim.world.query('boss')[0]?.[1],oldBossHp=boss?.boss.hp||0;
   sim.choose(id);const bot=controller(sim,{policy:'greedy',cards:options.cards||'smart',rng:random(seed^0xa31f)});
   for(let i=0;i<horizon*120&&sim.mode!=='lost';i++){bot.tick(STEP);sim.update(STEP);}
   const bossDamage=boss?Math.max(0,oldBossHp-Math.max(0,boss.boss.hp)):0;
   utility+=(sim.mode==='lost'?-1000:0)-Math.max(0,before.lives-sim.run.lives)*140+
    (totalXp(sim)-before.xp)*2+(sim.run.popped-before.popped)*.8+(sim.run.bosses-before.bosses)*180+
    bossDamage*.65+(before.pressure-pressure(sim))*.25;
  }
  rank.push({id,score:utility/samples+value(g,id)*1.8,heuristic:value(g,id)});
 }
 rank.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));return{id:rank[0].id,candidates:rank};
}
function run(options={}){
 const seed=options.seed??1,g=create(options),seconds=options.seconds??7200,targetBosses=options.bosses??15;
 const times=[];let timed=0,peakHoming=0,peakStageProps=0,peakStageHazards=0,completeAt=null;
 const decisions=[],used=[],bosses=[],losses=[],checkpoints=[];
 let bossDamage=0,lastAction=0,lastProgress=0,lastClock=0,clockChanged=0,maxCount=0,maxEntities=0,maxIdle=0,escaped=0;
 let previousXp=0,previousPopped=0,previousShots=0,reason='time-limit',wall=0,nextSample=0,nextCheckpoint=60;
 const seen=new Map(),destroy=g.world.destroy.bind(g.world);
 g.world.destroy=id=>{
  const e=g.world.get(id);if(e?.boss){const entry=seen.get(id);if(entry){bossDamage+=Math.max(0,entry.lastHp-Math.max(0,e.boss.hp));entry.lastHp=0;}
   const s=e.boss.encounter;
   const event={kind:e.boss.kind,result:e.boss.hp<=0?'defeated':'escaped',time:+g.run.time.toFixed(2),age:+e.boss.age.toFixed(2),hp:Math.max(0,e.boss.hp),maxHp:e.boss.maxHp,...(s?{mechanisms:s.successes,misses:s.misses,lifeLost:s.lifeLost||0,casts:s.casts,phaseTwo:s.phaseTwo,broken:{...s.broken},events:s.events.slice(-8)}:{})};
   bosses.push(event);if(event.result==='escaped')escaped++;
  }return destroy(id);
 };
 const lose=g.loseLife.bind(g);g.loseLife=(p,n,enemy)=>{const before=g.run.lives;lose(p,n,enemy);if(g.run.lives<before)losses.push({time:+g.run.time.toFixed(2),lost:before-g.run.lives,lives:g.run.lives,enemy:enemy?.type||'boss-escape'});};
 const bot=controller(g,{policy:options.policy||'greedy',cards:options.cards||'smart',mutations:options.mutations,aim:options.aim,rng:random(seed^0x8f12a3),
  select:options.policy==='lookahead'?(game,n,choices)=>lookahead(game,(Math.imul(seed^0x761a29,n+17))>>>0,{horizon:options.lookaheadSeconds??4,samples:options.samples??1,cards:options.cards,choices}):null,
  onChoice:d=>decisions.push({...d,time:+d.time.toFixed(2)}),onCard:c=>used.push({...c,time:+c.time.toFixed(2)})});
 for(let i=0;i<(seconds*2+60)*120;i++){
  wall+=STEP;
  const stamp=i%8===0?clock.now():null;
  try{bot.tick(STEP);g.update(STEP);}catch(error){error.simulation={time:+g.run.time.toFixed(2),build:{...g.run.build},decisions,used};throw error;}
  if(stamp!==null){times[timed++%3000]=clock.now()-stamp;}
  if(g.mode==='won'&&g.run.bosses<targetBosses)g.continueEndless();
  if(g.mode==='lost'){reason='dead';break;}
  if(escaped>(options.maxEscapes??0)){reason='boss-escaped';break;}
  if(g.run.bosses>=targetBosses&&(targetBosses<15||g.run.finalDefeated)){reason='completed';break;}
  if(g.run.time>=seconds)break;
  if(wall<nextSample)continue;nextSample=wall+.25;
  const balls=g.world.query('balloon'),boss=g.world.query('boss')[0];maxCount=Math.max(maxCount,balls.length);maxEntities=Math.max(maxEntities,g.world.entities.size);
  peakHoming=Math.max(peakHoming,g.world.query('projectile').filter(([,e])=>e.projectile.homing).length);
  peakStageProps=Math.max(peakStageProps,g.world.query('stageProp').length);peakStageHazards=Math.max(peakStageHazards,g.world.query('stageHazard').length);
  if(!completeAt&&require('../../src/config/draft-balance').completion(g.run).complete)completeAt=g.run.time;
  if(boss){const[id,e]=boss;if(!seen.has(id))seen.set(id,{lastHp:e.boss.hp});const entry=seen.get(id);const amount=Math.max(0,entry.lastHp-e.boss.hp);bossDamage+=amount;entry.lastHp=e.boss.hp;if(amount>0)lastProgress=wall;}
  const xp=totalXp(g);if(xp>previousXp||g.run.popped>previousPopped)lastProgress=wall;
  if(g.run.shots>previousShots)lastAction=wall;
  previousXp=xp;previousPopped=g.run.popped;previousShots=g.run.shots;
  if(g.run.time>lastClock){lastClock=g.run.time;clockChanged=wall;}
  const idle=wall-lastProgress;maxIdle=Math.max(maxIdle,idle);
  if(g.mode==='running'&&wall-clockChanged>10){reason='clock-stall';break;}
  if((balls.length||boss)&&idle>60){reason='progress-stall';break;}
  if(g.run.time>=nextCheckpoint){checkpoints.push({time:+g.run.time.toFixed(1),level:g.run.level,lives:g.run.lives,bosses:g.run.bosses,targets:balls.length,shots:g.run.shots});nextCheckpoint+=60;}
 }
 times.sort((a,b)=>a-b);
 return{difficulty:g.difficultyId,policy:options.policy||'greedy',cards:options.cards||'smart',aim:options.aim||'auto',automatic:g.autoEnabled,manualShots:bot.state.manualShots,companion:g.run.companion,seed,success:reason==='completed',reason,fullBuild:require('../../src/config/draft-balance').completion(g.run),completeAt,performance:{sampledTicks:timed,simulationTickP95:+(times[Math.floor(times.length*.95)]||0).toFixed(4),simulationTickP99:+(times[Math.floor(times.length*.99)]||0).toFixed(4),maxHoming:peakHoming,maxStageProps:peakStageProps,maxStageHazards:peakStageHazards,note:'Node CPU fixed-tick measurement; excludes Canvas/GPU and does not imply device FPS'},
  time:+g.run.time.toFixed(2),wall:+wall.toFixed(2),level:g.run.level,lives:g.run.lives,maxLives:g.run.maxLives,bosses:g.run.bosses,escaped,
  shots:g.run.shots,popped:g.run.popped,coins:g.profile.coins,dropCoins:g.run.coinEarned||0,bossDamage:+bossDamage.toFixed(2),maxCount,maxEntities,maxIdle:+maxIdle.toFixed(2),lastShotAgo:+(wall-lastAction).toFixed(2),
  build:{...g.run.build},stats:{...g.run.stats},boons:{...g.run.active.boons},slots:require('../../src/game/loadout').groups(g.run),slotCapacity:require('../../src/game/loadout').capacity(g.run),mastered:require('../../src/game/build-ranks').mastered(g.run),meaningfulPicks:g.run.buildPicks,rare:g.run.draft.rareChosen,rareShown:[...g.run.draft.rareShown],decisions,used,bossEvents:bosses,losses,checkpoints};
}
module.exports={run,create,fork,lookahead,totalXp,pressure};

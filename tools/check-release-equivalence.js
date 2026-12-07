// Deterministic samples run both authoring and minified production modules.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function sample(prefix,seed){const {Game}=require(path.join(prefix,'src/game/game')),F=require(path.join(prefix,'src/game/factory')),P=require(path.join(prefix,'src/game/run-profile'));
 const g=new Game({rng:rng(seed),metaRng:rng(seed+99)});g.reset();g.run.level=99;g.run.nextBossAt=2;g.run.lives=g.run.maxLives=30;
 for(let i=0;i<1800;i++){if(i%42===0)F.shoot(g,{x:Math.sin(i*.05)*25,y:85});g.update(1/120);if(g.mode==='upgrade')g.choose(g.run.choices[0]);}
 const run=JSON.stringify(g.run),entities=JSON.stringify([...g.world.entities]);g.mode='ready';g.profile.tokens=40;g.profile.pendingLottery=null;P.drawBatch(g,5);return{run,entities,profile:JSON.stringify(g.profile)};
}
function bossSample(prefix,index,seed){
 const {Game}=require(path.join(prefix,'src/game/game')),F=require(path.join(prefix,'src/game/factory'));
 const g=new Game({difficulty:'standard',auto:true,rng:rng(seed),metaRng:rng(seed+99)});g.reset();g.world.clear();g.run.level=999;g.run.nextBossAt=g.run.spawnIn=1e8;g.run.encounters=index;g.run.lives=g.run.maxLives=40;F.spawnBoss(g);
 const actor=g.world.query('boss')[0][1];
 for(let i=0;i<2400;i++){if(i===600&&g.world.get(actor.boss.stageId))actor.boss.hp=actor.boss.maxHp*.45;g.update(1/120);}
 return JSON.stringify([g.run,[...g.world.entities],g.auto]);
}
function terminalSample(prefix,id){
 const from=p=>require(path.join(prefix,p)),{Game}=from('src/game/game'),F=from('src/game/factory'),T=from('src/game/terminal-skills'),S=from('src/game/systems');
 const g=new Game({rng:rng(881),metaRng:rng(99)});g.reset();g.world.clear();g.run.level=999;g.run.bosses=6;g.run.build={[id]:3};g.run.stats.damage=3;g.run.spawnIn=g.run.nextBossAt=1e8;
 for(const x of [120,195,270])for(const y of [220,300,390]){const key=F.spawnBalloon(g,x,y);Object.assign(g.world.get(key).balloon,{hp:130,maxHp:130,layered:false});}
 T.spawn(g,id,{x:195,y:300});for(let i=0;i<480;i++){g.run.time+=1/120;T.step(g,1/120,S.damage);}
 return JSON.stringify([g.run,[...g.world.entities]]);
}
const rows=[];for(const seed of [7,29,113]){assert.deepEqual(sample(root,seed),sample(path.join(root,'dist/release'),seed),'source/release differ for seed '+seed);rows.push({seed,passed:true});}
const bosses=[];for(const[index,kind]of require('../src/config/bosses').entries())for(const seed of [17,71]){
 assert.equal(bossSample(root,index,seed),bossSample(path.join(root,'dist/release'),index,seed),'source/release boss differ: '+kind+' '+seed);bosses.push({kind,seed,passed:true});
}
const terminals=[];for(const id of Object.keys(require('../src/config/terminal-skills').entries)){assert.equal(terminalSample(root,id),terminalSample(path.join(root,'dist/release'),id),'source/release terminal differ: '+id);terminals.push({id,passed:true});}
function specialSample(prefix,id){const from=p=>require(path.join(prefix,p)),{Game}=from('src/game/game'),F=from('src/game/factory'),R=from('src/game/special-relics'),S=from('src/game/systems');const g=new Game({rng:rng(812),metaRng:()=>0,profile:{unlocked:[id],keepsake:id}});g.reset();g.world.clear();g.run.spawnIn=g.run.nextBossAt=1e8;g.run.level=999;g.run.time=40;for(const x of[130,175,220,265]){const key=F.spawnBalloon(g,x,300);Object.assign(g.world.get(key).balloon,{layered:false,hp:1000,maxHp:1000});}const card=g.giveCard('thorn-root');g.useCard(card.uid,195,320);F.spawnBoss(g);from('src/game/boss-summon-encounters').init(g,g.world.query('boss')[0][1]);for(let i=0;i<6;i++){g.run.cooldown=0;g.beginAim(195,350);if(id==='five-shot-drum')require('./orbit-input-fixture').traceLoop(g);else g.moveAim(195,446);g.run.fullChargeTime=.2;g.releaseAim();const e=g.world.query('balloon').find(([,e])=>!e.balloon.cashier)[1],p=g.world.query('projectile').at(-1)[1].projectile;R.onHit(g,p,e,e.position);for(let j=0;j<110;j++){g.run.time+=1/120;R.step(g,1/120);S.balloonSystem(g,1/120);}}
const cashier=g.world.query('balloon').find(([,e])=>e.balloon.cashier);if(cashier){S.damage(g,cashier[0],1,1,true,{relic:{manual:true}});for(let i=0;i<120;i++)R.step(g,1/120);S.damage(g,g.world.query('boss')[0][0],1e8);}R.goldRoll(g,{});const gold=g.world.query('balloon').find(([,e])=>e.balloon.coinSurprise);if(gold)S.damage(g,gold[0],1e8);g.finish('lost');return JSON.stringify([g.run,[...g.world.entities],g.profile,g.coinFlights,g.lastRun]);}
const specialRelics=[];for(const {id}of require('../src/config/special-relics').relics){assert.equal(specialSample(root,id),specialSample(path.join(root,'dist/release'),id),'source/release special relic differ: '+id);specialRelics.push({id,passed:true});}
const report={passed:true,samples:rows,bosses,terminals,specialRelics,note:'Real simulation, all 15 encounter graphs including forced phase-two fixtures, all 27 terminal damage/lifetime fixtures, seven special relics with manual gestures and gold-balloon payout, and lottery transactions compared with minified offline release. Fixture health is enlarged for coverage, not used for win-rate measurement.'};fs.writeFileSync(path.join(root,'docs/release-equivalence.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));

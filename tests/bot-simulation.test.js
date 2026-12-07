const test=require('node:test'),assert=require('node:assert/strict');
const {create,run,fork,lookahead}=require('../tools/bots/sim');
const {choose,random}=require('../tools/bots/policies'),{controller}=require('../tools/bots/controller');
const {interval,summarize,assess}=require('../tools/bots/report');
const {args}=require('../tools/audit-bots');
const gameplay=result=>{const {performance,...rest}=result;return rest;};

test('机器人使用真实五心和Boss计时，相同种子结果可复现，不充值生命或取消死亡',()=>{
 const g=create({seed:0});assert.equal(g.run.lives,5);assert.equal(g.run.nextBossAt,72);
 const options={seed:72,difficulty:'standard',policy:'greedy',seconds:18,bosses:1};
 assert.deepEqual(gameplay(run(options)),gameplay(run(options)));
});
test('随机选择只从真实三选一采样；择优根据当前能力选配套而非固定路线',()=>{
 const g=create({seed:3});g.run.build={electric:1,mage:1};g.run.choices=['learn','multi','speed'];
 const rng=random(71),ids=new Set(Array.from({length:100},()=>choose(g,'random',rng)));assert.deepEqual([...ids].sort(),['learn','multi','speed']);
 assert.equal(choose(g,'greedy',random(1)),'multi');
});
test('前瞻分支保留Map/Set/实体引用但不改写本局，也不读取或推进本局随机数',()=>{
 const g=create({seed:44});g.run.pending=1;g.mode='upgrade';g.run.choices=['multi','fire','ward'];
 const id=g.world.query('balloon')[0][0];g.auto.target={id,e:g.world.get(id),kind:'balloon'};
 const baseline=fork(g,4),copy=fork(g,4);assert.equal(copy.auto.target.e,copy.world.get(id));assert.notEqual(copy.auto.target.e,g.world.get(id));
 const before=structuredClone({run:g.run,world:g.world.entities});let calls=0;g.rng=()=>{calls++;return .123;};
 const selected=lookahead(g,714,{horizon:.5});assert.ok(g.run.choices.includes(selected.id));assert.equal(selected.candidates.length,3);assert.equal(calls,0);
 assert.deepEqual({run:g.run,world:g.world.entities},before);assert.deepEqual(copy.world.entities,baseline.world.entities);
});
test('机器人升级经历真实延迟与确认动画，主动牌需拖拽，不直接调用伤害作弊',()=>{
 const g=create({seed:4});g.mode='upgrade';g.run.pending=1;g.run.choices=['multi','fire','ward'];const bot=controller(g,{policy:'greedy'});
 for(let i=0;i<42;i++){bot.tick(1/120);g.update(1/120);}assert.equal(g.mode,'upgrade');
 for(let i=0;i<60;i++){bot.tick(1/120);g.update(1/120);}assert.equal(g.mode,'running');assert.equal(g.run.buildPicks,1);
 g.run.lives=3;g.giveCard('heal-one');for(let i=0;i<15;i++){bot.tick(1/120);g.update(1/120);}assert.equal(g.run.lives,3);
 for(let i=0;i<30;i++){bot.tick(1/120);g.update(1/120);}assert.equal(g.run.lives,4);
});
test('回旋弹命中过的小丑变成无碰撞盒子后正确清理阻挡集合，不会运行时崩溃',()=>{
 const g=create({seed:4});g.world.clear();const c=g.giveCard('trick-clown');g.useCard(c.uid);
 const[id,e]=g.world.query('decoy')[0];for(let i=0;i<3;i++)require('../src/game/card-expansion').decoyHit(g,e);
 assert.ok(g.world.get(id));assert.equal(e.collider,undefined);
 const shot={position:{x:195,y:300},velocity:{x:0,y:500},collider:{radius:6},projectile:{build:{boomerang:1},returned:true,returnBlocked:new Set([id]),age:1}};
 assert.equal(require('../src/game/abilities').advance(g,999,shot,1/120),true);assert.equal(shot.projectile.returnBlocked.size,0);
});
test('统计按难度策略分组，Wilson区间不会将小样本100%当成确定无失败',()=>{
 const r=summarize([{difficulty:'standard',policy:'lookahead',cards:'smart',seed:1,success:true,time:20,bosses:5,reason:'completed'}])[0];
 assert.equal(r.rate,1);assert.ok(r.ci95[0]<.5);assert.equal(interval(0,10)[0],0);
 assert.throws(()=>args(['--policies','oracle']),/Unknown policy/);assert.throws(()=>args(['--workers','100']),/workers/);
 assert.throws(()=>args(['--min-samples','NaN']),/min-samples/);
 const report={config:{modes:['standard'],minSamples:20,minRate:.9,assert:true},summary:[{...r,n:30,rate:.9,reasons:{completed:27,dead:3}}],runs:[]};
 assert.equal(assess(report).passed,true);report.summary[0].rate=.899;assert.equal(assess(report).passed,false);
 report.summary[0].rate=1;report.runs=[{reason:'exception'}];assert.equal(assess(report).passed,false);
});

test('破封反制只爆发一次并按实际Boss生命结算，同一波散射不能重复触发',()=>{
 const g=create({seed:4});g.world.clear();g.run.encounters=3;require('../src/game/factory').spawnBoss(g);
 const[id,e]=g.world.query('boss')[0];e.boss.hp=e.boss.maxHp=500;e.boss.phase='seal';
 g.run.build={fire:1,ice:1};require('../src/game/build-seal').apply(g,e);
 const hit=()=>require('../src/game/systems').damage(g,id,1,1);
 hit();for(let i=0;i<8;i++)hit();assert.equal(e.boss.cageHits,1);assert.ok(g.run.seal);
 g.run.time+=.4;hit();g.run.time+=.4;const before=e.boss.hp;hit();
 assert.equal(g.run.seal,null);assert.equal(e.boss.phase,'stunned');assert.ok(before-e.boss.hp>40&&before-e.boss.hp<42);
 const next=e.boss.hp;for(let i=0;i<5;i++)hit();assert.ok(next-e.boss.hp<8,'no second percent burst after the seal is gone');
});
test('Boss预判只根据已观察到的移动，冻结的目标不产生凭空位移',()=>{
 const g=create({seed:5});g.world.clear();require('../src/game/factory').spawnBoss(g);const[id,e]=g.world.query('boss')[0];
 const t={id,e,kind:'boss'},p=require('../src/config/auto-bow').standard,auto=require('../src/game/auto-bow');
 auto.aim(g,t,p);g.run.time+=.1;e.position.x+=10;auto.aim(g,t,p);assert.ok(t.motion.vx>0);
 for(let i=0;i<100;i++){g.run.time+=.01;auto.aim(g,t,p);}assert.ok(Math.abs(t.motion.vx)<.1);
});

test('批量查询索引与正式World逐扫描的完整战斗结果一致，包含Boss、选卡和用牌',()=>{
 const options={seed:731,difficulty:'standard',policy:'lookahead',seconds:170,bosses:1};
 assert.deepEqual(gameplay(run({...options,indexed:true})),gameplay(run({...options,indexed:false})));
});

test('八位置构筑对应固定Boss血量，重复登场按自身血量温和增长且有界，切难度保留比例',()=>{
 const g=create({difficulty:'standard',seed:1}),base=require('../src/config/bosses').map(id=>require('../src/config/boss-designs').designs[id].hp),prior=base.map(()=>0),scale=require('../src/config/difficulties').difficulty(g).bossHp;
 for(let encounter=0;encounter<50;encounter++){
  g.world.clear();g.run.encounters=encounter;require('../src/game/factory').spawnBoss(g);const b=g.world.query('boss')[0][1].boss,k=encounter%base.length;
  if(encounter<base.length)assert.equal(b.hp,Math.round(base[k]*scale));else assert.ok(b.hp>Math.round(base[k]*scale)&&b.hp>=prior[k]&&b.hp<=Math.round(base[k]*2*scale));
  prior[k]=b.hp;
 }
 g.run.encounters=1051;g.world.clear();require('../src/game/factory').spawnBoss(g);const b=g.world.query('boss')[0][1].boss;
 assert.equal(b.hp,Math.round(base[1]*2*scale));b.hp=b.maxHp*.4;g.pause();g.setDifficulty('carnival');assert.ok(Math.abs(b.hp/b.maxHp-.4)<1e-10);
});


test('六Boss诊断从主局结算继续无尽，保留真实生命与构筑，不停在won界面',()=>{
 const result=run({seed:17,difficulty:'companion',policy:'greedy',bosses:6,seconds:1800});
 assert.equal(result.reason,'completed');assert.equal(result.bosses,6);assert.ok(result.bossEvents.length>=6);assert.ok(result.lives>0&&result.lives<=result.maxLives);
});

test('拒绝异变的机器人仅过滤自己的选择，不改写正式候选池',()=>{
 const g=create({seed:71});g.mode='upgrade';g.run.pending=1;g.run.choices=['afterimage','multi'];const bot=controller(g,{policy:'random',mutations:'off',rng:()=>0});
 for(let i=0;i<45;i++)bot.tick(1/120);assert.equal(g.upgradeSelection.id,'multi');assert.deepEqual(g.run.choices,['afterimage','multi']);
});

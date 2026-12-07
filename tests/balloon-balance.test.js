const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{spawnBalloon}=require('../src/game/factory');
const {damage,balloonSystem}=require('../src/game/systems'),rules=require('../src/game/balloon-rules');
const types=require('../src/config/balloons'),balance=require('../src/config/balloon-balance');
function game(difficulty='standard'){
 const g=new Game({difficulty,rng:()=>.5});g.reset();g.world.clear();g.run.level=1e6;g.run.nextBossAt=1e9;return g;
}

test('五档逐形态固定耐久，红球始终一击；破壳准确降阶且高阶拆分完整成本有界',()=>{
 const expected={companion:[1,1,1,2],relaxed:[1,2,2,3],standard:[1,2,3,4],challenge:[1,2,3,4],carnival:[1,3,3,4]};
 for(const mode of Object.keys(expected)){
  assert.deepEqual(rules.profile(mode).hits.slice(0,4),expected[mode]);const cost={};
  for(const t of types.filter(t=>!t.special&&!t.artPending)){
   const g=game(mode),id=spawnBalloon(g,195,240,t),e=g.world.get(id),n=balance.hits[mode][t.rank-1];
   // Isolate base shells from preschool contact assistance, tested separately.
   for(let i=1;i<n;i++){damage(g,id,1,0,mode!=='companion');assert.equal(g.world.get(id).balloon.type,t.id);}
   damage(g,id,1,0,mode!=='companion');
   if(t.splitCount)assert.equal(g.world.query('balloon').length,t.splitCount);
   else if(t.rank===1)assert.equal(g.world.get(id),undefined);
   else {assert.equal(e.balloon.rank,rules.next(t).rank);assert.equal(rules.shell(e.balloon).total,balance.hits[mode][rules.next(t).rank-1]);}
   cost[t.id]=n+(t.splitCount?t.splitCount*cost[t.splitInto]:t.rank>1?cost[rules.next(t).id]:0);
   assert.ok(cost[t.id]<=256,mode+' '+t.id);
  }
 }
});

test('耐久不追着构筑伤害或时间变厚，重弹真实减少命中次数',()=>{
 const run=power=>{const g=game(),id=spawnBalloon(g,195,200,rules.spec('green'));g.run.stats.damage=power;let n=0;
  while(g.world.get(id)){damage(g,id,power);n++;}return{hits:n,xp:g.run.xp};};
 assert.deepEqual(run(1),{hits:3,xp:1.5});assert.deepEqual(run(2),{hits:2,xp:1.5});
 const g=game();g.run.time=1500;g.run.build={multi:2,mage:1,fire:1,conduit:1};g.run.stats.damage=100;
 const id=spawnBalloon(g,195,200,rules.spec('green'));assert.equal(g.world.get(id).balloon.hp,3);
});

test('同一只厚球在暂停切换难度时保留形态和当前壳剩余比例，不重置或赠送经验',()=>{
 const g=game(),id=spawnBalloon(g,195,200,rules.spec('stone')),b=g.world.get(id).balloon;
 damage(g,id,1);assert.deepEqual(rules.shell(b),{remaining:3,total:4});g.pause();const xp=g.run.xp;
 g.setDifficulty('companion');assert.equal(b.type,'stone');assert.deepEqual(rules.shell(b),{remaining:1.5,total:2});assert.equal(g.run.xp,xp);
 g.setDifficulty('carnival');assert.deepEqual(rules.shell(b),{remaining:3,total:4});assert.equal(g.run.xp,xp);
 g.setDifficulty('standard');assert.deepEqual(rules.shell(b),{remaining:3,total:4});
});

test('破壳经验及时、部分伤害不奖励；跨层大伤害和逐层打碎奖励相同，不重复结算',()=>{
 const g=game(),id=spawnBalloon(g,195,200,rules.spec('stone'));damage(g,id,3.99,0,false);assert.equal(g.run.xp,0);
 damage(g,id,.01,0,false);assert.equal(g.run.xp,.5);assert.equal(g.run.popped,0);
 for(const mode of Object.keys(balance.hits))for(const type of ['blue','rocket','longcat','vulture']){
  const total=all=>{const g=game(mode);spawnBalloon(g,195,200,rules.spec(type));let calls=0;
   while(g.world.query('balloon').length){const key=g.world.query('balloon')[0][0];damage(g,key,all?1e6:1,0,false);assert.ok(++calls<300);}
   const result={xp:g.run.xp,popped:g.run.popped};damage(g,999999,1e6);assert.equal(g.run.xp,result.xp);return result;};
  const a=total(true),b=total(false);assert.ok(Math.abs(a.xp-b.xp)<1e-7,mode+' '+type);assert.equal(a.popped,b.popped);
 }
});

test('厚形态同时遵守进度和选卡次数，输出强弱不改变卡池；普通球全程可受击',()=>{
 const r={time:1000,bosses:0,build:{}};
 assert.deepEqual(rules.pool(r).map(t=>t.rank),[1,2]);r.build={multi:1};assert.ok(rules.pool(r).some(t=>t.rank===3));assert.ok(!rules.pool(r).some(t=>t.rank===4));
 r.build={multi:2,wind:1,tornado:1};r.time=130;assert.ok(!rules.pool(r).some(t=>t.rank===5));r.build.pierce=2;assert.ok(!rules.pool(r).some(t=>t.rank===5));r.bosses=1;assert.ok(rules.pool(r).some(t=>t.rank===5));
 const before=rules.pool(r);r.stats={damage:1e6,projectiles:100};assert.deepEqual(rules.pool(r),before);
 r.buildPicks=6;r.build={};assert.deepEqual(rules.pool(r),before,'sacrificing builds does not rewind the progression gate');
 const g=game(),id=spawnBalloon(g,195,42,rules.spec('green')),e=g.world.get(id);balloonSystem(g,1);assert.ok(e.position.y<70);damage(g,id,3);assert.equal(g.world.get(id),undefined);
});

test('低难度补偿较少的经验来源，幽灵和特殊气球保留独立形态规则',()=>{
 for(const mode of Object.keys(balance.hits)){
  const g=game(mode),ghost=spawnBalloon(g,100,200,rules.spec('stone'),true),b=g.world.get(ghost).balloon;
  assert.equal(b.hp,1);assert.ok(!b.shells);damage(g,ghost,1);assert.equal(g.run.popped,1);
  const special=spawnBalloon(g,195,200,rules.spec('leaf'));assert.equal(g.world.get(special).balloon.hp,1);
 }
 const g=game('companion'),id=spawnBalloon(g,100,200);damage(g,id,1);assert.equal(g.run.xp,1.5*(g.run.level>=5?require('../src/config/draft-balance').draft(g.run).xp:1));
});


test('主局普通流遵守章节上限，无尽才开放终局形态，既有伤害不影响解锁',()=>{
 for(let bosses=0;bosses<5;bosses++){const r={time:2000,bosses,buildPicks:30,build:{},endless:false};const a=rules.pool(r);assert.equal(Math.max(...a.map(t=>t.rank)),[4,6,7,8,9][bosses]);r.stats={damage:999};assert.deepEqual(rules.pool(r),a);r.endless=true;assert.equal(Math.max(...rules.pool(r).map(t=>t.rank)),15);}
});

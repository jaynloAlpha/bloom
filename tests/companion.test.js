const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),F=require('../src/game/factory'),S=require('../src/game/systems'),rules=require('../src/game/balloon-rules');
function game(difficulty='companion'){const g=new Game({difficulty,rng:()=>.5});g.reset();g.world.clear();g.run.level=1e6;g.run.nextBossAt=1e8;return g;}
test('幼儿护航保持默认手动；不触摸不代替拉弓，短拉与宽触区可真实命中',()=>{
 const g=game();assert.equal(g.autoEnabled,false);F.spawnBalloon(g,195,300);for(let i=0;i<240;i++)g.update(1/120);assert.equal(g.run.shots,0);
 assert.ok(g.beginAim(285,g.layout.slingY));g.moveAim(285,g.layout.slingY+16);assert.ok(g.releaseAim());assert.equal(g.world.query('projectile')[0][1].projectile.charge,1);
 for(let i=0;i<180;i++)g.update(1/120);assert.ok(g.run.popped>0);
});
test('最后一心护航也覆盖牺牲牌；其他难度仍会正常失败，暂停不回血',()=>{
 const g=game(),risk=g.giveCard('last-heart');assert.ok(g.useCard(risk.uid));assert.equal(g.run.maxLives,1);g.loseLife({x:195,y:690},9);assert.equal(g.run.lives,1);assert.equal(g.mode,'running');assert.equal(g.run.companion.rescues,1);
 g.run.maxLives=5;g.pause();g.update(8);assert.equal(g.run.lives,1);g.resume();for(let i=0;i<961;i++)g.update(1/120);assert.equal(g.run.lives,2);
 const hard=game('standard');hard.run.lives=1;hard.loseLife({x:195,y:690},1);assert.equal(hard.run.lives,0);hard.update(1/120);assert.equal(hard.mode,'lost');
});
test('高阶普通气球三次实际接触保底清理，其他难度保留完整耐久',()=>{
 for(const difficulty of ['companion','standard']){const g=game(difficulty),id=F.spawnBalloon(g,195,230,rules.rankSpec(15));for(let i=0;i<3;i++)S.damage(g,id,1);assert.equal(!!g.world.get(id),difficulty!=='companion');}
});
test('弱构筑Boss命中有推进保底，密集同帧弹丸不重复获益；幼儿Boss不逃走',()=>{
 const g=game();F.spawnBoss(g);const[id,e]=g.world.query('boss')[0];e.boss.hp=e.boss.maxHp=140;e.boss.age=10;e.boss.phase='idle';g.run.time=30;S.damage(g,id,1);const before=e.boss.hp;assert.ok(before<=130);S.damage(g,id,1);assert.ok(before-e.boss.hp<2);
 e.boss.age=1000;require('../src/game/director').bossSystem(g,1/120);assert.ok(g.world.get(id));assert.equal(g.run.bosses,0);
});

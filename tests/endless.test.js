const test = require('node:test');
const assert = require('node:assert/strict');
const { Game } = require('../src/game/game');
const { spawnBalloon, spawnFormation, spawnBoss, shoot } = require('../src/game/factory');
const { directorSystem, bossSystem, pacing } = require('../src/game/director');
const { damage, balloonSystem, projectileSystem } = require('../src/game/systems');
const { fxProfile, orbiters } = require('../src/render/projectile-fx');
const config = require('../src/config/game');

test('导演按时间切换强弱节奏，预警期间和 Boss 战不堆积杂兵', () => {
  const g = new Game({ rng: () => 0.5 }); g.reset(); g.world.clear();
  g.run.time = 20; g.run.spawnIn = 0; directorSystem(g, 0.1);
  assert.ok(g.world.query('balloon').length > 0);
  assert.ok(pacing(35).interval < pacing(46).interval);
  g.run.time = config.stream.firstBoss - 3; g.run.spawnIn = 0;
  const count = g.world.query('balloon').length; directorSystem(g, 0.1);
  assert.ok(g.run.bossWarning); assert.equal(g.world.query('balloon').length, count);
  g.run.time = config.stream.firstBoss; directorSystem(g, 0.1); directorSystem(g, 10);
  assert.equal(g.world.query('boss').length, 1); assert.equal(g.world.query('balloon').length, count);
});
test('幽灵最多两个；半程有预兆、随后加速，形态不影响可命中性', () => {
  const g = new Game({ rng: () => 0.5 }); g.reset(); g.world.clear();
  for (let i = 0; i < 5; i++) spawnBalloon(g, 50 + i * 60, 150, undefined, true);
  const ghosts = g.world.query('balloon').filter(([, e]) => e.balloon.ghost);
  assert.equal(ghosts.length, 2);
  const [id, e] = ghosts[0]; e.position.y = e.balloon.ghost.triggerY;
  balloonSystem(g, 0.01); assert.equal(e.balloon.ghost.state, 'tell');
  const before = e.position.y; balloonSystem(g, 0.3); assert.ok(e.position.y - before < 10);
  balloonSystem(g, 0.4); assert.equal(e.balloon.ghost.state, 'rush');
  const rush = e.position.y; balloonSystem(g, 0.1); assert.ok(e.position.y - rush >= 8 && e.position.y - rush < 10);
  damage(g, id, 1); assert.equal(g.world.get(id), undefined);
});
test('卡皮巴拉先鼓腮吐球，左右面具球可分别拆解，击败后喘息并继续', () => {
  const g = new Game({ rng: () => 0.5 }); g.reset(); g.world.clear(); spawnBoss(g);
  const [id, e] = g.world.query('boss')[0], b = e.boss;
  bossSystem(g, 1.5); assert.equal(b.phase, 'tell');
  const E=require('../src/game/boss-summon-encounters');assert.equal(b.encounter.move,'blow');
  E.start(g,e,0,true);
  for (let i = 0; i < 30; i++) bossSystem(g, 0.1);
  assert.ok(g.world.query('balloon').some(([,a])=>a.balloon.summon));
  g.world.query('balloon').forEach(([id])=>g.world.destroy(id));b.encounter.phaseTwo=true;E.start(g,e,2,true);bossSystem(g,.3);
  const [left,mask]=g.world.query('balloon').find(([,a])=>a.balloon.summon.counter==='mask-left');assert.ok(mask);
  damage(g,left,mask.balloon.hp+.1,1);assert.ok(b.encounter.suppressed['mask-left']);assert.ok(g.world.query('balloon').some(([,a])=>a.balloon.summon.counter==='mask-right'));assert.notEqual(b.phase,'stunned');
  damage(g, id, 10000); assert.equal(g.run.bosses, 1); assert.equal(g.world.query('boss').length, 0);
  assert.ok(g.run.restUntil > g.run.time); assert.ok(g.run.nextBossAt > g.run.time + 60);
});
test('特效逐层增长，空 build 无卫星，拉力会保留在弹丸中', () => {
  assert.equal(fxProfile({}).tier, 0); assert.deepEqual(orbiters({}), []);
  assert.equal(fxProfile({ power: 1 }).ribbon, false);
  assert.equal(fxProfile({ power: 2, speed: 1 }).ribbon, true);
  assert.ok(orbiters({ multi: 1 }).length < orbiters({ multi: 4, power: 2, blast: 1 }).length);
  const g = new Game(); g.reset(); shoot(g, { x: 0, y: 96 });
  assert.equal(g.world.query('projectile')[0][1].projectile.charge, 1);
});

test('Boss结束0.45秒后接入可见的小波次，不再叠加刷怪剩余计时；暂停不偷走回场',()=>{
  for(const throughPart of [false,true]){
    const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.time=100;g.run.spawnIn=99;spawnBoss(g);
    const [id,e]=g.world.query('boss')[0];
    if(throughPart){const E=require('../src/game/boss-encounters');E.init(g,e);E.start(g,e,'guard',true);damage(g,e.boss.encounter.parts.mask0,1e6);}else damage(g,id,1e6);
    assert.equal(g.world.query('boss').length,0);assert.equal(g.run.spawnIn,0);assert.ok(g.run.reentryPending);
    g.mode='running';g.run.pending=0;g.sounds=[];
    g.pause();for(let i=0;i<20;i++)g.update(.05);assert.equal(g.run.time,100);assert.equal(g.world.query('balloon').length,0);g.resume();
    for(let i=0;i<8;i++)g.update(.05);assert.equal(g.world.query('balloon').length,0);
    for(let i=0;i<3;i++)g.update(.05);
    const wave=g.world.query('balloon');assert.equal(wave.length,2);assert.ok(wave.every(([,b])=>b.position.y-b.collider.radius>=config.stream.top&&!b.balloon.ghost));
    assert.equal(g.run.reentryPending,false);assert.ok(g.run.nextBossAt>=g.run.time+80);
  }
});

test('吸气只吞正面弹丸且不引爆；墙面借力可从侧面伤害，幽灵遵守上限', () => {
  const g = new Game({ rng: () => 0.5 }); g.reset(); g.world.clear(); spawnBoss(g);
  const [, e] = g.world.query('boss')[0], b = e.boss; b.phase = 'inhale'; b.phaseTime = 4;
  const projectile = (x, y, vx, vy) => g.world.create({ position: { x, y }, velocity: { x: vx, y: vy }, collider: { radius: 6 },
    projectile: { age: 0, damage: 5, remaining: 3, bounce: 0, blast: 60, charge: 1, hit: new Set() } });
  const id = projectile(195, 290, 0, -1000), hp = b.hp;
  projectileSystem(g, 0.15); assert.ok(g.world.get(id).projectile.capture); assert.equal(b.hp, hp);
  projectileSystem(g, 0.2); projectileSystem(g, 0.2);
  assert.equal(g.world.get(id), undefined); assert.equal(b.hp, hp); assert.equal(b.swallowed, 1);
  bossSystem(g, 0.5);
  assert.equal(g.world.query('balloon').filter(([, a]) => a.balloon.ghost).length, 1);
  assert.equal(g.world.query('balloon')[0][1].balloon.ghost.state, 'tell');
  g.world.query('balloon').forEach(([key]) => g.world.destroy(key)); e.position = { x: 195, y: 165 };
  const bank = projectile(360, 200, 1000, -166); projectileSystem(g, 0.3);
  assert.equal(b.hp, hp - 5); assert.equal(g.world.get(bank).projectile.wallHits, 1);
  assert.equal(g.world.get(bank).projectile.assistBounce, true); assert.equal(b.swallowed, 0);
  spawnBalloon(g, 50, 200, undefined, true); spawnBalloon(g, 300, 200, undefined, true);
  b.swallowed = 2; b.spitIn = 0; bossSystem(g, 0.1);
  assert.equal(b.swallowed, 2); assert.equal(g.world.query('balloon').filter(([, a]) => a.balloon.ghost).length, 2);
});

test('蜂巢六次直击逐级破裂；范围伤害不累积裂纹，眩晕期间停止横移', () => {
  const g = new Game(); g.reset(); g.world.clear(); spawnBoss(g);
  const [id, e] = g.world.query('boss')[0], b = e.boss; b.shield = true; b.phase = 'guard'; b.phaseTime = 4;
  damage(g, id, 1, 1, false); assert.equal(b.shieldHits, 0); assert.equal(b.shield, true);
  for (let i = 0; i < 5; i++) damage(g, id, 1, 0.5);
  assert.equal(b.shieldHits, 5); assert.equal(b.shield, true);
  damage(g, id, 1, 0.5); assert.equal(b.phase, 'stunned'); assert.equal(b.shield, false); assert.ok(b.shieldBurst > 0);
  const x = e.position.x; bossSystem(g, 0.5); assert.equal(e.position.x, x);
});

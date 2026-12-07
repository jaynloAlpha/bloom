const test = require('node:test');
const assert = require('node:assert/strict');
const { Game } = require('../src/game/game');
const config = require('../src/config/game');
const upgrades = require('../src/config/upgrades');
const progression = require('../src/game/progression');
const { damage, projectileSystem, balloonSystem } = require('../src/game/systems');
const { shoot } = require('../src/game/factory');
const { segmentCircle } = require('../src/core/math');
function game() { const g = new Game({ rng: () => 0.5 }); g.reset(); return g; }
function balloon(g, x, y, hp = 1) { return g.world.create({ position: { x, y }, balloon: { color: '#fff', hp, maxHp: hp, xp: 1, phase: 0, baseX: x }, collider: { radius: 21 } }); }
function bullet(g, x, y, options = {}) { return g.world.create({ position: { x, y }, velocity: { x: 0, y: -1000 }, projectile: { damage: 1, remaining: 1, bounce: 0, blast: 0, hit: new Set(), age: 0, ...options }, collider: { radius: 6 } }); }
test('拖拽限幅、微小拖拽取消、冷却禁止重复发射', () => {
  const g = game(); assert.equal(g.beginAim(config.sling.x, config.sling.y), true);
  g.moveAim(400, 950); assert.ok(Math.hypot(g.aim.x, g.aim.y) <= config.sling.maxPull + 0.00001);
  assert.equal(g.releaseAim(), true); assert.equal(g.world.query('projectile').length, 1);
  assert.equal(shoot(g, { x: 0, y: 84 }), false);
  g.run.cooldown = 0; g.beginAim(config.sling.x, config.sling.y); g.moveAim(config.sling.x, config.sling.y + 3); assert.equal(g.releaseAim(), false);
});
test('高速线段碰撞可击中跨越的气球', () => {
  assert.equal(segmentCircle({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 0 }, 10), 0.4);
  const g = game(); g.world.clear(); const target = balloon(g, 195, 300); bullet(g, 195, 400);
  projectileSystem(g, 0.2); assert.equal(g.world.get(target), undefined); assert.equal(g.run.popped, 1);
});
test('穿透按相交顺序结算，不能重复命中同一个气球', () => {
  const g = game(); g.world.clear(); const far = balloon(g, 195, 240, 5), near = balloon(g, 195, 330, 5);
  const id = bullet(g, 195, 400, { remaining: 2 }); projectileSystem(g, 0.2);
  assert.equal(g.world.get(far).balloon.hp, 4); assert.equal(g.world.get(near).balloon.hp, 4); assert.equal(g.world.get(id), undefined);
  g.world.clear(); const durable = balloon(g, 195, 300, 5); const b = bullet(g, 195, 305, { remaining: 4 });
  g.world.get(b).velocity.y = 0; projectileSystem(g, 0.001); projectileSystem(g, 0.001); assert.equal(g.world.get(durable).balloon.hp, 4);
});
test('爆破不会递归引爆，重复伤害不会重复结算经验', () => {
  const g = game(); g.world.clear(); const a = balloon(g, 195, 300), b = balloon(g, 225, 300), outside = balloon(g, 270, 300);
  bullet(g, 195, 360, { blast: 40 }); projectileSystem(g, 0.1);
  assert.equal(g.world.get(a), undefined); assert.equal(g.world.get(b), undefined); assert.ok(g.world.get(outside));
  damage(g, a, 100); assert.equal(g.run.popped, 2); assert.equal(g.run.xp, 2);
});
test('连续升级排队，三选一互不重复，非法选择不会生效', () => {
  const g = game(); progression.addXp(g, 20); progression.offer(g);
  assert.equal(g.run.level, 3); assert.equal(g.run.xp, 4); assert.equal(g.run.pending, 2);
  assert.equal(new Set(g.run.choices).size, 3); assert.equal(g.choose('invalid'), false);
  const id = g.run.choices[0], upgrade = upgrades.find(u => u.id === id), before = { ...g.run.stats };
  assert.equal(g.choose(id), true); assert.equal(g.run.pending, 1); assert.equal(g.mode, 'upgrade');
  for (const key of Object.keys(upgrade.effect)) assert.equal(g.run.stats[key], before[key] + upgrade.effect[key]);
  g.choose(g.run.choices[0]); assert.equal(g.mode, 'running'); assert.equal(g.run.pending, 0);
});
test('升级达到上限后从卡池排除', () => {
  const g = game();g.run.build={multi:2,pierce:2,bounce:2};
  const choices=progression.draft(g);assert.equal(new Set(choices).size,3);
  assert.ok(choices.every(id=>!['multi','pierce','bounce'].includes(id)));
});
test('散射、暴击、弹射和经验强化实际改变玩法', () => {
  const g = game(); g.world.clear(); Object.assign(g.run.stats, { projectiles: 3, crit: 1, bounce: 1, xpMultiplier: 1.5 });
  shoot(g, { x: 0, y: 84 }); const shots = g.world.query('projectile'); assert.equal(shots.length, 3);
  assert.equal(shots[0][1].projectile.damage, 2); assert.ok(shots[0][1].velocity.x < 0); assert.ok(shots[2][1].velocity.x > 0);
  const e = shots[0][1]; e.position.x = 389; e.velocity.x = 500; projectileSystem(g, 0.01);
  assert.ok(e.velocity.x < 0); assert.equal(e.projectile.bounce, 0);
  const id = balloon(g, 100, 100); damage(g, id, 1); assert.equal(g.run.xp, 1.5);
});
test('升级、暂停、后台期间时间与世界冻结', () => {
  const g = game(); const before = JSON.stringify([...g.world.entities]);
  for (const mode of ['paused', 'upgrade', 'ready', 'won', 'lost']) { g.mode = mode; g.update(1); assert.equal(g.run.time, 0); }
  g.mode = 'running'; g.suspended = true; g.update(1); assert.equal(JSON.stringify([...g.world.entities]), before);
  g.suspended = false; g.update(10); assert.ok(g.run.time <= config.maxFrame + 1e-8);
});
test('漏球扣生命并保存纪录，清空屏幕后继续生成，不再通关', () => {
  const saved = [], g = game(); g.saveRecord = n => saved.push(n); g.world.clear(); g.run.lives = 1;
  g.run.score = 120; balloon(g, 195, config.run.dangerY); g.update(0.02); assert.equal(g.mode, 'lost');
  assert.equal(g.record, 120); assert.equal(saved.at(-1), 120);
  g.reset(); g.world.clear();
  for (let i = 0; i < 130; i++) g.update(0.02);
  assert.equal(g.mode, 'running');
  for (let i = 0; i < 80; i++) g.update(0.02);
  assert.ok(g.world.query('balloon').length > 0);
});
test('重开清空局内强化、实体、经验与输入，最高纪录保留', () => {
  const g = game(); g.record = 100; g.run.stats.damage = 30; g.run.build.power = 29; g.run.xp = 4; g.aim = { x: 0, y: 30 };
  g.reset(); assert.equal(g.run.stats.damage, 1); assert.deepEqual(g.run.build, {}); assert.equal(g.run.xp, 0); assert.equal(g.aim, null); assert.equal(g.record, 100);
  assert.equal(g.world.query('balloon').length, 5);
});
test('持续清场能经历 Boss 并继续，实体、粒子与声音队列不失控', () => {
  const g = game(); let safety = 0;
  while (g.mode !== 'lost' && safety++ < 5000) {
    if (g.mode === 'upgrade') g.choose(g.run.choices[0]);
    else { for (const [id] of g.world.query('collider').filter(([, e]) => e.balloon || e.boss)) damage(g, id, 10000); g.update(0.05); }
    assert.ok(g.world.query('particle').length <= config.limits.particles);
    assert.ok(g.world.query('balloon').length <= config.stream.maxCount);
    assert.ok(g.sounds.length <= config.limits.sounds);
  }
  assert.ok(g.run.bosses >= 2); assert.ok(['running', 'upgrade'].includes(g.mode));
});
test('长时间不射击可自然结束，气球会越过防线', () => {
  const g = game(); for (let i = 0; i < 4000 && g.mode === 'running'; i++) g.update(0.05);
  assert.equal(g.mode, 'lost'); assert.equal(g.run.lives, 0);
});

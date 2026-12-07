const test = require('node:test');
const assert = require('node:assert/strict');
const { Game } = require('../src/game/game');
const { modes, difficulty } = require('../src/config/difficulties');
const { spawnBalloon, spawnFormation, spawnBoss, shoot } = require('../src/game/factory');
const { balloonSystem, damage } = require('../src/game/systems');
const { directorSystem, bossSystem } = require('../src/game/director');
const { Renderer } = require('../src/render/renderer');
const config=require('../src/config/game');

test('五档单调控制落速、密度、冲刺、Boss压力；陪伴档保持低上限', () => {
  const speeds = [], counts = [];
  for (const mode of modes) {
    const g = new Game({ difficulty: mode.id, rng: () => 0.5 }); g.reset(); g.world.clear();
    const id = spawnBalloon(g, 195, 200), y = g.world.get(id).position.y;
    balloonSystem(g, 0.1); speeds.push(g.world.get(id).position.y - y);
    g.world.clear(); g.run.time = 35; g.run.spawnIn = 0; directorSystem(g, 0.1); counts.push(g.world.query('balloon').length);
    for (let i = 0; i < 30; i++) spawnFormation(g, { count: 7 });
    assert.ok(g.world.query('balloon').length <= mode.cap);
    assert.ok(g.world.query('balloon').filter(([, e]) => e.balloon.ghost).length <= mode.ghostLimit);
  }
  for (let i = 1; i < modes.length; i++) { assert.ok(speeds[i] > speeds[i - 1]); assert.ok(counts[i] >= counts[i - 1]); }
});

test('只能在暂停调难度，保持构筑、生命、分数及实体，重开保留所选档位', () => {
  const saved = [], g = new Game({ saveDifficulty: id => saved.push(id) }); g.reset(); g.run.score = 125; g.run.build.fire = 1; g.run.lives = 3;
  spawnBoss(g); const b = g.world.query('boss')[0][1].boss; b.hp = b.maxHp * 0.4;
  assert.equal(g.setDifficulty('companion'), false); g.pause();
  const before = [...g.world.entities.keys()], time = g.run.time;
  assert.equal(g.setDifficulty('companion'), true); assert.equal(g.setDifficulty('invalid'), false);
  assert.deepEqual(saved, ['companion']);
  assert.equal(g.run.score, 125); assert.equal(g.run.lives, 3); assert.equal(g.run.build.fire, 1);
  assert.deepEqual([...g.world.entities.keys()], before); assert.equal(g.run.time, time); assert.equal(g.mode, 'paused');
  assert.ok(Math.abs(b.hp / b.maxHp - 0.4) < 1e-8);
  assert.ok(g.world.query('balloon').every(([, e]) => e.collider.radius === 27 && e.position.y + 27 < g.layout.dangerY));
  g.resume(); g.reset(); assert.equal(difficulty(g).id, 'companion'); assert.equal(g.world.query('balloon').length, 3);
});

test('从密集场景调低不会突然清场，超出新上限时停止补球', () => {
  const g = new Game(); g.reset(); g.world.clear(); for (let i = 0; i < 20; i++) spawnBalloon(g, 50 + i % 5 * 65, 160);
  g.pause(); g.setDifficulty('companion'); const count = g.world.query('balloon').length;
  g.resume(); g.run.spawnIn = 0; directorSystem(g, 0.1);
  assert.equal(g.world.query('balloon').length, count); assert.equal(count, 20);
});

test('陪伴短拉可蓄满；幽灵预警更久且冲刺更慢；举盾破防更宽容', () => {
  const g = new Game({ difficulty: 'companion', rng: () => 0.5 }); g.reset(); g.world.clear();
  g.aim = { x: 0, y: 64 }; assert.equal(g.pullStrength(), 1); assert.equal(g.releaseAim(), true);
  assert.equal(g.world.query('projectile')[0][1].projectile.charge, 1);
  g.world.clear(); const id = spawnBalloon(g, 195, 300, undefined, true), e = g.world.get(id); e.position.y = e.balloon.ghost.triggerY;
  balloonSystem(g, 0.1); assert.ok(e.balloon.ghost.timer > 1.4);
  e.balloon.ghost.state = 'rush'; const y = e.position.y; balloonSystem(g, 0.1); assert.ok(Math.abs(e.position.y - y - difficulty(g).ghostSpeed * config.stream.fallRate * .1) < 1e-8);
  spawnBoss(g); const [bossId, boss] = g.world.query('boss')[0]; assert.equal(boss.boss.kind, 'masked-capybara');
  boss.boss.shield = true; boss.boss.phase = 'guard'; boss.boss.phaseTime = 4;
  damage(g, bossId, 1, 0.7); assert.equal(boss.boss.phase, 'stunned');
});

test('卡皮巴拉各姿态均可绘制，摘面具先于技能，暂停难度按钮在短屏内', () => {
  const context = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => {} });
  const r = new Renderer({ getContext: () => context }), g = new Game(); g.reset(); g.world.clear(); spawnBoss(g);
  const b = g.world.query('boss')[0][1].boss;
  r.resize({ width: 390, height: 600, dpr: 1 });
  b.phase = 'tell'; b.turn = 1; b.phaseTime = 1; bossSystem(g, 0.1); assert.ok(b.maskLift > 0);
  for (const phase of ['enter', 'idle', 'tell', 'guard', 'blow', 'inhale', 'stunned']) {
    b.phase = phase; b.shield = phase === 'guard'; assert.doesNotThrow(() => r.draw(g, 0.016));
  }
  g.pause();g.pauseView='settings'; r.draw(g); const options = r.actions.filter(a => a.action.startsWith('difficulty:'));
  assert.equal(options.length, 5);
  for (const a of r.actions) { assert.ok(a.y >= 0 && a.y + a.h <= 600); assert.ok(a.x >= 0 && a.x + a.w <= 390); }
});

test('直接命中触发弹性回弹，头始终向下，体积稳定且暂停冻结受击时钟', () => {
  const { floatPose } = require('../src/render/boss-art');
  const g = new Game(); g.reset(); g.world.clear(); spawnBoss(g);
  const [id, e] = g.world.query('boss')[0]; damage(g, id, 1); assert.equal(e.boss.springTime, 0);
  bossSystem(g, 0.05); const pose = floatPose(e.boss, 0.05);
  assert.ok(pose.sx > 1.05); assert.ok(pose.sy < 1); assert.ok(Math.abs(pose.sx * pose.sy - 1) < 1e-8);
  for (let t = 0; t < 10; t += 0.1) assert.ok(Math.sin(floatPose(e.boss, t).angle) > 0.9);
  g.pause(); const spring = e.boss.springTime; g.update(1); assert.equal(e.boss.springTime, spring);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { Renderer } = require('../src/render/renderer');
const { Game } = require('../src/game/game');
const spells = require('../src/render/spell-art');
const { envelope } = require('../src/render/vfx-fields');
const elements = require('../src/game/elements');
const { damage } = require('../src/game/systems');
const { spawnBalloon } = require('../src/game/factory');
function context() { return new Proxy({ globalAlpha: 1 }, { get: (o, k) => k in o ? o[k] : () => {} }); }
test('持续特效在目标前后各绘制一次，Renderer不改变实体、动画年龄或玩法RNG', () => {
  let calls = 0; const g = new Game({ rng: () => { calls++; return 0.5; } }); g.reset(); g.world.clear();
  const id = g.world.create({ position: { x: 195, y: 300 }, field: { kind: 'tornado', radius: 60, age: 0.6, life: 1.4, total: 2 } });
  spawnBalloon(g, 195, 300); const r = new Renderer({ getContext: () => context() }); r.resize({ width: 390, height: 844, dpr: 1 });
  const order = [], original = spells.field; spells.field = (renderer, e, layer) => { if (e.field) order.push(layer); };
  r.balloon = () => order.push('target'); r.sling = () => {}; r.hud = () => {};
  const before = JSON.stringify([...g.world.entities]), random = calls;
  try { r.draw(g, 0.016); } finally { spells.field = original; }
  assert.deepEqual(order, ['back', 'target', 'front']); assert.equal(g.world.get(id).field.age, 0.6);
  assert.equal(JSON.stringify([...g.world.entities]), before); assert.equal(calls, random);
});
test('持续场有起势和消散，刷新同类场寿命不倒退动画，暂停冻结年龄', () => {
  assert.equal(envelope({ age: 0, life: 2, total: 2 }).enter, 0);
  assert.equal(envelope({ age: 0.5, life: 1.5, total: 2 }).enter, 1);
  assert.equal(envelope({ age: 2, life: 0, total: 2 }).fade, 0);
  const g = new Game(); g.reset(); g.world.clear(); const id = spawnBalloon(g, 195, 300); g.world.get(id).balloon.hp = 100;
  elements.hit(g, id, { damage: 1, build: { tornado: 1, wind: 1 } }, damage, () => {});
  elements.step(g, 0.5, damage); const f = g.world.query('field')[0][1].field;
  elements.hit(g, id, { damage: 1, build: { tornado: 1, wind: 1 } }, damage, () => {});
  assert.equal(f.age, 0.5); assert.equal(f.life, Math.min(1.6, 2.1 - f.age)); assert.equal(g.world.query('field').length, 1);
  g.pause(); g.update(0.05); assert.equal(f.age, 0.5);
});
test('所有元素和融合命中、状态、领域支持无渐变上下文降级且不写入对象', () => {
  const ctx = context(), r = new Renderer({ getContext: () => ctx }); r.vfxTier = 3;
  for (const dense of [false, true]) { r.vfxDense = dense;
    for (const kind of require('../src/render/vfx-impact').kinds) {
      for (const t of [0.02, 0.2, 0.6, 0.95]) {
        const e = { position: { x: 195, y: 300 }, pulse: { kind, radius: 40, color: '#90CFC4', life: 1 - t, total: 1 } }, before = JSON.stringify(e);
        assert.doesNotThrow(() => spells.impact(r, e)); assert.equal(JSON.stringify(e), before);
      }
    }
    for (const kind of ['tornado', 'inferno', 'firestorm']) for (const layer of ['back', 'front']) assert.doesNotThrow(() => spells.field(r, { position: { x: 195, y: 300 }, field: { kind, radius: 60, age: 0.5, life: 1.5, total: 2 } }, layer));
  }
});
test('密集弹幕的完整装饰受整屏预算限制，全部弹丸仍绘出主体', () => {
  const g = new Game(); g.reset(); g.world.clear();
  for (let i = 0; i < 80; i++) g.world.create({ position: { x: 35 + i % 10 * 35, y: 160 + i * 3 }, velocity: { x: 0, y: -900 }, projectile: { age: 0.3 }, appearance: { build: { ninja: 1, fire: 1, ice: 1, wind: 1, electric: 1 } } });
  const r = new Renderer({ getContext: () => context() }); r.resize({ width: 390, height: 844, dpr: 1 });
  const original = spells.compactProjectile; let simplified = 0;
  spells.compactProjectile = (...args) => { simplified++; original(...args); };
  try { r.draw(g); } finally { spells.compactProjectile = original; }
  assert.equal(r.vfxDense, true); assert.equal(simplified, 70); assert.equal(g.world.query('projectile').length, 80);
});

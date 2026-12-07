const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../src/config/game');
const balloons = require('../src/config/balloons');
const upgrades = require('../src/config/upgrades');
const manifest = require('../assets/manifest.json');
test('配置引用一致、强化修改已声明属性、气球资源槽位齐全', () => {
  for (const list of [balloons, upgrades]) assert.equal(new Set(list.map(x => x.id)).size, list.length);
  for (const u of upgrades) {
    assert.ok(u.max > 0 && u.weight > 0);
    assert.ok(manifest.icons.ids.includes(u.icon));
    for (const [key, delta] of Object.entries(u.effect)) {
      assert.ok(key in config.player, `Unknown stat: ${key}`); assert.ok(Number.isFinite(delta));
    }
  }
  for (const b of balloons) {
    assert.ok(b.hp > 0 && ((b.bossOwner||b.eventOnly) ? b.weight===0&&b.special&&b.unlockTime===Infinity : b.weight>0) && (b.xp > 0 || b.xp === 0 && b.special && (b.randomRanks||b.bossOwner||b.eventOnly)));
    assert.ok(manifest.sprites.some(s => s.id === 'balloon.' + b.id));
  }
});
test('持续编队在入口生成，不越过屏幕边缘，受到实体预算限制', () => {
  const { Game } = require('../src/game/game');
  const { spawnFormation } = require('../src/game/factory');
  const g = new Game({ rng: () => 0.5 });
  g.world.clear();
  for (let i = 0; i < 25; i++) {
    g.run.time = i * 10; spawnFormation(g, { count: 4 });
    for (const [, e] of g.world.query('balloon')) {
      assert.ok(e.position.y + e.collider.radius < config.run.dangerY);
      assert.ok(e.position.x - e.collider.radius > 0 && e.position.x + e.collider.radius < config.width);
    }
    assert.ok(g.world.query('balloon').length <= config.stream.maxCount);
  }
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { Game } = require('../src/game/game');
const config = require('../src/config/game');
const cards = require('../src/config/upgrades');
const { eligible, affinityWeight, shotProfile, seedStage } = require('../src/game/build');
const progression = require('../src/game/progression');
const { spawnBalloon, shoot } = require('../src/game/factory');
const { damage, balloonSystem, projectileSystem } = require('../src/game/systems');
const elements = require('../src/game/elements');
function game() { const g = new Game({ rng: () => 0.5 }); g.reset(); g.world.clear(); return g; }
function take(g, id) { g.run.pending++; g.mode = 'upgrade'; g.run.choices = [id]; assert.equal(g.choose(id), true, id); }
function target(g, x, y, hp = 10) { const id = spawnBalloon(g, x, y); Object.assign(g.world.get(id).balloon, { hp, maxHp: hp, layered: false }); return id; }
const pulse = () => {};
test('前期只出现立即改变攻击的基础牌；强构筑按次数、元素与配套能力共同入池', () => {
  const g = game();
  assert.ok(cards.filter(u => eligible(u, g.run)).every(u => u.kind !== '质变' && !['power', 'learn', 'glass', 'focus'].includes(u.id)));
  take(g, 'wind'); take(g, 'fire');assert.equal(eligible(cards.find(u=>u.id==='ice'),g.run),false);take(g,'multi');
  const tornado = cards.find(u => u.id === 'tornado'); assert.equal(eligible(tornado, g.run), false);
  take(g, 'pierce'); assert.equal(eligible(tornado, g.run), true);
  assert.equal(eligible(cards.find(u => u.id === 'firestorm'), g.run), false);
  take(g, 'tornado'); assert.equal(eligible(cards.find(u => u.id === 'firestorm'), g.run), true);
  assert.equal(eligible(cards.find(u => u.id === 'inferno'), g.run), false);
  take(g, 'blast'); assert.equal(eligible(cards.find(u => u.id === 'inferno'), g.run), true);
  assert.equal(new Set(progression.draft(g)).size, 3);
});
test('流派互斥，亲和仍只加18%，不靠叠阶强推路线', () => {
  const g = game(); take(g, 'mage');
  assert.equal(eligible(cards.find(u => u.id === 'ninja'), g.run), false);
  const fire = cards.find(u => u.id === 'fire'), ice = cards.find(u => u.id === 'ice');
  assert.equal(affinityWeight(fire, g.run, cards), fire.weight * 1.18); assert.equal(affinityWeight(ice, g.run, cards), ice.weight);
  g.run.build.fire = 99; assert.equal(affinityWeight(fire, g.run, cards), fire.weight * 1.18);
});
test('忍者首选仍一击破普通球，法师首选不减射速且追击能击破另一只', () => {
  const n = game(); take(n, 'ninja'); const a = target(n, 195, 250, 1);
  const profile = shotProfile(n.run); assert.equal(profile.damage, 1); assert.ok(profile.cooldown < config.sling.cooldown);
  elements.hit(n, a, { damage: profile.damage, build: { ninja: 1 } }, damage, pulse); assert.equal(n.world.get(a), undefined);
  const g = game(); take(g, 'mage'); assert.equal(shotProfile(g.run).cooldown, config.sling.cooldown);
  const b = target(g, 195, 250, 1), c = target(g, 250, 250, 1);
  elements.hit(g, b, { damage: 1, build: { mage: 1 } }, damage, pulse); assert.equal(g.world.get(b), undefined); assert.equal(g.world.get(c), undefined);
});
test('风险收益由弹幕和操作改变；成长投资孵化精灵，不降伤害', () => {
  const g = game(); take(g, 'ninja'); take(g, 'wind'); take(g, 'fire'); take(g, 'glass');
  assert.equal(g.run.lives, 4); assert.equal(shotProfile(g.run).damage, 1);
  shoot(g, { x: 0, y: 96 }); assert.equal(g.world.query('projectile').length, 3);
  g.world.clear(); g.run.cooldown = 0; take(g, 'focus');
  assert.equal(shoot(g, { x: 0, y: 50 }), false); assert.equal(shoot(g, { x: 0, y: 96 }), true);
  assert.ok(g.world.query('projectile').every(([, e]) => e.projectile.remaining >= 4 && (e.projectile.secondary?e.projectile.blast===0:e.projectile.blast>=54)));
  take(g, 'seed'); assert.equal(seedStage(g.run), 0); assert.equal(shotProfile(g.run).damage, 1);
  g.run.popped = 20; assert.equal(seedStage(g.run), 1); g.run.popped = 40; assert.equal(seedStage(g.run), 2);
  g.world.clear(); g.run.cooldown = 0; shoot(g, { x: 0, y: 96 }); assert.equal(g.world.query('projectile').length, 5);
  g.run.lives = 1; assert.equal(eligible(cards.find(u => u.id === 'glass'), g.run), false);
});
test('护符真正抵挡漏球，消耗后20杀修复；重开清空投资和防护', () => {
  const g = game(); take(g, 'multi'); take(g, 'ice'); take(g, 'ward');
  let id = target(g, 195, g.layout.dangerY, 1); balloonSystem(g, 0.01);
  assert.equal(g.world.get(id), undefined); assert.equal(g.run.lives, 5); assert.equal(g.run.wardReady, false);
  id = target(g, 195, g.layout.dangerY, 1); balloonSystem(g, 0.01); assert.equal(g.run.lives, 4);
  for (let i = 0; i < 20; i++) damage(g, target(g, 195, 250, 1), 1);
  assert.equal(g.run.wardReady, true); g.reset(); assert.equal(g.run.wardReady, false); assert.deepEqual(g.run.seeds, []);
});
test('火在一击气球死后能传火，冰能扩散控制，风霜火无需第三张融合牌便能联动', () => {
  const g = game(), a = target(g, 195, 250, 1), b = target(g, 250, 250, 1);
  elements.hit(g, a, { damage: 1, build: { fire: 1, ice: 1, wind: 1 } }, damage, pulse);
  assert.equal(g.world.get(a), undefined); assert.ok(g.world.get(b).status.burn > 0 && g.world.get(b).status.frost > 0);
  assert.ok(g.world.get(b).position.y < 250);
  for (let i = 0; i < 190; i++) elements.step(g, 0.01, damage, pulse);
  assert.equal(g.world.get(b), undefined); assert.equal(g.run.popped, 2);
});
test('电基础只跳一敌；导电强构筑跳四敌，继承霜火且不反复击中同一目标', () => {
  for (const conduit of [0, 1]) {
    const g = game(), ids = Array.from({ length: 6 }, (_, i) => target(g, 40 + i * 52, 250, 10));
    const p = { damage: 1, build: { electric: 1, conduit, fire: 1, ice: 1 } };
    elements.hit(g, ids[0], p, damage, pulse);
    const touched = ids.filter(id => g.world.get(id).balloon.hp < 10);
    assert.equal(touched.length, conduit ? 5 : 2);
    const loss=touched.reduce((sum,id)=>sum+10-g.world.get(id).balloon.hp,0);assert.ok(Math.abs(loss-(conduit?4:2))<1e-8);
    assert.ok(touched.every(id => g.world.get(id).status.burn > 0 && g.world.get(id).status.frost > 0));
  }
});
test('冻结停住幽灵，抗性防止永冻，Boss仅附霜；碎冰是有界二次伤害', () => {
  const g = game(), id = target(g, 195, 400, 10), e = g.world.get(id);
  e.balloon.ghost = { state: 'rush' }; elements.hit(g, id, { damage: 1, build: { ice: 1, freeze: 1 } }, damage, pulse);
  const before = { ...e.position }; balloonSystem(g, 0.2); assert.deepEqual(e.position, before);
  for (let i = 0; i < 100; i++) elements.step(g, 0.01, damage);
  elements.hit(g, id, { damage: 1, build: { ice: 1, freeze: 1 } }, damage, pulse); assert.equal(e.status.frozen, 0);
  balloonSystem(g, 0.1); assert.ok(e.position.y > before.y);
  const boss = g.world.create({ position: { x: 195, y: 170 }, collider: { radius: 50 }, boss: { hp: 50, maxHp: 50 } });
  elements.hit(g, boss, { damage: 1, build: { ice: 1, freeze: 1 } }, damage, pulse); assert.equal(g.world.get(boss).status.frozen, undefined);
  const s = game(), a = target(s, 195, 250, 1), b = target(s, 230, 250, 1), c = target(s, 265, 250, 1);
  elements.hit(s, a, { damage: 1, build: { ice: 1, freeze: 1 } }, damage, pulse);
  assert.equal(s.world.get(b), undefined); assert.ok(s.world.get(c)); // 碎冰不再递归裂爆。
});
test('龙卷与火场真实驻留，近场合并、远场受限并随暂停冻结', () => {
  for (const kind of ['tornado', 'inferno', 'firestorm']) {
    const g = game(), b = { [kind]: 1, ...(kind === 'tornado' ? { wind: 1 } : { fire: 1 }) };
    for (let i = 0; i < 10; i++) elements.hit(g, target(g, 50 + i * 30, 200 + i * 32, 1), { damage: 1, build: b }, damage, pulse);
    assert.ok(g.world.query('field').length <= config.limits.fields);
    const center = g.world.query('field')[0][1].position, id = target(g, center.x + 15, center.y + 10, 10);
    const f = g.world.query('field')[0][1].field, life = f.life; g.pause(); g.update(1); assert.equal(f.life, life);
    for (let i = 0; i < 250; i++) elements.step(g, 0.01, damage);
    assert.equal(g.world.query('field').length, 0); assert.ok(!g.world.get(id) || g.world.get(id).balloon.hp < 10);
  }
});
test('陨星和千刃改变弹幕覆盖，伴射全伤害且元素快照独立；银针弹无重力', () => {
  const g = game(); take(g, 'mage'); take(g, 'fire'); take(g, 'multi'); take(g, 'meteor');
  g.run.shots = 2; shoot(g, { x: 0, y: 96 }); const shots = g.world.query('projectile');
  assert.equal(shots.filter(([, e]) => e.projectile.meteor).length, 1); assert.equal(shots[1][1].projectile.blast, 78);
  take(g, 'ice'); assert.equal(shots[0][1].projectile.build.ice, undefined);
  const n = game(); take(n, 'ninja'); take(n, 'wind'); take(n, 'speed'); take(n, 'thousand'); n.run.shots = 2; shoot(n, { x: 0, y: 96 });
  const blades = n.world.query('projectile').map(([, e]) => e); assert.equal(blades.length, 3); assert.ok(blades.every(e => e.projectile.damage === 1));
  const vy = blades[0].velocity.y; projectileSystem(n, 0.01); assert.equal(blades[0].velocity.y, vy);
});
test('追击、爆破共享每弹八次预算，继承状态但不产生递归追击或驻留场', () => {
  const g = game(), ids = Array.from({ length: 20 }, (_, i) => target(g, 180 + i % 4 * 8, 220 + Math.floor(i / 4) * 8, 100));
  const p = { damage: 1, build: { mage: 1, electric: 1, conduit: 1, fire: 1, ice: 1, freeze: 1, steam: 1, firestorm: 1 } };
  elements.hit(g, ids[0], p, damage, pulse);
  for (const id of ids) elements.secondary(g, id, p, damage);
  assert.equal(p.proc.remaining, 0); assert.equal(g.world.query('field').length, 1);
  assert.ok(ids.reduce((sum, id) => sum + 100 - g.world.get(id).balloon.hp, 0) <= 9 + 1e-8);
});
test('选卡动画阻止重复确认、冻结战场、后台停住且结算只发生一次', () => {
  const g = game(); g.mode = 'upgrade'; g.run.pending = 1; g.run.choices = ['mage', 'ninja', 'ice'];
  assert.equal(g.selectUpgrade('mage'), true); assert.equal(g.selectUpgrade('ninja'), false);
  for (let i = 0; i < 4; i++) g.update(0.05); assert.equal(g.run.time, 0); assert.equal(g.run.build.mage, undefined);
  g.suspended = true; const time = g.upgradeSelection.time; g.update(1); assert.equal(g.upgradeSelection.time, time);
  g.suspended = false; for (let i = 0; i < 4; i++) g.update(0.05);
  assert.equal(g.run.build.mage, 1); assert.equal(g.run.pending, 0); assert.equal(g.upgradeSelection, null);
  assert.equal(g.sounds.filter(s => s.id === 'choose').length, 1);
});

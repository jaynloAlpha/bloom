const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../src/config/game');
const visual = require('../src/config/visuals');
const upgrades = require('../src/config/upgrades');
const { Game } = require('../src/game/game');
const { shoot } = require('../src/game/factory');
const { damage, effectSystem } = require('../src/game/systems');
const { Renderer } = require('../src/render/renderer');
const { orbiters } = require('../src/render/projectile-fx');
test('纸纹只构建一次，离屏画布或 pattern 不可用时可安全降级', () => {
  const context = new Proxy({ createPattern: () => ({}) }, { get: (o, k) => k in o ? o[k] : () => {} });
  const canvas = { getContext: () => context }; let layers = 0;
  const renderer = new Renderer(canvas, () => { layers++; return { getContext: () => context }; });
  const g = new Game({ rng: () => 0.5 }); g.reset();
  renderer.resize({ width: 390, height: 844, top: 0, bottom: 0, dpr: 1 });
  for (let i = 0; i < 10; i++) renderer.draw(g, 0.016);
  renderer.resize({ width: 320, height: 568, top: 0, bottom: 0, dpr: 1 });
  assert.equal(layers, 1); assert.ok(renderer.paperPattern);
  const fallback = new Renderer(canvas, () => { throw new Error('offscreen unavailable'); });
  assert.equal(fallback.paperPattern, null);
  context.createPattern = () => { throw new Error('pattern unavailable'); };
  assert.doesNotThrow(() => new Renderer(canvas, () => ({ getContext: () => context })));
});
test('飞行中的弹丸保留发射时的 build 外观，后续升级不回写', () => {
  const g = new Game({ rng: () => 0.5 }); g.reset(); g.run.build.multi = 1;
  shoot(g, { x: 0, y: config.sling.maxPull });
  const e = g.world.query('projectile')[0][1]; g.run.build.multi = 2; g.run.build.blast = 1;
  assert.deepEqual(e.appearance.build, { multi: 1 }); assert.equal(e.collider.radius, 6);
  assert.ok(orbiters(e.appearance.build).every(n => n.id === 'multi'));
});
test('构筑视觉优先元素且受卫星上限控制，绘制不消耗玩法随机数', () => {
  const build = Object.fromEntries(upgrades.map(u => [u.id, 99]));
  const nodes = orbiters(build);
  assert.ok(nodes.some(n => n.id === 'fire') && nodes.some(n => n.id === 'ice'));
  assert.ok(new Set(nodes.map(n => n.id)).size >= 3);
  assert.ok(nodes.length <= visual.projectile.maxSatellites);
  let calls = 0;
  const g = new Game({ rng: () => { calls++; return 0.5; } }); g.reset(); g.run.build = build;
  const texts = [], context = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'fillText' ? text => texts.push(text) : () => {} });
  const renderer = new Renderer({ getContext: () => context });
  renderer.resize({ width: 390, height: 844, top: 0, bottom: 0, dpr: 1 });
  const before = calls; renderer.draw(g, 0.016); assert.equal(calls, before);
  assert.deepEqual(texts, ['Lv.1', '0', '0:00', '0']);
  g.pause(); const t = renderer.time; renderer.draw(g, 0.02); assert.equal(renderer.time, t);
});
test('组合弹丸同时绘出霜火风电，不因职业或单一优先级覆盖', () => {
  const spells = require('../src/render/spell-art');
  const strokes = new Set(), fills = new Set();
  const context = new Proxy({ globalAlpha: 1 }, { get: (o, k) => k in o ? o[k] : k === 'stroke' ? () => strokes.add(o.strokeStyle) : k === 'fill' ? () => fills.add(o.fillStyle) : () => {} });
  const r = new Renderer({ getContext: () => context });
  spells.projectileAura(r, { ninja: 1, fire: 1, ice: 1, wind: 1, electric: 1 }, 6, 0.3, { x: 0, y: -900 });
  assert.ok(fills.has('#DA783C') && fills.has('#C3F4F4'));
  assert.ok(fills.has('#86C9C1') && strokes.has('#F9E492'));
});
test('命中波纹受上限约束并能彻底清理，满拉弹丸留在屏幕内', () => {
  const g = new Game({ rng: () => 0.5 }); g.reset();
  for (const [id] of g.world.query('balloon')) damage(g, id, 100);
  assert.ok(g.world.query('pulse').length > 0 && g.world.query('pulse').length <= config.limits.pulses);
  effectSystem(g, 1); assert.equal(g.world.query('pulse').length, 0);
  assert.ok(config.sling.y + config.sling.maxPull + visual.projectile.loadedRadius < config.height);
});
test('短屏占满宽度、弹弓贴底；缩放保留气球进度且面板热区对齐', () => {
  const context = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => {} });
  const renderer = new Renderer({ getContext: () => context });
  const g = new Game({ rng: () => 0.5 }); g.reset();
  for (const [width, height, top, bottom] of [[320, 568, 8, 8], [390, 844, 54, 34], [430, 932, 8, 8]]) {
    renderer.resize({ width, height, top, bottom, dpr: 1 }); g.resize(renderer.height);
    assert.ok(Math.abs(renderer.offsetX) < 1e-8); assert.equal(renderer.scale, width / config.width);
    assert.ok(Math.abs(g.layout.height - g.layout.slingY - 138) < 1e-8);
    for (const [, e] of g.world.query('balloon')) assert.ok(e.position.y + e.collider.radius < g.layout.dangerY);
    g.run.pending = 1; g.run.choices = ['multi', 'pierce', 'blast']; g.mode = 'upgrade'; renderer.draw(g);
    const action = renderer.actions.find(a => a.action === 'upgrade:multi'), rawX = (action.x + 10) * renderer.scale + renderer.offsetX;
    const rawY = (action.y + 10) * renderer.scale + renderer.offsetY, logical = renderer.toLogical(rawX, rawY);
    assert.equal(renderer.actionAt(logical.x, logical.y), 'upgrade:multi');
  }
  g.mode = 'running'; const [, e] = g.world.query('balloon')[0];
  e.position.y = g.layout.dangerY - e.collider.radius - 1;
  g.resize(600); assert.ok(e.position.y + e.collider.radius < g.layout.dangerY);
  g.reset(); for (const [, b] of g.world.query('balloon')) assert.ok(b.position.y + b.collider.radius < g.layout.dangerY);
});

test('三张横向卡牌的选择与详情热区互斥，详情冻结世界并保留候选项', () => {
  const context = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => {} });
  const renderer = new Renderer({ getContext: () => context });
  const g = new Game(); g.reset(); g.mode = 'upgrade'; g.run.pending = 1; g.run.choices = ['multi', 'bounce', 'speed'];
  for (const height of [600, 844, 1100]) {
    renderer.resize({ width: 390, height, dpr: 1 }); renderer.draw(g);
    const cards = renderer.actions.filter(a => a.action.startsWith('upgrade:'));
    assert.equal(cards.length, 3); assert.ok(cards.every(a => a.y === cards[0].y));
    assert.ok(cards[0].x + cards[0].w < cards[1].x);
    assert.ok(renderer.actions.every(a => a.x >= 0 && a.x + a.w <= 390 && a.y >= 0 && a.y + a.h <= height));
    const more = renderer.actions.find(a => a.action === 'detail:bounce');
    assert.equal(renderer.actionAt(more.x + more.w / 2, more.y + more.h / 2), 'detail:bounce');
    g.inspectUpgrade('bounce'); const time = g.run.time; g.update(1); renderer.draw(g);
    assert.equal(g.run.time, time); assert.deepEqual(g.run.choices, ['multi', 'bounce', 'speed']);
    assert.deepEqual(renderer.actions.map(a => a.action), ['detail-close']);
    g.upgradeDetail = null;
  }
  g.inspectUpgrade('multi'); g.choose('multi'); assert.equal(g.upgradeDetail, null); assert.equal(g.run.build.multi, 1);
});

test('iPad竖横屏及分屏按可用高度放大，卡片和暂停热区位于可见舞台内',()=>{
  const ctx=new Proxy({}, {get:(o,k)=>k in o?o[k]:()=>{}}),r=new Renderer({getContext:()=>ctx}),g=new Game();
  for(const [width,height]of [[768,1024],[820,1180],[1024,1366],[1180,820],[507,1024]]){
    r.resize({width,height,top:56,bottom:20,dpr:2});g.resize(r.height,r.pullGain);
    assert.ok(r.height>=600-1e-8);assert.ok(g.layout.dangerY>=452-1e-8);
    assert.ok(Math.abs(r.height*r.scale-(height-76))<1e-8);
    assert.ok(r.scale>=Math.min(width/390,(height-76)/760));
    for(const mode of ['paused','upgrade']){
      g.mode=mode;g.run.choices=['firestorm','glass','seed'];r.draw(g);
      for(const a of r.actions){
        assert.ok(a.x>=0&&a.x+a.w<=390&&a.y>=0&&a.y+a.h<=r.height);
        const p=r.toLogical(r.offsetX+(a.x+a.w/2)*r.scale,r.offsetY+(a.y+a.h/2)*r.scale);
        assert.equal(r.actionAt(p.x,p.y),a.action);
      }
    }
  }
});

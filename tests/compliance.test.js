const test = require('node:test');
const assert = require('node:assert/strict');
const { Renderer } = require('../src/render/renderer');
const compliance = require('../src/game/compliance');
const profile = require('../src/game/run-profile');
const config = require('../src/config/compliance');
const ui = require('../src/render/compliance-ui');

function context() {
  return new Proxy({ globalAlpha: 1, fillText() {}, fillRect() {}, measureText: t => ({ width: String(t).length * 10 }) },
    { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
}

function renderer() {
  const r = new Renderer({ getContext: () => context() });
  r.resize({ width: 390, height: 844, dpr: 1 });
  return r;
}

function gameWith(store) {
  return {
    profile: profile.clean(store),
    saveProfile(value) { store.saved = value; }
  };
}

test('默认需要同意；勾选后写入版本并落盘', () => {
  const store = {};
  const game = gameWith(store);
  assert.equal(compliance.need(game), true);

  assert.equal(compliance.toggle(game), true);
  assert.equal(compliance.need(game), false);
  assert.equal(compliance.accepted(game.profile), true);
  assert.equal(game.profile.compliance.version, config.privacy.version);
  assert.equal(store.saved.compliance.version, config.privacy.version);
});

test('取消勾选后回到未同意，且不再写存档', () => {
  const store = {};
  const game = gameWith({ compliance: { version: config.privacy.version, at: 1 } });
  assert.equal(compliance.accepted(game.profile), true);

  compliance.toggle(game);
  assert.equal(compliance.accepted(game.profile), false);
  assert.equal(compliance.need(game), true);
  assert.equal(game.profile.compliance, null);
});

test('未勾选点开始会弹出同意窗口，同意后立即开局', () => {
  const game = gameWith({});
  compliance.open(game, 'privacy', { fromStart: true });
  assert.equal(game.compliance.fromStart, true, '标记来自开始按钮');

  const r = renderer();
  r.actions = [];
  r.priority = [];
  ui.modal(r, game);
  const actions = r.priority.map(a => a.action);
  assert.ok(actions.includes('consent-accept-start'), '有「同意并开始」');
  assert.ok(actions.includes('consent-decline'), '有「暂不同意」');

  // 同意后状态写入，fromStart 由 main 用来触发开局
  assert.equal(compliance.accept(game), true);
  assert.equal(compliance.accepted(game.profile), true);
  assert.equal(game.compliance, null);
});

test('profile.clean 保留合法 compliance，丢弃损坏值', () => {
  const ok = profile.clean({ compliance: { version: 3, at: 1770000000000 } });
  assert.equal(ok.compliance.version, 3);

  const bad = profile.clean({ compliance: { version: 'x', at: -1 } });
  assert.equal(bad.compliance, null);

  assert.equal(profile.clean({}).compliance, null);
});

test('条款面板按钮进 priority，优先于底层按钮命中', () => {
  const r = renderer();
  const game = gameWith({});
  compliance.open(game, 'privacy');

  r.actions = [{ action: 'start', x: 0, y: 0, w: 390, h: 844 }];
  r.priority = [];
  ui.modal(r, game);

  assert.ok(r.priority.length >= 1, '未同意时至少有一个按钮');
  const btn = r.priority[0];
  assert.equal(r.actionAt(btn.x + btn.w / 2, btn.y + btn.h / 2), btn.action, 'priority 应该盖住整屏的 start');
});

test('已同意后条款面板只留关闭', () => {
  const r = renderer();
  const game = gameWith({ compliance: { version: config.privacy.version, at: 1 } });
  compliance.open(game, 'privacy');
  r.priority = [];
  ui.modal(r, game);
  assert.deepEqual(r.priority.map(a => a.action), ['compliance-close']);
});

test('三种条款面板都能打开，关闭后清空状态', () => {
  const game = gameWith({});
  for (const kind of ['age', 'privacy', 'terms']) {
    compliance.open(game, kind);
    assert.equal(game.compliance.kind, kind);
    compliance.close(game);
    assert.equal(game.compliance, null);
  }
});

test('首页底部勾选行与右上角适龄标都会注册热区', () => {
  const r = renderer();
  const game = gameWith({});
  r.actions = [];
  r.priority = [];
  ui.badge(r, game);
  ui.consentLine(r, game);
  const actions = r.priority.map(a => a.action);
  assert.ok(actions.includes('open-age'), '适龄标可点');
  assert.ok(actions.includes('consent-toggle'), '复选框可点');
  assert.ok(actions.includes('open-privacy'), '隐私政策可点');
  assert.ok(actions.includes('open-terms'), '用户协议可点');
});

test('长文案按宽度折行', () => {
  const r = renderer();
  const lines = ui.wrap(r, config.age.health, 10, 200);
  assert.ok(lines.length > 1, '健康忠告应折成多行');
  assert.ok(lines.every(line => line.length > 0));
  assert.equal(lines.join(''), config.age.health);
});

test('隐私政策与用户协议条款完整，且超出一屏可滚动', () => {
  for (const doc of [config.privacy, config.terms]) {
    assert.ok(doc.sections.length >= 8, doc.title + ' 章节数应 ≥ 8');
    for (const section of doc.sections) {
      assert.ok(section.h && section.h.length > 0, '章节要有标题');
      assert.ok(section.p.length > 0 && section.p.every(p => p.length > 10), '章节要有正文');
    }
  }

  const r = renderer();
  const game = gameWith({});
  compliance.open(game, 'privacy');
  ui.modal(r, game);
  assert.ok(game.compliance.maxScroll > 0, '全文应超过一屏');
  assert.ok(r.priority.some(a => a.action === 'consent-accept-start'), '未同意时提供同意按钮');
});

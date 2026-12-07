const config = require('../config/compliance');

// 同意状态保存在 profile 上，随存档一起持久化；未同意时存档写入是空操作。
function accepted(profile) {
  const c = profile && profile.compliance;
  return !!(c && Number(c.version) >= config.privacy.version);
}

function need(game) {
  return !accepted(game.profile);
}

function open(game, kind, options) {
  const k = kind === 'age' || kind === 'terms' ? kind : 'privacy';
  game.compliance = { kind: k, scroll: 0, maxScroll: 0, fromStart: !!(options && options.fromStart) };
  return game.compliance;
}

function close(game) {
  game.compliance = null;
}

function accept(game) {
  if (!game.profile) return false;
  game.profile.compliance = { version: config.privacy.version, at: Date.now() };
  if (game.saveProfile) game.saveProfile(game.profile);
  game.compliance = null;
  return true;
}

function revoke(game) {
  if (!game.profile) return false;
  game.profile.compliance = null;
  game.compliance = null;
  return true;
}

// 未勾选就点开始：由 main 弹出同意窗口（见 open 的 fromStart）。
function toggle(game) {
  return accepted(game.profile) ? revoke(game) : accept(game);
}

module.exports = { accepted, need, open, close, accept, revoke, toggle, config };

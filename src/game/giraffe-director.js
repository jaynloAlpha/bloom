const config = require('../config/game');
const { difficulty } = require('../config/difficulties');
const { spawnBalloon } = require('./factory');
const { spec } = require('./balloon-rules');
const { mouth } = require('./boss-geometry');
function emit(game, e, kind, side, toss = false) {
  if (kind === 'black-vortex' && game.world.query('balloon').filter(([, target]) => target.balloon.type === kind).length >= 2) return;
  const p = toss ? { x: e.position.x + side * 30 * (e.boss.artScale || 1), y: e.position.y + 14 } : mouth(e), d = difficulty(game);
  const x = Math.max(d.radius + 6, Math.min(config.width - d.radius - 6, p.x));
  const id = spawnBalloon(game, x, p.y + 10, spec(kind)); if (id === null) return;
  const b = game.world.get(id).balloon;
  b.launch = { x: side * (kind === 'leaf' ? 135 : 95), y: toss ? -110 : 35, life: 0.85, total: 0.85 };
}
function giraffeSystem(game, e, tempo) {
  const b = e.boss, d = difficulty(game);
  if (b.phase === 'neck-spin') {
    b.spinPreviousAngle=b.neckAngle===undefined?Math.PI/2:b.neckAngle;
    b.spinAge = (b.spinAge || 0) + tempo;
    const ramp = Math.min(1, b.spinAge / 0.45);
    if (b.phaseTime < 0.45) {
      if (!b.spinReturn) { const from = b.neckAngle === undefined ? Math.PI / 2 : b.neckAngle; b.spinReturn = { from, to: Math.ceil((from - Math.PI / 2) / (Math.PI * 2)) * Math.PI * 2 + Math.PI / 2 }; }
      const u = Math.max(0, Math.min(1, 1 - b.phaseTime / 0.45)); b.neckAngle = b.spinReturn.from + (b.spinReturn.to - b.spinReturn.from) * u * u * (3 - 2 * u);
    } else b.neckAngle = (b.neckAngle === undefined ? Math.PI / 2 : b.neckAngle) + tempo * (b.enraged ? 25 : 20) * (0.25 + 0.75 * ramp);
  }
  b.emitIn -= tempo;
  if(b.phase==='neck-spin'&&b.spinAge>1&&b.emitIn<=0&&b.emitted<(b.enraged?4:3)){
    emit(game,e,'leaf',b.emitted%2?1:-1,true);b.emitted++;b.emitIn=1.1;game.sound('release_soft');
  }
  if (b.phase === 'leaf-breath' && b.emitIn <= 0 && b.emitted < Math.max(5, Math.round((b.enraged ? 18 : 14) * d.bossCount))) {
    emit(game, e, 'leaf', Math.sin(b.emitted * 2.4)); b.emitted++; b.emitIn = 0.24; game.sound('release_soft');
  }
  if (b.phase === 'juggle' && b.emitIn <= 0 && b.emitted < Math.max(1, Math.round(3 * d.bossCount))) {
    emit(game, e, 'bullet', -1, true); emit(game, e, 'black-vortex', 1, true); b.emitted++; b.emitIn = 0.95; game.sound('gust');
  }
  if (b.phaseTime > 0) return;
  if (b.phase === 'tell') {
    b.phase = ['juggle', 'neck-spin', 'leaf-breath'][b.turn % 3];
    if (b.phase === 'neck-spin') { b.neckAngle = Math.PI / 2; b.spinPreviousAngle=b.neckAngle; b.spinAge = 0; b.spinReturn = null; }
    b.phaseTime = b.phase === 'neck-spin' ? 4.1 : b.phase === 'leaf-breath' ? 4.8 : 4.3;
    b.emitIn = b.phase==='neck-spin'?1.1:0; b.emitted = 0; game.sound('gust');
  } else if (b.phase === 'idle' || b.phase === 'enter') {
    b.turn++; b.phase = 'tell'; b.phaseTime = b.enraged ? 1.05 : 1.3; game.sound('boss_tell');
  } else { if(b.phase==='neck-spin')b.neckRelax=0.5; b.phase = 'idle'; b.phaseTime = b.enraged ? .9 : 1.4; }
}
module.exports = { giraffeSystem };

const config = require('../config/game');
const { spawnFormation, spawnBoss, spawnBalloon } = require('./factory');
const { difficulty } = require('../config/difficulties');
const { giraffeSystem } = require('./giraffe-director');
const { bearSystem } = require('./bear-director');
const {batSystem}=require('./bat-director');

function pacing(time) {
  const base = config.stream.baseSpeed;
  if (time < 12) return { name: 'intro', interval: 3.2, count: 3, speed: base };
  const t = (time - 12) % 48;
  if (t < 18) return { name: 'flow', interval: 2.6, count: 4, speed: base + 3 };
  if (t < 32) return { name: 'pressure', interval: 2.1, count: 6, speed: base + 7 };
  if (t < 40) return { name: 'breathe', interval: 3.6, count: 3, speed: base };
  return { name: 'rise', interval: 2.5, count: 5, speed: base + 5 };
}
function resumeAfterBoss(game) {
  const r = game.run;
  r.nextBossAt = r.time + (difficulty(game).bossInterval||config.stream.bossInterval);
  r.restUntil = r.time + 0.45;
  r.spawnIn = 0; r.reentryPending = true; r.recoveryUntil = r.time + 3.6;
  r.bossWarning = false;
}
function directorSystem(game, dt) {
  const r = game.run, d = difficulty(game);
  if (game.world.query('boss').length || r.time < r.restUntil) return;
  if (r.reentryPending) {
    const before = new Set(game.world.query('balloon').map(([id]) => id));
    spawnFormation(game, { count: Math.max(2, Math.round(2 * d.count)), recovery: true });
    // Start the small recovery wave visibly, instead of waiting above the HUD.
    for (const [id, e] of game.world.query('balloon')) if (!before.has(id)) {
      e.position.y = config.stream.top + 34;
      if (e.balloon.ghost) e.balloon.ghost.triggerY = Math.max(e.balloon.ghost.triggerY, e.position.y + 120);
    }
    r.reentryPending = false; r.spawnIn = 1.35 * d.interval; return;
  }
  // On a genuinely slow/failed download, keep the ordinary stream playable.
  // Start a complete warning only once this boss can really be displayed.
  if(game.bossArtReady===false&&r.time>=r.nextBossAt-config.stream.warning){
    r.nextBossAt=r.time+config.stream.warning;r.bossWarning=false;
  }
  if (game.bossArtReady!==false&&r.time >= r.nextBossAt - config.stream.warning) {
    if (!r.bossWarning) { r.bossWarning = true; game.sound('boss_warning'); }
    if (r.time >= r.nextBossAt) spawnBoss(game);
    return;
  }
  r.spawnIn -= dt;
  if (r.spawnIn > 0) return;
  const pace = pacing(r.time);
  const density = Math.min(r.endless?3:2, Math.floor(r.time / 60));
  const recovering = r.time < (r.recoveryUntil || 0);
  spawnFormation(game, { count: Math.max(1, Math.round((recovering ? 2 : pace.count + density + (pace.name === 'pressure' && r.time >= 60 ? 1 : 0)) * d.count)) });
  r.spawnIn = Math.max(r.endless?1.35:1.85, pace.interval - Math.min(0.75, density * 0.15 + r.bosses * 0.12)) * d.interval;
}
function bossBalloon(game, boss, side, ghost = false, mouth = false) {
  const p = mouth ? require('./boss-geometry').mouth(boss) : boss.position;
  const x = Math.max(28, Math.min(362, p.x + (mouth ? 0 : side * 42)));
  const rank=Math.min(5,1+Math.floor(Math.max(0,game.run.encounters-1)/4)+(mouth?(boss.boss.emitted%3===2?1:0):1));
  const id = spawnBalloon(game, x, p.y + (mouth ? 0 : side ? 10 : 39), require('./balloon-rules').rankSpec(rank), ghost);
  if (id === null) return;
  const e = game.world.get(id);
  e.balloon.launch = { x: side * 108, y: side ? 38 : 100, life: 0.65, total: 0.65 };
  if (ghost && e.balloon.ghost) { e.balloon.ghost.state = 'tell'; e.balloon.ghost.timer = difficulty(game).ghostTell; e.balloon.ghost.tellTotal=difficulty(game).ghostTell; }
}
function bossSystem(game, dt) {
  const d = difficulty(game), tempo = dt * d.bossTempo;
  for (const [id, e] of game.world.query('boss')) {
    const b = e.boss, r = game.run;
    b.stageId=id;
    if((!b.encounter&&b.phase==='enter')||b.encounter?.version===37){require('./boss-summon-encounters').step(game,e,dt);continue;}
    // New encounters own their complete warning / action / recovery graph.
    // Explicit legacy fixtures and old saved live entities may still use the
    // previous directors until their next spawn.
    if(b.encounter||b.phase==='enter'){
      require('./boss-encounters').step(game,e,dt);continue;
    }
    b.age += dt; b.phaseTime -= b.phase === 'stunned' ? dt : tempo; b.flash = Math.max(0, b.flash - dt);
    b.springTime = Math.min(1, (b.springTime === undefined ? 1 : b.springTime) + dt);
    b.suctionTail = Math.max(0, (b.suctionTail || 0) - dt);
    const off = ['blow', 'inhale', 'guard', 'stunned', 'tell'].includes(b.phase) || b.suctionTail > 0 ? 1 : 0;
    b.maskLift = (b.maskLift || 0) + (off - (b.maskLift || 0)) * Math.min(1, dt * 7);
    b.retaliate = Math.max(0, (b.retaliate || 0) - dt);
    b.reflectCooldown = Math.max(0, (b.reflectCooldown || 0) - dt);
    b.neckRelax = Math.max(0, (b.neckRelax || 0) - tempo);
    b.shieldBurst = Math.max(0, (b.shieldBurst || 0) - dt);
    b.enraged = b.hp <= b.maxHp * 0.5;
    // 吸气和眩晕时停住横移，让反弹瞄准与破盾窗口可以利用。
    if (b.phase !== 'inhale' && b.phase !== 'stunned' && !(b.kind==='bat'&&b.phase==='seal')) {
      const target = 195 + Math.sin(b.age * (b.enraged ? 1.2 : 0.8) * d.bossTempo) * (b.kind === 'giraffe' ? 48 : b.kind==='swimming-bear'?56:b.kind==='bat'?65:91);
      const slow = e.status && e.status.frost > 0 ? 0.75 : 1;
      e.position.x += (target - e.position.x) * Math.min(1, tempo * 3 * slow);
    }
    const placement=b.kind==='giraffe'?require('./boss-geometry').giraffePlacement(game.layout):null;
    if(placement)b.artScale=placement.scale;
    if(b.kind==='swimming-bear')b.artScale=Math.min(1,Math.max(.65,(game.layout.dangerY-230)/220));
    e.position.y = (placement?placement.y:b.kind==='swimming-bear'?210:b.kind==='bat'?190:174) + Math.sin(b.age * 1.35) * (placement?5:b.kind==='swimming-bear'?8:10);
    if (d.id!=='companion'&&b.age > d.bossEscape*(require('./festival-director').spec(b.kind)?1.4:1)) {
      if(b.kind==='emperor-seal'&&!r.endless)r.encounters--;
      require('./festival-stage').cleanup(game,id);game.world.destroy(id); game.loseLife({ x: e.position.x, y: game.layout.dangerY }, d.escapeLoss);
      if(game.run.seal?.source===e)require('./build-seal').clear(game,true);
      resumeAfterBoss(game);
      continue;
    }
    if(require('./festival-director').step(game,e,tempo))continue;
    require('./legacy-encore').step(game,e,dt);
    const previous=b.phase,recover=()=>require('./boss-combat').recovery(b,previous);
    if (b.kind === 'giraffe') { giraffeSystem(game, e, tempo);recover();continue; }
    if (b.kind === 'swimming-bear') { bearSystem(game,e,tempo);recover();continue; }
    if(b.kind==='bat'){if(b.phase==='stunned'){if(b.phaseTime<=0){b.phase='idle';b.phaseTime=1;}recover();continue;}batSystem(game,e,tempo);recover();continue;}
    if(b.kind==='carousel'){require('./carousel-director').skill(game,e,tempo);recover();continue;}
    if (b.phase === 'blow') {
      b.emitIn -= tempo;
      if (b.emitIn <= 0 && b.emitted < Math.max(3, Math.round((b.enraged ? 9 : 7) * d.bossCount))) {
        bossBalloon(game, e, Math.sin(b.emitted * 2.4) * 0.9, false, true);
        b.emitted++; b.emitIn = 0.34; game.sound('release_soft');
      }
    }
    if (b.swallowed > 0) {
      b.spitIn -= tempo;
      const ghosts = game.world.query('balloon').filter(([, a]) => a.balloon.ghost).length;
      if (b.spitIn <= 0 && ghosts < d.ghostLimit && game.world.query('balloon').length < d.cap) {
        bossBalloon(game, e, b.swallowed % 2 ? -0.7 : 0.7, true, true);
        b.swallowed--; b.spitIn = 0.65; game.sound('ghost');
      }
    }
    if (b.phaseTime > 0) continue;
    if (b.phase === 'tell') {
      if (b.turn % 3 === 1) {
        b.phase = 'blow'; b.phaseTime = Math.max(3.2, Math.round((b.enraged ? 9 : 7) * d.bossCount) * 0.34 + 0.45); b.emitIn = 0; b.emitted = 0; game.sound('gust');
      } else if (b.turn % 3 === 2) {
        b.phase = 'guard'; b.shield = true; b.shieldHits = 0; b.phaseTime = 4.8;
      } else { b.phase = 'inhale'; b.phaseTime = 4.2; game.sound('gust'); }
    } else if (b.phase === 'idle' || b.phase === 'enter') {
      b.turn++; b.phase = 'tell'; b.phaseTime = b.enraged ? 0.9 : 1.15;
      if (b.turn % 3 === 2) b.shieldHits = 0;
      game.sound('boss_tell');
    } else {
      b.shield = false; b.phase = 'idle'; b.phaseTime = b.enraged ? .85 : 1.3;
    }
    recover();
  }
}
module.exports = { directorSystem, bossSystem, pacing, bossBalloon, resumeAfterBoss };

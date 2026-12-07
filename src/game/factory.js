const config = require('../config/game');
const log = require('../core/log');
const types = require('../config/balloons');
const { weighted } = require('../core/math');
const { shotProfile } = require('./build');
const { difficulty } = require('../config/difficulties');
const balloonRules = require('./balloon-rules');
function spawnBalloon(game, x, y, type = types[0], ghost = false) {
  if(type.artPending)type=balloonRules.rankSpec(type.downRank);
  const d = difficulty(game);
  if (game.world.query('balloon').length >= d.cap) return null;
  const special = ghost && game.world.query('balloon').filter(([, e]) => e.balloon.ghost).length < d.ghostLimit;
  if (special) type = types[0];
  const edge=require('./enemy-shapes').shape({balloon:{type:type.id},collider:{radius:d.radius}}).rx;
  x=Math.max(edge+1,Math.min(config.width-edge-1,x));
  const id = game.world.create({ position: { x, y }, balloon: { type: type.id, color: type.color, rank: type.rank, layered: true, hp: type.hp, maxHp: type.hp, xp: type.xp, age: 0,
    phase: game.rng() * Math.PI * 2, baseX: x, ...(special ? { ghost: { state: 'disguised', timer: 0, triggerY: config.stream.top + (game.layout.dangerY - config.stream.top) * 0.48 } } : {}) }, collider: { radius: d.radius } });
  if(!special)balloonRules.assign(game.world.get(id).balloon,game.difficultyId);
  return id;
}
function spawnFormation(game, options = {}) {
  const r = game.run, opening = !!options.opening, d = difficulty(game);
  const count = opening ? Math.max(3, Math.round(5 * d.count)) : options.count || 3;
  const pool = balloonRules.pool(r,game.difficultyId);
  const ghosts = game.world.query('balloon').filter(([, e]) => e.balloon.ghost).length;
  r.formation++;
  const created=[];
  for (let i = 0; i < count; i++) {
    const x = 48 + i * 294 / Math.max(1, count - 1) + (opening ? 0 : Math.sin(r.formation * 1.7) * 12);
    const y = opening ? 134 + (i % 2) * 47 : config.stream.spawnY - (i % 2) * 24;
    const ghost = !opening && !options.recovery && r.time >= d.ghostAfter && r.formation % 3 === 0 && i === count - 1 && ghosts < d.ghostLimit;
    const id=spawnBalloon(game, x, y, weighted(pool, game.rng), ghost);if(id!==null)created.push(id);
  }
  if(!opening&&!options.recovery)require('./encounters').markFormation(game,created);
}
function spawnBoss(game) {
  const r = game.run; if (game.world.query('boss').length) return;
  r.encounters++; r.bossWarning = false;
  const kinds=require('../config/bosses'),previous=r.encounters-1,index=previous%kinds.length,cycle=Math.floor(previous/kinds.length);
  // Ability ranks are finite. Repeat encounters grow from their own first
  // appearance, approaching twice that health rather than an endless square.
  const festival=require('./festival-director').spec(kinds[index]);
  const baseHp=require('../config/boss-designs').designs[kinds[index]].hp*(2-Math.exp(-cycle)),hp=Math.round(baseHp*difficulty(game).bossHp);
  const kind=kinds[index],giraffe=kind==='giraffe';
    const placement=giraffe?require('./boss-geometry').giraffePlacement(game.layout):null;
    const actorId=game.world.create({ position: { x: 195, y: placement?placement.y:165 }, collider: { radius: giraffe ? 37 : 50 },
    boss: { kind, baseHp, hp, maxHp: hp, age: 0, phase: 'enter', phaseTime: 1.4, turn: 0, enraged: false, flash: 0, shield: false, maskLift: 0, springTime: 1,
        shieldHits: 0, shieldBurst: 0, retaliate: 0, emitIn: 0, emitted: 0, swallowed: 0, spitIn: 0, ...(placement?{artScale:placement.scale}:{}) } });
  game.world.get(actorId).boss.stageId=actorId;
  game.sound('boss_arrive');
}
function shoot(game, pull,meta={}) {
  if(Math.hypot(pull.x,pull.y)>=difficulty(game).minPull&&pull.y>0)pull=require('./companion').steer(game,pull);
  const r = game.run,active=require('./build-seal').effective(r), s = { ...config.sling, x:game.slingX,y: game.layout.slingY };
  const power = Math.hypot(pull.x, pull.y), d = difficulty(game), assist = Math.min(d.pullPower, s.maxPull / (power || 1));
  if (game.mode !== 'running' || require('./card-expansion').frozenBow(game) || r.cooldown > 0 || power < d.minPull || pull.y <= 0) {
    log.trace('shoot', 'rejected power=' + power.toFixed(1),
      'cd=' + r.cooldown.toFixed(2), 'mode=' + game.mode, 'pullY=' + pull.y.toFixed(1));
    return false;
  }
  const charge = Math.min(1, power * assist / s.maxPull), profile = shotProfile(r, charge);
  if (active.build.focus && !profile.focused) return false;
  if(r.active.nextShot){const k=require('./special-relics'),bonus=k.shot(game,meta,charge),armedCount=r.active.nextShot==='frost-volley'?5:r.active.nextShot==='bomb-volley'?0:1;if(bonus.circle&&!require('./orbit-burst').canStart(game,armedCount))return false;game.relicCastScale=bonus.manual&&k.kind(game)?1.35:0;let fired;try{fired=require('./card-expansion').onShot(game,pull);}finally{game.relicCastScale=0;}if(fired){if(bonus.circle)require('./orbit-burst').start(game,pull,profile,bonus,charge,assist,true);k.afterShot(game,bonus);}return fired;}
  if(require('./festival-stage').rules(game).full&&charge<.88)return false;
  const {baseCount,third,suppressCadence,normalCount,glassAt,seedAt}=require('./sling-volley').layout(game,profile);
  const relic=require('./special-relics').shot(game,meta,charge),count=normalCount+relic.extra;
  if(relic.circle){if(!require('./orbit-burst').start(game,pull,profile,relic,charge,assist))return false;require('./abilities').releaseStars(game,charge);require('./abilities').queueReplay(game,charge,profile);r.shots++;r.skinPulseAge=0;r.cooldown=profile.cooldown*(require('./festival-stage').rules(game).slow?1.2:1);require('./special-relics').afterShot(game,relic);game.sound('release',charge);return true;}
  if (game.world.query('projectile').length + count > config.limits.projectiles) {
    log.warn('shoot', '弹丸数量达到上限，本次发射被丢弃');
    return false;
  }
  const cast={fieldReady:true,mirrorUsed:false};
  require('./depth-support').prepare(game,cast,charge,profile,third);
  for (let i = 0; i < count; i++) {
    const extra = i >= baseCount, meteor = !!(active.build.meteor && third&&!suppressCadence && i === Math.floor(baseCount / 2));
    const circle=i>=normalCount,companion=circle||i>=seedAt||active.build.glass&&i>=glassAt,glass=companion&&i<seedAt,scale=(circle?.2:companion?(glass?.45:.35):1)*(relic.circle&&!circle&&i===Math.floor(baseCount/2)?.2:1);
    const wing = i - baseCount, spread = circle?(Math.floor(baseCount/2)-(baseCount-1)/2)*.11+[-.008,-.004,.004,.008][i-normalCount]:extra ? (wing % 2 ? 1 : -1) * (0.2 + Math.floor(wing / 2) * 0.1) : (i - (baseCount - 1) / 2) * 0.11;
    const vx = -pull.x * s.speed * profile.speed * assist*relic.speed, vy = -pull.y * s.speed * profile.speed * assist*relic.speed;
    game.world.create({ position: { x: s.x, y: s.y }, velocity: { x: vx * Math.cos(spread) - vy * Math.sin(spread), y: vx * Math.sin(spread) + vy * Math.cos(spread) },
        projectile: { damage: profile.damage * (game.rng() < active.stats.crit ? 2 : 1)*scale*relic.damage, relic,charge,secondary:!!companion,life:relic.form==='soft'?3.6:2.4,companionKind:circle?'orbit':companion?(glass?'glass':'seed'):null,
        remaining: 1 + profile.pierce+relic.pierce+(i===Math.floor(baseCount/2)?cast.stringReturn||0:0), bounce: Math.max(active.stats.bounce,d.id==='companion'&&game.world.query('boss').some(([,e])=>require('./boss-geometry').inhaling(e.boss))?1:0)+relic.bounce, blast: companion?0:Math.max(meteor ? 78 : profile.focused ? 54 : 0, active.stats.blast),
        build: companion?{fire:profile.build.fire,ice:profile.build.ice,freeze:profile.build.freeze}:profile.build, meteor, extra,fusion:active.build.thousand&&third&&!suppressCadence&&extra&&i<baseCount+2?'thousand':null, hit: new Set(), age: 0, cast,returnAt:cast.quick?.45:.75,homing:!extra&&(active.build.multi>=3&&charge>=.88&&(i===0||i===baseCount-1)||cast.fixed&&i===Math.floor(baseCount/2)),returnHits:1+profile.pierce,returnX:s.x,returnY:s.y,proc: { remaining: companion?1+profile.pierce:extra?3:8, fieldReady: !companion } },
        appearance: { build: { ...profile.build },relicForm:relic.form, phase: i * 2.4, meteor, extra,skin:r.skin,skinFeatured:i===Math.floor(baseCount/2),fusion:active.build.thousand&&third&&!suppressCadence&&extra&&i<baseCount+2?'thousand':null }, collider: { radius: meteor ? 10 : 6 } });
  }
  if(r.active.nextWake){
    const shot=game.world.query('projectile').filter(([,e])=>e.projectile.cast===cast)[Math.floor(baseCount/2)];
    if(shot&&require('./active-cards').effect(game,'shock-trail',{source:shot[0],points:[{...shot[1].position}],life:3})!==null)r.active.nextWake=false;
  }
  require('./abilities').releaseStars(game,charge);
  require('./abilities').queueReplay(game,charge,profile);
  r.shots++;r.skinPulseAge=0; r.cooldown = profile.cooldown*(require('./festival-stage').rules(game).slow?1.2:1);
  require('./special-relics').afterShot(game,relic);
  game.sound('release', charge);
  log.debug('shoot', 'power=' + power.toFixed(1), 'count=' + count,
    'damage=' + (r.stats.damage * (1 + r.stats.crit)).toFixed(2), 'shots=' + r.shots);
  return true;
}
module.exports = { spawnBalloon, spawnFormation, spawnBoss, shoot };

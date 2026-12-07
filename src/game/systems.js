const config = require('../config/game');
const log = require('../core/log');
const progression = require('./progression');
const { directorSystem, bossSystem, pacing, bossBalloon, resumeAfterBoss } = require('./director');
const theme = require('../config/theme');
const elements = require('./elements');
const { difficulty } = require('../config/difficulties');
const balloonRules = require('./balloon-rules');
const balloonBalance = require('../config/balloon-balance');
const { spawnBalloon } = require('./factory');
const bossGeometry = require('./boss-geometry');
function pulse(game, position, radius, color, kind = 'shock', angle = 0) {
  if (game.world.query('pulse').length >= config.limits.pulses) return;
  const duration = kind === 'pop' ? 0.4 : ['fire', 'ice', 'wind', 'steam', 'meteor', 'arcane', 'slash'].includes(kind) ? 0.45 : 0.32;
  game.world.create({ position: { ...position }, pulse: { radius, color, kind, angle, life: duration, total: duration } });
}
function particles(game, position, color, direct = true) {
  const upgrades = Object.values(game.run.build).reduce((sum, level) => sum + level, 0);
  const space = Math.max(0, config.limits.particles - game.world.query('particle').length);
  for (let i = 0; i < Math.min(direct ? 3 + Math.min(5, upgrades) : 2, space); i++) {
    const angle = game.rng() * Math.PI * 2, speed = 40 + game.rng() * 120;
    game.world.create({ position: { ...position }, velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed }, particle: { life: 0.55, total: 0.55, color, radius: 2 + game.rng() * 3 } });
  }
}
function swallow(game, target, position) {
  const b = target.boss;
  if (!(b.swallowed > 0)) b.spitIn = 0.48;
  b.swallowed = Math.min(2, (b.swallowed || 0) + 1); b.flash = 0.1;
  pulse(game, position, 18, '#A8C6BB', 'wind'); game.sound('ghost_tell');
}
function captureProjectile(projectile,bossId,target,position){
  const mouth=bossGeometry.mouth(target),dx=position.x-mouth.x,dy=position.y-mouth.y;
  target.boss.suctionTail=.42;
  projectile.capture={boss:bossId,age:0,total:.36,angle:Math.atan2(dy,dx),radius:Math.max(8,Math.hypot(dx,dy))};
}
function damage(game, id, amount, charge = 0, direct = true, context,alreadyScaled=false) {
  const entity = game.world.get(id);
  if (!entity) return;
  if(entity.balloon?.cashier){require('./special-relics').cashHit(game,id,entity,context,direct);return;}
  if(entity.stageProp){require('./festival-stage').hitProp(game,id,amount,charge,direct,context);return;}
  if(entity.decoy){require('./card-expansion').decoyHit(game,entity);return;}
  if(!alreadyScaled)amount*=require('./relic-effects').multiplier(game.run);
  if (entity.boss) {
    amount=require('./boss-encounters').bodyBudget(entity,amount,context);if(amount<=0)return;
    const b = entity.boss, d = difficulty(game),stageScale=require('./festival-stage').multiplier(entity,direct);if(!stageScale)return;
    if(b.kind==='carousel'&&direct&&!b.encounter)require('./carousel-director').hit(game,entity,charge);
    if (b.shield && direct) {
      b.shieldHits = (b.shieldHits || 0) + 1;
      if (!(b.retaliate > 0)) {
        bossBalloon(game, entity, -1); bossBalloon(game, entity, 1);
        b.retaliate = 0.65 / d.bossTempo; game.sound('release_mid');
      }
    }
    if (b.shield && direct && (charge >= d.shieldCharge || b.shieldHits >= d.shieldHits)) {
      b.shield = false; b.phase = 'stunned'; b.phaseTime = 1.7;
      b.shieldBurst = 0.65;
      game.sound('shield_break'); pulse(game, entity.position, 59, '#83C8E8');
    }
    const combatScale=b.encounter?1:require('./boss-combat').multiplier(b,direct);
    const precise=b.encounter&&context?.contactPart==='head'&&b.kind==='giraffe'?1.3:1;
    b.hp -= require('./companion').bossDamage(game,b,amount * stageScale * (b.shield ? 0.3 : 1)*combatScale*precise,direct);
    if(direct)b.flash = 0.08;
    if(!b.encounter&&direct&&charge>=.85&&game.run.seal?.source===entity&&game.run.time-(b.lastCageChargeAt??-Infinity)>.25){
      b.lastCageChargeAt=game.run.time;b.cageHits=(b.cageHits||0)+1;
      const needed=d.id==='companion'?2:d.id==='carnival'?4:3;
      if(b.cageHits>=needed){
        require('./build-seal').clear(game);b.phase='stunned';b.phaseTime=1.5;
        // A successful mechanical counter pays off for control/area builds as
        // well as raw damage builds. Once per seal, not once per spread pellet.
        b.hp-=b.maxHp*require('../config/combat').sealBreakFraction;
        game.sound('shield_break');pulse(game,entity.position,59,'#DCC395','ward');
      }
    }
    if (direct) b.springTime = 0;
    if (b.hp <= 0) {
      require('./special-relics').bossDefeated(game,id);
      if(b.encounter?.version===37)require('./boss-summon-balloons').cleanup(game,entity);
      require('./festival-stage').cleanup(game,id);
      require('./boss-outro').begin(game,entity);
      game.world.destroy(id); game.run.bosses++; game.run.score += 1500;
      if(b.kind==='emperor-seal')game.run.finalDefeated=true;
      if(game.run.seal?.source===entity)require('./build-seal').clear(game);
      if(game.run.downburst?.source===entity)game.run.downburst=null;
      resumeAfterBoss(game);
      progression.addXp(game, 12); pulse(game, entity.position, 75, theme.yellow);
      game.sound('boss_defeat'); if(direct)game.hitFeedback = true;
    } else if(direct)game.sound('boss_hit');
    return;
  }
  if (!entity.balloon) return;
  const b = entity.balloon, before = b.hp, oldType=b.type;
  if(b.summon){amount=require('./boss-summon-balloons').absorb(game,entity,amount,direct);const owner=game.world.get(b.summon.owner);if(direct&&owner&&game.difficultyId==='companion')require('./boss-encounters').hurt(game,owner,amount*.25,context,true,charge);if(!game.world.get(id))return;}
  amount*=require('./festival-enemies').multiplier(game,entity,charge,direct);
  if(!b.coinSurprise)amount=require('./companion').balloonDamage(game,b,amount,direct);
  b.hp -= amount;
  if (b.hp < 1e-8) b.hp = 0;
  if(b.coinSurprise&&b.hp<=0){game.world.destroy(id);require('./special-relics').goldBroken(game,entity);game.hitFeedback=true;return;}
  const type=balloonRules.splitAt(b,b.hp),split=!!type;
  if (b.hp > 0 && !split) {
    if(direct){b.shellFlash=.11;game.hitFeedback=true;game.sound('boss_hit',.35);}
    if (b.layered && !b.ghost && !balloonRules.spec(b.type).special && balloonRules.fromHp(b.hp,b).id!==oldType) {
      const broken=balloonRules.crossed(b,b.hp);
      const color = b.color; balloonRules.peel(b);
      progression.addXp(game,require('./companion').xpForms(game,broken,b)*balloonBalance.peelXp*(balloonBalance.xp[game.difficultyId]||1));
      if(!direct)b.shellFlash=0;
      pulse(game, entity.position, direct?24:15, color, 'pop'); game.sound('pop',direct?1:.55);
      require('./depth-combat').onBreak(game,id,entity,'peel');
    }
    return;
  }
  const { position, balloon } = entity;
  // Reward each fully broken form, including forms crossed by a large hit.
  // Partial hits do not pay XP, and ghost/special forms keep their own rules.
  if(b.layered&&!b.ghost&&!balloonRules.spec(oldType).special){
    const crossed=balloonRules.crossed(b,b.hp,split?type.rank:1);
    if(crossed>0)progression.addXp(game,require('./companion').xpForms(game,crossed,b)*balloonBalance.peelXp*(balloonBalance.xp[game.difficultyId]||1));
  }
  const reward=split?type.xp:b.layered&&!b.ghost&&!balloonRules.spec(oldType).special?balloonRules.rankSpec(1).xp:balloon.xp;
  game.world.destroy(id); game.run.popped++; game.run.score += reward * 10;
  if(b.summon)require('./boss-summon-balloons').broken(game,entity);
  if(reward>0){require('./economy').onPop(game,position);require('./special-relics').goldRoll(game,position);}
  require('./encounters').reward(game,entity);
  if (split) {
    const childType = type.randomRanks ? balloonRules.rankSpec(type.randomRanks[0]+Math.min(type.randomRanks[1]-type.randomRanks[0],Math.floor(game.rng()*(type.randomRanks[1]-type.randomRanks[0]+1)))) : balloonRules.spec(type.splitInto);
    const spill = type.randomRanks ? 0 : Math.max(0, amount - (before - balloonRules.floor(type,b)));
    for (let i = 0; i < type.splitCount; i++) {
      // 拆分只补当前预算内的后代，不积压待生成队列；容量不足的碎壳无奖励。
      const side = (i - (type.splitCount - 1) / 2), x = Math.max(30, Math.min(360, position.x + side * 30));
      const child = spawnBalloon(game, x, Math.max(config.stream.top, position.y - 14), childType);
      if (child === null) continue;
      const next = game.world.get(child); next.balloon.launch = { x: side * 110, y: -55, life: 0.42, total: 0.42 };
      if (entity.status) next.status = require('./depth-combat').splitStatus(entity.status);
      if (spill > 0) damage(game, child, spill / type.splitCount, 0, false,undefined,true);
    }
  }
  require('./depth-combat').onBreak(game,id,entity,'destroy');
  if (require('./build-seal').has(game.run,'ward') && game.run.popped - game.run.wardStart >= 20) { game.run.wardReady = true; game.run.wardStart = game.run.popped; }
  if ((game.run.seeds || []).some(start => [20, 40].includes(game.run.popped - start))) {
    game.sound('charge_ready'); pulse(game, { x: game.slingX, y: game.layout.slingY }, 32, '#9AB56B', 'growth');
  }
  log.trace('pop', balloon.type, 'score=' + game.run.score, 'popped=' + game.run.popped,
    'at=' + Math.round(position.x) + ',' + Math.round(position.y));
  progression.addXp(game, reward*(balloonBalance.xp[game.difficultyId]||1));
  if(reward>0)require('./active-cards').onPop(game,position);
  particles(game, position, balloon.color,direct);
  pulse(game, position, direct?33:22, balloon.color, 'pop');
  game.sound('pop',direct?1:.55);
  if (game.feedback.length < config.limits.feedback) game.feedback.push({ ...position, life: 0.8 });
  if(direct)game.hitFeedback = true;
}
function balloonSystem(game, dt) {
  const r = game.run, d = difficulty(game);
  require('./boss-summon-balloons').lanes(game,dt);
  const speed = Math.min(config.stream.maxSpeed, pacing(r.time).speed + r.bosses * 1.2) * d.speed;
  for (const [id, e] of game.world.query('balloon', 'position')) {
    if(require('./festival-stage').rules(game).stasis)continue;
    const b = e.balloon; b.age = (b.age || 0) + dt; b.shellFlash = Math.max(0, (b.shellFlash || 0) - dt);b.converted=Math.max(0,(b.converted||0)-dt);
    if(require('./special-relics').moveBalloon(game,id,e,dt))continue;
    if(b.summon){if(b.cardHold>0)b.cardHold=Math.max(0,b.cardHold-dt);require('./boss-summon-balloons').step(game,id,e,dt);continue;}
    require('./encounters').step(game,e,dt);
    b.airBoost=Math.max(0,(b.airBoost||0)-dt);
    // 冻结暂停位置、冲刺和出场惯性；抗性计时仍在 elements.step 递减。
    if (e.status && e.status.frozen > 0) continue;
    if(b.cardHold>0){b.cardHold=Math.max(0,b.cardHold-dt);continue;}
    const ghost = e.balloon.ghost;
    if(ghost)ghost.motionAge=(ghost.motionAge||0)+dt;
    if (ghost && ghost.state === 'disguised' && e.position.y >= ghost.triggerY) {
      ghost.state = 'tell'; ghost.timer = d.ghostTell; ghost.tellTotal=d.ghostTell; game.sound('ghost_tell');
    }
    if (ghost && ghost.state === 'tell') {
      ghost.timer -= dt;
      if (ghost.timer <= 0) { ghost.state = 'rush'; ghost.timer = 0; ghost.rushAge=0; game.sound('ghost'); }
    }
    const rush = ghost && ghost.state === 'rush', type = balloonRules.spec(b.type);
    if(rush)ghost.rushAge=(ghost.rushAge||0)+dt;
    if ((b.type === 'rocket' || b.type === 'bullet') && b.age >= 0.65) b.boost = true;
    b.abilityTell = !b.boost && ['rocket', 'bullet'].includes(b.type) ? Math.max(0, 0.65 - b.age) : 0;
    const behavior=require('./enemy-abilities').step(game,e,dt);
    const ability = b.type === 'rocket' && b.boost ? 1.75 : type.speed || 1;
    const fallSpeed = rush ? d.ghostSpeed : speed * (ghost && ghost.state === 'tell' ? 0.28 : 1) * (b.abilityTell > 0 ? 0.35 : ability);
    const chilled = e.status && e.status.frost > 0 ? 1 - (0.17 + 0.08 * Math.min(3, e.status.ice)) : 1;
    const wind=game.run.downburst?.left>0?game.run.downburst.strength:0;
    e.position.y += fallSpeed * config.stream.fallRate * chilled * behavior.speed * (1+Math.max(wind,b.airBoost>0?.28:0)) * dt*(b.relicRush>0?1.25:1);
    const launch = e.balloon.launch;
    if (launch && launch.life > 0) {
      launch.life = Math.max(0, launch.life - dt);
      e.balloon.baseX = Math.max(d.radius + 6, Math.min(config.width - d.radius - 6, e.balloon.baseX + launch.x * dt * d.speed));
      e.position.y += launch.y * launch.life / launch.total * dt * d.speed * (launch.y>0?config.stream.fallRate:1);
    }
    if (b.returning && b.boost) { b.baseX += b.returning.x * dt * d.speed; e.position.y += b.returning.y * dt * d.speed * config.stream.fallRate; }
    const wave = b.type === 'saucer' ? 19 : b.type === 'leaf' ? 16 : b.type === 'black-vortex' ? 12 : b.type==='longcat'?14:b.type==='vulture'?23:b.type==='pirate'?9:rush ? 9 : 5;
    const shape=require('./enemy-shapes').shape(e),sidestep=b.type==='chick'?Math.sin(Math.min(1,Math.max(0,(b.age%3-2.1)/.55))*Math.PI)*19:0;
    e.position.x = Math.max(shape.rx + 1, Math.min(config.width - shape.rx - 1, b.baseX + Math.sin(r.time * (rush ? 5 : 1.4) + b.phase) * wave+sidestep+behavior.offset));
    if (e.position.y + shape.ry >= game.layout.dangerY) {
      game.world.destroy(id);
      if(r.active.invulnerable>0){require('./depth-professions').protectedHit(game,e.position);continue;}
      if (r.wardReady&&!r.seal?.ids.includes('ward')) { r.wardReady = false; r.wardStart = r.popped; pulse(game, e.position, 30, '#DCC395', 'ward'); game.sound('shield_break');require('./depth-professions').protectedHit(game,e.position); }
      else game.loseLife(e.position, 1, { type: b.type, color: b.color, radius: e.collider.radius });
    }
  }
}
function projectileSystem(game, dt) {
  if(require('./festival-stage').rules(game).stasis)return;
  const sonicWaves=game.world.query('sonic');
  for (const [id, e] of game.world.query('projectile', 'position', 'velocity')) {
    const p = e.projectile, radius = e.collider.radius;
    if(!require('./abilities').advance(game,id,e,dt))continue;
    const inhaler = game.world.query('boss').find(([, target]) => !target.boss.encounter&&bossGeometry.inhaling(target.boss));
    if (p.capture) {
      const boss = game.world.get(p.capture.boss); if (!boss) { game.world.destroy(id); continue; }
      const capture = p.capture, mouth = bossGeometry.mouth(boss); capture.age += dt; p.age += dt;
      const u = Math.min(1, capture.age / capture.total), angle = capture.angle + u * Math.PI * 2.4, distance = capture.radius * Math.pow(1 - u, 1.35);
      const previous = { ...e.position };
      e.position.x = mouth.x + Math.cos(angle) * distance; e.position.y = mouth.y + Math.sin(angle) * distance;
      e.velocity.x = (e.position.x - previous.x) / dt; e.velocity.y = (e.position.y - previous.y) / dt;
      p.suctionTrail = p.suctionTrail || []; p.suctionTrail.push({ ...e.position }); if (p.suctionTrail.length > 10) p.suctionTrail.shift();
      if (u >= 1) { swallow(game, boss, e.position); game.world.destroy(id); }
      continue;
    }
    if (inhaler && inhaler[1].boss.phase === 'inhale') {
      const mouth = bossGeometry.mouth(inhaler[1]), dx = mouth.x - e.position.x, dy = e.position.y - mouth.y;
      if (dy > 0 && dy < 240 && Math.abs(dx) < 28 + dy * 0.25) {
        e.velocity.x += dx * 5 * dt; e.velocity.y -= 420 * dt;
        if (dy < 110 && Math.abs(dx) < 30 && e.velocity.y < 0) {
          captureProjectile(p,inhaler[0],inhaler[1],e.position);continue;
        }
      }
    }
    if (!(p.build && p.build.speed)) e.velocity.y += config.sling.gravity * dt;
    p.age += dt;
    e.position.x = Math.max(radius, Math.min(config.width - radius, e.position.x));
    // 把侧墙反射拆成真实折线，避免高速斜射沿旧弦线误判 Boss。
    let remainingTime = dt;
    for (let segment = 0; segment < 8 && remainingTime > 0 && game.world.get(id); segment++) {
      const old = { ...e.position };
      const wallTime = e.velocity.x < 0 ? (radius - old.x) / e.velocity.x : e.velocity.x > 0 ? (config.width - radius - old.x) / e.velocity.x : Infinity;
      const reachesWall = wallTime >= 0 && wallTime <= remainingTime;
      const travel = reachesWall ? wallTime : remainingTime;
      e.position.x += e.velocity.x * travel; e.position.y += e.velocity.y * travel;
      remainingTime -= travel;
      if(sonicWaves.length&&require('./bat-director').intercept(game,e,old,e.position,sonicWaves)){game.world.destroy(id);break;}
      // 碰撞先于边界清理；按线段交点排序，穿透按飞行顺序结算。
      const hits = game.world.query('collider').filter(([, target]) => (target.balloon || target.boss || target.decoy || target.stageProp)&&(!target.balloon?.cashier||!target.balloon.cashier.accepted&&p.relic?.manual)).map(([targetId, target]) => {
        const contact = p.hit.has(targetId)||p.returnBlocked?.has(targetId) ? null : bossGeometry.contact(target, old, e.position, radius);
        return contact ? { id: targetId, ...contact } : null;
      }).filter(Boolean).sort((a, b) => a.t - b.t);
      if(require('./rogue-elements').absorb(game,e,old,e.position,hits[0]?.t??Infinity)){game.world.destroy(id);break;}
      let turnOnHit=false;
      for (const hit of hits) {
        if (!game.world.get(hit.id)) continue;
        const target = game.world.get(hit.id), pos = { ...target.position };
        if(require('./festival-stage').intercept(game,target,e)){game.world.destroy(id);break;}
        const impact = { x: old.x + (e.position.x - old.x) * hit.t, y: old.y + (e.position.y - old.y) * hit.t };
        const mouth=target.boss&&!target.boss.encounter&&target.boss.phase==='inhale'?bossGeometry.mouth(target):null;
        if (mouth && impact.y > mouth.y-3 && Math.abs(impact.x-mouth.x)<30) {
          e.position={...impact};captureProjectile(p,hit.id,target,impact);break;
        }
        const design=target.boss?.encounter;
        const spinBlock=target.boss?.kind==='giraffe'&&target.boss.phase==='neck-spin'&&['neck','head'].includes(hit.part)&&(!design||design.spinBudget>0&&design.control<=0&&hit.part==='neck');
        const pawBlock=target.boss?.kind==='swimming-bear'&&hit.part==='paw'&&!design;
        if (spinBlock||pawBlock) {
          if(design)design.spinBudget--;
          const kind=pawBlock?balloonRules.rankSpec(game.rng()<.5?6:7):balloonRules.spec('bullet');
          const reflected=spawnBalloon(game,Math.max(30,Math.min(360,impact.x)),impact.y,kind);
          if(reflected!==null){const b=game.world.get(reflected).balloon;b.age=.7;b.boost=true;b.returning={x:Math.max(-90,Math.min(90,-e.velocity.x*.18)),y:Math.max(30,Math.min(110,difficulty(game).ghostSpeed*.65))};b.converted=.45;}
          pulse(game, impact, 25, '#E4C878', 'wind'); game.sound('release_mid'); game.world.destroy(id); break;
        }
        p.hit.add(hit.id);
        p.contactPart=hit.part;
        require('./card-expansion').onProjectileHit(game,p,target);
        const hitProjectile=target.balloon?.type==='apple'&&impact.x>target.position.x+target.collider.radius*.25&&impact.y<target.position.y?{...p,damage:p.damage+1}:p;
        if(p.spell)damage(game,hit.id,p.damage,0,false,p);else if(p.secondary)elements.secondary(game,hit.id,hitProjectile,damage);else elements.hit(game, hit.id, hitProjectile, damage, pulse,Math.atan2(e.velocity.y,e.velocity.x)+Math.PI/2);
        require('./special-relics').onHit(game,p,target,pos);
        if (p.blast > 0) {
          const b = p.build || {};
          pulse(game, pos, p.blast, theme.yellow, p.meteor ? 'meteor' : b.fire ? 'fire' : b.ice ? 'ice' : 'shock');
          for (const [nearId, near] of game.world.query('collider').filter(([, target]) => target.balloon || target.boss)) {
            if (nearId !== hit.id && Math.hypot(near.position.x - pos.x, near.position.y - pos.y) <= p.blast) elements.secondary(game, nearId, p, damage);
          }
        }
        if (--p.remaining <= 0) {
          if(p.build?.boomerang&&!p.secondary&&!p.returned){e.position={...impact};require('./abilities').turn(e);remainingTime=0;turnOnHit=true;}
          else {require('./build-mastery').exhausted(game,e,impact);game.world.destroy(id);}break;
        }
      }
      if (!game.world.get(id)||p.capture||turnOnHit) break;
      if (reachesWall) {
        if (p.bounce > 0 || inhaler && !p.assistBounce) {
          if (p.bounce > 0) p.bounce--; else p.assistBounce = true;
          p.wallHits = (p.wallHits || 0) + 1; e.velocity.x *= -1;
          require('./abilities').mirror(game,e);
          require('./build-mastery').wall(game,e);
          pulse(game, e.position, 10, '#83C8E8');
        } else { require('./build-mastery').wall(game,e);game.world.destroy(id); break; }
      }
    }
    if (!game.world.get(id)) continue;
    if (e.position.y < -40 || e.position.y > game.layout.height + 20 || p.age > 7) game.world.destroy(id);
  }
}
function effectSystem(game, dt) {
  for (const [id, e] of game.world.query('pulse')) {
    e.pulse.life -= dt;
    if (e.pulse.life <= 0) game.world.destroy(id);
  }
  for (const [id, e] of game.world.query('particle')) {
    e.particle.life -= dt; e.velocity.y += 180 * dt;
    e.position.x += e.velocity.x * dt; e.position.y += e.velocity.y * dt;
    if (e.particle.life <= 0) game.world.destroy(id);
  }
  for (const f of game.feedback) { f.life -= dt; f.y -= dt * 25; }
  game.feedback = game.feedback.filter(f => f.life > 0);
}
function step(game, dt) {
  const r = game.run;
  r.time += dt; r.cooldown = Math.max(0, r.cooldown - dt);
  require('./orbit-burst').step(game,dt);
  require('./manual-bow').step(game);
  require('./companion').step(game,dt);
  require('./build-seal').step(game,dt);require('./auto-bow').step(game,dt);
  require('./abilities').step(game,dt);
  require('./active-cards').step(game,dt,damage);
  r.chargeTime = game.aim ? r.chargeTime + dt : 0;
  r.fullChargeTime=game.pullStrength()>=.88?(r.fullChargeTime||0)+dt:0;
  bossSystem(game, dt);
  require('./special-relics').step(game,dt);
  require('./festival-stage').step(game,dt);
  require('./bat-director').advanceHazards(game,dt);
  require('./scenery-director').step(game,dt);
  balloonSystem(game, dt);
  // 漏球失败优先于升级；导演和计时只在固定步更新中运行。
  if (r.lives <= 0) { game.finish('lost'); return; }
  projectileSystem(game, dt); elements.step(game, dt, damage, pulse); effectSystem(game, dt);
  progression.offer(game);
  if (game.mode !== 'running') return;
  directorSystem(game, dt);
}
module.exports = { step, damage, balloonSystem, projectileSystem, effectSystem };

const config = require('../config/game');
const combat=require('../config/combat');
const mastery=require('./build-mastery');
const colors = { fire: '#E58C46', ice: '#8EDCE1', wind: '#9DDBC0', electric: '#F0D477', arcane: '#BF9BDD', steam: '#D6B8D7',acid:'#B1C575',stone:'#CAB18C' };
function targets(game, center, radius, exclude) {
  return game.world.query('collider').filter(([id, e]) => id !== exclude && (e.balloon || e.boss || e.stageProp&&e.stageProp.role!=='locked') && Math.hypot(e.position.x - center.x, e.position.y - center.y) <= radius)
    .sort((a, b) => Math.hypot(a[1].position.x - center.x, a[1].position.y - center.y) - Math.hypot(b[1].position.x - center.x, b[1].position.y - center.y));
}
function applyStatus(e, p) {
  const b = p.build || {}, s = e.status || (e.status = {});
  if (b.fire) { s.burn = 1.8; s.burnDamage = Math.max(s.burnDamage || 0, p.damage * 0.8); s.burnTick = s.burnTick || 0.3; s.bossBurnContext=p.bossBurnContext||(p.bossBurnContext={}); }
  if (b.ice) {
    s.frost = 1.8; s.ice = 1;
    if (b.freeze && e.balloon && !(s.freezeResist > 0)) { s.frozen = Math.min(.9,p.freezeDuration||.9); s.freezeResist = 3;if(b['ice-thaw']){s.thawDamage=Math.max(s.thawDamage||0,p.damage*1.6);s.thawBuild={...b};s.thawCast=p.cast||budget(p);s.thawProc=budget(p);} }
  }
  require('./depth-combat').mark(e,p);
  return s;
}
function link(game, from, to, kind,hop=0) {
  const pulses=game.world.query('pulse');
  if(pulses.length>=config.limits.pulses){const low=pulses.find(([,e])=>!e.pulse.kind?.startsWith('link:'));if(low)game.world.destroy(low[0]);else return;}
  const delay=hop*combat.linkDelay,life=combat.linkLife+delay;
  game.world.create({ position: { ...from }, pulse: { radius: 12, color: colors[kind], kind: 'link:' + kind, to: { ...to },life,total:life,delay,duration:combat.linkLife,hop } });
}
function budget(p) { return p.proc || (p.proc = { remaining: 8, fieldReady: true }); }
// 二次命中只继承状态，不进入 hit：元素能联动，但不会再生成追击、爆破或场。
function secondary(game, id, p, damage) {
  const e = game.world.get(id), proc = budget(p);
  if (!e || proc.remaining <= 0) return false;
  proc.remaining--; applyStatus(e, {...p,secondary:true});
  if(p.fusion==='starvault')require('./fusion-feedback').emit(game,'starvault',e.position);
  damage(game, id, p.damage, 0, false,p); return true;
}
function addField(game, pos, kind, p,reborn=false) {
  const spec=combat.fields[kind],radius=spec.radius*(reborn?.7:1),life=reborn?1.1:spec.life;
  const fields = game.world.query('field');
  // 同类近场合并，不让多弹在同一帧挤掉全部旧场，也不堆叠同点伤害。
  const same = fields.find(([, e]) => e.field.kind === kind && Math.hypot(e.position.x - pos.x, e.position.y - pos.y) < radius * 0.6);
  if (same) { const f=same[1].field;f.life=Math.min(Math.max(f.life,life),Math.max(0,spec.maxLife-(f.age||0)));return; }
  if (fields.length >= config.limits.fields) game.world.destroy(fields[0][0]);
  game.world.create({ position: { ...pos }, field: { kind, radius, life, total: life, age: 0,tick:spec.tick,damage:p.damage,fuel:p.damage*spec.fuel*(reborn?.4:1),reborn,build:{...p.build},flow:p.flow,cast:p.cast||budget(p),proc:budget(p) } });
}
function hit(game, id, p, damage, pulse, heading=0) {
  const e = game.world.get(id); if (!e) return;
  const b = p.build || {}, pos = { ...e.position }, proc = budget(p), visited = new Set([id]);
  p.impactPosition=pos;
  const priorAlchemy=b.alchemist?{...e.status}:null;
  const wasFrozen=e.status&&e.status.frozen>0;
  const status = applyStatus(e, p), frozen = status.frozen > 0;
  require('./depth-support').before(game,id,p);
  require('./depth-professions').before(game,id,p,priorAlchemy);
  require('./depth-combat').before(game,id,p);
  const steam = b.fire && b.ice && !(status.steamCooldown > 0);
  if (steam) status.steamCooldown = 0.6;
  require('./festival-stage').onContact(game,id,p);
  damage(game, id, p.damage, p.charge || 0,true,p);
  const dead = !game.world.get(id);
  require('./terminal-skills').roll(game,pos,p);
  if(p.meteor||p.fusion)require('./fusion-feedback').emit(game,p.meteor?'meteor':p.fusion,pos);
  require('./rogue-elements').death(game,id,pos,p,dead,frozen,targets);
  mastery.hit(game,id,pos,p,dead,wasFrozen,targets,damage,pulse);
  require('./depth-support').payload(game,id,p);
  // 不再用单一优先级抹掉元素：职业、火、冰、风、电分别保留自己的形状。
  const kinds = [p.meteor && 'meteor', b.ninja && 'slash', b.mage && 'arcane', b.fire && 'fire', b.ice && 'ice', b.wind && 'wind', b.electric && 'electric',b.corrode&&'acid',b.stone&&'stone',b.cleric&&'ward'].filter(Boolean);
  kinds.forEach((kind, i) => pulse(game, pos, (kind === 'meteor' ? 64 : 19 + i * 4), colors[kind] || colors.arcane, kind,kind==='slash'?heading:0));
  if (b.wind&&!p.cast?.windStored&&!p.cast?.gustSpent) for (const [nearId, near] of targets(game, pos, 80, id).slice(0, 3)) {
    const s=near.status||(near.status={});
    if (near.balloon&&!(s.windRecovery>0)) {near.position.y = Math.max(config.stream.top, near.position.y - combat.windPush);s.windRecovery=combat.windRecovery;}
    if (b.fire || b.ice) applyStatus(near, p);
  }
  if (dead && (b.fire || b.ice)) {
    const near = targets(game, pos, 90, id)[0];
    if (near) { applyStatus(near[1], p); link(game, pos, near[1].position, b.fire ? 'fire' : 'ice'); }
  }
  if (b.mage) {
    const nearby=targets(game,pos,112,id),near=(b.mage>=2?mastery.urgent(nearby):nearby)[0];
    if (near && secondary(game, near[0], p, damage)) { visited.add(near[0]); link(game, pos, near[1].position, 'arcane');
      if(b.mage>=3&&!dead&&(p.charge||0)>=.88&&!game.world.get(near[0])&&mastery.spend(p,'mage-return',1,false)){if(secondary(game,id,p,damage))link(game,near[1].position,pos,'arcane');}
    }
  }
  // Concentrated full pulls give either profession a single-target action.
  // It spends the existing proc allowance, inherits states, and cannot recurse.
  if(e.boss&&!dead&&(p.charge||0)>=.88&&(b.mage||b.ninja)){
    if(secondary(game,id,{...p,damage:p.damage*.75,proc},damage))pulse(game,pos,17,b.mage?'#B79BDE':'#91C9D4',b.mage?'arcane':'slash',heading);
  }
  if (b.electric&&!p.cast?.chargeStored) {
    let origin = pos;
    const hops=b['chain-loop']?2:b['chain-relay']?5:b.conduit?4:1;
    let last=null;
    for (let i = 0; i < hops; i++) {
      const coil=b.coil&&p.wallHits>0&&!p.cast?.coilUsed;
      let available=targets(game,origin,coil?180:b['chain-relay']?175:132).filter(([nearId])=>!visited.has(nearId));
      if(b.conduit>=2){const coverage=t=>Number(!!b.fire&&t.status?.burn>0)+Number(!!b.ice&&t.status?.frost>0);available.sort((a,b2)=>coverage(a[1])-coverage(b2[1])||b2[1].position.y-a[1].position.y);}
      let near=available[0];
      if(!near&&b['chain-relay']>=2){const bridge=targets(game,origin,230).find(([key,t])=>!visited.has(key)&&(t.status?.burn>0||t.status?.frost>0));if(bridge&&mastery.spend(p,'relay-cross'))near=bridge;}
      if(!near&&b['relay-nail']){const bridge=require('./rogue-elements').bridge(game,origin,visited,targets,link);if(bridge){origin=bridge.origin;near=bridge.next;}}
      if (!near || !secondary(game, near[0], {...p,damage:p.damage*(combat.chainScale[i]??.4),proc}, damage)) break;
      if(coil&&p.cast)p.cast.coilUsed=true;
      require('./depth-combat').onChain(game,id,near[0],p);
      visited.add(near[0]);last=near;link(game, origin, near[1].position, 'electric',i); origin = { ...near[1].position };
    }
    let loopTarget=!dead&&game.world.get(id)?[id,game.world.get(id)]:null;
    if(!loopTarget&&b['chain-loop']>=2)loopTarget=mastery.thick([...visited].map(key=>[key,game.world.get(key)]).filter(([,t])=>t))[0];
    if(b['chain-loop']&&loopTarget&&visited.size>1&&secondary(game,loopTarget[0],{...p,damage:p.damage*.65,proc},damage)){
      link(game,origin,loopTarget[1].position,'electric',2);
      if(b['chain-loop']>=3&&(p.charge||0)>=.88&&game.world.get(id)&&mastery.spend(p,'loop-close',1,false)){secondary(game,id,{...p,damage:p.damage*.4,proc},damage);link(game,loopTarget[1].position,pos,'electric',3);proc.remaining=0;}
    }
    if(b['chain-relay']>=3&&last&&!game.world.get(last[0])){const back=mastery.thick([...visited].map(key=>[key,game.world.get(key)]).filter(([,t])=>t))[0];if(back&&mastery.spend(p,'relay-return',1,false)&&secondary(game,back[0],{...p,damage:p.damage*.4,proc},damage))link(game,origin,back[1].position,'electric',hops);}
    if(b.conduit>=3&&visited.size===1&&!dead&&(p.charge||0)>=.88&&mastery.spend(p,'conduit-solo',1,false)&&secondary(game,id,{...p,damage:p.damage*.5,proc},damage))pulse(game,pos,22,colors.electric,'electric');
    require('./rogue-elements').nail(game,pos,p);
  }
  if (steam) {
    if(b.steam)require('./fusion-feedback').emit(game,'steam',pos);
    const radius = b.steam ? 72 : 34; pulse(game, pos, radius, colors.steam, 'steam');
    for (const [nearId] of targets(game, pos, radius, id)) secondary(game, nearId, { ...p, damage: p.damage * (b.steam ? 1 : 0.4), proc }, damage);
  }
  if (dead && (frozen || b.blizzard)) {
    if(b.blizzard)require('./fusion-feedback').emit(game,'blizzard',pos);
    const radius = b.blizzard ? 80 : 48; pulse(game, pos, radius, colors.ice, 'ice');
    for (const [nearId] of targets(game, pos, radius, id)) secondary(game, nearId, p, damage);
  }
  if(b.frostshock&&wasFrozen&&!(status.resonance>0)){
    status.resonance=.8;
    for(const [i,[nearId,near]]of targets(game,pos,90,id).slice(0,2).entries())if(secondary(game,nearId,{...p,damage:p.damage*.6,proc},damage))link(game,pos,near.position,'frostshock',i);
  }
  require('./abilities').clutch(game,pos,p);
  // 一颗弹丸只能留下一次场，穿透/散射不能在同一点无限叠场。
  const allowance=p.cast||proc;
  if (allowance.fieldReady && (b.firestorm || b.thunderstorm || b.tornado || b.inferno)) {
    p.flow={x:-Math.sin(heading),y:Math.cos(heading)};
    allowance.fieldReady = false;proc.fieldReady=false;
    if(b.thunderstorm)addField(game,pos,'thunderstorm',p);
    else if (b.firestorm) addField(game, pos, 'firestorm', p);
    else { if (b.tornado) addField(game, pos, 'tornado', p); if (b.inferno) addField(game, pos, 'inferno', p); }
  }
}
function step(game, dt, damage,pulse) {
  require('./terminal-skills').step(game,dt,damage);
  require('./rogue-elements').step(game,dt);
  require('./depth-professions').step(game,dt);
  for (const [id, e] of game.world.query('status')) {
    const s = e.status;
    const wasFrozen=s.frozen>0;
    for (const key of ['frost', 'frozen', 'freezeResist', 'steamCooldown','windRecovery','fieldLock','resonance','anchorResist']) s[key] = Math.max(0, (s[key] || 0) - dt);
    if(!s.frozen&&s.thawDamage){
      const amount=s.thawDamage,b=s.thawBuild||{},p={damage:amount/1.6,build:b,cast:s.thawCast,proc:s.thawProc};s.thawDamage=0;delete s.thawBuild;delete s.thawCast;delete s.thawProc;
      pulse?.(game,e.position,26,'#A7DAE7','ice');damage(game,id,amount,0,false);
      const near=targets(game,e.position,100,id)[0];
      if(near&&b['ice-thaw']>=2&&game.world.get(id))applyStatus(near[1],{damage:p.damage,build:{ice:1}});
      if(near&&b['ice-thaw']>=3&&!game.world.get(id)&&mastery.spend(p,'thaw-needle'))mastery.needle(game,e.position,near[1],p);
    }
    if (s.burn > 0) {
      s.burn -= dt; s.burnTick -= dt;
      if (s.burnTick <= 1e-8) { s.burnTick += 0.3; damage(game, id, s.burnDamage * 0.3, 0, false,s.bossBurnContext); }
      if (s.burn <= 0) s.burnDamage = 0;
    }
  }
  require('./depth-combat').step(game,dt,damage);
  const pulled=new Set();
  for (const [id, e] of game.world.query('field').sort((a,b)=>b[1].field.damage-a[1].field.damage)) {
    if(e.field.depth){require('./depth-fields').step(game,id,e,dt,damage,pulled);continue;}
    const f = e.field,spec=combat.fields[f.kind]||combat.fields.tornado; f.age = (f.age || 0) + dt; f.life -= dt; f.tick -= dt;
    require('./rogue-elements').field(game,e,dt,damage,targets,pulse);
    if(f.life>0)mastery.field(game,e,targets,applyStatus);
    if(f.life<=0){
      game.world.destroy(id);
      mastery.expire(game,e,targets,damage,pulse);
      if((f.build?.rekindle||f.build?.['fire-spread'])&&!f.build?.['fire-nova']&&!f.reborn&&['inferno','firestorm'].includes(f.kind)){
        const nearby=targets(game,e.position,f.radius+24),burning=nearby.filter(([,target])=>target.status?.burn>0);
        const ember=(f.build?.['fire-spread']>=2?mastery.urgent(burning):burning)[0]||(f.build?.['fire-spread']>=3?nearby.find(([,t])=>t.balloon):null);
        if(ember){if(f.build?.rekindle)require('./fusion-feedback').emit(game,'rekindle',e.position,ember[1].position);if(!(ember[1].status?.burn>0))applyStatus(ember[1],{damage:f.damage*.4,build:{fire:1}});addField(game,ember[1].position,'inferno',{damage:f.damage,build:f.build,cast:f.cast,proc:f.proc},true);}
      }
      continue;
    }
    if(f.fuel===undefined)f.fuel=f.damage*spec.fuel;
    const near = targets(game, e.position, f.radius);
    if (spec.pull) for (const [targetId, target] of near) if (!pulled.has(targetId)&&target.balloon && !(target.status && target.status.frozen > 0)) {
      pulled.add(targetId);
      const dx = e.position.x - target.position.x, dy = e.position.y - target.position.y, distance = Math.hypot(dx, dy) || 1;
      target.balloon.baseX = Math.max(27, Math.min(363, target.balloon.baseX + dx / distance * spec.pull * dt));
      target.position.y += dy / distance * spec.vertical * dt;
    }
    if (f.tick <= 1e-8) {
      f.tick += spec.tick;
      const candidates=near.filter(([,target])=>!(target.status?.fieldLock>0));
      if(spec.burn)candidates.sort((a,b)=>(a[1].status?.burn||0)-(b[1].status?.burn||0));
      let origin=e.position;
      for(const [i,[nearId,target]]of candidates.slice(0,spec.targets).entries()){
        if(f.fuel<=1e-8)break;
        const amount=Math.min(f.fuel,f.damage*spec.hit)*(target.boss ? .5 : 1),s=target.status||(target.status={});
        f.fuel-=amount;s.fieldLock=combat.fieldLock;
        if(spec.burn)applyStatus(target,{damage:f.damage*spec.burn,build:{fire:1}});
        if(f.kind==='thunderstorm'){link(game,origin,target.position,'electric',i);origin={...target.position};}
        damage(game,nearId,amount,0,false,f);
      }
    }
    if (f.life <= 0) game.world.destroy(id);
  }
}
function evolveFields(game,kind){
 if(['miasma','lavastone','icewall','sandstorm'].includes(kind))for(const[,e]of game.world.query('field')){const f=e.field;if(f.depth&&(f.root==='corrosion'&&kind==='miasma'||f.root==='stone'&&kind!=='miasma')){f.build={...game.run.build};if(kind==='miasma')f.kind='miasma';}}
 if(!['firestorm','thunderstorm'].includes(kind))return;
 const spec=combat.fields[kind];
 for(const [,e]of game.world.query('field'))if(['tornado','inferno'].includes(e.field.kind)){
  const f=e.field;f.kind=kind;f.radius=spec.radius;f.life=Math.min(f.life,spec.life);f.fuel=Math.min(f.fuel===undefined?f.damage*spec.fuel:f.fuel,f.damage*spec.fuel);f.build={...game.run.build};
 }
}
module.exports = { hit, step, colors, secondary,link,addField,evolveFields,targets,applyStatus };

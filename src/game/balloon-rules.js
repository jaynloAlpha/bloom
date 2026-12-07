const types = require('../config/balloons');
const balance = require('../config/balloon-balance');
const profiles = Object.fromEntries(Object.entries(balance.hits).map(([id,hits])=>{
 const hp=[0];for(const t of types.filter(t=>!t.special))hp[t.rank]=hits[t.rank-1]+(hp[t.downRank||t.rank-1]||0);return[id,Object.freeze({id,hits:Object.freeze([...hits]),hp:Object.freeze(hp)})];
}));
function profile(id){return profiles[id]||profiles.standard;}
function assign(b,id){const t=spec(b.type);if(b.ghost||t.special)return;b.shells=profile(id);b.hp=b.maxHp=b.shells.hp[t.rank];}
function retune(b,id){
 const t=spec(b.type);if(!b.layered||b.ghost||t.special)return;
 const old=shell(b),fraction=Math.min(1,old.remaining/old.total);
 b.shells=profile(id);b.maxHp=b.shells.hp[t.rank];b.hp=floor(t,b)+b.shells.hits[t.rank-1]*fraction;
}
function spec(id) { return types.find(t => t.id === id) || types[0]; }
function rankSpec(rank) {
  const highest = types.reduce((n,t) => !t.special ? Math.max(n,t.rank) : n,1);
  let t=types.find(t => !t.special && t.rank === Math.max(1, Math.min(highest, rank))) || types[0];
  while(t.artPending)t=types.find(n=>!n.special&&n.rank===t.downRank)||types[0];return t;
}
function presentation(b) {
  return spec(b.type);
}
function next(type){return rankSpec(type.downRank||type.rank-1);}
function crossed(b,hp,stopRank=1){let t=spec(b.type),count=0;while(t.rank>stopRank&&hp<=floor(t,b)+1e-8){count++;t=next(t);}return count;}
function fromHp(hp,b){if(b?.type){let t=spec(b.type);while(!t.special&&t.rank>1&&hp<=floor(t,b)+1e-8)t=next(t);return t;}return types.find(t=>!t.special&&hp<=t.hp+1e-8)||rankSpec(65);}
function floor(type,b){return type.special?0:b?.shells?b.shells.hp[type.downRank||type.rank-1]:type.hp-type.hits;}
function splitAt(b,hp){
 if(!b.layered||b.ghost)return null;
 let current=spec(b.type);
 while(hp<=floor(current,b)+1e-8){if(current.splitCount)return current;if(current.special||current.rank<=1)break;current=next(current);}
 return null;
}
function shell(b){const type=spec(b.type);return{remaining:Math.max(0,b.hp-floor(type,b)),total:b.shells?b.shells.hits[type.rank-1]:type.hits};}
function pool(run,difficulty='standard') {
  const progress = run.time + Math.min(3, run.bosses || 0) * 18;
  const picks=run.build?Math.max(run.buildPicks||0,Object.values(run.build).reduce((n,v)=>n+v,0)):Infinity;
  const timing=balance.unlock[difficulty]||1,chaff=balance.chaff[difficulty]||.25;
  const baseCap=run.bosses===undefined?65:run.bosses<5?balance.chapterRanks[Math.min(4,run.bosses)]:Math.min(65,20+(run.bosses-5)*5),chapterCap=run.endless?Math.max(15,baseCap):baseCap;
  return types.filter(t => !t.special && !t.artPending && t.rank<=chapterCap && t.unlockTime*timing <= progress && picks>=balance.picks[t.rank-1]&&(run.bosses===undefined||(run.bosses||0)>=(t.minBosses||0))).map(t => {
    const entrance = t.rank === 1 ? 1 : Math.min(1, 0.18 + (progress - t.unlockTime*timing) / 36);
    const lowTier = Math.max(0.16, 1 - Math.max(0, progress - t.unlockTime - 75) / 180);
    const cleanup=t.rank===1?1-(1-chaff)*Math.min(1,Math.max(0,progress-24)/36):1;
    return { ...t, weight: t.weight * entrance * lowTier * cleanup };
  });
}
function peel(b) {
  const next = fromHp(b.hp,b);
  Object.assign(b, { type: next.id, color: next.color, rank: next.rank, xp: next.xp, maxHp: b.shells?b.shells.hp[next.rank]:next.hp });
  b.returning = null; b.abilityTell = 0; b.boost = false; b.shellFlash = 0.16;
  b.age=0;b.festivalGuard=false;b.festivalVolley=undefined;b.escortIn=undefined;b.volleySerial=undefined;b.auraFlash=0;
}
module.exports = { spec, rankSpec, presentation, pool, peel, fromHp, floor, splitAt, shell,profile,assign,retune,next,crossed };

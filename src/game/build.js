const config = require('../config/game');
// 成长投资解锁伴射精灵，不再用减伤换一长串伤害数值。
function seedStage(run) { return Math.min(2, (run.seeds || []).reduce((n, start) => n + Math.floor(Math.max(0, run.popped - start) / 20), 0)); }
function shotProfile(run, charge = 1) {
  run=require('./build-seal').effective(run);
  const b = run.build, s = run.stats;
  const focused = !!(b.focus && charge >= 0.88);
  return { damage: s.damage, cooldown: config.sling.cooldown * (b.ninja ? 0.78 : 1)*(run.active?.fervor>0?.5:1)*(run.training?.cooldown||1), speed: s.speedMultiplier * (b.ninja ? 1.18 : 1),
    pierce: s.pierce + (b.ninja ? 1 : 0) + (b.wind ? 1 : 0) + (focused ? 3 : 0), focused, seedStage: seedStage(run), build: { ...b } };
}
function eligible(u, run) {
  if(!u)return false;
  const rank=run.build[u.id]||0,R=require('./build-ranks'),next=R.next(u,run),picks=Math.max(run.buildPicks||0,Object.values(run.build).reduce((n,v)=>n+v,0));
  if(!next||rank>=u.max||rank===2&&R.mastered(run)>=require('../config/rogue').masteryLimit)return false;
  if(!require('../config/terminal-skills').ready(u,run))return false;
  // Unlock timing only applies to acquisition. Dependencies and exclusions
  // remain valid at every rank, including after sacrifices or replacement.
  if(!rank&&((u.maxPicks&&picks>u.maxPicks)||picks<(u.minPicks||0)||u.minLives&&run.lives<u.minLives||u.minMaxLives&&(run.maxLives||5)<u.minMaxLives))return false;
  return picks>=(next.minPicks||0)&&(run.bosses||0)>=(next.minBosses||0)&&require('./loadout').fits(u,run)&&require('./loadout').prerequisites(u,run.build)&&require('./loadout').prerequisites(next,run.build)&&
    !(u.excludes||[]).some(id=>run.build[id])&&!require('../config/upgrades').some(held=>run.build[held.id]&&held.excludes?.includes(u.id));
}
function ownedPorts(run,catalog){return new Set(catalog.filter(u=>run.build[u.id]).flatMap(u=>u.ports?.produce||[]));}
function linked(u,run,catalog){const owned=ownedPorts(run,catalog);return !!u.ports?.consume?.some(p=>owned.has(p));}
function affinityWeight(u, run, catalog) {
  const tags = new Set(catalog.filter(item => run.build[item.id]).flatMap(item => item.tags).filter(t => !['通用', '冒险', '成长', '稳健'].includes(t)));
  const keepsake=({windmill:'风',candle:'火',spark:'电','acid-bottle':'腐蚀','stone-charm':'磐石'})[run.keepsake];
  const related=linked(u,run,catalog)||u.ports?.produce?.some(p=>ownedPorts(run,catalog).has(p))||u.tags.some(t=>tags.has(t)||t===keepsake);
  return u.weight * (related?require('../config/draft-balance').draft(run).affinity+(run.keepsake==='lucky-root'?.06:0):1);
}
module.exports = { shotProfile, seedStage, eligible, affinityWeight,ownedPorts,linked };

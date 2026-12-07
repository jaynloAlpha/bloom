const upgrades = require('../config/upgrades');
const config = require('../config/game');
const log = require('../core/log');
const { weighted } = require('../core/math');
const { eligible, affinityWeight,linked } = require('./build');
const loadout=require('./loadout'),rogue=require('./rogue-progress'),rogueCfg=require('../config/rogue');
function threshold(level) {
  const late = Math.max(0, level - config.xp.quadraticFrom);
  return Math.ceil(config.xp.base + (level - 1) * config.xp.perLevel + config.xp.quadratic * late * late);
}
function specialPool(run,excluded=[]){
 const d=run.draft;if(!d?.opportunities)return [];
 return upgrades.filter(u=>u.source&&eligible(u,run)&&rogue.eligible(u,run)&&!excluded.includes(u.id)&&
  (u.role!=='mutation'||(d.guaranteed||!d.rareShown.includes(u.id))&&(d.rareShown.includes(u.id)||d.rareShown.length<rogueCfg.rareOffers))&&(!d.guaranteed||u.role==='mutation'));
}
function plan(run,rng,biased=true,excluded=[]){
  const d=run.draft,meta={};
  const pool=upgrades.filter(u=>!u.source&&eligible(u,run)&&!excluded.includes(u.id)&&(run.build[u.id]!==2||!d?.ascensionGated||d.ascensions>0));
  if(pool.length<3&&Math.max(run.buildPicks||0,Object.values(run.build).reduce((n,v)=>n+v,0))>=8)for(const u of upgrades){
    if(u.source||pool.includes(u)||excluded.includes(u.id)||run.build[u.id]===2)continue;const swap=loadout.replacement(u,run);if(!swap)continue;
    const build={...run.build};swap.ids.forEach(id=>delete build[id]);
    if(eligible(u,{...run,build})){pool.push(u);meta[u.id]={replace:swap};}
  }
  const balance=require('../config/draft-balance').draft(run);
  const weightedPool=pool.map(u=>({...u,weight:(biased?affinityWeight(u,run,upgrades):u.weight)*(run.build[u.id]?rogueCfg.rankWeight*balance.rank:1)*(run.build[u.id]===2?balance.mastery:1)*(u.fusion?balance.fusion:1)}));
  const choices = [];
  while (choices.length < 3 && weightedPool.length) {
    const item = weighted(weightedPool, rng);
    choices.push(item.id); weightedPool.splice(weightedPool.indexOf(item), 1);
  }
  const skeleton=pool.filter(u=>['style','element'].includes(u.role)&&!run.build[u.id]);
  if(run.level<=3&&skeleton.length&&!choices.some(id=>skeleton.some(u=>u.id===id)))choices[Math.min(1,choices.length)]=weighted(skeleton,rng).id;
  const useful=pool.filter(u=>(u.role==='core'||linked(u,run,upgrades))&&!meta[u.id]?.replace);
  const cores=useful.filter(u=>u.role==='core'),recovery=cores.length?cores:useful;
  if(d&&d.misses>=balance.pity&&recovery.length&&!choices.some(id=>recovery.some(u=>u.id===id))){const u=weighted(recovery,rng);choices[Math.min(2,choices.length)]=u.id;}
  if(d&&d.opportunities>0&&(d.guaranteed||rng()<rogueCfg.rareOfferChance*balance.rare)){
    const special=specialPool(run,excluded);
    const u=weighted(special,rng);if(u){choices[Math.min(2,choices.length)]=u.id;meta[u.id]={special:true};}
  }
  if(choices.some(id=>meta[id]?.replace)&&!choices.includes('field-supply')){const at=choices.findIndex(id=>meta[id]?.replace);choices[at]='field-supply';}
  return{choices,meta:Object.fromEntries(choices.filter(id=>meta[id]).map(id=>[id,meta[id]]))};
}
function draftFor(run,rng,biased=true){return plan(run,rng,biased).choices;}
function draft(game){const p=plan(game.run,game.rng);rogue.recordOffer(game.run,p.choices,p.meta);return p.choices;}
function addXp(game, amount) {
  const r = game.run;
  r.xp += amount * require('./build-seal').effective(r).stats.xpMultiplier*(r.level>=5?require('../config/draft-balance').draft(r).xp:1);
  while (r.xp >= threshold(r.level)) {
    r.xp -= threshold(r.level); r.level++; r.pending++;
    log.info('level', '升到 Lv.' + r.level, 'pending=' + r.pending, 'xp=' + r.xp.toFixed(1));
  }
}
function offer(game) {
  if(game.run.bosses>=rogueCfg.mainBosses&&game.run.finalDefeated&&!game.run.endless&&!game.run.defeat&&game.mode==='running'){game.finish('won');return;}
  if (game.run.pending <= 0) return;
  if(game.run.defeat)return;
  const r=game.run;
  // Mature loadouts keep playing: ordinary XP supplies a card without pausing
  // for the same replacement menu. Boss/elite opportunities still offer swaps.
  const growth=upgrades.some(u=>!u.source&&!u.transaction&&eligible(u,r));
  if(!growth&&!specialPool(r).length){rogue.rewardOverflow(game);r.pending--;return;}
  game.run.choices = draft(game);
  if (!game.run.choices.length) {
    rogue.rewardOverflow(game);game.run.pending--;
    log.info('upgrade', '成长转化为手牌奖励');
    return;
  }
  game.mode = 'upgrade'; game.aim = null;game.aimOrigin=null;game.pendingShots=[];
  require('./auto-bow').reset(game);
  game.upgradeDetail = null;
  game.sound('level_up');
  log.info('upgrade', '出现三选一 ' + game.run.choices.join(' / '));
}
function choose(game, id, silent = false) {
  const r = game.run;
  if (game.mode !== 'upgrade' || !r.choices.includes(id)) {
    log.trace('upgrade', '非法选择 id=' + id, 'mode=' + game.mode);
    return false;
  }
  const u = upgrades.find(item => item.id === id);
  const swap=r.draft?.meta[id]?.replace,proposed=swap?{...r,build:{...r.build}}:r;
  if(swap)swap.ids.forEach(id=>delete proposed.build[id]);
  if (!eligible(u, proposed)||!rogue.eligible(u,r)||u.source&&!r.draft?.meta[id]?.special) return false;
  if(swap)loadout.remove(game,swap.ids);
  if(u.transaction){if(!rogue.transaction(game,u))return false;}else{
  r.build[id] = (r.build[id] || 0) + 1;
  if(r.build[id]===3&&r.draft?.ascensionGated&&r.draft.ascensions>0)r.draft.ascensions--;
  }
  if(!u.repeatable)r.buildPicks=(r.buildPicks||0)+1;
  if(u.fusion&&r.build[id]===1){const ingredients=require('./recipes').ingredients(u,r.build);game.fusionNotice={id,ingredients,left:1.6};(r.fusions||(r.fusions=[])).push({id,ingredients,time:r.time});require('./elements').evolveFields(game,id);}
  const delta=u.transaction?u.effect:require('./build-ranks').ranks(u)[r.build[id]-1].effect||{};
  Object.keys(delta).forEach(key => { r.stats[key] = (r.stats[key]||0)+delta[key]; });
  if (id === 'glass'&&r.build[id]===1) {r.maxLives=Math.max(1,r.maxLives-1);r.lives=Math.min(r.lives,r.maxLives);}
  if (id === 'ward'&&r.build[id]===1) { r.lives = Math.min(r.maxLives, r.lives + 1); r.wardReady = true; r.wardStart = r.popped; }
  if (id === 'seed'&&r.build[id]===1) r.seeds.push(r.popped);
  rogue.acquired(game,u);
  require('./depth-professions').acquired(game,u);
  r.pending--; r.choices = []; game.mode = 'running'; game.upgradeDetail = null;
  if (!silent) game.sound('choose');
  log.info('upgrade', '选择 ' + id + ' → ' + (r.build[id]) + ' 阶',
    'build=' + JSON.stringify(r.build), 'stats=' + JSON.stringify(r.stats));
  offer(game);
  return true;
}
function reroll(game){
 const r=game.run,d=r.draft;if(game.mode!=='upgrade'||game.upgradeSelection||game.upgradeDetail||!d?.rerolls)return false;
 const p=plan(r,game.rng,true,r.choices);if(!p.choices.length)return false;
 game.buildRemoval=null;d.rerolls--;rogue.recordOffer(r,p.choices,p.meta);r.choices=p.choices;game.sound('choose');return true;
}
function skip(game){
 const r=game.run,d=r.draft;if(game.mode!=='upgrade'||game.upgradeSelection||game.upgradeDetail||!d?.skips)return false;
 game.buildRemoval=null;d.skips--;r.pending--;r.choices=[];game.mode='running';rogue.rewardOverflow(game);game.sound('choose');offer(game);return true;
}
module.exports = { threshold, draft, draftFor, addXp, offer, choose,reroll,skip };

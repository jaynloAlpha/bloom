const E=require('../config/economy');
const C=require('../config/collection'),keepsakes=C.relics,skins=C.skins;
const list=v=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'))].slice(0,128):[];
const migrate=id=>C.legacy[id]||id;
function clean(input){const p=input&&typeof input==='object'?input:{};
 const selected=migrate(p.keepsake),v={discoveries:list(p.discoveries),unlocked:list(p.unlocked).map(migrate),skins:[...new Set(['classic',...list(p.skins).filter(id=>skins.some(s=>s.id===id))])],keepsake:keepsakes.some(k=>k.id===selected)?selected:'ticket',skin:skins.some(k=>k.id===p.skin)?p.skin:'classic',tokens:Math.max(0,Math.min(999999,Math.floor(Number(p.tokens??0)||0))),draws:Math.max(0,Math.min(999999,Math.floor(Number(p.draws)||0))),victories:Math.max(0,Math.min(999999,Number(p.victories)||0)),coins:Math.max(0,Math.min(99999999,Math.floor(Number(p.coins)||0))),pendingLottery:null,
 compliance:(p.compliance&&Number(p.compliance.version)>0)?{version:Math.min(99,Math.floor(Number(p.compliance.version)||0)),at:Math.max(0,Math.floor(Number(p.compliance.at)||0))}:null};
 v.chestCoupons=Math.max(0,Math.min(99,Math.floor(Number(p.chestCoupons)||0)));v.chestMisses=Math.max(0,Math.min(E.pityAfter,Math.floor(Number(p.chestMisses)||0)));
 // Two legacy tickets become one chest; preserve an odd half as spendable coins.
 if(v.tokens%2){v.tokens--;v.coins=Math.min(99999999,v.coins+E.chestPrice/2);}
 v.unlocked=[...new Set(v.unlocked.filter(id=>keepsakes.some(k=>k.id===id)))];
 if(!available(v).some(k=>k.id===v.keepsake))v.keepsake='ticket';if(!v.skins.includes(v.skin))v.skin='classic';
 if(p.pendingLottery?.items?.length){const items=p.pendingLottery.items.slice(0,5).map(require('./lottery-rewards').clean).filter(Boolean);
  if(items.length)v.pendingLottery={id:Math.max(1,Number(p.pendingLottery.id)||1),items,age:Math.max(0,Math.min(8,Number(p.pendingLottery.age)||0))};}
 v.training=require('./training').clean(p.training);
 v.slingGuideDone=p.slingGuideDone===true;
 return v;
}
function available(profile){return keepsakes.filter(k=>k.id==='ticket'||profile.unlocked?.includes(k.id)||k.unlock&&profile.discoveries.includes(k.unlock));}
function discover(game,id){if(!game.profile||game.profile.discoveries.includes(id))return;game.profile.discoveries.push(id);game.saveProfile(game.profile);}
function start(game){const p=game.profile,k=available(p).find(k=>k.id===p.keepsake)||keepsakes[0],r=game.run;r.keepsake=k.id;r.skin=p.skin;
 r.training=require('./training').effects(p.training);r.relicEffects={...k};
 r.draft.rerolls+=(k.rerolls||0)+r.training.rerolls;r.maxLives=Math.max(1,r.maxLives+(k.hearts||0)+r.training.hearts);r.lives=r.maxLives;
 r.stats.xpMultiplier*=r.training.xp*(k.xp||1);
 if(k.card)require('./active-cards').draw(game,k.card,true,'keepsake');
 if(k.starter){const u=require('../config/upgrades').find(u=>u.id===k.starter);if(u){r.build[k.starter]=1;for(const[key,value]of Object.entries(u.effect))r.stats[key]=(r.stats[key]||0)+value;r.buildPicks=1;}}
}
function home(game){return['ready','won','lost'].includes(game.mode);}
function select(game,id){if(!home(game)||!available(game.profile).some(k=>k.id===id))return false;game.profile.keepsake=id;game.saveProfile(game.profile);game.sound('choose');return true;}
function skin(game,id){if(!home(game)||!game.profile.skins.includes(id))return false;game.profile.skin=id;if(game.run&&!game.pausedRun)game.run.skin=id;game.saveProfile(game.profile);game.sound('choose');return true;}
function drawBatch(game,count=1){
 count=Math.floor(count);if(!home(game)||![1,2,5].includes(count)||game.profile.pendingLottery||game.profile.tokens<count*C.cost)return false;
 const p=game.profile,items=[];p.tokens-=count*C.cost;
 for(let n=0;n<count;n++){
  const random=game.metaRng||Math.random;
  items.push(require('./lottery-rewards').grant(p,random,available(p).map(k=>k.id)));p.draws++;
 }
 p.pendingLottery={id:p.draws,items,age:0};game.lotteryResult=items[items.length-1];game.saveProfile(p);return p.pendingLottery;
}
function claim(game){if(!home(game)||!game.profile.pendingLottery)return false;game.profile.pendingLottery=null;game.lotteryShow=null;game.saveProfile(game.profile);return true;}
function lottery(game){const batch=drawBatch(game,1);if(!batch)return false;const result=batch.items[0];claim(game);game.sound('charge_ready');return result;}
function settle(game,mode){if(game.run.settled)return;game.run.settled=true;
 const coins=mode==='won'?require('./relic-effects').resources(game.run).victory:0;game.profile.coins=Math.min(99999999,(game.profile.coins||0)+coins);
 game.lastRun={result:mode,score:game.run.score,bosses:game.run.bosses,level:game.run.level,coins:coins+(game.run.coinEarned||0)+(game.run.bonusCoins||0),dropCoins:(game.run.coinEarned||0)+(game.run.bonusCoins||0),bonusCoins:game.run.bonusCoins||0,victoryCoins:coins,rewardDifficulty:game.run.rewardDifficulty||game.run.difficultyId};game.homePanel=null;
}
module.exports={clean,available,discover,start,select,skin,lottery,drawBatch,claim,settle,keepsakes,relics:keepsakes,skins,home};

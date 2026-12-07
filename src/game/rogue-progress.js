const cfg=require('../config/rogue'),catalog=require('../config/upgrades');
function init(){return{rerolls:cfg.rerolls,skips:cfg.skips,misses:0,opportunities:0,rareShown:[],rareChosen:null,trades:[],meta:{},source:'level',guaranteed:false,investment:null,eliteChapter:-1};}
function eligible(u,r){
 const d=r.draft;if(!d)return !u.source;
 if(u.role==='mutation')return !d.rareChosen&&!d.investment;
 if(u.transaction){
  if(!u.repeatable&&d.trades.includes(u.id))return false;
  if(u.id==='safety-net')return r.lives<r.maxLives;
  if(u.id==='invest-boss')return (r.endless||r.bosses<cfg.mainBosses-1)&&!d.investment&&!d.rareChosen&&d.rareShown.length<cfg.rareOffers&&!!bossCard(r);
 }
 return true;
}
function bossCard(r){const uid=r.lastBossCard;return r.active?.hand.find(c=>c.uid===uid)||r.active?.reserve.find(c=>c.bossUid===uid);}
function opportunity(game,source){const d=game.run.draft;if(d){d.opportunities=Math.min(2,d.opportunities+1);d.source=source;}}
function bossReward(game,position){
 const r=game.run,d=r.draft;
 const defeated=r.bosses+1;
 if([3,6,9,12].includes(defeated)||r.endless&&defeated%3===0){
  d.ascensionGated=true;d.ascensions=d.ascensions||0;d.ascensionChecks=(d.ascensionChecks||0)+1;
  if(game.rng()<require('../config/draft-balance').draft(r).ascend){d.ascensions++;d.ascensionEarned=(d.ascensionEarned||0)+1;}
  r.lives=Math.min(r.maxLives,r.lives+(r.difficultyId==='standard'?2:1));
 }
 if(d?.investment&&r.bosses+1>=d.investment.due){d.investment=null;d.guaranteed=true;}
 const item=require('./active-cards').draw(game,undefined,true,'boss',position);r.lastBossCard=item?.uid;
 opportunity(game,'boss');
}
function transaction(game,u){
 const r=game.run,d=r.draft;
 if(u.id==='safety-net'){r.lives=Math.min(r.maxLives,r.lives+1);require('./active-cards').draw(game,'aegis',true,'trade');}
 if(u.id==='field-supply')require('./active-cards').draw(game,undefined,true,'mastery');
 if(u.id==='invest-boss'){
  const item=bossCard(r);if(!item)return false;
  const at=r.active.hand.indexOf(item);if(at>=0)r.active.hand.splice(at,1);else {delete item.bossUid;if(--item.count<=0)r.active.reserve.splice(r.active.reserve.indexOf(item),1);}
  d.investment={due:r.bosses+1};
 }
 if(!u.repeatable)d.trades.push(u.id);return true;
}
function recordOffer(run,ids,meta={}){
 const d=run.draft;if(!d)return;d.meta=meta;
 const special=ids.map(id=>catalog.find(u=>u.id===id)).filter(u=>u.source);
 if(special.length){d.opportunities=Math.max(0,d.opportunities-1);d.guaranteed=false;for(const u of special)if(u.role==='mutation'&&!d.rareShown.includes(u.id))d.rareShown.push(u.id);}
 const paired=ids.some(id=>{const u=catalog.find(u=>u.id===id);return u.role==='core'&&(u.requires||u.requiresAny)||require('./build').linked(u,run,catalog);});d.misses=paired?0:d.misses+1;
}
function acquired(game,u){
 const r=game.run,d=r.draft;
 if(u.role==='mutation'){d.rareChosen=u.id;if(u.id==='borrowed-eye'){r.maxLives--;r.lives=Math.min(r.lives,r.maxLives);}}
 require('./run-profile').discover(game,u.id);
}
function rewardOverflow(game){
 // Full ownership never drains the whole catalog: XP becomes a bounded hand
 // reward once there are no meaningful upgrades or legal replacements.
 require('./active-cards').draw(game,undefined,true,'mastery');
}
module.exports={init,eligible,opportunity,bossReward,transaction,recordOffer,acquired,rewardOverflow};

const L=require('./loadout'),B=require('./build'),catalog=require('../config/upgrades'),rogue=require('./rogue-progress');
function allowed(g){return g.mode==='upgrade'&&!g.upgradeSelection&&!g.upgradeDetail&&!g.loadoutView;}
function select(g,root){if(!allowed(g)||!Object.values(L.groups(g.run)).some(ids=>ids.includes(root)))return false;g.buildRemoval=g.buildRemoval?.root===root?null:{root,ids:L.removal(g.run,L.members(g.run,root))};return true;}
function refresh(g){
 const r=g.run,old=r.draft.meta||{},meta={},kept=[];
 function valid(id){const u=L.byId(id);if(!u||!rogue.eligible(u,r))return false;
  if(B.eligible(u,r)){if(u.source){if(!old[id]?.special)return false;meta[id]={special:true};}return true;}
  if(u.source)return false;const swap=L.replacement(u,r);if(!swap)return false;const build={...r.build};swap.ids.forEach(id=>delete build[id]);if(!B.eligible(u,{...r,build}))return false;meta[id]={replace:swap};return true;}
 for(const id of r.choices)if(valid(id)&&!kept.includes(id))kept.push(id);
 // Preserve every still-valid card. Fill only invalid vacancies; no extra
 // reroll, rare opportunity, pity advancement or mastery ticket is granted.
 const pool=catalog.filter(u=>!u.source&&!kept.includes(u.id)&&B.eligible(u,r));
 while(kept.length<3&&pool.length){const u=require('../core/math').weighted(pool,g.rng);pool.splice(pool.indexOf(u),1);kept.push(u.id);}
 r.choices=kept;r.draft.meta=Object.fromEntries(kept.filter(id=>meta[id]).map(id=>[id,meta[id]]));
}
function confirm(g){if(!allowed(g)||!g.buildRemoval)return false;const root=g.buildRemoval.root;if(!Object.values(L.groups(g.run)).some(ids=>ids.includes(root))){g.buildRemoval=null;return false;}
 const removed=L.remove(g,L.members(g.run,root));g.buildRemoval=null;refresh(g);g.sound('choose');return removed;
}
module.exports={select,confirm,refresh};

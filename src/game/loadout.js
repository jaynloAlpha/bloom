const catalog=require('../config/upgrades'),cfg=require('../config/rogue'),ranks=require('./build-ranks');
const byId=id=>catalog.find(u=>u.id===id);
function capacity(run){const result={...cfg.slots};for(const[boss,role]of cfg.expansions)if((run.bosses||0)>=boss)result[role]++;return result;}
function family(u,build,seen=new Set()){
 if(!u)return null;if(seen.has(u.id))return u.id;seen.add(u.id);
 const parent=u.evolves?.find(id=>build[id]);return parent?family(byId(parent),build,seen):u.id;
}
function groups(run){
 const result={style:[],element:[],core:[],support:[]};
 for(const u of catalog)if(run.build[u.id]&&result[u.role]){const id=family(u,run.build);if(!result[u.role].includes(id))result[u.role].push(id);}
 return result;
}
function fits(u,run){if(!cfg.slots[u.role]||run.build[u.id])return true;const owned=groups(run)[u.role];return owned.includes(family(u,run.build))||owned.length<capacity(run)[u.role];}
function members(run,root){return catalog.filter(u=>run.build[u.id]&&family(u,run.build)===root).map(u=>u.id);}
function prerequisites(u,build){return Object.entries(u.requires||{}).every(([id,n])=>(build[id]||0)>=n)&&(!u.requiresAny||u.requiresAny.some(id=>build[id]));}
function removal(run,ids){
 const result=new Set(ids),build={...run.build};ids.forEach(id=>delete build[id]);
 // Sacrifices explicitly remove dependent abilities as well. A draft swap is
 // more conservative: it rejects such cross-position losses altogether.
 let changed=true;while(changed){changed=false;for(const u of catalog)if(build[u.id]&&!prerequisites(u,build)){result.add(u.id);delete build[u.id];changed=true;}}
 return [...result].filter(id=>run.build[id]);
}
function remove(game,ids){
 const r=game.run;ids=removal(r,ids);
 for(const id of ids){const u=byId(id),rank=r.build[id]||0;if(!u||!rank)continue;for(const[k,v]of Object.entries(ranks.total(u,rank)))r.stats[k]=(r.stats[k]||0)-v;delete r.build[id];}
 if(ids.includes('seed'))r.seeds=[];if(ids.includes('ward'))r.wardReady=false;if(ids.includes('starvault')){r.stars=0;r.starTime=0;}
 if(r.seal){r.seal.ids=r.seal.ids.filter(id=>r.build[id]);if(!r.seal.ids.length)require('./build-seal').clear(game,true);}
 require('./depth-professions').removed(game,ids);require('./depth-support').removed(game,ids);
 return ids;
}
function replacement(u,run){
 if(!['core','support'].includes(u.role)||run.build[u.id]||u.evolves?.some(id=>run.build[id]))return null;
 const roots=groups(run)[u.role];if(roots.length<capacity(run)[u.role])return null;
 const investment=root=>members(run,root).reduce((n,id)=>n+(run.build[id]||0)*(byId(id).fusion?3:1),0);
 roots.sort((a,b)=>investment(a)-investment(b));
 // Prefer the oldest position. The exact removed abilities are visible before
 // selection, and prerequisites are checked again against the proposed result.
 for(const root of roots){const ids=members(run,root),build={...run.build};ids.forEach(id=>delete build[id]);if(ids.some(id=>u.requires?.[id]||u.requiresAny?.includes(id)))continue;
  if(!catalog.every(held=>!build[held.id]||prerequisites(held,build)))continue;
  if(prerequisites(u,build))return{root,ids};
 }
 return null;
}
module.exports={groups,family,fits,members,remove,replacement,byId,capacity,prerequisites,removal};

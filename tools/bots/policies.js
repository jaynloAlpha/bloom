const catalog=require('../../src/config/upgrades');
const byId=new Map(catalog.map(c=>[c.id,c]));
function random(seed){let state=seed>>>0;return()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}
function context(g){
 const balls=g.world.query('balloon'),danger=g.layout.dangerY;
 return{count:balls.length,near:balls.filter(([,e])=>e.position.y>danger-150).length,boss:g.world.query('boss')[0]?.[1],missing:g.run.maxLives-g.run.lives};
}
function value(g,id){
 const r=g.run,b=r.build,c=context(g),u=byId.get(id);
 const base={multi:13,pierce:8,bounce:5,blast:10,ninja:12,mage:12,fire:9,ice:7,wind:10,electric:10,power:11,
  crit:7,speed:5,learn:r.time<160?6:1,seed:r.time<180?7:3,ward:4+c.missing*3,
  glass:r.lives>=4?8:-15,focus:7,tornado:13,inferno:14,freeze:10,conduit:17,
  firestorm:15,thunderstorm:15,blizzard:13,steam:14,meteor:13,thousand:14,
  boomerang:5,mirror:7,frostshock:12,rekindle:9,starvault:11,clutch:7};
 const depth={cleric:10+c.missing,alchemist:11,corrode:10,stone:8,'corrosion-cloud':13,'stone-well':12,'miasma-spread':10,'acid-rain':10,'gravity-well':c.near?12:9,'shatter-ring':12,acidfire:12,cryocorrode:11,miasma:11,electrolysis:13,shatterstone:11,lavastone:12,icewall:10,sandstorm:9,igniter:7,condenser:6,blower:7,coil:9,'ember-jar':7,'ice-cellar':7,'wind-bag':7,capacitor:8,'string-box':7,'momentum-pool':7,'quick-string':7,'fixed-string':8,'combo-talisman':9,'momentum-hammer':9,'burn-to-gust':8,'frost-to-charge':9,'gust-to-string':8,'string-to-momentum':7,'charge-to-burn':8,'momentum-to-frost':8};
 let score=base[id]||depth[id]||3;
 const branch={'wind-anchor':7,'wind-hunter':9,'fire-spread':7,'fire-nova':9,'ice-shards':9,'ice-thaw':10,'chain-relay':9,'chain-loop':10,'relay-nail':10,'reverse-flame':8,'borrowed-eye':r.lives>=4?10:-8,afterimage:12,'field-supply':4,'safety-net':8+c.missing*3,'invest-boss':r.bosses<3?6:1};
 if(branch[id]!==undefined)score=branch[id];
 if(id==='multi')score+=(b.electric||b.mage||b.fire?3:0)-(r.stats.projectiles>=3?4:0);
 if(id==='pierce')score+=c.count>10?3:0;
 if(id==='bounce'&&c.boss?.boss.kind==='masked-capybara')score+=5;
 if(id==='power'&&r.stats.damage>=3)score-=6;
 if(id==='glass'&&b.ward&&r.lives>=4)score+=2;
 if(id==='freeze'&&b.electric)score+=3;
 if(id==='boomerang'&&c.boss)score-=5;
 if((id==='ice'||id==='ward'||id==='freeze')&&c.near>=3)score+=3;
 // Credit future ability unlocks, including alternatives and fusion paths.
 const after={...b,[id]:(b[id]||0)+1};
 for(const next of catalog){
  if(next.id===id||after[next.id]||next.kind!=='质变'||(next.excludes||[]).some(k=>after[k]))continue;
  const needs=Object.entries(next.requires||{});
  const missing=needs.filter(([key,n])=>(after[key]||0)<n).length;
  const any=!next.requiresAny||next.requiresAny.some(k=>after[k]);
  if(!missing&&any&&needs.some(([key])=>key===id)||!missing&&any&&next.requiresAny?.includes(id))score+=2.5;
  else if(missing===1&&needs.some(([key])=>key===id))score+=.8;
 }
 const removed=r.draft?.meta[id]?.replace?.ids||[];
 for(const old of removed)score-=(base[old]||branch[old]||depth[old]||5)*(b[old]||1)*.95;
 return score;
}
const routes={
 corrosion:['alchemist','corrode','pierce','blast','corrosion-cloud','miasma-spread','fire','acidfire','power','ward'],
 stone:['cleric','stone','bounce','power','stone-well','shatter-ring','fire','ward','multi'],
 cleric:['cleric','stone','power','ward','fire','stone-well','shatter-ring','multi','pierce'],
 alchemist:['alchemist','corrode','pierce','blast','fire','corrosion-cloud','acidfire','miasma-spread','multi'],
 wind:['ninja','wind','multi','pierce','tornado','fire','firestorm','electric','conduit','power','ice','freeze','ward'],
 fire:['mage','fire','blast','multi','inferno','meteor','power','wind','pierce','ice','steam','ward'],
 ice:['ice','electric','mage','multi','freeze','conduit','frostshock','pierce','wind','blizzard','ward','power']
};
function greedy(g,choices=g.run.choices){return[...choices].sort((a,b)=>value(g,b)-value(g,a)||a.localeCompare(b))[0];}
function choose(g,policy,rng,choices=g.run.choices){
 if(policy==='random')return choices[Math.floor(rng()*choices.length)];
 if(policy==='worst')return [...choices].sort((a,b)=>value(g,a)-value(g,b)||a.localeCompare(b))[0];
 if(policy.startsWith('route-'))return routes[policy.slice(6)]?.find(id=>choices.includes(id)&&(!g.run.draft?.meta[id]?.replace||value(g,id)>=4))||greedy(g,choices);
 return greedy(g,choices);
}
module.exports={random,context,value,choose,greedy};

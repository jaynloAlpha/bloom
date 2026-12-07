// Production fixed-step autopilot sample, not a claim about every player's aim.
const fs=require('node:fs'),{Game}=require('../src/game/game'),catalog=require('../src/config/upgrades');
function probe(name,time,build){
 let seed=97213;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const g=new Game({rng,auto:true});g.reset();g.run.time=time;g.run.level=99;g.run.nextBossAt=1e9;g.run.maxLives=g.run.lives=999;
 for(const id of build){const c=catalog.find(c=>c.id===id);if(!c)throw Error('Unknown build '+id);g.run.build[id]=1;for(const[k,n]of Object.entries(c.effect))g.run.stats[k]+=n;}
 const kills=[],destroy=g.world.destroy.bind(g.world);g.world.destroy=id=>{const e=g.world.get(id);if(e?.balloon&&e.balloon.hp<=0)kills.push((e.position.y-64)/(g.layout.dangerY-64));return destroy(id);};
 for(let i=0;i<45*120;i++)g.update(1/120);kills.sort((a,b)=>a-b);
 return{name,seconds:45,kills:kills.length,medianProgress:kills.length?+kills[Math.floor(kills.length/2)].toFixed(3):null,reachMiddle:kills.length?+(kills.filter(p=>p>=.4).length/kills.length).toFixed(3):null,remaining:g.world.query('balloon').length,lostHearts:999-g.run.lives};
}
const report={note:'Seeded 45s production autopilot; progress 0=upper entry, 1=loss line. No enemy invulnerability.',cases:[probe('opening',0,[]),probe('elemental',110,['fire','wind','pierce','tornado']),probe('developed',260,['fire','wind','electric','multi','pierce','tornado','inferno','conduit'])]};
fs.writeFileSync('docs/flow-balance-v15.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));

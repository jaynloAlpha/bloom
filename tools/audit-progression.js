// A deterministic reward-supply upper bound, not player upgrade timing or DPS.
// Actual directors, splitting, reward settlement and boss bonuses supply XP.
const fs=require('node:fs');
const {Game}=require('../src/game/game'),{damage}=require('../src/game/systems');
const config=require('../src/config/game'),{threshold}=require('../src/game/progression');
let seed=731;
const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};
const g=new Game({rng});g.reset();g.run.level=1e9;g.run.lives=1e6;
const curves=[
 {name:'previous-linear',cost:level=>config.xp.base+(level-1)*config.xp.perLevel},
 {name:'current',cost:threshold}
].map(curve=>({...curve,level:1,xp:0,last:0,upgrades:[],checkpoints:[]}));
let xp=0,checkpoint=60;
for(let step=0;step<18000;step++){
 g.update(.05);if(step%5!==4)continue;
 for(const[id]of g.world.query('collider').filter(([,e])=>e.balloon||e.boss))damage(g,id,10000);
 const gained=g.run.xp-xp;xp=g.run.xp;
 for(const curve of curves){
  curve.xp+=gained;
  while(curve.xp>=curve.cost(curve.level)){
   curve.xp-=curve.cost(curve.level);curve.level++;
   curve.upgrades.push({time:g.run.time,interval:g.run.time-curve.last});curve.last=g.run.time;
  }
 }
 if(g.run.time+1e-6>=checkpoint){
  for(const curve of curves)curve.checkpoints.push({seconds:checkpoint,level:curve.level,upgradesLastMinute:curve.upgrades.filter(u=>u.time>checkpoint-60&&u.time<=checkpoint+.01).length});
  checkpoint+=60;
 }
}
const report={
 scenario:'15-minute perfect-clear upper bound; standard difficulty, seed731; hit every spawned target for 10000 each .25s; same XP supply, no XP ability; no player win-rate or timing claim',
 xp,popped:g.run.popped,bosses:g.run.bosses,
 costs:[1,2,3,4,5,10,15,20,25,30].map(level=>({level,previous:curves[0].cost(level),current:threshold(level)})),
 curves:curves.map(curve=>({name:curve.name,checkpoints:curve.checkpoints,lastFiveIntervals:curve.upgrades.slice(-5).map(u=>+u.interval.toFixed(2))}))
};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));

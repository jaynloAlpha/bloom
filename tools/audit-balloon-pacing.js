// Fixed-step production probes. Autopilot samples, not human win-rate claims.
const fs=require('node:fs'),{Game}=require('../src/game/game'),{spawnFormation}=require('../src/game/factory');
const cards=require('../src/config/upgrades'),{threshold}=require('../src/game/progression');
const {modes}=require('../src/config/difficulties');
const routes={foundation:['ninja','wind','multi'],developed:['ninja','wind','multi','pierce','fire','tornado','firestorm','electric']};
function make(difficulty,time=0,build=[],seed=97213){
 const g=new Game({difficulty,auto:true,rng:()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}});
 g.reset();g.world.clear();g.run.time=time;g.run.nextBossAt=1e9;g.run.maxLives=g.run.lives=1000;
 for(const id of build){const c=cards.find(c=>c.id===id);g.run.build[id]=(g.run.build[id]||0)+1;for(const[k,n]of Object.entries(c.effect))g.run.stats[k]+=n;}
 spawnFormation(g,{opening:true});return g;
}
function fixed(difficulty,stage,time,build){
 const g=make(difficulty,time,build);g.run.level=1e6;
 const kills=[],destroy=g.world.destroy.bind(g.world);let max=0;
 g.world.destroy=id=>{const e=g.world.get(id);if(e?.balloon&&!e.balloon.ghost&&e.balloon.hp<=0)kills.push((e.position.y-64)/(g.layout.dangerY-64));return destroy(id);};
 for(let i=0;i<60*120;i++){g.update(1/120);max=Math.max(max,g.world.query('balloon').length);}
 kills.sort((a,b)=>a-b);return{difficulty,stage,seconds:60,kills:kills.length,medianProgress:kills.length?+kills[Math.floor(kills.length/2)].toFixed(3):null,
  middleShare:kills.length?+(kills.filter(p=>p>=.35&&p<=.75).length/kills.length).toFixed(3):null,upperShare:kills.length?+(kills.filter(p=>p<.25).length/kills.length).toFixed(3):null,
  lost:1000-g.run.lives,maxTargets:max,xp:+g.run.xp.toFixed(2),shots:g.run.shots};
}
function growth(difficulty,seed=97213,route='wind'){
 const g=make(difficulty,0,[],seed),picks=[],priorities={
  wind:['ninja','wind','multi','pierce','tornado','fire','firestorm','electric','conduit','power','ice','freeze','bounce','ward'],
  fire:['mage','fire','blast','multi','inferno','meteor','power','wind','pierce','ice','steam','ward'],
  ice:['ice','electric','mage','multi','freeze','conduit','frostshock','pierce','wind','blizzard','ward','power']
 },priority=priorities[route];
 for(let i=0;i<180*120;i++){
  g.update(1/120);
  if(g.mode==='upgrade'){const id=priority.find(id=>g.run.choices.includes(id))||g.run.choices[0];g.choose(id);picks.push({time:+g.run.time.toFixed(2),id});}
 }
 return{difficulty,seed,route,seconds:180,picks,lost:1000-g.run.lives,level:g.run.level,nextCost:threshold(g.run.level),popped:g.run.popped};
}
if(require.main===module){
 const matrix=process.argv.includes('--matrix');
 const fixedCases=matrix?[]:modes.flatMap(m=>[fixed(m.id,'opening',0,[]),fixed(m.id,'foundation',50,routes.foundation),fixed(m.id,'developed',200,routes.developed)]);
 const growthCases=matrix?modes.flatMap(m=>['wind','fire','ice'].flatMap(route=>[97213,3107,81409].map(seed=>growth(m.id,seed,route)))):modes.map(m=>growth(m.id));
 const result={note:'Seeded production autoplay; bosses disabled to isolate normal waves, 1000 lives to measure overload, not a win-rate estimate. Progress 0=entry, 1=loss line. No manual target immunity.',fixed:fixedCases,growth:growthCases};
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({cases:fixedCases.length+growthCases.length,maxLost:Math.max(...growthCases.map(c=>c.lost)),growth:growthCases.map(c=>({difficulty:c.difficulty,route:c.route,seed:c.seed,third:c.picks[2]?.time,firstCore:c.picks.find(p=>cards.find(u=>u.id===p.id).kind==='质变')?.time,level:c.level,lost:c.lost}))}));
}
module.exports={growth,fixed};

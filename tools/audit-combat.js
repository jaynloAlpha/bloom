// Fixed exposure probe, not a player win-rate estimate. Uses production hit/step.
const fs=require('node:fs');
const {Game}=require('../src/game/game'),elements=require('../src/game/elements');
function probe(build,centres){
 const g=new Game({rng:()=>.5});g.reset();g.world.clear();let dealt=0,maxFields=0;
 const ids=[];for(let row=0;row<3;row++)for(let col=0;col<5;col++)ids.push(g.world.create({position:{x:135+col*30,y:220+row*30},collider:{radius:21},balloon:{hp:100,maxHp:100,baseX:135+col*30}}));
 const damage=(game,id,n)=>{const e=game.world.get(id);if(e){e.balloon.hp-=n;dealt+=n;}};
 for(const center of centres){const id=ids.reduce((best,id)=>Math.hypot(g.world.get(id).position.x-center.x,g.world.get(id).position.y-center.y)<Math.hypot(g.world.get(best).position.x-center.x,g.world.get(best).position.y-center.y)?id:best,ids[0]);elements.hit(g,id,{damage:1,build:{...build}},damage,()=>{});}
 const initialFields=g.world.query('field').length;for(let i=0;i<360;i++){g.run.time+=1/120;elements.step(g,1/120,damage,()=>{});maxFields=Math.max(maxFields,g.world.query('field').length);}
 return{totalDamage:+dealt.toFixed(3),initialFields,maxFields,targetsDamaged:ids.filter(id=>g.world.get(id).balloon.hp<100).length};
}
const centre=[{x:195,y:250}],four=[{x:135,y:220},{x:195,y:220},{x:135,y:280},{x:195,y:280}];
const report={scenario:'15 stationary thick targets, 30px grid, one 1-damage impact per origin; 3s fixed 120Hz exposure; no shooting AI or enemy falls',cases:{tornado:probe({wind:1,pierce:1,tornado:1},centre),tornadoOverlap:probe({wind:1,pierce:1,tornado:1},four),inferno:probe({fire:1,blast:1,inferno:1},centre),firestorm:probe({fire:1,wind:1,tornado:1,firestorm:1},centre),conduit:probe({electric:1,multi:1,conduit:1},centre)}};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));

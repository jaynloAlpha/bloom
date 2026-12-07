const {performance}=require('node:perf_hooks'),fs=require('node:fs'),{Game}=require('../src/game/game'),A=require('../src/game/abilities');
function measure(optimized){
 const g=new Game();g.reset();g.world.clear();g.sound=()=>{};const shots=[];let queries=0;const query=g.world.query.bind(g.world);g.world.query=(...args)=>{queries++;return query(...args);};
 for(let i=0;i<42;i++)g.world.create({position:{x:25+i%7*55,y:100+Math.floor(i/7)*65},collider:{radius:20},balloon:{}});
 for(let i=0;i<80;i++)shots.push({position:{x:40+i%8*43,y:650},velocity:{x:0,y:-650},projectile:{homing:true,age:0}});
 const start=performance.now();
 for(let tick=0;tick<1200;tick++){g.run.time=tick/120;for(const e of shots){
  if(optimized)A.advance(g,0,e,1/120);
  else{const targets=g.world.query('collider').filter(([,t])=>t.balloon||t.boss).sort((a,b)=>Math.hypot(a[1].position.x-e.position.x,a[1].position.y-e.position.y)-Math.hypot(b[1].position.x-e.position.x,b[1].position.y-e.position.y));const t=targets[0]?.[1];if(t){const dx=t.position.x-e.position.x,dy=t.position.y-e.position.y,l=Math.hypot(dx,dy)||1,u=8/120;e.velocity.x+=(dx/l*650-e.velocity.x)*u;e.velocity.y+=(dy/l*650-e.velocity.y)*u;}}
 }}
 return{milliseconds:performance.now()-start,targetQueries:queries};
}
if(require.main===module){measure(true);measure(false);const baseline=measure(false),optimized=measure(true),r={baseline,optimized,speedup:baseline.milliseconds/optimized.milliseconds,note:'Isolated 42-target/80-projectile, 1200-tick CPU targeting benchmark, excludes movement, collisions and rendering; not device FPS.'};fs.writeFileSync('docs/homing-benchmark.json',JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r));}
module.exports={measure};

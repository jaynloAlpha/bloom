const catalog=require('../config/upgrades');
function has(run,id){return !!run.build[id]&&!run.seal?.ids.includes(id);}
function effective(run){
 if(!run.seal)return run;
 const build={...run.build},stats={...run.stats};
 for(const id of run.seal.ids){const u=catalog.find(u=>u.id===id),rank=build[id]||0;delete build[id];if(u)for(const[key,value]of Object.entries(require('./build-ranks').total(u,rank)))stats[key]-=value;}
 return{...run,build,stats,seeds:build.seed?run.seeds:[]};
}
function apply(game,source,duration=7,options={}){
 if(game.run.seal)return false;
 // Deterministic rotation, without spending gameplay RNG or deleting ownership.
 const all=Object.keys(game.run.build).filter(id=>game.run.build[id]>0),offset=(source.boss.turn||0)%Math.max(1,all.length);
 const ids=(options.ids||all.slice(offset).concat(all.slice(0,offset))).filter(id=>all.includes(id)).slice(0,options.limit??10);
 if(!ids.length)return false;
 game.run.seal={ids,left:duration,total:duration,source};game.sound('ghost_tell');return true;
}
function clear(game,silent=false){if(game.run.seal){const source=game.run.seal.source;game.run.seal=null;if(source?.boss)source.boss.sealAttack=null;if(game.run.downburst?.sealAssault&&game.run.downburst.source===source)game.run.downburst=null;if(!silent)game.sound('charge_ready');}}
function step(game,dt){const s=game.run.seal;if(s){s.left-=dt;if(s.left<=0||!game.world.query('boss').some(([,e])=>e===s.source))clear(game);}}
module.exports={has,effective,apply,clear,step};

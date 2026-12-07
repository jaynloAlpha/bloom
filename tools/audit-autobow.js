const fs=require('node:fs'),{Game}=require('../src/game/game');
const reports=[];
for(const[difficulty,start]of [['companion',731],['standard',123],['standard',731],['standard',2048],['challenge',731]]){
 let seed=start;const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};
 const g=new Game({auto:true,difficulty,rng});g.reset();let peak=0;const encounters=[];let last=null;
 for(let i=0;i<600*60&&g.mode!=='lost';i++){
  if(g.mode==='upgrade')g.choose(g.run.choices[Math.floor(rng()*g.run.choices.length)]);else g.update(1/60);
  const e=g.world.query('boss')[0]?.[1];if(e!==last){if(last)encounters.push({kind:last.boss.kind,hpLeft:+Math.max(0,last.boss.hp).toFixed(1)});last=e;}
  peak=Math.max(peak,g.world.query('balloon').length);
 }
 reports.push({difficulty,seed:start,time:+g.run.time.toFixed(1),mode:g.mode,lives:g.run.lives,bosses:g.run.bosses,level:g.run.level,shots:g.run.shots,popped:g.run.popped,peak,encounters});
}
fs.mkdirSync('vfx/previews',{recursive:true});fs.writeFileSync('vfx/previews/v7-auto-audit.json',JSON.stringify(reports,null,2)+'\n');console.log(JSON.stringify(reports));

const cfg=require('../config/scenery'),{pacing}=require('./director');
const themes=require('../config/boss-scenes');
const clamp=x=>Math.max(0,Math.min(1,x));
const keys=Object.keys(cfg.profiles.intro);
const smooth=x=>{const t=clamp(x);return t*t*t*(t*(t*6-15)+10);};
function create(){return{phase:'intro',chapter:0,pending:null,transition:null,hint:0,age:0,cloudPhase:60,wheelAngle:0,flagPhase:0,beatPhase:0,dusk:0,water:0,...cfg.profiles.intro};}
function transitionStep(game,dt){
 const s=game.run.scenery;
 if(s.pending!==null&&!s.transition&&game.sceneArtReady!==false){
  s.transition={from:s.chapter,to:s.pending,kind:'dissolve',age:0,total:cfg.journey.seconds,initial:s.hint*cfg.journey.previewAlpha};s.pending=null;
 }
 const t=s.transition;if(!t)return;t.age+=dt;
 if(t.age>=t.total){s.chapter=t.to;s.transition=null;s.hint=0;}
}
function mix(s){
 const t=s.transition;
 if(t?.kind==='dissolve')return{from:t.from,to:t.to,progress:smooth(t.age/t.total),initial:t.initial||0,preview:false};
 return{from:s.chapter,to:s.pending??themes.next(s.chapter),progress:0,initial:t?0:(s.hint||0)*cfg.journey.previewAlpha,preview:true};
}
function phase(game){
 if(game.world.query('boss').length)return'boss';
 if(game.run.bossWarning)return'warning';
 if(game.run.reentryPending||game.run.time<game.run.recoveryUntil||game.run.time<game.run.restUntil)return'recovery';
 return pacing(game.run.time).name;
}
function step(game,dt){
 const s=game.run.scenery||(game.run.scenery=create()),name=phase(game),base=cfg.profiles[name],boss=game.world.query('boss')[0]?.[1].boss;
 const blend=1-Math.exp(-dt/cfg.blendSeconds),ease=(k,target)=>s[k]+=(target-s[k])*blend;
 s.phase=name;s.age+=dt;
 if(!s.transition){
  const remaining=game.run.nextBossAt-game.run.time;
  const anticipation=smooth((cfg.journey.anticipation-remaining)/cfg.journey.anticipation);
  const approach=boss&&boss.maxHp>0 ? .45+.55*smooth(1-boss.hp/boss.maxHp) : anticipation*.45;
  ease('hint',game.sceneArtReady===false?0:approach);
 }
 for(const key of keys)ease(key,base[key]);
 ease('dusk',clamp((game.run.time-cfg.duskStart)/cfg.duskDuration));
 ease('water',boss?.kind==='swimming-bear'?1:0);
 const calm=game.difficultyId==='companion'?.72:1,enraged=boss?.enraged?1.16:1;
 s.cloudPhase=(s.cloudPhase+dt*s.cloud*calm)%620;
 s.wheelAngle=(s.wheelAngle+dt*s.wheel*calm)% (Math.PI*2);
 s.flagPhase=(s.flagPhase+dt*(.4+s.wind*.45)*calm*enraged)%1000;
 s.beatPhase=(s.beatPhase+dt*s.beat*Math.PI*2)% (Math.PI*2);
}
function view(game,ambientAge=0){
 const s=game.run.scenery||create();
 if(!['ready','won','lost'].includes(game.mode))return s;
 return{...s,age:ambientAge,cloudPhase:(60+ambientAge*s.cloud)%620,wheelAngle:ambientAge*s.wheel,flagPhase:ambientAge*.55,beatPhase:ambientAge*s.beat*Math.PI*2};
}
module.exports={create,phase,step,view,transitionStep,mix,smooth};

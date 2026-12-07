const stage=require('./festival-stage');
const phases={
 'masked-capybara':['blow','guard','inhale'],giraffe:['juggle','neck-spin','leaf-breath'],
 'swimming-bear':['roll','paw'],bat:['sonic','seal','downburst'],carousel:['waltz','gallop','encore']
};
function step(game,e,dt){
 const b=e.boss,valid=phases[b.kind];if(!valid)return;
 b.legacyFlash=Math.max(0,(b.legacyFlash||0)-dt);
 if(b.hp<=b.maxHp*.5&&!b.legacyPhaseTwo){b.legacyPhaseTwo=true;b.legacyFlash=1.1;b.phaseTime=Math.max(b.phaseTime,1.1);stage.hazard(game,e,'transform',{life:1.1,warning:0,radius:65});game.sound('boss_warning',.6);}
 const token=b.phase+':'+b.turn;
 if(b.legacyToken===token)return;b.legacyToken=token;
 if(b.phase==='idle'||b.phase==='stunned'){stage.cleanup(game,b.stageId,true,b.phase==='idle');return;}
 if(!b.legacyPhaseTwo||!valid.includes(b.phase))return;
 const code=b.kind==='bat'&&b.phase==='seal'?'cage':'interrupt';
 const p=stage.prop(game,e,b.kind==='swimming-bear'?'white':b.kind==='giraffe'?'noteShield':'pink',{x:e.position.x+(b.turn%2?65:-65),y:e.position.y+62,pattern:'stationary',role:'counter',counter:code,hp:2,life:3.5,warning:.45,expectedPhase:b.phase});
 if(b.kind==='masked-capybara'){
  if(b.phase==='blow')stage.fan(game,e,'foam',2,{pattern:'wave',vy:44});
  if(b.phase==='guard')stage.hazard(game,e,'mirror-aura',{life:2.8,warning:.7,radius:60});
  if(b.phase==='inhale')stage.fan(game,e,'speech',2,{vy:47,vx:48});
 }else if(b.kind==='giraffe'){
  if(b.phase==='neck-spin')stage.fan(game,e,'white',2,{vx:70,vy:48});else if(b.phase==='leaf-breath')stage.hazard(game,e,'vortex',{y:e.position.y+100,radius:80,life:2,warning:.6});
 }else if(b.kind==='swimming-bear'){
  stage.hazard(game,e,b.phase==='roll'?'ice':'mirror-aura',{y:e.position.y+100,radius:70,life:2.4,warning:.8});
 }else if(b.kind==='bat'){
  stage.fan(game,e,'speech',2,{pattern:'track',warning:.6,vy:48});
 }else if(b.kind==='carousel'){
  stage.fan(game,e,b.phase==='encore'?'tourist':'note',2,{pattern:'wave',vy:48});
 }
 return p;
}
module.exports={step};

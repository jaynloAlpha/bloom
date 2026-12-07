const catalog=require('../config/festival-bosses'),stage=require('./festival-stage');
const {difficulty}=require('../config/difficulties');
const byId=new Map(catalog.map(b=>[b.id,b]));
function spec(kind){return byId.get(kind);}
function entrance(kind,age){
 const u=Math.max(0,Math.min(1,age/1.4)),q=1-u,s=q*q*q;
 if(kind==='barista')return{x:195+s*250,y:174,angle:0,scale:1};
 if(kind==='loofah-granny'||kind==='zipper-bun')return{x:195,y:174+q*62,angle:Math.sin(u*9)*q*.08,scale:Math.max(.12,1-s)};
 if(kind==='trick-board')return{x:195,y:174-s*260,angle:Math.sin(u*8)*q*.12,scale:1};
 if(kind==='elegant-penguin')return{x:195-s*260,y:174+Math.sin(u*10)*q*5,angle:Math.sin(u*14)*q*.25,scale:1};
 if(kind==='roaring-sword')return{x:195,y:174-s*260+Math.sin(u*12)*q*16,angle:Math.sin(u*8)*q*.12,scale:1};
 if(kind==='vintage-car')return{x:195+s*320-35*Math.sin(u*Math.PI*2)*q,y:174+Math.sin(u*6*Math.PI)*q*6,angle:Math.sin(u*9)*q*.3,scale:1};
 if(kind==='city-bus')return{x:195-s*320,y:174+Math.sin(u*12)*q*12,angle:Math.sin(u*8)*q*.1,scale:1};
 return{x:195,y:174,angle:Math.sin(u*8)*q*.06,scale:Math.max(.12,1-s)};
}
function counter(game,e,kind='pink',code='interrupt',x=e.position.x,y=e.position.y+75){return stage.prop(game,e,kind,{x,y,role:'counter',counter:code,pattern:'stationary',life:4,hp:2,radius:16});}
function enterSkill(game,e,s){
 if(e.boss.encounter){require('./boss-encounters').start(game,e,s.id,true);return;}
 const b=e.boss;b.phase=s.id;b.phaseTime=s.duration;b.skillAge=0;b.emitIn=0;b.emitted=0;b.beat=0;b.stageCounter=0;b.milkPopped=false;b.rulePage=-1;b.ingredientHeals=0;
 if(['symbols','rhythm','stones','ice-step','shout','template','engine','landmark','allow','soldiers'].includes(s.id))stage.wave(game,e,spec(b.kind).balloonRank,2);
 if(b.healBank){b.hp=Math.min(b.maxHp,b.hp+b.healBank);b.healBank=0;b.healFlash=.5;}
 game.sound('boss_tell',.65);
 switch(s.id){
  case 'turn':stage.fan(game,e,'coffee',3,{bounces:2,gravity:65});break;
  case 'refuse':stage.prop(game,e,'foam',{hp:1,pattern:'stationary',life:s.duration+.1,radius:23});break;
  case 'stasis':stage.rule(game,e,'stasis',2);stage.hazard(game,e,'clock',{life:2,warning:0});break;
  case 'mirror':{
   stage.rule(game,e,'mirror',3);for(const[,a]of game.world.query('balloon')){a.position.x=390-a.position.x;a.balloon.baseX=390-a.balloon.baseX;}
   for(const[,a]of game.world.query('projectile')){a.position.x=390-a.position.x;a.velocity.x*=-1;}break;
  }
  case 'laser':case 'spotlight':case 'steam':case 'headlights':
   stage.hazard(game,e,s.id,{life:s.duration,warning:.85,reverse:false});
   if(s.id==='spotlight'||b.phaseTwo&&s.id==='steam')stage.hazard(game,e,s.id,{life:s.duration,warning:1.05,reverse:true});
   counter(game,e,'pink','interrupt');break;
  case 'waterfall':counter(game,e,'white','interrupt',55,e.position.y+90);counter(game,e,'white','interrupt',335,e.position.y+90);break;
  case 'frame':stage.hazard(game,e,'frame',{x:195,y:e.position.y+140+(b.turn%2)*80,radius:95,life:4,warning:.8});counter(game,e,'pink');break;
  case 'ban':stage.rule(game,e,'ban',4);for(const x of [135,255])counter(game,e,'appeal','appeal',x,e.position.y+65);break;
  case 'paint':b.paintCracks=0;counter(game,e,'mirror','interrupt',e.position.x+70,e.position.y+65);break;
  case 'camera':stage.hazard(game,e,'camera',{warning:1.3,life:2.6,radius:68});counter(game,e,'pink');break;
  case 'affirm':b.noteShields=3;for(let i=0;i<3;i++)stage.prop(game,e,'noteShield',{x:e.position.x+(i-1)*42,y:e.position.y+65,role:'counter',counter:'shield',pattern:'orbit',phase:i*Math.PI*2/3,life:5,hp:2});break;
  case 'doubt':stage.hazard(game,e,'vortex',{x:195,y:e.position.y+115,radius:135,life:3.5,warning:.6});counter(game,e,'trophy');break;
  case 'lambs':{
   const n=Math.max(2,Math.round(5*difficulty(game).bossCount));b.lambLeft=0;b.lambHealed=false;for(let i=0;i<n;i++)if(stage.prop(game,e,'lamb',{x:45+(i+.5)*300/n,vy:45,pattern:'wave',phase:i,life:6,hp:2})!==null)b.lambLeft++;break;
  }
  case 'edict':counter(game,e,'pink','edict',195,e.position.y+130);stage.hazard(game,e,'edict',{x:195,y:e.position.y+140,life:3.6,warning:.8,radius:150});break;
  case 'trophy':case 'lastlap':b.driftVx=0;b.dashStart={...e.position};break;
  case 'stagefall':stage.hazard(game,e,'stage-cracks',{x:195,y:e.position.y+145,life:3.5,radius:140});counter(game,e,'pink');break;
  case 'allow':counter(game,e,'pink');break;
 }
}
function burst(game,e,kind,count,options={}){stage.fan(game,e,kind,count,options);game.sound('release_soft',.45);}
function active(game,e,s,tempo){
 const b=e.boss,t=b.skillAge,d=difficulty(game),hard=b.phaseTwo?1:0;
 const every=(interval,limit,fn)=>{b.emitIn-=tempo;if(b.emitIn<=0&&b.emitted<limit){const i=b.emitted++;b.emitIn=interval;fn(i);}};
 switch(s.id){
  case 'turn':break;
  case 'symbols':every(.3,4,i=>burst(game,e,'speech',3,{pattern:'wave',vy:55+i*5,phase:i}));break;
  case 'coffee':every(.8,3,i=>{burst(game,e,'coffee',2,{x:e.position.x+(i-1)*35,gravity:45,vy:45});stage.hazard(game,e,'coffee-pool',{x:75+i*110+(i===2?-14:0),y:Math.min(game.layout.dangerY-180,e.position.y+190+i*38),radius:45,life:2.4,warning:.7});});break;
  case 'notes':every(.52,6,i=>burst(game,e,'note',2,{pattern:i%2?'track':'fall',vy:i%2?50:86,color:i%2?'pink':'blue',phase:i}));break;
  case 'refuse':if(b.phaseTime<=0&&!b.milkPopped){stage.stun(game,e,3);return;}break;
  case 'steam':every(.8,3,i=>burst(game,e,'steam',2,{vy:48+i*8}));break;
  case 'ladle':every(.8,3,i=>burst(game,e,'loofah',1,{vx:(i-1)*55,vy:-42,gravity:82,bounces:3}));break;
  case 'rhythm':{
   const beats=[0,.65,1.3,1.52,1.74,2.4];if(b.beat<beats.length&&t>=beats[b.beat]){const n=b.beat++,side=n%2?-1:1;burst(game,e,'loofah',hard?2:1,{x:e.position.x+side*45,vx:side*40,vy:65});}break;
  }
  case 'speech':every(.6,5,i=>{burst(game,e,'speech',4,{spread:85-i*8,vy:54});if(i===4)counter(game,e,'pink');});break;
  case 'pressure':every(.45,6,i=>{burst(game,e,'steam',2,{x:e.position.x+(i%2?45:-45),vy:75});if(i===1)stage.hazard(game,e,'steam',{life:1.7,warning:.6,reverse:true});});break;
  case 'stones':every(.5,6,i=>burst(game,e,i%2?'white':'black',2,{vx:i%2?78:-78,vy:48,bounces:i%2?0:1,gravity:35}));break;
  case 'stasis':break;
  case 'waterfall':every(.42,6,i=>{for(let lane=0;lane<3;lane++)if(lane!==(b.turn%3))burst(game,e,i%2?'white':'black',1,{x:60+lane*135,vx:0,vy:75});});break;
  case 'mirror':every(.7,4,i=>burst(game,e,i%2?'black':'white',3,{vx:(i%2?1:-1)*50,vy:50}));break;
  case 'rules':{
   const page=Math.min(2,Math.floor(t/1.25));if(page!==b.rulePage){b.rulePage=page;stage.rule(game,e,['full','reverse','gather-left'][page],1.8);burst(game,e,page%2?'black':'white',2,{vy:55});}break;
  }
  case 'sleeves':every(.75,3,i=>{for(let j=0;j<4;j++)stage.prop(game,e,'pink',{x:e.position.x+Math.cos(j*Math.PI/2)*60,y:e.position.y+60+Math.sin(j*Math.PI/2)*25,vx:Math.cos(j*Math.PI/2)*35,vy:45,pattern:'orbit',phase:j*Math.PI/2,role:j===i%4?'counter':'attack',counter:'interrupt'});});break;
  case 'ice-step':every(.55,6,i=>{stage.hazard(game,e,'ice',{x:50+i*55,y:game.layout.dangerY-190,radius:39,life:2.2,warning:.5});burst(game,e,'white',1,{x:60+i*45,vy:55});});break;
  case 'laser':b.paintCracks=Math.min(4,Math.floor(t*1.5));break;
  case 'sing':every(.48,7,i=>burst(game,e,i%2?'black':'pink',2,{pattern:'wave',phase:i,vy:i%2?62:46,role:i%2?'attack':'counter',counter:'interrupt'}));break;
  case 'stagefall':every(.55,6,i=>burst(game,e,i%3?'note':'trophy',2,{vy:60,pattern:'wave',phase:i}));break;
  case 'shout':every(hard?.45:.72,hard?5:3,i=>burst(game,e,i===2?'stamp':'speech',1,{radius:i===2?23:18,pattern:i===0?'track':'fall',vy:i===1?105:70,gravity:i===2?38:0,bomb:i===2}));break;
  case 'spotlight':every(.8,3,i=>burst(game,e,'speech',1,{pattern:'track',vy:50,phase:i}));break;
  case 'cable':every(.7,4,i=>{burst(game,e,'trophy',1,{pattern:'track',vy:65,vx:(i%2?1:-1)*65});stage.hazard(game,e,'replay',{x:60+i*85,y:e.position.y+150,radius:45,life:2.4,warning:.5});});break;
  case 'portraits':every(.65,5,i=>burst(game,e,'speech',1,{pattern:'track',warning:.25,vy:55,smoke:true,phase:i}));break;
  case 'ban':every(.6,6,i=>burst(game,e,'speech',2,{pattern:i%2?'track':'wave',vy:70,phase:i}));break;
  case 'ingredients':every(.55,5,i=>burst(game,e,i===2?'coldIngredient':'loofah',2,{vy:55,vx:(i-2)*16,phase:i}));break;
  case 'template':every(.6,5,i=>{if(i!==b.turn%4)burst(game,e,['loofah','white','stamp'][i%3],2,{vy:55});else b.fizzle=.3;});break;
  case 'stamp':if(!b.emitted&&t>.6){b.emitted=1;stage.hazard(game,e,'coffee-pool',{x:195,y:e.position.y+180,radius:80,life:2.4,warning:.65});burst(game,e,'stamp',1,{x:195,vy:85,radius:26});}break;
  case 'frame':every(.7,5,i=>burst(game,e,'white',2,{pattern:'wave',vy:44,phase:i}));break;
  case 'zipper':every(.5,6,i=>{burst(game,e,'coffee',2,{vy:60});b.fizzle=i%3===2?.7:0;});break;
  case 'headlights':every(.7,4,i=>burst(game,e,i===3?'white':'coin',3,{spread:65,vy:i===3?98:53,color:i===3?'blue':'gold'}));break;
  case 'drift':{
   e.position.x=195+Math.sin(t*2.1)*125;e.position.y=174+Math.cos(t*2.1)*22;
   every(.9,4,i=>{burst(game,e,'record',1,{x:e.position.x,vy:60,vx:i%2?65:-65,bounces:1,life:5});b.tires=Math.max(1,(b.tires||4)-1);});break;
  }
  case 'engine':every(.8,3,i=>burst(game,e,'steam',3,{radius:13+i*3,vy:45+i*12,spread:100}));break;
  case 'paint':b.mirrorIn=Math.max(0,(b.mirrorIn||0)-tempo);break;
  case 'lastlap':case 'trophy':{
   const target=game.slingX-Math.max(-140,Math.min(140,(game.aim?.x||0)*2)),want=Math.max(-160,Math.min(160,(target-e.position.x)*2));b.driftVx+=(want-b.driftVx)*Math.min(1,tempo*.9);e.position.x+=b.driftVx*tempo;
   if(e.position.x<65||e.position.x>325||t>3.6){e.position.x=Math.max(65,Math.min(325,e.position.x));stage.stun(game,e,2);return;}
   every(.7,5,i=>burst(game,e,s.id==='trophy'?'trophy':'record',1,{x:e.position.x,vy:70,vx:b.driftVx*.3}));break;
  }
  case 'city':every(.55,6,i=>burst(game,e,i%2?'speech':'coin',1,{pattern:i%2?'wave':'track',vy:66,color:i%2?'grey':'gold',phase:i}));break;
  case 'landmark':every(1.1,2,i=>{stage.hazard(game,e,'landmark',{x:i?285:105,y:e.position.y+180,radius:55,life:3.5,warning:.8});burst(game,e,'white',3,{x:i?305:85,vy:42,pattern:'wave',phase:i});});break;
  case 'camera':if(t>1.3&&!b.cameraFired){b.cameraFired=true;b.cameraFlash=.2;e.position.x=e.position.x<195?285:105;if(game.aim)stage.rule(game,e,'slow',2.5);}break;
  case 'horn':every(.5,7,i=>burst(game,e,i%2?'black':'coin',2,{role:i%2?'attack':'counter',counter:'interrupt',vy:50,bounces:1,gravity:35}));break;
  case 'tourists':every(.65,5,i=>burst(game,e,'tourist',1,{pattern:'orbit',phase:i*1.25,vy:65,radius:16}));break;
  case 'affirm':if(!b.noteShields&&b.phaseTime>.4)stage.stun(game,e,2.2);break;
  case 'doubt':every(.55,6,i=>burst(game,e,'speech',1,{pattern:'wave',vy:48,phase:i}));break;
  case 'lambs':break;
  case 'allow':every(.55,7,i=>burst(game,e,'noteShield',2,{vy:52,pattern:'wave',phase:i}));break;
  case 'money':every(.8,3,i=>{burst(game,e,'coin',3,{pattern:'wave',vy:62,phase:i});for(const side of[-1,1])stage.hazard(game,e,'coin-crater',{x:195+side*(70+i*25),y:e.position.y+175,radius:28,life:2.1,warning:.9});});break;
  case 'evidence':every(.65,5,i=>burst(game,e,i===4?'mirror':'speech',1,{role:i===4?'locked':'attack',pattern:i===4?'stationary':'wave',life:i===4?4:6,vy:42,radius:i===4?22:15,phase:i}));break;
  case 'edict':every(.8,4,i=>burst(game,e,'speech',2,{x:i%2?60:330,vx:i%2?55:-55,vy:45}));break;
  case 'soldiers':every(.7,5,i=>burst(game,e,'soldier',2,{pattern:'march',vy:58,hp:2,phase:i}));break;
  case 'confirm':every(.9,4,i=>{for(const x of [85,195,305])stage.prop(game,e,'popup',{x,y:e.position.y+130+(i%2)*60,pattern:'stationary',hp:1,life:2.2,radius:21});if(i%2===0)burst(game,e,'coin',1,{vy:75});});break;
 }
}
function step(game,e,tempo){
 const b=e.boss,c=spec(b.kind);if(!c)return false;
 b.skillAge=(b.skillAge||0)+tempo;b.fizzle=Math.max(0,(b.fizzle||0)-tempo);b.cameraFlash=Math.max(0,(b.cameraFlash||0)-tempo);b.healFlash=Math.max(0,(b.healFlash||0)-tempo);
 if(b.phase==='enter'){const p=entrance(b.kind,b.skillAge);e.position.x=p.x;e.position.y=p.y;}
 if(!b.phaseTwo&&b.hp<=b.maxHp*.5){b.phaseTwo=true;b.phase='transform';b.phaseTime=1.25;b.skillAge=0;stage.cleanup(game,b.stageId);stage.hazard(game,e,'transform',{life:1.25,warning:0,radius:75});game.sound('boss_warning',.7);return true;}
 if(b.phase==='stunned'){if(b.phaseTime<=0){b.phase='idle';b.phaseTime=c.recovery;}return true;}
 const s=c.skills.find(s=>s.id===b.phase);if(s)active(game,e,s,tempo);
 if(s&&b.phase!==s.id)return true;
 if(b.phaseTime>0)return true;
 if(b.phase==='tell')enterSkill(game,e,c.skills[b.nextSkill]);
 else if(b.phase==='transform'){b.nextSkill=4;b.phase='tell';b.phaseTime=c.warning;b.skillAge=0;}
 else if(b.phase==='enter'||b.phase==='idle'){
  b.nextSkill=(b.turn||0)%(b.phaseTwo?5:4);b.turn++;b.phase='tell';b.phaseTime=c.warning;b.skillAge=0;b.cameraFired=false;game.sound('boss_tell');
 }else{b.phase='idle';b.phaseTime=c.recovery;b.skillAge=0;b.noteShields=0;stage.cleanup(game,b.stageId,true,true);}
 return true;
}
module.exports={spec,step,enterSkill,entrance};

// v37 formal encounters. Legacy v30 fixtures remain explicit; new spawns use
// only real balloon ammunition and never invisible damage or projectile bans.
const C=require('../config/boss-summons'),B=require('./boss-summon-balloons'),A=require('./boss-acting');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function init(g,e){const b=e.boss;if(b.encounter)return b.encounter;const s=require('./boss-encounters').init(g,e);Object.assign(s,{version:37,moveIndex:0,summonMove:null,schedule:[],emitted:0,rewardLeft:12+Math.floor(C.spec(b.kind).index*.7),suppressed:{},group:0,flags:{},activeLanes:[],peak:0});return s;}
function record(e,event,detail){require('./boss-encounters').record(e,event,detail);}
function start(g,e,index=0,active=false){const s=init(g,e),m=C.spec(e.boss.kind).moves[index%3],p=C.profile(g);Object.assign(s,{stage:active?'active':'tell',clock:0,moveIndex:index%3,move:m.actor,summonMove:m.id,phaseTotal:active?m.duration:Math.max(p.tell,m.tell),schedule:[],actingCues:[],lastAttack:undefined,nextBeat:null,activeLanes:[],flags:{}});s.casts++;s.group=e.boss.stageId+':'+s.casts;e.boss.phase=active?m.actor:'tell';e.boss.turn=index+1;e.boss.nextSkill=Math.max(0,require('../config/festival-bosses').find(c=>c.id===e.boss.kind)?.skills.findIndex(c=>c.id===m.actor)??0);record(e,'tell',m.id);g.sound('boss_tell',.6);if(active)plan(g,e);return s;}
function plan(g,e){
 const b=e.boss,s=b.encounter,c=C.spec(b.kind),p=C.profile(g),m=c.moves[s.moveIndex],child=g.difficultyId==='companion',h=s.phaseTwo&&!child;
 const queue=(at,variant,options={})=>s.schedule.push({at,variant,options:{slot:s.schedule.length,...options}});
 const n=(base)=>Math.max(1,Math.round(base*p.count));
 const fan=(at,count=4,options={})=>{const len=n(count);for(let i=0;i<len;i++)queue(at+i*.045,options.variant||0,{...options,vx:(i-(len-1)/2)*43+(options.vx||0)});};
 const row=(at,count=4,y=300,options={})=>{const len=n(count);for(let i=0;i<len;i++){const x=50+i*290/Math.max(1,len-1);queue(at,options.variant||0,{pattern:'anchor',anchor:{x,y},hold:.7,...options});}};
 const col=(at,count=5,x=195,options={})=>{for(let i=0;i<n(count);i++)queue(at+i*.2,options.variant||0,{pattern:'anchor',anchor:{x,y:Math.max(130,Math.min(g.layout.dangerY-180,e.position.y+190)-i*39)},hold:.65,...options});};
 const mother=(at,options={})=>queue(at,1,{hp:c.hp*2.2,radius:30,children:child?1:3,speed:.65,counter:'mother',...options});
 const lane=(x,counter)=>s.schedule.push({at:.18,kind:'lane',x,options:{counter,slot:s.schedule.length}});
 const producer=(at,counter,options={})=>queue(at,1,{pattern:'anchor',anchor:{x:options.x||195,y:Math.min(g.layout.dangerY-240,e.position.y+125)},hold:4.5,producer:child?0:2,counter,...options});
 switch(m.pattern){
  case 'fan':for(let i=0;i<3;i++)fan(.35+i*.95,3,{vx:(i-1)*65});break;
  case 'mother':mother(1,{vy:-20});if(h)fan(2.5,3);break;
  case 'masks':for(const side of[-1,1]){queue(.2,0,{pattern:'anchor',anchor:{x:195+side*90,y:e.position.y+105},hold:4,counter:side<0?'mask-left':'mask-right',hp:c.hp*1.6});fan(1.2+(side+1)*.65,3,{vx:side*65,gate:side<0?'mask-left':'mask-right'});}break;
  case 'snake':for(let i=0;i<n(6);i++)queue(.3+i*.45,0,{pattern:'snake',speed:.9});break;
  case 'orbit':for(let i=0;i<n(7);i++)queue(.35+i*.33,i%3===0?1:0,{pattern:'orbit',counter:i===0?'rigging':undefined});break;
  case 'jab':for(let i=0;i<3;i++)col(.25+i*1.35,3,195+(i-1)*70,{speed:1.25-i*.15,variant:1,counter:i===0?'rigging':undefined});break;
  case 'rise':for(let i=0;i<3;i++)fan(.3+i*1.05,3,{vy:-85});break;
  case 'split':for(const side of[-1,1])queue(.6+(side+1)*.5,1,{vx:side*80,children:child?1:2,counter:'ring',speed:.7});break;
  case 'lane':for(const x of(child?[195]:[115,275])){lane(x,'ring');col(1.5,5,x);}break;
  case 'echo':row(.25,4,e.position.y+115);row(1.65,4,e.position.y+90,{speed:1.15});break;
  case 'cage':queue(.5,1,{pattern:'anchor',anchor:{x:195,y:e.position.y+135},hold:3,counter:'cage',role:'cage'});if(h)fan(2.3,4);break;
  case 'vfan':fan(.4,5,{speed:.8});fan(2,5,{speed:1.2});break;
  case 'triple':for(const[port,x]of[85,195,305].entries())col(.35,3,x,{counter:'horse',port});break;
  case 'orbit-lane':lane(s.phaseTwo?275:115,'axle');for(let i=0;i<n(7);i++)queue(.4+i*.43,0,{pattern:'orbit',speed:1.1});col(2.4,3,s.phaseTwo?275:115);break;
  case 'pump':if(!s.suppressed.pump)producer(.5,'pump');else fan(.8,3);break;
  case 'pour':for(let i=0;i<n(9);i++)queue(.2+i*.38,0,{vx:Math.sin(i*.8)*100,vy:-15});break;
  case 'foam':mother(.65,{children:child?1:4});if(h)mother(2.5,{vx:50,children:2});break;
  case 'return':for(let i=0;i<n(7);i++)queue(.35+i*.45,0,{pattern:'return',vx:i%2?115:-115});break;
  case 'lob':for(let i=0;i<3;i++)fan(.35+i*1.15,4,{vy:-110,vx:(i-1)*65});break;
  case 'inward':for(let i=0;i<n(6);i++)queue(.35+i*.5,i%2,{pattern:'converge',anchor:{x:195},vx:i%2?85:-85});break;
  case 'pressure':s.pressure=1;s.suppressed.valve=0;producer(.5,'valve',{producer:child?0:3});col(2.4,5,195,{variant:0,gate:'valve'});break;
  case 'five':row(.2,4,e.position.y+125,{counter:'five',hold:2.2});queue(2,1,{pattern:'anchor',anchor:{x:195,y:e.position.y+125},hold:.6,counter:'five',role:'fifth'});break;
  case 'cascade':for(let i=0;i<3;i++)row(.3+i*1.1,4,e.position.y+95,{variant:i%2,speed:.8+i*.2});break;
  case 'swap':for(let i=0;i<n(10);i++)queue(.2+i*.35,i%2,{pattern:'snake',speed:i%2===s.cycle%2?1.5:.65});break;
  case 'converge':for(let i=0;i<3;i++)row(.25+i*1.1,3,e.position.y+85,{variant:1,pattern:'converge',anchor:{x:195},vx:(i-1)*55});break;
  case 'notes':for(let i=0;i<3;i++){fan(.35+i*1.2,3);if(i===2)queue(3,0,{hp:c.hp*2,radius:28,speed:1.4,counter:'held-note'});}break;
  case 'ring':for(let i=0;i<n(8);i++){const a=i/Math.max(1,n(8))*Math.PI*2;queue(.4,1,{pattern:'anchor',anchor:{x:195+Math.cos(a)*95,y:e.position.y+140+Math.sin(a)*70},hold:1.7,speed:1.35});}break;
  case 'shout':for(let i=0;i<3;i++)fan(.35+i*1.15,3+i,{speed:1+i*.16});if(h)fan(4.1,3,{speed:1.3});break;
  case 'rapid':col(1.35,10,195,{speed:1.3});break;
  case 'microphone':if(!s.suppressed.microphone)for(const x of(child?[195]:[95,295]))producer(.4,'microphone',{x});else fan(1,4);break;
  case 'conveyor':s.suppressed.input=0;producer(.3,'input',{x:s.phaseTwo?295:95,producer:0,hold:4});for(let i=0;i<n(7);i++)queue(1+i*.4,i%3?0:1,{pattern:'return',vx:s.phaseTwo?-120:120,gate:i>1?'input':undefined});break;
  case 'armor':row(.4,5,e.position.y+110,{variant:1,armor:child?0:1});break;
  case 'bun':mother(.8,{children:child?1:4,armor:child?0:1});break;
  case 'drift':for(let i=0;i<n(8);i++)queue(.2+i*.4,1,{pattern:'anchor',anchor:{x:55+i*280/Math.max(1,n(8)-1),y:e.position.y+105},hold:1.6,speed:.85});break;
  case 'race':lane(s.cycle%2?100:290,'tire');col(1.65,8,s.cycle%2?100:290,{counter:'tire'});break;
  case 'bounce':for(let i=0;i<n(7);i++)queue(.3+i*.45,0,{pattern:'bounce',vx:i%2?65:-65,vy:-70});break;
  case 'stops':for(const side of[-1,1])producer(.3,'stop-'+(side<0?'left':'right'),{x:195+side*100,producer:0});row(1.7,5,e.position.y+90,{pattern:'converge',anchor:{x:s.route<0?95:295},route:true});break;
  case 'tourist':for(let i=0;i<n(h?3:2);i++)queue(.5+i*.7,0,{role:'tourist',counter:'camera',vx:(i-1)*75,speed:.7,producer:h&&i===1?1:0});break;
  case 'bus-lane':lane(s.route<0?100:290,'stop-left');col(1.5,5,s.route<0?100:290,{speed:.9});col(3.5,3,s.route<0?100:290,{speed:1.35});break;
  case 'shield':row(.3,4,e.position.y+150,{armor:child||h?0:1,counter:'paper'});row(1.15,4,e.position.y+95,{speed:1.2});break;
  case 'spiral':for(let i=0;i<n(10);i++)queue(.2+i*.32,0,{pattern:'spiral',speed:h?1.4:1});break;
  case 'trophy':row(.25,4,e.position.y+100);queue(1,1,{role:'trophy',counter:'trophy',speed:.65,hp:c.hp*2.4,radius:30});break;
  case 'gold':fan(.3,6);col(1.8,6,s.cycle%2?105:285);if(h)producer(.5,'phone',{producer:2});break;
  case 'army':row(.3,5,e.position.y+155,{armor:child?0:1,counter:'soldier'});row(1.3,5,e.position.y+95,{speed:1.3});if(h){lane(195,'phone');col(2.7,4,195);}break;
  case 'popup':for(let i=0;i<n(h?3:2);i++)mother(.5+i*1.35,{vx:(i-1)*75,counter:'phone',producer:s.suppressed.phone?0:1});if(h)col(2,5,195);break;
 }
 // Second phase combines a small secondary formation, not a second skill decal.
 if(h&&c.index>=4&&!['army','popup','gold'].includes(m.pattern))fan(m.duration-1.1,3,{variant:0,speed:1.2});
 s.schedule.sort((a,b)=>a.at-b.at);s.releasePlan={pattern:m.pattern,first:s.schedule[0]?.at??0,last:s.schedule[s.schedule.length-1]?.at??0};s.actionLastClock=null;record(e,'attack',m.id);
}
function step(g,e,dt){const b=e.boss,s=init(g,e),c=C.spec(b.kind),p=C.profile(g);b.age+=dt;b.flash=Math.max(0,(b.flash||0)-dt);b.springTime=Math.min(1,(b.springTime||0)+dt);s.vulnerable=Math.max(0,(s.vulnerable||0)-dt);s.control=Math.max(0,(s.control||0)-dt);
 if(b.hp<=b.maxHp*.5&&!s.phaseTwo){s.phaseTwo=true;b.phaseTwo=b.legacyPhaseTwo=b.enraged=true;s.stage='transform';s.clock=0;s.phaseTotal=1.6;s.schedule=[];b.phase='transform';require('./build-seal').clear(g,true);record(e,'transform',b.kind);g.sound('boss_warning',.65);}
 const rate=['tell','enter','transform'].includes(s.stage)?1:p.tempo*(e.status?.frost>0?.9:1);s.clock+=dt*rate;b.skillAge=s.clock;b.phaseTime=Math.max(0,s.phaseTotal-s.clock);
 position(g,e,dt);
 if(s.stage==='enter'&&s.clock>=s.phaseTotal)start(g,e,0);
 else if(s.stage==='transform'&&s.clock>=s.phaseTotal)start(g,e,(s.moveIndex+1)%3);
 else if(s.stage==='tell'&&s.clock>=s.phaseTotal){s.stage='active';s.clock=0;s.phaseTotal=c.moves[s.moveIndex].duration;b.phase=s.move;plan(g,e);}
 else if(s.stage==='active'){
  s.nextBeat=s.schedule[0]?.at??null;let count=0;
  while(s.schedule.length&&s.schedule[0].at<=s.clock&&count++<10){const next=s.schedule.shift();if(next.options.gate&&s.suppressed[next.options.gate])continue;if(next.options.route)next.options.anchor={x:s.route<0?95:295};if(next.kind==='lane'){const lane=B.lane(g,e,next.x,{...next.options,actionCue:true});if(lane!==null){s.activeLanes.push(lane);A.cue(e);s.lastAttack=b.age;s.actionLastClock=s.clock;}continue;}const id=B.spawn(g,e,next.variant,{...next.options,actionCue:true}),a=g.world.get(id);if(a?.balloon.summon.role==='cage'){if(require('./build-seal').apply(g,e,7,{limit:1}))a.balloon.summon.saved=[...g.run.seal.ids];}if(a?.balloon.summon.role==='fifth')for(const[,n]of g.world.query('balloon'))if(n.balloon.summon?.group===s.group)n.balloon.summon.speed=s.brokenFiveGroup===s.group?.8:1.7;}
  if(s.clock>=s.phaseTotal){s.stage='recover';s.clock=0;s.phaseTotal=c.moves[s.moveIndex].recover;b.phase='idle';record(e,'recover',s.summonMove);}
 }else if(s.stage==='recover'&&s.clock>=s.phaseTotal){s.cycle++;start(g,e,(s.moveIndex+1)%3);}
 return true;
}
function position(g,e,dt){const b=e.boss,s=b.encounter,kind=b.kind,placement=kind==='giraffe'?require('./boss-geometry').giraffePlacement(g.layout):null;
 if(placement)b.artScale=placement.scale;if(kind==='swimming-bear')b.artScale=Math.min(1,Math.max(.65,(g.layout.dangerY-230)/220));
 const at=placement?.y??(kind==='swimming-bear'?210:kind==='bat'?190:174);e.position.y=at+Math.sin(b.age*1.4)*7;
 let target=195+Math.sin(b.age*(kind==='vintage-car'?1.4:.65))*(kind==='giraffe'?42:kind==='vintage-car'?115:65);
 if(kind==='vintage-car'&&s.crashAt){target=s.crashSide<0?60:330;if(g.run.time>=s.crashAt&&!s.crashed){s.crashed=true;s.vulnerable=2.5;g.sound('shield_break',.7);record(e,'crash',s.crashSide);}if(s.crashed&&g.run.time>s.crashAt+2.5){s.crashAt=0;s.crashed=false;}}
 const old=e.position.x;e.position.x+=clamp(target-e.position.x,-dt*100,dt*100);s.carVx=(e.position.x-old)/dt;
 b.maskLift=Math.min(1,(b.maskLift||0)+dt*3);
}
module.exports={init,start,step,plan,position};


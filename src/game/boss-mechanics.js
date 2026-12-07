// Each entry owns a different decision loop. Helpers share transport/collision,
// never the outcome of breaking a target.
const E=()=>require('./boss-encounters');
const S=()=>require('./festival-stage');
const {designs}=require('../config/boss-designs');
const TAU=Math.PI*2;
function anchor(game,e,key,kind,dx,dy,options={}){
 return E().part(game,e,key,kind,e.position.x+dx,e.position.y+dy,{offset:{x:dx,y:dy},...options});
}
function fixed(game,e,key,kind,x,y,options={}){return E().part(game,e,key,kind,x,y,{...options});}
function prepare(game,e,move){
 const b=e.boss,s=b.encounter,h=s.phaseTwo,at=e.position;
 s.flags={};s.gauge=0;s.combo=0;s.queued=0;s.spinBudget=h?3:2;s.paperBeat=0;
 switch(b.kind){
  case 'masked-capybara':
   if(move==='inhale')anchor(game,e,'recoil','foam',0,90,{label:'反冲',mechanic:'recoil',hp:2,priority:4});
   else if(move==='guard')for(const side of(h?[-1,1]:[0]))anchor(game,e,'mask'+side,'mirror',side*44,55,{label:h?'半面具':'整面具',mechanic:'mask',side,radius:h?24:31});
   break;
  case 'giraffe':
   anchor(game,e,'rigging','loofah',65,55,{label:'颈绳',mechanic:'rigging',priority:3});
   break;
  case 'swimming-bear':
   for(const side of[-1,1])fixed(game,e,'float'+side,'foam',195+side*112,at.y+155,{label:side<0?'左闸':'右闸',mechanic:'float',side,priority:4,radius:22});
   break;
  case 'bat':
   if(move==='seal'){
    const ids=Object.keys(game.run.build).filter(k=>game.run.build[k]>0),start=s.cycle%Math.max(1,ids.length),n=Math.min(3,Math.max(1,Math.ceil(ids.length*.3)));
    s.sealIds=ids.slice(start).concat(ids.slice(0,start)).slice(0,n);
    const groups=E().profile(game).layers===1?1:Math.min(2,Math.max(1,s.sealIds.length));
    for(let i=0;i<groups;i++)anchor(game,e,'cage'+i,'noteShield',(i-(groups-1)/2)*112,105,{label:'解封',mechanic:'cage',saved:s.sealIds.filter((_,n)=>n%groups===i),hp:Math.max(2,b.maxHp*.008),priority:5,radius:25});
   }else anchor(game,e,'echo','record',0,95,{label:'回声核',mechanic:'echo',priority:3});
   break;
  case 'carousel':
   for(let i=0;i<3;i++)if(!s.broken['horse'+i])anchor(game,e,'horse'+i,'soldier',Math.sin(i*TAU/3)*85,55+Math.cos(i*TAU/3)*20,{label:['冲锋马','运送马','护卫马'][i],mechanic:'horse',index:i,persistent:true,hp:Math.max(3,b.maxHp*.02),radius:22,priority:i===0?4:2});
   if(move==='encore')anchor(game,e,'axle','record',0,100,{label:'传动轴',mechanic:'axle',priority:4});
   break;
  case 'barista':
   anchor(game,e,'filter','coffee',h?-48:0,83,{label:'滤芯',mechanic:'filter',priority:4});
   if(h)anchor(game,e,'supply','coffee',58,72,{label:'续杯',mechanic:'supply',priority:3});
   break;
  case 'loofah-granny':
   for(const side of[-1,1])anchor(game,e,'valve'+side,'steam',side*65,68,{label:'泄压',mechanic:'valve',side,priority:s.pressure>.55?5:3});
   if(move==='ladle'||move==='rhythm')anchor(game,e,'spoon','loofah',0,113,{label:'添料勺',mechanic:'spoon',priority:4});
   break;
  case 'trick-board':
   s.lineIntact=true;s.linePaid=false;s.boardReleased=false;s.ruleMode=move==='rules'?s.cycle%3:move==='mirror'?1:0;
   for(let i=0;i<4;i++)fixed(game,e,'stone'+i,i%2?'white':'black',84+i*73,at.y+105+(s.ruleMode===2?(i%2)*35:0),{label:i===2?'断连':'落子',mechanic:'stone',index:i,hp:Math.max(1,Math.min(6,b.maxHp*.004)),radius:19,priority:i===2?5:2});
   break;
  case 'elegant-penguin':
   if(move==='laser')anchor(game,e,'glasses','mirror',0,45,{label:'墨镜',mechanic:'glasses',priority:4});
   else if(move==='sing')anchor(game,e,'belly','note',0,88,{label:'高音',mechanic:'belly',priority:4,link:.85});
   else for(const side of[-1,1])anchor(game,e,'foot'+side,'white',side*55,80,{label:'支撑脚',mechanic:'foot',side,priority:3});
   break;
  case 'roaring-sword':
   anchor(game,e,'mic','record',-62,78,{label:'拔插头',mechanic:'mic',priority:5});
   if(move!=='shout')anchor(game,e,'cable','loofah',65,112,{label:'断线',mechanic:'cable',priority:3});
   s.shoutTimes=h&&move==='ban'?[.3,.85,1.4,2.3,3.4]:s.cycle%3===0?[.3,1.05,1.8]:s.cycle%3===1?[1.75]:[.3,1.05,3.15];
   break;
  case 'zipper-bun':{
   const dir=h&&s.cycle%2?-1:1;s.lineDir=dir;
   for(const [key,kind,dx,label]of[['raw','loofah',-108,'原料'],['machine','white',0,'包制'],['press','stamp',108,'盖章']])fixed(game,e,key,kind,195+dx*dir,at.y+120,{label,mechanic:key,radius:23,priority:key==='raw'?4:3});
   break;
  }
  case 'vintage-car':
   for(const side of[-1,1])if(!s.broken['tire'+side])anchor(game,e,'tire'+side,'record',side*60,45,{label:'轮胎',mechanic:'tire',side,persistent:true,hp:Math.max(4,b.maxHp*.018),priority:2});
   if(['drift','lastlap'].includes(move))for(const side of[-1,1])fixed(game,e,'route'+side,'stamp',195+side*120,at.y+160,{label:'改道',mechanic:'route',side,priority:5,radius:24});
   else anchor(game,e,'engine','steam',0,90,{label:'引擎',mechanic:'engine',priority:3});
   s.crashSide=0;s.crashed=false;s.carVx=s.carVx||0;
   break;
  case 'city-bus':
   if(move==='camera')anchor(game,e,'camera','mirror',0,87,{label:'遮光',mechanic:'camera',priority:5});
   else if(move==='landmark')for(const side of[-1,1])fixed(game,e,'stop'+side,side<0?'soldier':'stamp',195+side*110,at.y+140,{label:side<0?'城墙站':'高楼站',mechanic:'stop',side,priority:4});
   if(h||move==='tourists')for(let i=0;i<3;i++)anchor(game,e,'tourist'+i,'tourist',(i-1)*60,60+(i%2)*28,{label:['摄影客','投掷客','维修客'][i],mechanic:'tourist',index:i,hp:Math.max(2,b.maxHp*.006),priority:i===1?4:2});
   break;
  case 'affirmation-sheep':
   if(!h){
    const keys=['paper-left','paper-mid','paper-right'],missing=keys.filter(k=>!E().find(game,e,k)),n=s.paperInitialized?Math.min(1,missing.length):missing.length;
    for(const key of missing.slice(0,n)){const i=keys.indexOf(key);anchor(game,e,key,'noteShield',(i-1)*62,76,{label:'便签',mechanic:'paper',persistent:true,index:i,hp:Math.max(2,Math.min(9,b.maxHp*.008)),priority:3});}
    s.paperInitialized=true;
   }else if(move==='allow')for(let i=0;i<3;i++)fixed(game,e,'star'+i,'trophy',65+i*130,at.y+185,{label:'截取星光',mechanic:'star',index:i,hp:Math.max(1,Math.min(5,b.maxHp*.003)),priority:5,radius:20});
   else if(move==='trophy')anchor(game,e,'horn','trophy',0,90,{label:'奖杯角',mechanic:'horn',priority:4});
   break;
  case 'emperor-seal':
   if(h&&move==='confirm'){
    anchor(game,e,'button','stamp',0,80,{label:'拆穿',mechanic:'button',priority:5,link:1});
   }else{
    anchor(game,e,'phone','mirror',63,85,{label:'催款源',mechanic:'phone',priority:5});
    anchor(game,e,'dragon','soldier',-65,55,{label:'搬运龙',mechanic:'dragon',priority:3});
    if(move==='evidence')for(let i=0;i<2;i++)fixed(game,e,'proof'+i,i?'white':'stamp',90+i*210,at.y+150,{label:i?'伪证':'真印',mechanic:i?'fake-proof':'proof',link:i?0:.8,priority:i?0:4,hp:3});
   }
   break;
 }
}
function begin(game,e,move){
 const b=e.boss,s=b.encounter;
 if(b.kind==='giraffe'&&move==='neck-spin'){b.neckAngle=Math.PI/2;b.spinPreviousAngle=b.neckAngle;b.spinAge=0;}
 if(b.kind==='bat'&&move==='seal'){
  const live=Object.values(s.parts).map(id=>game.world.get(id)).filter(a=>a?.stageProp.mechanic==='cage');
  const ids=live.flatMap(a=>a.stageProp.saved);if(ids.length)require('./build-seal').apply(game,e,9,{ids,limit:3});
 }
 if(b.kind==='affirmation-sheep'&&move==='lambs')for(let i=0;i<(E().profile(game).layers===1?2:3);i++)E().attack(game,e,'lamb',75+i*110,e.position.y+100,{pattern:'wave',mechanic:'lamb',hp:2,vy:65,group:'lambs'});
}
function position(game,e,dt){
 const b=e.boss,s=b.encounter,t=s.clock,active=s.stage==='active';
 let y=b.kind==='giraffe'?require('./boss-geometry').giraffePlacement(game.layout).y:b.kind==='swimming-bear'?210:b.kind==='bat'?190:174;
 if(b.kind==='giraffe')b.artScale=require('./boss-geometry').giraffePlacement(game.layout).scale;
 if(b.kind==='swimming-bear')b.artScale=Math.min(1,Math.max(.65,(game.layout.dangerY-230)/220));
 let x=195;
 if(b.kind==='vintage-car'&&active&&['drift','lastlap'].includes(s.move)){
  const speed=(s.move==='lastlap'?175:132)*(s.broken['tire-1']||s.broken.tire1?.8:1);
  if(s.stall>0){s.stall=Math.max(0,s.stall-dt);s.carVx*=Math.exp(-dt*10);}
  else{
   const target=s.crashSide?195+s.crashSide*165:195+Math.sin(t*1.1)*115,want=E().clamp((target-e.position.x)*2,-speed,speed);
   s.carVx+=(want-s.carVx)*Math.min(1,dt*(s.crashSide?1.8:2.4));
  }
  e.position.x+=s.carVx*dt;
  if(s.crashSide&&!s.crashed&&(s.crashSide<0?e.position.x<73:e.position.x>317)){
   s.crashed=true;s.stall=1.8;s.crashSide=0;s.carVx*=-.15;E().reward(game,e,'crash',{vulnerable:2.2,damage:.035});
  }
  e.position.x=E().clamp(e.position.x,60,330);x=e.position.x;y+=Math.sin(t*3)*8;
 }else{
  const amount=b.kind==='bat'?48:b.kind==='giraffe'?28:b.kind==='city-bus'?62:b.kind==='carousel'?12:25;
  x=195+Math.sin(b.age*(b.kind==='city-bus'?.8:.5))*amount;
  if(s.stage==='tell'||s.stage==='recover')x=e.position.x+(195-e.position.x)*Math.min(1,dt*2);
  if(b.kind==='elegant-penguin'&&active)x=195+Math.sin(t*Math.PI*1.4)*45;
 }
 if(b.kind==='giraffe'&&active&&s.move==='juggle'&&s.phaseTwo)y+=Math.pow(Math.max(0,Math.sin(t*2.4)),5)*28;
 if(b.kind==='swimming-bear'&&active&&s.move==='paw'&&s.phaseTwo)y-=Math.sin(Math.min(1,t/1.3)*Math.PI)*35;
 e.position.x=x;e.position.y=y+Math.sin(b.age*1.8)*(s.stage==='tell'?1.5:4);
 if(s.stage==='enter'){
  const u=E().clamp(t/1.4,0,1),q=1-u;
  if(b.kind==='vintage-car')e.position.x=195+q*q*260;
  else if(b.kind==='city-bus'||b.kind==='elegant-penguin')e.position.x=195-q*q*250;
  else if(b.kind==='bat'||b.kind==='giraffe')e.position.y-=q*q*170;
 }
}
function tick(game,e,dt){
 const b=e.boss,s=b.encounter,active=s.stage==='active';s.stall=Math.max(0,(s.stall||0)-(b.kind==='vintage-car'?0:dt));
 for(const[key,id]of Object.entries(s.parts)){
  const a=game.world.get(id);if(!a){delete s.parts[key];continue;}const p=a.stageProp;
  if(p.offset){a.position.x=E().clamp(e.position.x+p.offset.x,28,362);a.position.y=Math.min(game.layout.dangerY-155,e.position.y+p.offset.y);}
  if(p.mechanic==='horse'){
   const angle=b.age*.8+p.index*TAU/3;a.position.x=e.position.x+Math.sin(angle)*(s.phaseTwo?112:88);a.position.y=e.position.y+(s.phaseTwo?78:58)+Math.cos(angle)*(s.phaseTwo?30:22);
  }
  if(p.mechanic==='cage'&&s.phaseTwo){
   const carry=Math.sin(b.age*1.4+(key==='cage0'?0:Math.PI));a.position.x+=carry*18;a.position.y+=Math.cos(b.age*1.4)*8;
  }
  if(p.mechanic==='star'&&active){
   const u=E().clamp(s.clock/4,0,1);a.position.x=65+p.index*130+(e.position.x-(65+p.index*130))*u;a.position.y=e.position.y+185*(1-u)+60*u;
  }
 }
 if(b.kind==='giraffe'&&active&&s.move==='neck-spin'){
  b.spinPreviousAngle=b.neckAngle??Math.PI/2;b.spinAge=s.clock;
  if(s.control>0){b.neckRelax=.1;b.neckAngle+=(Math.PI/2-b.neckAngle)*Math.min(1,dt*7);}
  else{const ramp=Math.min(1,s.clock/.6),brake=Math.min(1,Math.max(0,(s.phaseTotal-s.clock)/.6));b.neckAngle=(b.neckAngle??Math.PI/2)+dt*E().profile(game).tempo*(s.phaseTwo?10:8)*ramp*brake;}
 }
 if(b.kind==='loofah-granny'&&active){s.pressure=E().clamp(s.pressure+dt*(s.flags.spoon?.035:s.move==='pressure'?.16:.09),0,1);s.gauge=s.pressure;}
 if(b.kind==='swimming-bear'&&active){
  const dir=s.flowDir||1;s.gauge=(Math.sin(b.age*2)+1)/2;
  for(const[,a]of game.world.query('balloon'))if(!a.status?.frozen){const dx=dir*(a.position.x<195?1:-1)*dt*22;a.balloon.baseX=E().clamp(a.balloon.baseX+dx,30,360);a.position.x+=dx;}
  for(const[,a]of game.world.query('projectile'))if(a.position.y<game.layout.dangerY-110)a.velocity.x+=dir*dt*32*(a.position.x<195?1:-1);
 }
 if(b.kind==='masked-capybara'&&active&&s.move==='inhale'){
  const mouth=require('./boss-geometry').mouth(e);let eaten=s.queued||0;
  for(const[id,a]of game.world.query('balloon')){
   const dx=mouth.x-a.position.x,dy=mouth.y-a.position.y;if(Math.hypot(dx,dy)>200||a.status?.frozen)continue;
   a.position.x+=dx*Math.min(1,dt*2);a.balloon.baseX=a.position.x;a.position.y+=dy*Math.min(1,dt*1.2);
   if(Math.hypot(dx,dy)<30&&eaten<3){game.world.destroy(id);eaten++;}
  }s.queued=eaten;s.gauge=Math.min(1,(s.clock+s.queued)/5);
 }
 if(b.kind==='emperor-seal')s.buttonOpen=s.move==='confirm'&&active&&(s.clock%3.2<1.8||s.flags.phone||s.flags.button);
 if(s.late&&active)s.gauge=Math.max(s.gauge,.6);
}
function active(game,e,dt){
 const b=e.boss,s=b.encounter,t=s.clock,h=s.phaseTwo,E0=E(),p=E0.profile(game),once=(key,at,fn)=>E0.once(s,key,at,fn),repeat=(key,at,gap,count,fn)=>E0.repeat(s,key,at,gap,count,fn);
 const burst=(kind,n,options)=>E0.volley(game,e,kind,n,options),wave=(kind,options)=>E0.threat(game,e,kind,options);
 switch(b.kind){
  case 'masked-capybara':
   if(s.move==='blow')repeat('breath',.3,.8,h?5:4,()=>burst('foam',s.flags['mask']?2:3,{vy:95,pattern:'wave'}));
   if(s.move==='guard')repeat('mask-cast',1.1,1.2,3,i=>{const side=i%2?1:-1;if(!(h?s.flags['mask'+side]:s.flags.mask0))E0.attack(game,e,'mirror',e.position.x+side*60,e.position.y+70,{vx:side*65,vy:85});});
   if(s.move==='inhale')once('exhale',3.2,()=>{if(!s.flags.recoil)wave('recoil-breath',{art:'foam',hp:2+s.queued,travel:2.8});});
   break;
  case 'giraffe':
   if(s.move==='neck-spin')repeat('leaves',1.0,1.0,3,i=>{if(!s.flags.rigging)E0.attack(game,e,'loofah',e.position.x+(i%2?80:-80),e.position.y+125,{vx:i%2?45:-45,vy:100});});
   else if(s.move==='juggle'){once('neck-dive',.5,()=>wave('neck-thrust',{art:'loofah',guard:'rigging',travel:2.8,width:65}));repeat('juggle',1.1,1,2,()=>burst('white',2,{pattern:'wave',vy:95}));}
   else repeat('leaf-stream',.4,.7,4,()=>burst('loofah',3,{vy:115}));
   break;
  case 'swimming-bear':
   once('water-wall',.5,()=>wave('water-wall',{art:'foam',guard:'float'+(s.cycle%2?1:-1),width:300,travel:3.2}));
   repeat('splash',1.2,1.05,s.move==='roll'?3:2,i=>{if(!s.flags['float'+(i%2?1:-1)])burst('drop',2,{pattern:'wave',vy:85});});
   if(h&&s.move==='paw')once('dive',2.8,()=>{if(!s.flags['float-1']&&!s.flags.float1)burst('white',3,{vy:120});});
   break;
  case 'bat':
   if(s.move==='seal'){
    repeat('cage-attack',1.5,1.5,3,i=>{if(game.run.seal?.source===e)burst('speech',p.layers===1?1:2,{pattern:i%2?'wave':'fall',vy:95});});
    once('cage-deadline',5.4,()=>{for(const id of Object.values(s.parts)){const a=game.world.get(id);if(a?.stageProp.mechanic==='cage')E0.attack(game,e,'noteShield',a.position.x,a.position.y,{vy:115,hp:2,group:'unrescued-cages'});}require('./build-seal').clear(game,true);});
   }else if(s.move==='sonic')repeat('echo-wave',.4,1.5,h?3:2,()=>{if(!s.flags.echo)wave('echo-wave',{art:'record',guard:'echo',width:260,travel:2.7});});
   else{
    repeat('downburst',.6,1.2,3,()=>burst('speech',2,{vy:125}));
    if(!s.flags.echo)require('./bat-director').wind(game,e,.2,p.layers===1?.12:.35);
   }
   break;
  case 'carousel':
   if(s.move==='waltz')repeat('orbit-gate',.4,.9,4,i=>{const skip=(i+s.cycle)%3;for(let j=0;j<3;j++)if(j!==skip&&!s.broken['horse'+j])E0.attack(game,e,j===1?'tourist':'note',65+j*130,e.position.y+110,{vy:85,group:'carousel-gate',hp:2});});
   if(s.move==='gallop')repeat('gallop',.5,1.2,3,i=>{
    if(!s.broken.horse0)wave('horse-charge',{art:'soldier',guard:'horse0',x:h?125:195,width:110,travel:2.8});
    if(h&&p.layers>1&&!s.broken.horse1)wave('courier-train',{art:'tourist',guard:'horse1',x:285,width:100,travel:3.0});
   });
   if(s.move==='encore')once('axle-release',1.6,()=>{if(!s.flags.axle){const n=Object.keys(s.broken).filter(k=>k.startsWith('horse')).length;burst('record',Math.max(1,4-n),{vy:125,hp:3});}});
   break;
  case 'barista':
   s.gauge=Math.min(1,t/3.1);
   if(s.move==='turn'||s.move==='refuse'){
    once('filter-clog',2.4,()=>{if(!s.flags.filter){s.vulnerable=1.4;E0.signal(game,e,'clog');}});
    repeat('drip',.7,1.2,3,()=>{if(!s.flags.supply)burst('coffee',2,{gravity:15,vy:110});});
   }else if(s.move==='coffee'||s.move==='symbols')repeat('pour',.5,1.15,3,i=>{if(!s.flags.supply)wave('coffee-pour',{art:'coffee',x:90+i*105,width:80,guard:'filter',travel:2.5});});
   else repeat('playlist',.4,.8,4,i=>burst('note',s.flags.supply?1:2,{pattern:i%2?'track':'wave',vy:90,color:i%2?'pink':'blue'}));
   break;
  case 'loofah-granny':
   if(s.pressure>=.98&&!s.fired.overpressure){s.fired.overpressure=true;s.pressure=.4;wave('pressure-burst',{art:'steam',width:300,guard:'valve'+(s.cycle%2?1:-1),travel:2.5});}
   if(['steam','pressure'].includes(s.move)){
    once('steam-left',.6,()=>wave('pressure-jet',{art:'steam',guard:'valve-1',x:125,width:145,travel:2.8}));
    if(h&&p.layers>1)once('steam-right',2.5,()=>wave('pressure-jet',{art:'steam',guard:'valve1',x:265,width:145,travel:2.8}));
   }else repeat('ladle-rhythm',.5,s.move==='rhythm'?.7:1.1,4,i=>{if(!s.flags.spoon)E0.attack(game,e,'loofah',80+(i%3)*115,e.position.y+85,{vx:i%2?40:-40,vy:70,gravity:22,bounces:1,hp:2});});
   break;
  case 'trick-board':
   s.gauge=Math.min(1,t/2.4);
   once('fifth-stone',2.2,()=>{
    const intact=[0,1,2,3].every(i=>E0.find(game,e,'stone'+i));
    if(intact)wave('five-in-row',{art:'black',width:300,hp:Math.max(3,b.maxHp*.013),travel:2.7});
    else E0.signal(game,e,'broken-line');
   });
   once('release-stones',3.0,()=>{
    s.boardReleased=true;
    for(let i=0;i<4;i++){const id=s.parts['stone'+i],a=game.world.get(id);if(!a)continue;const at={...a.position};game.world.destroy(id);delete s.parts['stone'+i];E0.attack(game,e,i%2?'white':'black',at.x,at.y,{vx:s.ruleMode===1?(i%2?55:-55):0,vy:s.ruleMode===2?115:80,pattern:s.ruleMode===2?'march':'fall',hp:2});}
   });
   break;
  case 'elegant-penguin':{
   const beats=[.35,1.05,1.75,2.95,3.65];s.beatWindow=Math.abs(t-Math.round(t/.7)*.7)<.2;
   if(s.move==='laser')once('glare',.6,()=>wave('sunglass-ray',{art:'mirror',guard:'glasses',travel:2.8,width:90}));
   else if(s.move==='sing')repeat('staff',.5,.8,5,i=>{if(!s.flags.belly)burst(i%2?'black':'note',2,{pattern:'wave',vy:90});});
   else if(s.paperBeat<beats.length&&t>=beats[s.paperBeat]){
    const i=s.paperBeat++,side=i%2?1:-1;
    if(!s.flags['foot'+side]&&s.control<=0)E0.attack(game,e,s.move==='stagefall'?'trophy':'white',195+side*65,e.position.y+105,{vx:-side*25,vy:i===3?130:85,hp:2,group:'dance-step'});
    else E0.signal(game,e,'stumble');
   }
   break;
  }
  case 'roaring-sword':
   if(['shout','ban'].includes(s.move)){
    const times=s.shoutTimes;
    if(s.combo<times.length&&t>=times[s.combo]){const i=s.combo++;wave('shout-'+i,{art:i===times.length-1?'stamp':'speech',hp:Math.max(1,Math.min(12,b.maxHp*(s.flags.mic?.002:.007))),width:i===times.length-1?260:110,travel:s.flags.mic?3.4:2.5,group:'shout-combo'});game.sound('gust',.7);}
    if(t>3.65)s.vulnerable=Math.max(s.vulnerable,.15);
   }else if(s.move==='spotlight')once('look',.6,()=>wave('eye-light',{art:'speech',guard:'mic',width:180,travel:3}));
   else repeat('cable-throws',.8,1.0,3,()=>{if(!s.flags.cable)burst(s.move==='portraits'?'speech':'trophy',2,{pattern:'track',vy:95});});
   break;
  case 'zipper-bun':
   s.gauge=Math.min(1,t/3.5);
   once('raw-moves',.8,()=>E0.signal(game,e,'conveyor', {x:90,y:e.position.y+120},.45));
   once('machine-moves',1.8,()=>{if(!s.flags.raw&&!s.flags.machine)E0.signal(game,e,'conveyor',{x:195,y:e.position.y+120},.45);});
   once('press-moves',2.8,()=>{if(!s.flags.raw&&!s.flags.machine&&!s.flags.press)E0.signal(game,e,'stamp',{x:300,y:e.position.y+120},.5);});
   once('batch-output',3.7,()=>{
    if(s.flags.machine)return;
    const count=s.flags.raw?1:3,hp=s.flags.press||s.flags.raw?1:Math.max(3,Math.min(9,b.maxHp*.006));
    burst(s.flags.press?'white':'stamp',count,{vy:s.flags.raw?75:120,hp,group:'production-batch'});
   });
   if(['stamp','zipper'].includes(s.move))once('production-stamp',1.4,()=>wave('production-stamp',{art:'stamp',guard:'press',width:180,travel:3.0}));
   break;
  case 'vintage-car':
   if(['drift','lastlap'].includes(s.move))repeat('tires',.8,1.3,h?4:3,i=>{if(!s.crashed)E0.attack(game,e,'record',e.position.x,e.position.y+80,{vx:(i%2?1:-1)*65,vy:s.broken['tire-1']||s.broken.tire1?85:110,hp:2});});
   else if(s.move==='paint')once('paint',.7,()=>wave('paint-shard',{art:'mirror',guard:'engine',width:140,travel:2.8}));
   else repeat('headlight-beats',.5,.9,3,i=>{if(!s.flags.engine)burst(i===2?'white':'coin',3,{vy:i===2?135:85,hp:2});});
   break;
  case 'city-bus':
   if(s.move==='landmark'){
    once('wall-stop',1.2,()=>{if(!s.flags['stop-1'])wave('landmark-wall',{art:'soldier',x:110,guard:'stop-1',width:160,travel:3.2});});
    once('tower-stop',2.6,()=>{if(!s.flags.stop1)wave('landmark-towers',{art:'stamp',x:280,guard:'stop1',width:160,travel:3});});
   }else if(s.move==='camera')once('photo',1.7,()=>{if(!s.flags.camera){wave('camera-flash',{art:'mirror',guard:'camera',width:280,travel:2.8});E0.signal(game,e,'photo',e.position,.35);}});
   else repeat('tour-bus',.5,.95,4,i=>{
    if(!s.flags.tourist1)burst(i%2?'speech':'coin',s.flags.tourist2?1:2,{pattern:i%2?'wave':'fall',vy:100,hp:s.flags.tourist2?1:2});
    if(s.move==='tourists'&&i===2&&!s.flags.tourist0)wave('tourist-dive',{art:'tourist',width:100,travel:2.9});
   });
   break;
  case 'affirmation-sheep':
   if(s.move==='allow'){
    once('gather-stars',4.0,()=>{
     let gathered=0;for(let i=0;i<3;i++){const id=s.parts['star'+i];if(game.world.get(id)){gathered++;game.world.destroy(id);delete s.parts['star'+i];}}
     if(gathered)wave('self-affirmation',{art:'noteShield',width:280,hp:2+gathered*2,travel:3.2});else{s.vulnerable=2;E0.signal(game,e,'quiet');}
    });
   }else if(s.move==='trophy')once('trophy',.7,()=>wave('trophy-charge',{art:'trophy',guard:'horn',width:120,travel:3}));
   else repeat('doubt-faces',.8,1.1,s.move==='lambs'?2:3,()=>burst('speech',2,{pattern:'wave',vy:85,hp:2}));
   break;
  case 'emperor-seal':
   if(s.move==='confirm'){
    repeat('popups',.4,2.0,3,i=>{
     // There is always a visible route through the obstacles to the button.
     const safe=(i+s.cycle)%3;for(let j=0;j<3;j++)if(j!==safe)E0.attack(game,e,'popup',65+j*130,e.position.y+155+(i%2)*45,{pattern:'stationary',hp:2,life:3.4,radius:25,group:'popup',mechanic:'popup'});
     if(i===2)wave('payment-demand',{art:'coin',width:200,travel:3,hp:3});
    });
   }else if(s.move==='edict')once('edict-return',.8,()=>wave('imperial-edict',{art:'stamp',guard:'phone',width:300,travel:3.1}));
   else repeat('payment',.7,1.15,4,i=>{
    if(!s.flags.phone)burst(s.move==='soldiers'?'soldier':'coin',s.flags.dragon?1:3,{pattern:s.move==='soldiers'?'march':'wave',vy:95,hp:s.flags.dragon?1:2});
   });
   break;
 }
}
function broken(game,e,p,at){
 const b=e.boss,s=b.encounter,E0=E(),key=p.key||p.mechanic||p.kind;s.flags[key]=true;
 if(p.threatFront){E0.reward(game,e,'intercept',{position:at,effect:'deflect'});return;}
 switch(p.mechanic){
  case 'recoil':s.flags.recoil=true;E0.cancelHazards(game,e);E0.reward(game,e,'recoil',{damage:.055,vulnerable:1.4,position:at});break;
  case 'mask':s.flags['mask']=true;E0.reward(game,e,key,{vulnerable:1.2,position:at,effect:'mask-crack'});break;
  case 'rigging':s.control=2.3;b.neckRelax=.6;E0.cancelHazards(game,e,'rigging');E0.reward(game,e,key,{damage:.035,vulnerable:1.4,position:at});break;
  case 'float':s.flowDir=p.side;E0.cancelHazards(game,e,key);E0.reward(game,e,key,{damage:0.035,position:at,effect:'water-turn'});break;
  case 'cage':{
   const seal=game.run.seal;if(seal?.source===e){seal.ids=seal.ids.filter(id=>!p.saved.includes(id));if(!seal.ids.length)require('./build-seal').clear(game,true);}
   E0.reward(game,e,key,{damage:.025,position:at,effect:'release'});break;
  }
  case 'echo':E0.cancelHazards(game,e,'echo');if(game.run.downburst?.source===e)game.run.downburst=null;E0.reward(game,e,key,{damage:0.04,position:at,effect:'echo-break'});break;
  case 'horse':E0.reward(game,e,key,{damage:.02,position:at,effect:'gear-break'});break;
  case 'axle':E0.reward(game,e,key,{damage:0.055,vulnerable:2,position:at,effect:'gear-break'});break;
  case 'filter':E0.cancelHazards(game,e,'filter');E0.reward(game,e,key,{damage:.03,vulnerable:2.0,position:at,effect:'coffee-recoil'});break;
  case 'supply':E0.reward(game,e,key,{position:at,effect:'spill'});break;
  case 'valve':s.pressure=Math.max(0,s.pressure-.55);E0.cancelHazards(game,e,key);E0.reward(game,e,key,{damage:.015,position:at,effect:'vent'});break;
  case 'spoon':E0.reward(game,e,key,{damage:0.015,position:at,effect:'drop-spoon'});break;
  case 'stone':s.lineIntact=false;E0.reward(game,e,key,{damage:s.linePaid?0:.035,position:at,effect:'broken-line'});s.linePaid=true;break;
  case 'foot':s.control=.8;E0.reward(game,e,key,{damage:.02,vulnerable:1.1,position:at,effect:'stumble'});break;
  case 'glasses':E0.cancelHazards(game,e,'glasses');E0.reward(game,e,key,{damage:0.035,position:at,effect:'glass-break'});break;
  case 'belly':E0.reward(game,e,key,{damage:0.045,vulnerable:1.5,position:at,effect:'high-note'});break;
  case 'mic':
   for(const[,a]of game.world.query('stageProp'))if(a.stageProp.source===b.stageId&&a.stageProp.threatFront)a.stageProp.hp*=.5;
   E0.cancelHazards(game,e,'mic');E0.reward(game,e,key,{damage:0.045,position:at,effect:'unplug'});break;
  case 'cable':E0.reward(game,e,key,{damage:0.02,position:at,effect:'unplug'});break;
  case 'machine':E0.reward(game,e,key,{damage:.035,position:at,effect:'chain-break'});break;
  case 'raw':case 'press':E0.cancelHazards(game,e,key);E0.reward(game,e,key,{damage:.025,position:at,effect:p.mechanic==='raw'?'ingredient-burst':'stamp-break'});break;
  case 'route':s.crashSide=p.side;E0.reward(game,e,key,{position:at,effect:'turn-sign'});break;
  case 'tire':E0.reward(game,e,key,{damage:0.04,position:at,effect:'tire-break'});break;
  case 'engine':E0.cancelHazards(game,e,'engine');E0.reward(game,e,key,{damage:0.035,vulnerable:1,position:at,effect:'engine-smoke'});break;
  case 'stop':E0.cancelHazards(game,e,key);E0.reward(game,e,key,{damage:0.025,position:at,effect:'skip-stop'});break;
  case 'camera':E0.cancelHazards(game,e,'camera');E0.reward(game,e,key,{damage:0.025,position:at,effect:'lens-cap'});break;
  case 'tourist':E0.reward(game,e,key,{damage:0.025,position:at,effect:'tourist-flee'});break;
  case 'paper':E0.reward(game,e,key,{damage:0.018,position:at,effect:'paper-tear'});break;
  case 'star':E0.reward(game,e,key,{damage:.018,position:at,effect:'star-catch'});break;
  case 'horn':E0.cancelHazards(game,e,'horn');E0.reward(game,e,key,{damage:0.04,position:at,effect:'trophy-drop'});break;
  case 'lamb':s.lambsBroken=(s.lambsBroken||0)+1;if(s.lambsBroken%3===0)game.run.lives=Math.min(game.run.maxLives,game.run.lives+1);E0.signal(game,e,'star-catch',at);break;
  case 'phone':E0.cancelHazards(game,e,'phone');E0.reward(game,e,key,{damage:0.035,position:at,effect:'phone-drop'});break;
  case 'dragon':{const phone=E0.find(game,e,'phone');if(phone){phone.stageProp.offset.y+=45;phone.stageProp.hp*=.55;}E0.reward(game,e,key,{damage:0.03,vulnerable:1.4,position:at,effect:'dragon-fall'});break;}
  case 'button':E0.reward(game,e,key,{damage:.035,vulnerable:1.8,position:at,effect:'exposed'});break;
  case 'proof':E0.reward(game,e,key,{damage:.02,position:at,effect:'exposed'});break;
  case 'fake-proof':E0.signal(game,e,'paper-tear',at);break;
  default:game.sound('pop',.4);
 }
}
function finish(game,e,move){
 const b=e.boss,s=b.encounter;
 if(b.kind==='bat'){require('./build-seal').clear(game,true);if(game.run.downburst?.source===e)game.run.downburst=null;}
 if(b.kind==='giraffe'&&move==='neck-spin'){b.neckAngle=Math.PI/2;b.neckRelax=.45;}
 if(b.kind==='roaring-sword'&&s.phaseTwo&&move==='ban'){s.vulnerable=Math.max(s.vulnerable||0,2.2);E().signal(game,e,'overheat');}
}
function target(game,e){
 const s=e.boss.encounter;if(!s)return null;
 let best=null;
 for(const[id,a]of game.world.query('stageProp')){
  const p=a.stageProp;if(p.source!==e.boss.stageId||!p.encounter||p.telegraph&&p.threatFront)continue;
  const untilLine=(game.layout.dangerY-a.position.y)/Math.max(40,a.velocity?.y||70);
  let score=p.role==='mechanism'?(p.priority||1):p.threatFront?4+(a.position.y-e.position.y)/160:p.role==='attack'&&p.pattern!=='stationary'?untilLine<2.8?8-untilLine:1:0;
  if(p.mechanic==='fake-proof')score=-1;
  if(p.mechanic==='button'&&!s.buttonOpen)score=.5;
  if(p.threatFront){const h=game.world.get(p.hazard)?.stageHazard;if(h?.guard&&E().find(game,e,h.guard))score-=2;}
  if(score>(best?.score??0))best={id,e:a,kind:'mechanism',score};
 }
 return best;
}
module.exports={prepare,begin,position,tick,active,broken,finish,target};

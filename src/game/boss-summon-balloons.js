// Boss ammunition is a real balloon component: ordinary hit/element/card paths
// remain authoritative. All children inherit ownership and finite budgets.
const C=require('../config/boss-summons'),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const laneFrames=new WeakMap();
function owner(g,e){return g.world.get(e.balloon.summon.owner);}
function spawn(g,boss,variant=0,options={}){
 const b=boss.boss,s=b.encounter,c=C.spec(b.kind),p=C.profile(g),all=g.world.query('balloon');
 const live=all.filter(([,e])=>e.balloon.summon?.owner===b.stageId),cap=Math.min(p.cap,c.limit);
 if(live.length>=cap||all.length>=Math.min(p.cap,require('../config/difficulties').difficulty(g).cap))return null;
 const hp=(options.hp??c.hp*(variant?1.7:1))*p.hp;
 const equivalent=g.difficultyId==='companion'?4:g.difficultyId==='relaxed'?5:6+Math.min(2,c.index/7),priority=options.counter||options.children||options.producer;
 if(live.reduce((n,[,e])=>n+e.balloon.hp,0)+hp>c.hp*p.hp*(equivalent+(priority?2:0)))return null;
 if(options.actionCue){require('./boss-acting').cue(boss);s.lastAttack=b.age;s.actionLastClock=s.clock;}
 const port=options.origin?null:require('./boss-acting').emission(boss,options),mouth=options.origin||port,x=options.origin?clamp(mouth.x,27,363):mouth.x,y=options.origin?Math.min(mouth.y,g.layout.dangerY-220):mouth.y,reward=options.reward===false?0:s.rewardLeft>0?1:0;
 const birth=port?{age:0,duration:.24,distance:variant?56:46,dx:port.dx,dy:port.dy,sheet:port.sheet,frame:port.index}:null;
 const id=g.world.create({position:{x,y},collider:{radius:options.radius||(variant?25:18)},balloon:{type:'boss-balloon-'+c.index+'-'+variant,color:C.types[c.index*2+variant].color,layered:false,hp,maxHp:hp,xp:reward,age:0,phase:(s.emitted%9)*.7,baseX:x,summon:{owner:b.stageId,variant,group:options.group||s.group,pattern:options.pattern||'fall',vx:options.vx||0,vy:options.vy||0,speed:options.speed||1,delay:options.delay||0,origin:{x,y},lastX:x,lastY:y,anchor:options.anchor,hold:options.hold||0,children:options.children||0,producer:options.producer||0,produced:0,next:1.8,counter:options.counter,lane:options.lane,armor:options.armor||0,saved:null,role:options.role,slot:options.slot||0}}});
 g.world.get(id).balloon.summon.birth=birth;
 s.emitted++;if(reward)s.rewardLeft--;s.peak=Math.max(s.peak||0,live.length+1);return id;
}
function counter(g,e,hit){
 const a=e.balloon.summon,boss=owner(g,e);if(!boss)return;const s=boss.boss.encounter;
 if(a.saved&&g.run.seal?.source===boss){g.run.seal.ids=g.run.seal.ids.filter(id=>!a.saved.includes(id));if(!g.run.seal.ids.length)require('./build-seal').clear(g);}
 if(!hit||!a.counter)return;
 s.successes++;s.broken[a.counter]=(s.broken[a.counter]||0)+1;
 (s.counterGroups||(s.counterGroups={}))[a.counter]=a.group;
 if(a.lane){const lane=g.world.get(a.lane);if(lane)lane.bossLane.broken=true;}
 if(a.counter==='mask-left'||a.counter==='mask-right')s.suppressed[a.counter]=(s.suppressed[a.counter]||0)+1;
 if(a.counter==='pump'||a.counter==='microphone')s.suppressed[a.counter]=1;
 if(a.counter==='valve'){s.pressure=0;s.suppressed.valve=1;}
 if(a.counter==='input')s.suppressed.input=1;
 if(a.counter==='five'){s.brokenFiveGroup=a.group;for(const[,target]of g.world.query('balloon'))if(target.balloon.summon?.group===a.group)target.balloon.summon.speed=.65;}
 if(a.counter==='tire'){s.crashSide=e.position.x<195?-1:1;s.crashAt=g.run.time+.75;}
 if(a.counter==='stop-left'||a.counter==='stop-right')s.route=a.counter==='stop-left'?1:-1;
 if(a.counter==='trophy')s.trophyDeflated=true;
 if(a.counter==='phone'){s.suppressed.phone=1;(s.cancelledGroups||(s.cancelledGroups={}))[a.group]=true;const keys=Object.keys(s.cancelledGroups);if(keys.length>4)delete s.cancelledGroups[keys[0]];}
 if(['mother','cage','valve','tire','trophy','phone'].includes(a.counter))s.vulnerable=Math.max(s.vulnerable||0,a.counter==='tire'?.5:1.15);
 s.events.push({at:+boss.boss.age.toFixed(3),event:'counter',detail:a.counter});if(s.events.length>24)s.events.shift();g.sound('shield_break',.5);
}
function broken(g,e){
 const a=e.balloon.summon,boss=owner(g,e);counter(g,e,true);
 if(!boss||!a.children||boss.boss.encounter.cancelledGroups?.[a.group])return;
 const count=g.difficultyId==='companion'?Math.min(1,a.children):a.children;
 for(let i=0;i<count;i++){const id=spawn(g,boss,0,{origin:{x:e.position.x,y:Math.min(e.position.y,g.layout.dangerY-200)},reward:false,vx:(i-(count-1)/2)*46,vy:-35,speed:.7,group:a.group});const child=g.world.get(id);if(child&&e.status)child.status=require('./depth-combat').splitStatus(e.status);}
}
function absorb(g,e,amount,direct){const a=e.balloon.summon;if(a.armor>0&&direct){a.armor=0;e.balloon.shellFlash=.18;return Math.max(.05,Math.min(amount,e.balloon.maxHp*.12));}return amount;}
function cleanup(g,boss){
 const id=boss.boss.stageId;for(const[bid,e]of g.world.query('balloon'))if(e.balloon.summon?.owner===id){if(g.world.query('pulse').length<24)g.world.create({position:{...e.position},pulse:{radius:20,color:e.balloon.color,kind:'pop',life:.4,total:.4}});g.world.destroy(bid);}
 for(const[lid,e]of g.world.query('bossLane'))if(e.bossLane.owner===id)g.world.destroy(lid);
 if(g.run.seal?.source===boss)require('./build-seal').clear(g,true);
}
function lane(g,boss,x,options={}){const c=C.spec(boss.boss.kind),s=boss.boss.encounter,p=C.profile(g),lanes=g.world.query('bossLane').filter(([,e])=>e.bossLane.owner===boss.boss.stageId);if(lanes.length>=2)return null;
 const top=Math.min(g.layout.dangerY-260,Math.max(180,boss.position.y+90)),bottom=g.layout.dangerY-125;
 const style=boss.boss.kind==='swimming-bear'?0:['vintage-car','city-bus'].includes(boss.boss.kind)?2:1;
 const id=g.world.create({position:{x:clamp(x,60,330),y:top},bossLane:{owner:boss.boss.stageId,age:0,warning:Math.max(1.3,p.tell),life:options.life||8,width:44,top,bottom,multiplier:p.lane,broken:false,style}});
 const anchor=spawn(g,boss,1,{pattern:'anchor',anchor:{x,y:top},hold:4,counter:options.counter||'lane',lane:id,group:s.group,armor:0,slot:options.slot||0,actionCue:!!options.actionCue});
 if(anchor===null){g.world.destroy(id);return null;}g.world.get(id).bossLane.anchor=anchor;return id;
}
function lanes(g,dt){const alive=[];for(const[id,e]of g.world.query('bossLane')){const a=e.bossLane;a.age+=dt;if(!g.world.get(a.owner)||a.age>a.life)g.world.destroy(id);else alive.push(e);}laneFrames.set(g,alive);}
function leak(g,id,e){const boss=owner(g,e);counter(g,e,false);g.world.destroy(id);if(boss)require('./boss-encounters').leak(g,boss,{group:e.balloon.summon.group,kind:e.balloon.type},e.position);}
function step(g,id,e,dt){
 const a=e.balloon.summon,boss=owner(g,e),b=e.balloon,p=C.profile(g);if(!boss){g.world.destroy(id);return;}
 a.age=(a.age||0)+dt;if(a.delay>0){a.delay-=dt;return;}
 if(e.status?.frozen>0||b.cardHold>0)return;
 const c=C.spec(boss.boss.kind),slow=e.status?.frost>0?Math.max(.35,1-(.17+.08*Math.min(3,e.status.ice||1))):1,phase=b.phase,oldX=e.position.x,oldY=e.position.y;
 // Fields/cards can move either position or baseX; retain those displacements
 // instead of snapping snake/orbit/anchored balloons back to an old route.
 const externalX=(b.baseX??e.position.x)-a.lastX,externalY=e.position.y-a.lastY;
 a.origin.x+=externalX;if(a.anchor){a.anchor.x+=externalX;a.anchor.y+=externalY;}
 if(a.birth&&a.birth.age<a.birth.duration){
  const born=a.birth;born.age=Math.min(born.duration,born.age+dt*slow);const u=born.age/born.duration,travel=born.distance*u*(2-u);a.origin.y+=externalY;
  e.position.x=a.origin.x+born.dx*travel;e.position.y=a.origin.y+born.dy*travel;
  if(born.age>=born.duration){e.position.x=clamp(e.position.x,e.collider.radius+2,388-e.collider.radius);a.origin={...e.position};a.motionAge=0;}
  b.baseX=e.position.x;a.lastX=e.position.x;a.lastY=e.position.y;a.vxObserved=(e.position.x-oldX)/dt;a.vyObserved=(e.position.y-oldY)/dt;return;
 }
 if(a.motionAge!==undefined)a.motionAge+=dt*slow;
 const t=a.motionAge??a.age;
 e.position.x+=b.baseX-e.position.x;
 let laneBoost=1;for(const l of laneFrames.get(g)||[]){const v=l.bossLane;if(v.owner===a.owner&&!v.broken&&v.age>=v.warning&&Math.abs(e.position.x-l.position.x)<v.width*.5&&e.position.y>=v.top&&e.position.y<v.bottom)laneBoost=Math.max(laneBoost,v.multiplier);}
 const speed=c.speed*p.speed*a.speed*slow*laneBoost*(b.relicRush>0?1.25:1),scale=dt*slow;
 if(a.pattern==='anchor'&&t<a.hold){const h=a.anchor||a.origin,u=Math.min(1,t/.55);e.position.x=a.origin.x+(h.x-a.origin.x)*u;e.position.y=a.origin.y+(h.y-a.origin.y)*u+Math.sin(t*4)*2;}
 else{
  e.position.y+=speed*dt;
  if(a.pattern==='snake')e.position.x=a.origin.x+Math.sin(t*2.2+phase)*55*Math.min(1,t);
  else if(a.pattern==='orbit'||a.pattern==='spiral'){const radius=Math.min(82,22+t*21),angle=t*(a.pattern==='spiral'?2.1:1.3)+phase;e.position.x=a.origin.x+Math.sin(angle)*radius;e.position.y+=Math.cos(angle)*speed*.25*dt;}
  else if(a.pattern==='converge'){const h=a.anchor?.x??195;e.position.x+=(h-e.position.x)*Math.min(1,dt*.7);}
  else if(a.pattern==='return')e.position.x=a.origin.x+Math.sin(Math.min(Math.PI,t*.8))*a.vx;
  else{e.position.x+=a.vx*Math.exp(-t*.65)*scale;e.position.y+=a.vy*Math.exp(-t*1.6)*scale;}
  if(a.pattern==='bounce'){e.position.x+=a.vx*scale;if(e.position.x<30||e.position.x>360)a.vx*=-1;}
 }
 e.position.x=clamp(e.position.x,e.collider.radius+2,388-e.collider.radius);b.baseX=e.position.x;
 a.vxObserved=(e.position.x-oldX)/dt;a.vyObserved=(e.position.y-oldY)/dt;
 a.lastX=e.position.x;a.lastY=e.position.y;
 if(a.producer&&a.produced<a.producer&&t>=a.next&&g.difficultyId!=='companion'&&!boss.boss.encounter.cancelledGroups?.[a.group]){
  a.produced++;a.next=t+2.2;for(let i=0;i<2;i++)spawn(g,boss,0,{origin:{...e.position},reward:false,vx:(i?1:-1)*50,group:a.group});
 }
 if(a.role==='tourist'&&t>3.2&&!a.split){a.split=true;for(let i=0;i<(g.difficultyId==='companion'?1:3);i++)spawn(g,boss,0,{origin:{...e.position},reward:false,vx:(i-1)*65,speed:1.1,group:a.group});}
 if(a.role==='trophy'&&!a.absorbDone&&t>1){a.absorbDone=true;const near=g.world.query('balloon').filter(([tid,n])=>tid!==id&&n.balloon.summon?.owner===a.owner&&n.balloon.summon.variant===0&&Math.hypot(n.position.x-e.position.x,n.position.y-e.position.y)<110).slice(0,3);a.absorbed=near.length;for(const[tid,n]of near){counter(g,n,false);g.world.destroy(tid);}a.speed=1+(a.absorbed||0)*.18;e.collider.radius=25+near.length*3;}
 if(e.position.y+e.collider.radius>=g.layout.dangerY)leak(g,id,e);
}
function target(g,boss){const s=boss.boss.encounter,candidates=g.world.query('balloon').filter(([,e])=>{const a=e.balloon.summon;if(a?.owner!==boss.boss.stageId||!a.counter)return false;return a.saved?.length||a.lane&&!g.world.get(a.lane)?.bossLane.broken||s.counterGroups?.[a.counter]!==a.group;}).sort((a,b)=>b[1].position.y-a[1].position.y);return candidates.length?{id:candidates[0][0],e:candidates[0][1],kind:'balloon'}:null;}
module.exports={spawn,step,broken,absorb,cleanup,lane,lanes,target,leak,counter};


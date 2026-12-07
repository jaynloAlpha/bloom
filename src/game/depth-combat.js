const D=require('./depth-runtime');
const E=()=>require('./elements');
function mark(e,p){
 const b=p.build||{};if(!b.corrode&&!b.stone)return;const s=e.status||(e.status={});
 if(b.corrode){
  s.corrodeStacks=Math.min(3,(s.corrodeStacks||0)+1);s.corrodeTime=4;
  if(!p.secondary||!s.corrodeSource)s.corrodeSource=D.source(p);
  if(!p.secondary){
   s.corrodePower=Math.max(s.corrodePower||0,p.damage||1);
   // A primary hit adds a finite dose. Field/chain marks cannot refill it.
   s.corrodeFuel=Math.min(s.corrodePower*1.62,(s.corrodeFuel||0)+(p.damage||1)*.54);
   if(!(s.corrodeTick>0))s.corrodeTick=.5;
  }
  s.depthWasFrozen=!!(s.frozen>0);
 }
 if(b.stone){s.massMark=1;s.massTime=2.4;if(!p.secondary||!s.stoneSource)s.stoneSource=D.source(p);}
}
function before(game,id,p){
 const e=game.world.get(id);if(!e||p.secondary)return;
 const s=e.status||(e.status={}),b=p.build||{},pos=e.position;
 if(b['stone-well'])require('./depth-fields').create(game,pos,'stone',p,id);
 if(e.boss&&(b.corrode||b.stone)){
  s.depthBossHits=(s.depthBossHits||0)+1;
  if(s.depthBossHits>=3||b['corrosion-cloud']>=3&&(p.charge||0)>=.88&&['idle','stunned'].includes(e.boss.phase)){
   if(!(s.depthBossRest>0)){s.depthBossHits=0;s.depthBossRest=.8;onBreak(game,id,e,'boss');
    if(b.stone&&s.massMark&&D.enqueue(game,p,'stone-boss',{kind:'damage',target:id,position:{...pos},amount:p.damage*.5,link:'stone'}))s.massMark=0;
   }
  }
 }
 if(b.stone&&e.balloon&&s.massMark&&!(s.rockRest>0)&&!(s.frozen>0)){
  const near=E().targets(game,pos,82,id).find(([,t])=>t.balloon&&Math.abs(t.position.y-pos.y)<e.collider.radius+t.collider.radius);
  if(near){const dx=near[1].position.x-pos.x;s.rockMotion={age:0,total:.22,move:Math.sign(dx)*Math.min(23,Math.abs(dx)),done:0,p:D.source(p)};s.rockRest=.65;}
  else if(b.stone>=2&&p.wallHits>0&&!p.cast?.stoneBanked){if(p.cast)p.cast.stoneBanked=true;require('./build-mastery').push(game,[[id,e]]);s.massMark=0;}
 }
}
function onBreak(game,id,e,kind){
 const s=e.status||{},p=s.corrodeSource,b=p?.build||{},pos={...e.position};
 require('./depth-fields').peel(game,id,e,kind);
 if(!p||p.secondary||!s.corrodeStacks)return;
 if(b['corrosion-cloud'])require('./depth-fields').create(game,pos,'corrosion',p);
 let near=E().targets(game,pos,100,id);
 if(b.shatterstone&&s.massMark){
  let any=false;for(const[i,[target]]of near.slice(0,2).entries())any=D.enqueue(game,p,'shatterstone:'+i,{kind:'damage',target,position:pos,amount:p.damage*.5,link:'stone'})||any;
  if(any){s.massMark=0;s.corrodeStacks=0;require('./fusion-feedback').emit(game,'shatterstone',pos);}return;
 }
 if(!near.length&&b.corrode>=2&&game.world.get(id))near=[[id,e]];
 const target=near[0];if(!target)return;
 if(b.corrode>=3&&s.corrodeStacks>=3){
  if(D.enqueue(game,p,'corrode-transfer',{kind:'needle',target:target[0],position:pos,amount:p.damage*.7,remaining:2,visual:'acid',status:{corrode:1}},2)){s.corrodeStacks=0;if(b.acidfire)require('./fusion-feedback').emit(game,'acidfire',pos,target[1].position);}
 }else if(D.enqueue(game,p,'corrode-transfer',{kind:'damage',target:target[0],position:pos,amount:p.damage*.35,status:{corrode:1,...(b.acidfire?{fire:1}:{})},link:b.acidfire?'fusion:acidfire':'acid'}))s.corrodeStacks--;
}
function onChain(game,from,to,p){
 const target=game.world.get(to);if(!target)return;
 const s=target.status||(target.status={});s.chargeMark=.8;
 if(p.build?.electrolysis&&!p.cast?.electrolyzed){const old=game.world.get(from)?.status;if(old?.corrodeStacks>0){old.corrodeStacks--;mark(target,{damage:p.damage,build:{corrode:1},secondary:true});if(p.cast)p.cast.electrolyzed=true;require('./fusion-feedback').emit(game,'electrolysis',game.world.get(from).position,target.position);}}
 require('./depth-support').conduction(game,to,p);
}
function step(game,dt,damage){
 for(const[id,e]of game.world.query('status')){
  const s=e.status;if(!s.corrodeTime&&!s.massTime&&!s.rockRest&&!s.alchemyMark&&!s.chargeMark&&!s.depthBossRest&&!s.rockMotion)continue;
  for(const key of ['massTime','rockRest','alchemyMark','chargeMark','depthBossRest','corrodeFlash'])s[key]=Math.max(0,(s[key]||0)-dt);
  if(!s.massTime)s.massMark=0;
  const p=s.corrodeSource,b=p?.build||{};
  if(s.corrodeStacks>0){
   if(!(b.cryocorrode&&s.frozen>0))s.corrodeTime=Math.max(0,(s.corrodeTime||0)-dt);
   if(!s.corrodeTime){s.corrodeStacks=0;s.corrodeFuel=0;delete s.corrodeSource;}
   else if(b.cryocorrode&&s.depthWasFrozen&&!(s.frozen>0)&&!p.secondary){const n=Math.min(2,s.corrodeStacks);if(D.enqueue(game,p,'thaw-acid',{kind:'damage',target:id,position:{...e.position},amount:p.damage*.3*n,link:'fusion:cryocorrode'}))s.corrodeStacks-=n;}
   if(s.corrodeStacks>0&&s.corrodeFuel>1e-8&&!(b.cryocorrode&&s.frozen>0)){
    s.corrodeTick=(s.corrodeTick??.5)-dt;
    if(s.corrodeTick<=1e-8){
     s.corrodeTick+=.5;const amount=Math.min(s.corrodeFuel,s.corrodePower*.18*s.corrodeStacks);
     s.corrodeFuel=Math.max(0,s.corrodeFuel-amount);s.corrodeFlash=.22;
     damage(game,id,amount,0,false,p);
     if(!game.world.get(id))continue;
    }
   }
  }
  s.depthWasFrozen=!!(s.frozen>0);
  const m=s.rockMotion;if(m&&e.balloon&&!(s.frozen>0)){
   m.age=Math.min(m.total,m.age+dt);const next=m.move*(1-Math.pow(1-m.age/m.total,3)),delta=next-m.done;m.done=next;
   const x=Math.max(27,Math.min(363,e.balloon.baseX+delta)),actual=x-e.balloon.baseX;e.balloon.baseX=x;e.position.x+=actual;
   const near=E().targets(game,e.position,e.collider.radius*2.4,id).find(([,t])=>t.balloon&&Math.hypot(t.position.x-e.position.x,t.position.y-e.position.y)<e.collider.radius+t.collider.radius);
   if(near&&s.massMark){
    if(D.enqueue(game,m.p,'stone-collision',{kind:'damage',target:near[0],position:{...e.position},amount:m.p.damage*.5,link:'stone'})){
     s.massMark=0;
     if(m.p.build.stone>=3){const other=E().targets(game,e.position,110,id).find(([key])=>key!==near[0]);if(other)D.enqueue(game,m.p,'stone-shard',{kind:'needle',target:other[0],position:{...e.position},amount:m.p.damage*.4,visual:'stone'});}
    }
    delete s.rockMotion;
   }else if(m.age>=m.total)delete s.rockMotion;
  }
 }
 D.flush(game,damage);
}
function splitStatus(status){
 const s={...status};for(const key of ['rockMotion','corrodeSource','corrodeFuel','corrodePower','corrodeTick','corrodeFlash','stoneSource','thawBuild','thawCast','thawProc','thawDamage','depthBossHits','depthBossRest','alchemyMark'])delete s[key];
 // A split shares the visible timed marks, never duplicates a parent trigger,
 // queued damage, movement controller or a player-owned resource.
 return s;
}
module.exports={mark,before,onBreak,onChain,step,splitStatus};

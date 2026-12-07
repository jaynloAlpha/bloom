const D=require('./depth-runtime'),M=require('./build-mastery'),seal=require('./build-seal');
const stores={'ember-jar':'burn','ice-cellar':'frost','wind-bag':'gust',capacitor:'charge','string-box':'string','momentum-pool':'momentum'};
let converters;const conversionCards=()=>converters||(converters=require('../config/upgrades').filter(u=>u.conversion));
const E=()=>require('./elements');
function third(game){const s=D.state(game);return(game.run.shots+1)%3===0||!!(s.momentum&&seal.has(game.run,s.momentumSource));}
function prepare(game,cast,charge,profile,isThird){
 const s=D.state(game),b=profile.build;cast.id=++s.serial;cast.third=isThird;cast.focused=profile.focused;
 if(s.momentum&&seal.has(game.run,s.momentumSource)){s.momentum=0;s.momentumSource=null;}
 if(s.stringCredit&&seal.has(game.run,'gust-to-string')){cast.stringReturn=1;s.stringCredit=0;}
 if(s.store&&b[s.store.id]){cast.storedPayload=s.store;s.store=null;if(cast.storedPayload.port==='string')cast.stringReturn=(cast.stringReturn||0)+1;}
 cast.storingMomentum=!!(b['momentum-pool']&&isThird&&!cast.storedPayload&&!s.store);
 cast.hammer=!!(b['momentum-hammer']&&isThird&&!cast.storingMomentum);
 if(b['quick-string']&&charge<.65){cast.quick=true;profile.build={...b,speed:1,boomerang:1};}
 cast.fixed=!!(b['fixed-string']&&charge>=.88&&game.run.fullChargeTime>=.3);
 require('./depth-professions').prepare(game,cast,charge);
}
function store(game,e,p){
 const s=D.state(game),b=p.build||{},cast=p.cast,chosen=Object.keys(stores).find(id=>b[id]);
 if(!chosen||s.store||cast.storedPayload||cast.storeChecked)return;cast.storeChecked=true;
 const status=e.status||(e.status={}),port=stores[chosen];let valid=false;
 if(port==='burn'&&status.burn>0){status.burn=0;status.burnDamage=0;valid=true;}
 if(port==='frost'&&status.frost>0&&!(status.frozen>0)){status.frost=0;valid=true;}
 if(port==='gust'&&E().targets(game,e.position,80,p.impactId).some(([,t])=>t!==e&&t.balloon&&!(t.status?.windRecovery>0))){cast.windStored=true;valid=true;}
 if(port==='charge'&&E().targets(game,e.position,132).some(([,t])=>t!==e)){cast.chargeStored=true;valid=true;}
 if(port==='string'&&p.remaining>1){p.remaining--;valid=true;}
 if(port==='momentum'&&cast.storingMomentum){valid=true;}
 if(valid)s.store={id:chosen,port,damage:p.damage};
}
function emit(game,id,p,port,amount=p.damage){
 const pos=p.impactPosition||game.world.get(id)?.position;if(!pos)return;
 let near=E().targets(game,pos,port==='gust'?140:120,id);
 if(port==='gust'){if(M.spend(p,'stored-gust'))M.push(game,near);return;}
 if(port==='string')return;
 if(port==='momentum'&&!near.length&&game.world.get(id))near=[[id,game.world.get(id)]];
 for(const[i,[key]]of near.slice(0,port==='momentum'?1:2).entries())D.enqueue(game,p,'stored:'+i,{kind:['frost','momentum'].includes(port)?'needle':'damage',target:key,position:{...pos},amount:port==='charge'||port==='momentum'?amount*.6:port==='frost'?amount*.5:0,status:port==='burn'?{fire:1}:port==='frost'?{ice:1}:null,statusDamage:amount*.35,link:port==='charge'?'electric':undefined,homing:port==='momentum'});
}
function before(game,id,p){
 const e=game.world.get(id);if(!e||p.secondary)return;
 const b=p.build||{},cast=p.cast||(p.cast={fieldReady:true,id:++D.state(game).serial}),pos=e.position;
 store(game,e,p);
 if(b['combo-talisman']&&!cast.comboContact){cast.comboContact=true;const s=D.state(game);if(++s.combo>=3){s.combo=0;if(!s.momentum){s.momentum=1;s.momentumSource='combo-talisman';}}}
 const near=b.igniter||b.condenser||b.blower?E().targets(game,pos,100,id):[];
 if(b.igniter&&p.wallHits>0)for(const[i,[target]]of near.slice(0,2).entries())D.enqueue(game,p,'igniter:'+i,{kind:'damage',target,position:{...pos},amount:0,status:{fire:1},statusDamage:p.damage*.35});
 if(b.condenser&&(p.charge||0)<.65)for(const[i,[target]]of near.slice(0,2).entries())D.enqueue(game,p,'condenser:'+i,{kind:'damage',target,position:{...pos},amount:0,status:{ice:1}});
 if(b.blower&&(pos.x<82||pos.x>308)&&near.length&&M.spend(p,'blower'))for(const[,t]of near.filter(([,t])=>t.balloon).slice(0,3)){const dx=pos.x-t.position.x,move=Math.sign(dx)*Math.min(14,Math.abs(dx));t.balloon.baseX=Math.max(27,Math.min(363,t.balloon.baseX+move));t.position.x+=move;}
 conversions(game,id,p,'hit');
}
function payload(game,id,p){
 const cast=p.cast;if(!cast)return;
 if(cast.storedPayload&&!cast.storeReleased){cast.storeReleased=true;emit(game,id,p,cast.storedPayload.port,cast.storedPayload.damage);}
 if(cast.hammer&&!cast.hammerUsed&&!cast.momentumSpent){cast.hammerUsed=true;const pos=p.impactPosition,near=E().targets(game,pos,78,id);for(const[i,[target]]of near.slice(0,2).entries())D.enqueue(game,p,'hammer:'+i,{kind:'damage',target,position:{...pos},amount:p.damage*.55,link:'stone'});}
 require('./depth-professions').payload(game,id,p);
}
function conversions(game,id,p,kind){
 const e=game.world.get(id);if(!e)return;
 const b=p.build||{},cast=p.cast||(p.cast={fieldReady:true,id:++D.state(game).serial});if(!cast.id)cast.id=++D.state(game).serial;
 const enabled=conversionCards().filter(u=>b[u.id]);if(!enabled.length)return;
 const s=e.status||(e.status={}),r=D.state(game),pos=e.position;
 const near=E().targets(game,pos,120,id),windTargets=near.filter(([,t])=>t.balloon&&!(t.status?.windRecovery>0));
 const event={tokens:{gust:kind==='hit'&&b.wind&&!cast.windStored&&!cast.gustSpent&&windTargets.length?1:0,string:0,momentum:0,charge:kind==='chain'&&s.chargeMark>0?1:0},gustUndo:null};
 let trace={depth:0,visited:[]},only=null;
 function adapter(from){
  if(from==='burn'||from==='frost'){const key=from==='burn'?'burn':'frost',old=s[key]||0;return{read:()=>s[key]||0,consume:n=>{if((s[key]||0)<n)return false;s[key]-=n;return true;},restore:()=>{s[key]=old;}};}
  if(from==='charge'){const old=s.chargeMark;return{read:()=>s.chargeMark>0?event.tokens.charge:0,consume:()=>{event.tokens.charge=0;s.chargeMark=0;return true;},restore:()=>{event.tokens.charge=1;s.chargeMark=old;}};}
  if(from==='gust'){const old=cast.gustSpent;return{read:()=>event.tokens.gust,consume:()=>{event.tokens.gust=0;cast.gustSpent=true;return true;},restore:()=>{event.tokens.gust=1;cast.gustSpent=old;},commit:()=>{for(const[t,y,recovery]of event.gustUndo||[]){t.position.y=y;t.status.windRecovery=recovery;}event.gustUndo=null;}};}
  if(from==='string'){const credit=event.tokens.string>0,old={charge:p.charge,remaining:p.remaining,blast:p.blast,spent:cast.fullPullSpent,credit:r.stringCredit};return{read:()=>credit?r.stringCredit:(p.charge||0)>=.88&&!cast.fullPullSpent?1:0,consume:()=>{if(credit){r.stringCredit=0;event.tokens.string=0;}else{cast.fullPullSpent=true;p.charge=.87;if(p.remaining>1)p.remaining--;if(cast.focused)p.blast=Math.min(p.blast||0,game.run.stats.blast||0);}return true;},restore:()=>{p.charge=old.charge;p.remaining=old.remaining;p.blast=old.blast;cast.fullPullSpent=old.spent;r.stringCredit=old.credit;}};}
  const bank=r.momentum>0&&seal.has(game.run,r.momentumSource),old={value:r.momentum,source:r.momentumSource,spent:cast.momentumSpent};return{read:()=>bank?r.momentum:cast.third&&!cast.momentumSpent?1:0,consume:()=>{if(bank){r.momentum=0;event.tokens.momentum=0;}else cast.momentumSpent=true;return true;},restore:()=>{r.momentum=old.value;r.momentumSource=old.source;cast.momentumSpent=old.spent;},commit:()=>{if(!bank){for(const[key,t]of game.world.query('projectile'))if(t.projectile.cast===cast&&t.projectile.extra)game.world.destroy(key);if(p.meteor){p.meteor=false;p.blast=Math.min(p.blast||0,game.run.stats.blast||0);}}}};
 }
 for(let i=0;i<2;i++){
  let success=false;
  for(const u of enabled){
   const {from,to}=u.conversion;if(only&&from!==only)continue;
   const target=to==='frost'?M.urgent([...near,[id,e]])[0]:near[0],key='convert:'+u.id;
   const can=()=>{const c=M.context(p);return c.left>0&&!c.used[key]&&(p.proc?.remaining??8)>0&&D.state(game).queue.length<16;};
   const recipient={canAccept:()=>can()&&(to==='gust'?windTargets.length>0:to==='string'?!r.stringCredit:to==='momentum'?!r.momentum:to==='burn'?true:!!target),accept:()=>{
    if(to==='gust'){if(!M.spend(p,key))return false;event.gustUndo=windTargets.slice(0,3).map(([,t])=>[t,t.position.y,t.status?.windRecovery||0]);M.push(game,windTargets);event.tokens.gust=1;}
    else if(to==='string'){if(!M.spend(p,key))return false;r.stringCredit=1;event.tokens.string=1;}
    else if(to==='momentum'){if(!M.spend(p,key))return false;r.momentum=1;r.momentumSource=u.id;event.tokens.momentum=1;}
    else {const targetId=to==='burn'?id:target[0],status=to==='burn'?{fire:1}:to==='frost'?{ice:1,...(b.freeze?{freeze:1}:{})}:null;
     if(!D.enqueue(game,p,key,{kind:'damage',target:targetId,position:{...pos},amount:to==='charge'?p.damage*.5:0,status,statusDamage:p.damage*.35,freezeDuration:.3,link:to==='charge'?'electric':to==='burn'?'fire':undefined}))return false;
     event.tokens[to]=1;
    }return true;
   }};
   const sourceId=from==='string'?(event.tokens.string?'player:string':'cast:'+cast.id+':string'):from==='momentum'?(r.momentum&&seal.has(game.run,r.momentumSource)?'player:momentum':'cast:'+cast.id+':momentum'):from==='gust'?'cast:'+cast.id+':gust':id;
   const targetId=to==='string'||to==='momentum'?'player:'+to:to==='gust'?'space:'+cast.id+':'+id:to==='burn'?id:target?.[0]??id;
   const next=require('./ports').convert({cast,eventId:cast.id+':'+id+':'+kind,sourceId,targetId,from,to,amount:from==='burn'||from==='frost'?.6:1,source:adapter(from),target:recipient,depth:trace.depth,visited:trace.visited});
   if(next){trace=next;only=to;success=true;break;}
  }
  if(!success)break;
 }
}
function conduction(game,id,p){conversions(game,id,p,'chain');}
function removed(game,ids){const s=D.state(game);if(s.store&&ids.includes(s.store.id))s.store=null;if(ids.includes('gust-to-string'))s.stringCredit=0;if(ids.includes(s.momentumSource)){s.momentum=0;s.momentumSource=null;}if(ids.includes('combo-talisman'))s.combo=0;}
module.exports={third,prepare,before,payload,conduction,removed};

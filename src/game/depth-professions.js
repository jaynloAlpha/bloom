const D=require('./depth-runtime'),seal=require('./build-seal');
const elements=()=>require('./elements');
function acquired(game,u){if(u.id==='cleric'&&game.run.build.cleric===1)D.state(game).clericReady=true;}
function protectedHit(game,position){
 const s=D.state(game),b=seal.effective(game.run).build;
 if(!b.cleric||s.clericRest>0)return;
 s.clericRest=8;
 for(const[id]of game.world.query('depthGuard'))game.world.destroy(id);
 const inherited={};if(b.cleric>=3){const id=Object.keys(b).reverse().find(id=>['fire','ice','corrode','stone'].includes(id));if(id)inherited[id]=1;}
 game.world.create({position:{x:Math.max(42,Math.min(348,position.x)),y:game.layout.dangerY-45},depthGuard:{age:0,life:3,total:3,tick:.12,shots:4,rank:b.cleric,build:inherited,damage:seal.effective(game.run).stats.damage*.6,first:true}});
 game.sound('shield_break',.6);
}
function protect(game,position){
 const s=D.state(game);if(!seal.has(game.run,'cleric')||!s.clericReady)return false;
 s.clericReady=false;s.clericHits=0;protectedHit(game,position);return true;
}
function before(game,id,p,prior){
 const e=game.world.get(id),b=p.build||{},s=D.state(game);if(!e||p.secondary)return;
 const status=e.status||(e.status={}),cast=p.cast||(p.cast={fieldReady:true});
 if(b.cleric&&seal.has(game.run,'cleric')&&(p.charge||0)>=.88&&!cast.clericContact){cast.clericContact=true;if(!s.clericReady&&s.clericRest<=0&&++s.clericHits>=3){s.clericHits=0;s.clericReady=true;game.sound('charge_ready',.5);}}
 if(b.alchemist&&seal.has(game.run,'alchemist')){
  const old=prior||status,marked=old.alchemyMark>0;status.alchemyMark=4;
  if(marked&&(p.charge||0)>=.88&&!cast.alchemyCollected&&s.vials.length<(b.alchemist>=3?2:1)){
   let kind=old.corrodeStacks>0&&status.corrodeStacks>0?'corrode':old.massMark>0&&status.massMark>0?'stone':old.burn>0&&status.burn>0?'fire':old.frost>0&&status.frost>0?'ice':old.chargeMark>0&&status.chargeMark>0?'electric':'neutral';
   if(!s.vials.some(v=>v.kind===kind)){
    if(kind==='corrode')status.corrodeStacks--;if(kind==='stone')status.massMark=0;if(kind==='fire')status.burn=0;if(kind==='ice')status.frost=0;if(kind==='electric')status.chargeMark=0;
    status.alchemyMark=0;cast.alchemyCollected=true;s.vials.push({kind,damage:p.damage});game.sound('card_lift',.4);
   }
  }
 }
}
function prepare(game,cast,charge){
 const b=seal.effective(game.run).build,s=D.state(game);
 if(b.alchemist&&s.vials.length&&(b.alchemist<2||charge>=.88))cast.vial=s.vials.shift();
}
function payload(game,id,p){
 const cast=p.cast,v=cast?.vial;if(!v||cast.vialUsed)return;cast.vialUsed=true;
 const e=game.world.get(id),pos=p.impactPosition||e?.position;if(!pos)return;
 const near=elements().targets(game,pos,120,id),b=p.build||{};if(v.kind==='neutral'&&!near.length&&game.world.get(id))near.push([id,game.world.get(id)]);
 if(['stone','wind'].includes(v.kind)){require('./build-mastery').push(game,near);return;}
 for(const[i,[key]]of near.slice(0,v.kind==='neutral'?1:2).entries()){
  const status=v.kind==='fire'?{fire:1}:v.kind==='ice'?{ice:1,freeze:b.freeze?1:0}:v.kind==='corrode'?{corrode:1}:null;
  D.enqueue(game,p,'vial:'+i,{kind:v.kind==='neutral'||v.kind==='ice'?'needle':'damage',target:key,position:{...pos},amount:v.damage*.6,status,statusDamage:v.damage*.35,link:v.kind==='electric'?'electric':v.kind==='corrode'?'acid':undefined,visual:v.kind==='corrode'?'acid':undefined,homing:v.kind==='neutral'});
 }
}
function step(game,dt){
 const s=D.state(game);s.clericRest=Math.max(0,s.clericRest-dt);
 for(const[id,e]of game.world.query('depthGuard')){
  const f=e.depthGuard;f.life-=dt;f.age+=dt;f.tick-=dt;
  if(f.life<=0){game.world.destroy(id);continue;}
  if(!seal.has(game.run,'cleric')||f.tick>0||f.shots<=0)continue;
  const near=elements().targets(game,e.position,900),target=(f.rank>=2?require('./build-mastery').urgent(near):near)[0];if(!target)continue;
  f.tick=.65;f.shots--;
  if(f.first&&f.rank>=2)require('./build-mastery').push(game,[target]);f.first=false;
  require('./build-mastery').needle(game,e.position,target[1],{damage:f.damage,build:f.build},f.damage,{homing:true,visual:'cleric'});
 }
}
function removed(game,ids){const s=D.state(game);if(ids.includes('alchemist'))s.vials=[];if(ids.includes('cleric')){s.clericReady=false;s.clericHits=0;for(const[id]of game.world.query('depthGuard'))game.world.destroy(id);}}
module.exports={acquired,protectedHit,protect,before,prepare,payload,step,removed};

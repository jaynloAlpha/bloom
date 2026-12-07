const {segmentCircle}=require('../core/math');
function death(game,id,pos,p,dead,frozen,targets){
 if(!dead||!frozen||!p.build?.['ice-shards'])return;
 const near=targets(game,pos,150,id),b=p.build;
 for(const[i,[,t]]of (b['ice-shards']>=2?require('./build-mastery').urgent(near):near).slice(0,2).entries()){const dx=t.position.x-pos.x,dy=t.position.y-pos.y,l=Math.hypot(dx,dy)||1,penetrate=b['ice-shards']>=3&&require('./build-mastery').spend(p,'shard-pierce:'+i);require('./abilities').echo(game,pos,{x:dx/l*650,y:dy/l*650},p.damage,{ice:1,freeze:1},{life:.8,remaining:penetrate?2:1});}
}
function nail(game,pos,p){
 const cast=p.cast||p.proc;if(!p.build?.['relay-nail']||cast?.nailUsed)return;
 if(cast)cast.nailUsed=true;
 const nodes=game.world.query('relayNode');if(nodes.length>=3)game.world.destroy(nodes[0][0]);
 game.world.create({position:{...pos},relayNode:{age:0,life:2.5,total:2.5}});
}
function bridge(game,origin,visited,targets,link){
 for(const[,e]of game.world.query('relayNode')){
  if(Math.hypot(e.position.x-origin.x,e.position.y-origin.y)>132)continue;
  const next=targets(game,e.position,175).find(([id])=>!visited.has(id));
  if(next){link(game,origin,e.position,'electric');return{origin:{...e.position},next};}
 }
 return null;
}
function field(game,e,dt,damage,targets,pulse){
 const f=e.field,b=f.build||{};
 if(b['wind-hunter']&&['tornado','firestorm','thunderstorm'].includes(f.kind)){
  const visited=f.visited||(f.visited=new Set());f.trackIn=(f.trackIn||0)-dt;
  if(b['wind-hunter']>=3&&f.trackTarget&&!game.world.get(f.trackTarget)&&!f.hunterJumped){const next=targets(game,e.position,155).find(([id,t])=>t.balloon&&!visited.has(id));if(next){e.position={...next[1].position};f.hunterJumped=true;}}
  if(f.trackIn<=0||!game.world.get(f.trackTarget)){f.trackIn=.1;const near=targets(game,e.position,155).filter(([id,t])=>t.balloon&&!visited.has(id));f.trackTarget=(b['wind-hunter']>=2?require('./build-mastery').urgent(near):near)[0]?.[0];}
  const entity=game.world.get(f.trackTarget),target=entity?[f.trackTarget,entity]:null;
  if(target){const dx=target[1].position.x-e.position.x,dy=target[1].position.y-e.position.y,l=Math.hypot(dx,dy)||1,move=Math.min(l,58*dt);e.position.x+=dx/l*move;e.position.y+=dy/l*move;if(l<20)visited.add(target[0]);}
 }
 if(b['wind-anchor']>=2&&f.anchorTarget&&!game.world.get(f.anchorTarget)&&!f.anchorTransferred){f.anchorUsed=false;f.anchorTarget=null;f.anchorTransferred=true;}
 if(b['wind-anchor']&&!f.anchorUsed){const target=targets(game,e.position,19).find(([,t])=>t.balloon&&!(t.status?.anchorResist>0));if(target){target[1].balloon.cardHold=.3;const s=target[1].status||(target[1].status={});s.anchorResist=2.5;f.anchorUsed=true;f.anchorTarget=target[0];}}
 const anchored=game.world.get(f.anchorTarget);if(b['wind-anchor']>=3&&anchored&&anchored.position.y>=game.layout.dangerY-120&&!f.anchorSaved){require('./build-mastery').push(game,[[f.anchorTarget,anchored]],pulse);f.anchorSaved=true;}
 if(b['reverse-flame']&&['inferno','firestorm'].includes(f.kind)){e.position.x=Math.max(25,Math.min(365,e.position.x+(f.flow?.x||0)*dt*42));e.position.y=Math.max(65,Math.min(game.layout.dangerY-60,e.position.y+(f.flow?.y??1)*dt*42));}
 if(b['fire-nova']>=2&&!f.novaAimed&&['inferno','firestorm'].includes(f.kind)&&f.age>=.6){f.novaAimed=true;const aim=require('./build-mastery').thick(targets(game,e.position,f.radius))[0];if(aim)e.position={...aim[1].position};}
 if(b['fire-nova']&&!f.nova&&['inferno','firestorm'].includes(f.kind)&&f.age>=.9){
  f.nova=true;const near=targets(game,e.position,f.radius*1.45).slice(0,4);
  for(const[id]of near){if(f.fuel<=0)break;const amount=Math.min(f.fuel,f.damage*.8);f.fuel-=amount;damage(game,id,amount,0,false);}
  if(b['fire-nova']>=3)for(const[,target]of targets(game,e.position,f.radius*1.7).filter(([id])=>!near.some(([hit])=>hit===id)).slice(0,3)){
   const amount=Math.min(f.fuel,f.damage*.25);if(amount<=0)break;f.fuel-=amount;require('./elements').applyStatus(target,{damage:amount,build:{fire:1}});
  }
  pulse?.(game,e.position,f.radius*1.45,'#EFAD63','fire');f.life=0;
 }
}
function absorb(game,shot,from,to,maxT){
 if(shot.projectile.secondary)return false;
 let selected=null,first=maxT;
 for(const[,e]of game.world.query('field')){
  const f=e.field;if(!f.build?.['borrowed-eye']||f.borrowedUsed||!['tornado','firestorm','thunderstorm'].includes(f.kind))continue;
  if(Math.hypot(from.x-e.position.x,from.y-e.position.y)<22)continue;
  const t=segmentCircle(from,to,e.position,22);if(t!==null&&t<first){selected=e;first=t;}
 }
 if(!selected)return false;const f=selected.field,p=shot.projectile;f.borrowedUsed=true;f.sprayAge=0;
 for(const side of[-1,1])require('./abilities').echo(game,selected.position,{x:side*210,y:-610},p.damage,p.build,{homing:true,life:.85});
 return true;
}
function step(game,dt){for(const[id,e]of game.world.query('relayNode')){e.relayNode.age+=dt;e.relayNode.life-=dt;if(e.relayNode.life<=0)game.world.destroy(id);}}
module.exports={death,nail,bridge,field,absorb,step};

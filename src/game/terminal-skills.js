// Rare attacks are rolled once per complete primary cast, never per pellet,
// proc, DOT tick, glass blade or field. All damage spends shared finite fuel.
const C=require('../config/terminal-skills'),config=require('../config/game');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
function state(g){return g.run.terminals||(g.run.terminals={cooldowns:{},globalUntil:0,rotation:0,casts:0,events:[]});}
function available(g,p){const b=require('./build-seal').effective(g.run).build;return Object.keys(C.entries).filter(id=>(p.build?.[id]||0)>=3&&(b[id]||0)>=3);}
function roll(g,pos,p){
 if(p.secondary||p.extra||p.spell||p.terminal||(p.charge||0)<.5)return false;
 const cast=p.cast||p;if(cast.terminalRolled)return false;const ids=available(g,p);if(!ids.length)return false;cast.terminalRolled=true;
 const s=state(g);if(g.run.time<s.globalUntil||g.world.query('terminalEffect').length>=C.activeLimit)return false;
 const ready=ids.filter(id=>g.run.time>=(s.cooldowns[id]||0));if(!ready.length)return false;
 const id=ready[s.rotation%ready.length],spec=C.entries[id],chance=p.relic?.circle?Math.min(1,spec.chance*require('../config/special-relics').orbitEquivalent):spec.chance;if(g.rng()>=chance)return false;
 if(!spawn(g,id,pos))return false;s.rotation++;s.cooldowns[id]=g.run.time+spec.cooldown;s.globalUntil=g.run.time+C.globalCooldown;return true;
}
function fusion(id,b){return Object.keys(C.fusionParents).find(key=>b[key]&&C.fusionParents[key].includes(id))||null;}
function spawn(g,id,pos){const spec=C.entries[id];if(!spec||g.world.query('terminalEffect').length>=C.activeLimit)return false;const active=require('./build-seal').effective(g.run),b=active.build;
 const source=pos||{x:195,y:(64+g.layout.dangerY)/2},point={x:clamp(source.x,42,348),y:clamp(source.y,110,g.layout.dangerY-95)},power=Math.max(1,active.stats.damage)*(1+Math.min(15,g.run.bosses||0)*.12),f={id,age:0,life:spec.life,total:spec.life,fuel:power*spec.fuel,bossFuel:power*spec.fuel*.35,power,tick:.38,beat:0,visited:new Set(),waveHits:new Set(),shots:[],links:[],fusion:fusion(id,b),build:{...b},context:{},origin:{...point},guarded:false};
 const key=g.world.create({position:point,terminalEffect:f});const s=state(g);s.casts++;s.events.push({id,at:g.run.time,fusion:f.fusion});if(s.events.length>20)s.events.shift();
 g.sound('card_cast',.65);return key;
}
function targets(g,pos,r=Infinity){return g.world.query('collider').filter(([,e])=>(e.balloon||e.boss||e.stageProp?.encounter)&&Math.hypot(e.position.x-pos.x,e.position.y-pos.y)<=r).sort((a,b)=>b[1].position.y-a[1].position.y);}
function strike(g,id,f,mult,damage){const e=g.world.get(id);if(!e||f.fuel<=0)return false;const amount=Math.min(f.fuel,f.power*mult,e.boss?f.bossFuel:Infinity);if(amount<=0)return false;f.fuel-=amount;if(e.boss)f.bossFuel-=amount;
 // Status accents have no new proc source. They cannot create extra fields,
 // recursively roll ultimates or reset freeze resistance.
 const s=e.status||(e.status={});if(f.id==='freeze'||f.id==='ice-shards'||f.id==='ice-thaw'||['cryocorrode','icewall','blizzard'].includes(f.fusion)){s.frost=Math.max(s.frost||0,1.8);s.ice=1;if(e.balloon&&!(s.freezeResist>0)){s.frozen=1.3;s.freezeResist=3.5;}}
 damage(g,id,amount,0,false,f.context);return true;
}
function area(g,e,radius,mult,damage,filter){const f=e.terminalEffect;for(const[id,t]of targets(g,e.position,radius)){if(filter&&!filter(id,t))continue;strike(g,id,f,mult,damage);}}
function pull(g,e,dt,strength=72){for(const[,t]of targets(g,e.position,C.entries[e.terminalEffect.id].radius)){if(!t.balloon||t.status?.frozen>0)continue;const dx=e.position.x-t.position.x,dy=e.position.y-t.position.y,l=Math.hypot(dx,dy)||1,move=Math.min(l,strength*dt);t.position.x+=dx/l*move;t.position.y+=dy/l*move;t.balloon.baseX=t.position.x;}}
function shot(g,e,index){const f=e.terminalEffect,c=C.entries[f.id],mode=c.mode,near=targets(g,f.origin,Infinity),target=near[index%Math.max(1,near.length)]?.[1],origin={x:g.slingX,y:g.layout.slingY-26};let x=origin.x,y=origin.y,angle=-Math.PI/2;
 if(mode==='comets'){x=65+index*130;y=78;angle=Math.atan2((target?.position.y||350)-y,(target?.position.x||195)-x);}
 else if(mode==='shadow'){x=index%2?365:25;y=g.layout.dangerY-100;angle=Math.atan2((target?.position.y||180)-y,(target?.position.x||195)-x);}
 else if(mode==='shards'){x=f.origin.x;y=f.origin.y;angle=index/c.count*TAU;}
 else angle+=(index-(c.count-1)/2)*(mode==='ricochet'?.27:.14);
 f.shots.push({x,y,vx:Math.cos(angle)*540,vy:Math.sin(angle)*540,age:0,hit:new Set(),remaining:mode==='lance'?12:mode==='ricochet'?2:1,bounce:mode==='ricochet'?3:0,target:target?near[index%near.length][0]:null,homing:mode==='comets',radius:mode==='lance'?24:mode==='comets'?17:9});
}
function advanceShots(g,e,dt,damage){const f=e.terminalEffect,c=C.entries[f.id],geometry=require('./boss-geometry'),live=[];
 for(const p of f.shots){p.age+=dt;if(p.age>2.8||p.remaining<=0)continue;const aim=p.homing&&g.world.get(p.target);if(aim){const dx=aim.position.x-p.x,dy=aim.position.y-p.y,l=Math.hypot(dx,dy)||1,u=Math.min(1,dt*5);p.vx+=(dx/l*540-p.vx)*u;p.vy+=(dy/l*540-p.vy)*u;}
  const old={x:p.x,y:p.y};p.x+=p.vx*dt;p.y+=p.vy*dt;if((p.x<12||p.x>378)&&p.bounce>0){p.x=clamp(p.x,12,378);p.vx*=-1;p.bounce--;}
  const hits=targets(g,old).map(([id,t])=>({id,t,contact:p.hit.has(id)?null:geometry.contact(t,old,{x:p.x,y:p.y},p.radius)})).filter(h=>h.contact).sort((a,b)=>a.contact.t-b.contact.t);
  for(const h of hits){if(!g.world.get(h.id))continue;p.hit.add(h.id);strike(g,h.id,f,c.mode==='lance'?7:c.mode==='comets'?7:4,damage);if(--p.remaining<=0)break;}
  if(p.x>=0&&p.x<=390&&p.y>=50&&p.y<=g.layout.dangerY+20&&p.remaining>0)live.push(p);
 }f.shots=live;
}
function tick(g,e,damage){const f=e.terminalEffect,c=C.entries[f.id],m=c.mode;f.beat++;
 if(['chain','relay','loop'].includes(m)){const near=targets(g,e.position,m==='relay'?230:c.radius).filter(([id])=>m==='loop'||!f.visited.has(id)).slice(0,m==='loop'?6:3);let from={...e.position};for(const[id,t]of near){f.links.push({from,to:{...t.position},life:.3});strike(g,id,f,m==='loop'?3.5:5,damage);f.visited.add(id);from={...t.position};}if(m==='relay'&&near.length)e.position={...from};}
 else if(m==='rain'){const x=65+((f.beat-1)%3)*130;area(g,{position:{x,y:e.position.y},terminalEffect:f},145,5,damage,(id,t)=>Math.abs(t.position.x-x)<54);}
 else if(m==='wildfire'||m==='plague'){const next=targets(g,e.position,220).find(([id])=>!f.visited.has(id));if(next){f.visited.add(next[0]);e.position={...next[1].position};}area(g,e,c.radius,5,damage);}
 else if(m==='brew'){area(g,e,c.radius,5,damage);if(f.beat%2){for(const[,t]of targets(g,e.position,c.radius))if(t.balloon){const s=t.status||(t.status={});s.frost=1.2;s.ice=1;}}}
 else if(m==='rings'){const radius=45+Math.min(2,f.beat-1)*44;area(g,e,radius,6,damage,(id,t)=>{if(f.waveHits.has(id))return false;f.waveHits.add(id);return true;});}
 else if(!['nova','crusher','meteor-well','singularity','lance','volley','ricochet','comets','shadow','shards'].includes(m))area(g,e,c.radius,c.damage,damage);
}
function step(g,dt,damage){if(g.run.terminalGuard){g.run.terminalGuard.life-=dt;if(g.run.terminalGuard.life<=0)g.run.terminalGuard=null;}
 for(const[id,e]of g.world.query('terminalEffect')){const f=e.terminalEffect,c=C.entries[f.id],b=require('./build-seal').effective(g.run).build;if((b[f.id]||0)<3){g.world.destroy(id);continue;}f.age+=dt;f.life-=dt;f.tick-=dt;f.links=f.links.filter(l=>(l.life-=dt)>0);
  if(f.age<.3)continue;
  if(['volley','ricochet','comets','shadow','shards','lance'].includes(c.mode)&&!f.launched){f.launched=true;for(let i=0;i<c.count;i++)shot(g,e,i);}
  if(c.mode==='guardian'&&!f.guarded){f.guarded=true;g.run.terminalGuard={life:3,charges:1,source:f.id};for(let i=0;i<6;i++)shot(g,e,i);}
  if(['vortex','cage','hunt','meteor-well','singularity'].includes(c.mode)){if(c.mode==='hunt'){const near=targets(g,e.position,250)[0]?.[1];if(near){const dx=near.position.x-e.position.x,dy=near.position.y-e.position.y,l=Math.hypot(dx,dy)||1;e.position.x+=dx/l*Math.min(l,65*dt);e.position.y+=dy/l*Math.min(l,65*dt);}}pull(g,e,dt,c.mode==='singularity'?100:72);}
  if(c.mode==='acid-wave')e.position.y=Math.max(85,e.position.y-55*dt);
  if(['nova','crusher'].includes(c.mode)&&f.age>=.72&&!f.exploded){f.exploded=true;area(g,e,c.radius,c.mode==='nova'?16:18,damage);for(const[,t]of targets(g,e.position,c.radius))if(t.balloon)t.position.y=Math.max(64,t.position.y-24);}
  if(['meteor-well','singularity'].includes(c.mode)&&f.life<.5&&!f.exploded){f.exploded=true;area(g,e,c.radius,18,damage);}
  if(f.tick<=0){f.tick+=['chain','relay'].includes(c.mode)?.22:c.mode==='rings'?.55:.42;tick(g,e,damage);}
  advanceShots(g,e,dt,damage);if(f.life<=0)g.world.destroy(id);
 }
}
function protect(g){const a=g.run.terminalGuard;if(!a||a.life<=0||a.charges<=0||!require('./build-seal').has(g.run,a.source))return false;a.charges--;g.sound('shield_break',.5);return true;}
module.exports={state,available,roll,spawn,step,protect,fusion,targets};

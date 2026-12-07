const C=require('../config/special-relics'),cfg=require('../config/game');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const kind=g=>g.run.relicEffects?.special;
function state(g){return g.run.specialRelic||(g.run.specialRelic={shots:0,manualShots:0,record:null,echoReady:false,trainAt:0,orbitAt:0,returnAt:0,catchLevel:0,readyCatch:0,show:0,offers:0,offered:[],cashierRewards:[]});}
function tryCatch(g){const s=state(g);if(kind(g)!=='glove')return;const token=g.world.query('relicReturn').find(([,e])=>e.relicReturn.age>=e.relicReturn.flight&&e.relicReturn.age<e.relicReturn.flight+.55);if(!token)return;s.readyCatch=token[1].relicReturn.level;s.catchLevel=s.readyCatch;s.show=g.run.time+.65;g.world.destroy(token[0]);g.sound('charge_ready',.8);}
function begin(g,x,y){g.relicGesture={origin:{x,y},circle:false,...(kind(g)==='orbit'?{guide:require('./orbit-gesture').create(g,x,y)}:{})};tryCatch(g);}
function move(g,x,y){const a=g.relicGesture;if(!a||!g.aim)return;if(y-a.origin.y>8)tryCatch(g);if(kind(g)!=='orbit')return;const O=require('./orbit-gesture');if(a.circle){O.aim(g,a,x,y);return;}if(O.move(a.guide,x,y)){a.circle=true;O.aim(g,a,x,y);if(g.run.time>=state(g).orbitAt)g.sound('charge_ready',.8);}}
function release(g,pull){const a=g.relicGesture;g.relicGesture=null;const meta={manual:true,rawCharge:Math.min(1,Math.hypot(pull.x,pull.y)*require('../config/difficulties').difficulty(g).pullPower/96),timed:false,circle:false};
 if(kind(g)==='orbit'&&a?.circle){pull={...a.loadedAim};meta.circle=g.run.time>=state(g).orbitAt;meta.rawCharge=1;}
 const beat=(g.run.fullChargeTime||0)%1.1;meta.timed=meta.rawCharge>=.85&&beat>=.08&&beat<=.46;return{pull,meta};
}
function shot(g,meta={},charge=0){const k=kind(g),s=state(g),manual=!!meta.manual,p={damage:k&&manual?C.manualDamage:1,extra:0,pierce:0,bounce:0,speed:1,form:null,manual,timed:false,glove:false,circle:false};
 if(!k)return p;
 if(k==='pouch'&&manual){const power=meta.rawCharge??charge;if(power<.55){p.form='soft';p.damage*=1.45;p.bounce=2;p.speed=.82;}else if(power>=.85){p.form='needle';p.damage*=2.15;p.pierce=2;p.speed=1.2;}}
 if(k==='orbit'&&manual&&meta.circle&&g.run.time>=s.orbitAt){const profile=require('./build').shotProfile(g.run),layout=require('./sling-volley').layout(g,profile),cooldown=profile.cooldown*(require('./festival-stage').rules(g).slow?1.2:1);p.extra=4;p.orbitMass=layout.mass;p.orbitLayout=layout;p.damage*=C.orbitEquivalent;p.orbitRecovery=Math.max(C.orbitMinRecovery,cooldown*C.orbitRecoveryShots);p.circle=true;p.form='orbit';}
 if(k==='metronome'&&manual&&meta.timed){p.damage*=2.5;p.pierce=1;p.timed=true;p.form='note';}
 if(k==='glove'&&manual){if(s.readyCatch){p.damage*=s.readyCatch>=2?3:2.1;p.pierce=s.readyCatch;p.form='return';p.glove=s.readyCatch<2;}else p.glove=(s.manualShots+1)%4===0&&g.run.time>=s.returnAt;}
 return p;
}
function afterShot(g,p){const s=state(g);s.shots++;if(p.manual)s.manualShots++;if(p.circle)s.orbitAt=g.run.time+p.orbitRecovery;if(p.timed||p.circle)s.show=g.run.time+.7;if(p.manual&&s.readyCatch){s.gloveThrowUntil=g.run.time+.3;s.readyCatch=0;if(p.form==='return'&&p.pierce>=2)s.catchLevel=0;}
 if(kind(g)==='gramophone'&&s.record){s.record.progress+=p.manual?2:1;if(p.manual)s.record.manual=true;if(s.record.progress>=6)s.echoReady=true;}
}
const recordable=new Set(['sword-rain','black-hole','spike-car','wind-cut','hurricane','ninja-pair','thorn-root','bounce-bomb','echo-thunder','ice-plow','shatter-sword','taiji-circle','ancient-swords','stone-prison','tidal-mouth','scarlet-moon','thorn-twins','hammer-fall','butterfly-circle']);
function card(g,id,x,y){if(kind(g)!=='gramophone'||g.relicCastScale||!recordable.has(id))return;state(g).record={id,x,y,progress:0,manual:false};state(g).echoReady=false;}
function replay(g){const s=state(g),record=s.record;if(!s.echoReady||!record)return;const a=g.run.active,Cards=require('./active-cards'),saved={hand:a.hand,selection:a.selection,drag:a.drag,notice:a.notice},uid=-1000000-s.shots;let used=false;
 g.relicCastScale=record.manual?.9:.5;a.hand=[{id:record.id,uid,age:0}];try{used=Cards.play(g,uid,record.x,record.y);}finally{Object.assign(a,saved);g.relicCastScale=0;}
 if(used){s.record=null;s.echoReady=false;s.show=g.run.time+.7;}
}
function onHit(g,p,target,pos){if(!p.relic||p.secondary||p.spell)return;const s=state(g),k=kind(g),cast=p.cast||(p.cast={});
 if(k==='train'&&target.balloon&&!target.balloon.cashier&&!cast.relicTrain&&p.charge>=.85&&g.run.time>=s.trainAt){cast.relicTrain=true;s.trainAt=g.run.time+(p.relic.manual?6:10);const list=g.world.query('balloon').filter(([,e])=>!e.balloon.cashier&&!e.balloon.coinSurprise&&Math.hypot(e.position.x-pos.x,e.position.y-pos.y)<160).sort((a,b)=>Math.hypot(a[1].position.x-pos.x,a[1].position.y-pos.y)-Math.hypot(b[1].position.x-pos.x,b[1].position.y-pos.y)).slice(0,p.relic.manual?4:2);for(const[i,[,e]]of list.entries())e.balloon.relicTrain={age:0,life:p.relic.manual?2.2:1.2,x:clamp(pos.x,35,355),y:clamp(pos.y-i*42,80,g.layout.dangerY-100),from:{...e.position},group:s.shots};}
 if(p.relic.timed){for(const[,e]of g.world.query('balloon'))if(!e.balloon.cashier&&Math.hypot(e.position.x-pos.x,e.position.y-pos.y)<85){const z=e.status||(e.status={});if(g.run.time>=(z.relicNoteUntil||0)){z.frozen=Math.max(z.frozen||0,.55);z.relicNoteUntil=g.run.time+.9;}}s.note={...pos,until:g.run.time+.45};}
 if(k==='glove'&&p.relic.glove&&!cast.relicReturn){cast.relicReturn=true;if(!g.world.query('relicReturn').length){const level=Math.min(2,s.catchLevel+1);g.world.create({position:{...pos},relicReturn:{age:0,flight:.78,from:{...pos},level}});s.returnAt=g.run.time+3;}}
}
function moveBalloon(g,id,e,dt){const b=e.balloon;if(b.cashier)return true;if(b.coinSurprise){if(e.status?.frozen>0||b.cardHold>0){b.cardHold=Math.max(0,(b.cardHold||0)-dt);return true;}e.position.y-=b.coinSurprise.speed*dt*(e.status?.frost>0?.72:1);e.position.x=clamp(b.baseX+Math.sin(b.age*2)*12,30,360);if(e.position.y<-65)g.world.destroy(id);return true;}
 if(b.relicTrain){const t=b.relicTrain;if(e.status?.frozen>0)return true;t.age+=dt;const u=Math.min(1,t.age/.4),ease=1-(1-u)**3,old={...e.position};e.position.x=t.from.x+(t.x-t.from.x)*ease;e.position.y=t.from.y+(t.y-t.from.y)*ease;b.baseX=e.position.x;if(b.summon){const a=b.summon,dx=e.position.x-old.x,dy=e.position.y-old.y;a.origin.x+=dx;a.origin.y+=dy;if(a.anchor){a.anchor.x+=dx;a.anchor.y+=dy;}if(a.birth)a.birth.age=a.birth.duration;a.lastX=e.position.x;a.lastY=e.position.y;}
  if(t.age>=t.life){delete b.relicTrain;b.relicRush=2;}return true;}
 b.relicRush=Math.max(0,(b.relicRush||0)-dt);return false;
}
function cashHit(g,id,e,context,direct){const a=e.balloon.cashier;if(!direct||!context?.relic?.manual||a.accepted)return;a.accepted=true;a.age=0;state(g).show=g.run.time+.6;g.sound('charge_ready');}
function cashier(g,boss){const s=state(g),index=g.run.encounters;if(kind(g)!=='cashier'||s.offers>=3||![1,6,11].includes(index)||s.offered.includes(index))return;s.offered.push(index);s.offers++;const id=g.world.create({position:{x:boss.position.x<195?305:85,y:Math.min(g.layout.dangerY-140,boss.position.y+85)},collider:{radius:25},balloon:{type:'relic-cashier',layered:false,hp:1,maxHp:1,xp:0,age:0,phase:0,color:'#D9B45C',baseX:0,cashier:{owner:boss.boss.stageId,accepted:false,age:0,spawned:0,attempts:0,next:.25}}});g.world.get(id).balloon.baseX=g.world.get(id).position.x;}
function bossDefeated(g,id){for(const[cid,e]of g.world.query('balloon'))if(e.balloon.cashier?.owner===id){if(e.balloon.cashier.accepted&&e.balloon.cashier.spawned>0)require('./economy').burst(g,e.position,C.reward(g.run,'cashier'));g.world.destroy(cid);}}
function step(g,dt){if(kind(g))state(g);const s=g.run.specialRelic;if(s?.echoReady&&g.cardArtReady!==false)replay(g);
 for(const[id,e]of g.world.query('relicReturn')){const a=e.relicReturn;a.age+=dt;const u=Math.min(1,a.age/a.flight),q=u*u*(3-2*u);e.position.x=a.from.x+(g.slingX-a.from.x)*q+Math.sin(u*Math.PI)*45;e.position.y=a.from.y+(g.layout.slingY-a.from.y)*q;if(a.age>=a.flight+.55){g.world.destroy(id);if(s)s.catchLevel=0;}}
 for(const[id,e]of g.world.query('balloon')){const a=e.balloon.cashier;if(!a)continue;const boss=g.world.get(a.owner);if(!boss){g.world.destroy(id);continue;}if(!a.accepted)continue;a.age+=dt;if(a.spawned>=(g.difficultyId==='companion'?1:3)||a.attempts>=16||a.age<a.next)continue;a.next=a.age+.32;a.attempts++;const created=require('./boss-summon-balloons').spawn(g,boss,0,{origin:{x:e.position.x,y:e.position.y+15},reward:false,hp:require('../config/boss-summons').spec(boss.boss.kind).hp*1.35,vx:(a.spawned-1)*65,speed:1.15,group:'cashier:'+a.owner});if(created!==null)a.spawned++;}
 const boss=g.world.query('boss')[0]?.[1];if(boss)cashier(g,boss);
}
function goldRoll(g,pos){const r=g.run;if(r.time<35||r.goldSeen>=C.goldLimit||r.time<(r.nextGoldAt||0)||g.relicArtReady===false||g.world.query('balloon').length>=require('../config/difficulties').difficulty(g).cap||g.world.query('balloon').some(([,e])=>e.balloon.coinSurprise))return;if((g.metaRng||Math.random)()>=C.goldChance)return;
 r.goldSeen=(r.goldSeen||0)+1;r.nextGoldAt=r.time+C.goldGap;const profile={companion:.5,relaxed:.75,standard:1,challenge:1.15,carnival:1.3}[g.difficultyId]||1,hp=(24+Math.min(15,r.bosses)*14)*profile,x=60+(g.metaRng||Math.random)()*270;g.world.create({position:{x,y:g.layout.dangerY-60},collider:{radius:27},balloon:{type:'golden-surprise',layered:false,hp,maxHp:hp,xp:0,age:0,phase:0,color:'#EDC95A',baseX:x,coinSurprise:{speed:g.difficultyId==='companion'?24:38}}});g.sound('charge_ready',.75);
}
function goldBroken(g,e){require('./economy').burst(g,e.position,C.reward(g.run,'gold'));g.sound('shield_break',.7);}
module.exports={kind,state,begin,move,release,shot,afterShot,card,onHit,moveBalloon,cashHit,bossDefeated,step,goldRoll,goldBroken,recordable};



const cfg=require('../config/active-cards'),config=require('../config/game'),catalog=require('../config/upgrades');
const {weighted,segmentCircle}=require('../core/math');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function init(){return{hand:[],reserve:[],queue:[],castRest:0,fervor:0,serial:0,earned:0,nextDrop:0,selection:null,drag:null,notice:null,invulnerable:0,nextWake:false,nextShot:null,boons:{damage:0,projectiles:0}};}
function eligible(game,card){
 const r=game.run;
 if(card.id==='forget-five')return r.stats.projectiles<5&&Object.values(require('./loadout').groups(r)).flat().length>=5;
 if(card.id==='blood-oath')return r.maxLives>2;
 if(card.id==='last-heart')return r.maxLives>1;
 return true;
}
function reason(game,card){
 const r=game.run;
 if(card.heal&&r.lives>=r.maxLives)return'生命已满';
 if(card.id==='shock-trail'&&r.active.nextWake)return'冲击波已准备';
 if(require('./card-expansion').armed.has(card.id)&&r.active.nextShot)return'已有待发能力';
 if(card.id==='frost-haven'&&require('./card-expansion').frozenBow(game))return'正在冰息疗养';
 if(card.id==='forget-five'&&!eligible(game,card))return r.stats.projectiles>=5?'弹丸数量已满':'需要五项构筑';
 if(['blood-oath','last-heart'].includes(card.id)&&!eligible(game,card))return'最大心不足';
 return'';
}
function draw(game,id,protectedReward=false,source=id?'generated':'drop',origin){
 if(source==='generated'&&game.relicStepScale&&game.relicStepScale<1)return false;
 const a=game.run.active;if(!a)return false;
 const card=id?cfg.byId(id):weighted(cfg.cards.filter(c=>c.weight>0&&eligible(game,c)).map(c=>({...c,weight:c.weight*(source==='boss'&&c.weight<2?1.4:1)})),game.rng);
 if(!card)return false;
 const item={id:card.id,uid:++a.serial,age:0,source,origin:origin?{...origin}:{x:355,y:game.layout.height-170}};
 if(game.cardArtReady!==false&&a.hand.length<cfg.handLimit)a.hand.push(item);
 else if(protectedReward){const stack=a.reserve.find(c=>c.id===item.id);if(stack){stack.count++;if(source==='boss')stack.bossUid=item.uid;}else a.reserve.push({...item,count:1,...(source==='boss'?{bossUid:item.uid}:{})});}
 else return false;
 a.earned++;game.sound('card_lift');return item;
}
function onPop(game,position){
 const a=game.run.active;
 if(!a||a.hand.length>=cfg.handLimit||game.run.time<a.nextDrop)return false;
 if(game.rng()>=cfg.dropChance)return false;
 const item=draw(game,undefined,true,'drop',position);if(item)a.nextDrop=game.run.time+cfg.dropCooldown;return item;
}
function cancel(game){const a=game.run.active;if(a){a.drag=null;a.selection=null;}}
function begin(game,uid,x,y){
 const a=game.run.active;
 if(game.mode!=='running'||game.suspended||!a.hand.some(c=>c.uid===uid))return false;
 a.selection=uid;a.pickAge=0;a.pickOrigin={x,y};a.drag={uid,x,y,startX:x,startY:y,moved:false};game.sound('card_lift');return true;
}
function move(game,x,y){const d=game.run.active.drag;if(d){d.moved=d.moved||Math.hypot(x-d.startX,y-d.startY)>12;d.x=clamp(x,12,378);d.y=clamp(y,70,game.layout.height-15);}}
function release(game,x,y){
 const a=game.run.active,d=a.drag;if(!d)return false;move(game,x,y);a.drag=null;
 if(!d.moved){a.selection=null;return false;}
 if(d.startY-y>=96){const used=enqueue(game,d.uid,x,Math.min(y,game.layout.dangerY-40));a.selection=null;return used;}
 a.selection=null;game.sound('choose',.4);return false;
}
function effect(game,kind,data={}){
 if(game.world.query('activeEffect').length>=cfg.effectLimit)return null;
 const echoScale=game.relicCastScale||game.relicStepScale||1;
 return game.world.create({position:{x:data.x??195,y:data.y??game.layout.slingY},activeEffect:{kind,age:0,life:data.life??2,total:data.life??2,tick:0,hit:new Set(),...data,echoScale}});
}
// Cosmetic contacts share the fixed simulation clock. Bounded per spell, no
// entities, RNG, audio or vibration; persistent damage must stay comfortable.
function mark(f,p,kind='wind',size=34,angle=0){
 if(!f.marks)f.marks=[];
 if(f.marks.length>=6)f.marks.shift();
 f.marks.push({x:p.x,y:p.y,kind,size,age:0,angle});
}
function erase(game,id,damage){
 const e=game.world.get(id);if(!e?.balloon)return false;
 if(e.balloon.cashier)return false;
 if(e.balloon.coinSurprise){if(game.run.time<(e.balloon.goldEraserAt||0))return false;e.balloon.goldEraserAt=game.run.time+.18;damage(game,id,Math.max(4,game.run.stats.damage*4),0,false);return !game.world.get(id);}
 e.balloon.layered=false;e.balloon.hp=1;damage(game,id,1,0,false);return true;
}
function sacrifice(game){
 const r=game.run,L=require('./loadout'),ids=Object.values(L.groups(r)).flat();
 for(let i=ids.length-1;i>0;i--){const j=Math.floor(game.rng()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
 const removed=L.remove(game,[...new Set(ids.slice(0,5).flatMap(root=>L.members(r,root)))]);
 if(removed.includes('seed'))r.seeds=[];if(removed.includes('ward'))r.wardReady=false;if(removed.includes('starvault'))r.stars=0;
 r.stats.projectiles++;r.active.boons.projectiles++;r.active.notice.removed=removed;
 if(r.seal){r.seal.ids=r.seal.ids.filter(id=>r.build[id]);if(!r.seal.ids.length)require('./build-seal').clear(game,true);}
}
function play(game,uid,x=195,y=game.layout.dangerY*.45){
 const r=game.run,a=r.active,index=a.hand.findIndex(c=>c.uid===uid),item=a.hand[index],card=item&&cfg.byId(item.id);
 if(game.mode!=='running'||game.suspended||!card||!eligible(game,card))return false;
 if(reason(game,card))return false;
 if(card.heal&&r.lives>=r.maxLives)return false;
 if(card.id==='shock-trail'&&a.nextWake)return false;
 if(game.world.query('activeEffect').length+(card.id==='ninja-pair'?2:require('./card-expansion').cost(card.id))>cfg.effectLimit&&!card.heal&&!require('./card-expansion').armed.has(card.id)&&!['fervor','aegis','blood-oath','last-heart','forget-five','shock-trail'].includes(card.id))return false;
 a.hand.splice(index,1);a.selection=null;a.drag=null;a.notice={id:card.id,age:0,total:.48,x:clamp(x,25,365),y:clamp(y,85,game.layout.slingY-70)};
 if(card.heal)r.lives=Math.min(r.maxLives,r.lives+card.heal);
 else switch(card.id){
 case'absolute-winter':for(const[,e]of game.world.query('balloon')){const s=e.status||(e.status={});s.frozen=Math.max(s.frozen||0,3);s.frost=Math.max(s.frost||0,3);s.ice=Math.max(s.ice||0,1);}effect(game,'winter',{life:.6});break;
 case'sword-rain':effect(game,'sword-rain',{life:.72});break;
 case'shock-trail':a.nextWake=true;break;
 case'aegis':a.invulnerable=5;break;
 case'fervor':a.fervor=5;break;
 case'forget-five':sacrifice(game);break;
 case'black-hole':effect(game,'black-hole',{x:195,y:(64+game.layout.dangerY)/2,life:5});break;
 case'spike-car':effect(game,'spike-car',{x:clamp(x,39,351),width:78,speed:290,life:3});break;
 case'wind-cut':effect(game,'wind-cut',{x:clamp(x,33,357),width:65,speed:620,life:2});break;
 case'hurricane':effect(game,'hurricane',{x:clamp(x,97.5,292.5),width:195,speed:250,life:4});break;
 case'ninja-pair':effect(game,'ninja-pair',{x:125,y:game.layout.dangerY-30,life:6});effect(game,'ninja-pair',{x:265,y:game.layout.dangerY-30,life:6,tick:.22,side:1});break;
 case'thorn-root':effect(game,'thorn-root',{x:clamp(x,65,325),width:130,life:3});break;
 case'bounce-bomb':effect(game,'bounce-bomb',{x:game.slingX,y:game.layout.slingY,originX:game.slingX,originY:game.layout.slingY,targetX:clamp(x,45,345),targetY:clamp(y,115,game.layout.dangerY-100),life:2.3});break;
 case'echo-thunder':effect(game,'echo-thunder',{x:clamp(x,30,360),width:70,life:1.4});break;
 case'ice-plow':effect(game,'ice-plow',{x:195,y:game.layout.slingY,width:390,speed:250,life:3});break;
 case'blood-oath':r.maxLives-=2;r.lives=Math.min(r.lives,r.maxLives);r.stats.damage+=2;a.boons.damage+=2;break;
 case'last-heart':{const gain=Math.min(6,Math.max(0,r.maxLives-1)*1.5);r.maxLives=1;r.lives=Math.min(r.lives,1);r.stats.damage+=gain;a.boons.damage+=gain;break;}
 default:require('./card-expansion').cast(game,card.id,x,y);
 }
 require('./special-relics').card(game,card.id,x,y);game.sound('card_cast');game.sound(card.risk?'ghost':'charge_ready');return true;
}
function pump(game){
 const a=game.run.active;if(a.castRest>0||!a.queue.length)return;
 const entry=a.queue[0],card=cfg.byId(entry.item.id);
 if(!card||!eligible(game,card)){a.queue.shift();a.reserve.push({...entry.item,count:1});return;}
 // A queued next-shot spell waits for the previous one to be fired. Capacity
 // pressure never consumes or silently drops a committed card.
 if(card.heal&&game.run.lives>=game.run.maxLives){a.queue.shift();a.reserve.push({...entry.item,count:1});return;}
 if(reason(game,card))return;
 a.hand.unshift(entry.item);
 const interaction={selection:a.selection,drag:a.drag};
 if(play(game,entry.item.uid,entry.x,entry.y)){a.queue.shift();a.castRest=.18;if(interaction.selection&&a.hand.some(c=>c.uid===interaction.selection))Object.assign(a,interaction);}
 else a.hand.splice(a.hand.indexOf(entry.item),1);
}
function enqueue(game,uid,x=195,y=game.layout.dangerY*.45){
 const a=game.run.active,i=a.hand.findIndex(c=>c.uid===uid);
 if(game.mode!=='running'||game.suspended||i<0||a.queue.length>=8)return false;
 const card=cfg.byId(a.hand[i].id);if(!card||!eligible(game,card)||card.heal&&game.run.lives>=game.run.maxLives)return false;
 const item=a.hand.splice(i,1)[0];a.queue.push({item,x,y});a.selection=null;a.drag=null;pump(game);return true;
}
function step(game,dt,rawDamage){
 let damage=rawDamage;
 const r=game.run,a=r.active;if(!a)return;
 a.invulnerable=Math.max(0,a.invulnerable-dt);
 a.fervor=Math.max(0,(a.fervor||0)-dt);a.castRest=Math.max(0,(a.castRest||0)-dt);pump(game);
 if(a.notice){a.notice.age+=dt;if(a.notice.age>=a.notice.total)a.notice=null;}
 for(const item of a.hand)item.age+=dt;
 r.handOffset=0;
 if(game.cardArtReady!==false&&a.hand.length<cfg.handLimit&&a.reserve.length){const item=a.reserve[0],uid=item.bossUid||++a.serial;const next={...item,uid,age:0,origin:{x:370,y:game.layout.height-126}};delete next.bossUid;delete item.bossUid;a.hand.push(next);if(--item.count<=0)a.reserve.shift();}
 for(const[id,e]of game.world.query('activeEffect')){
  const bossCardBefore={...e.position};
  const f=e.activeEffect;f.age+=dt;f.life-=dt;f.tick-=dt;
  const scale=f.echoScale||1;game.relicStepScale=scale;damage=(g,id,amount,...rest)=>rawDamage(g,id,amount*scale,...rest);
  require('./card-expansion').step(game,e,dt,damage,mark);
  if(f.marks){for(const m of f.marks)m.age+=dt;f.marks=f.marks.filter(m=>m.age<.32);}
  const balls=game.world.query('balloon');
  if(f.kind==='sword-rain'){
   const stage=Math.min(3,Math.floor(f.age/.16)+1);
   for(const[key,b]of balls)if(b.position.x<stage*130)erase(game,key,damage);
   if(!f.bossHit){for(const[key]of game.world.query('boss'))damage(game,key,6,0,false,f);f.bossHit=true;}
  }
  if(f.kind==='black-hole')for(const[key,b]of balls){const dx=e.position.x-b.position.x,dy=e.position.y+32-b.position.y,dist=Math.hypot(dx,dy)||1,move=Math.min(dist,dt*(120+f.age*38+dist*2));b.position.x+=dx/dist*move;b.balloon.baseX=b.position.x;b.position.y+=dy/dist*move;if(dist<25){mark(f,b.position,'wind',22);erase(game,key,damage);}}
  if(['spike-car','wind-cut','hurricane'].includes(f.kind)){
   const before=e.position.y,drive=f.kind==='spike-car'?.35+.65*Math.min(1,f.age/.22)**2:1;e.position.y-=f.speed*drive*dt;
   for(const[key,b]of balls)if(Math.abs(b.position.x-e.position.x)<f.width/2+b.collider.radius*.3&&b.position.y>=e.position.y-25&&b.position.y<=before+25){
    mark(f,b.position,f.kind==='wind-cut'?'slash':'wind',f.kind==='spike-car'?40:32);
    const hit=f.kind==='wind-cut'?(damage(game,key,5,0,false),true):erase(game,key,damage);
    if(hit&&f.kind==='wind-cut'&&!f.generated){draw(game,'hurricane',true,'generated',b.position);f.generated=true;}
   }
   for(const[key,b]of game.world.query('boss'))if(!f.hit.has(key)&&Math.abs(b.position.x-e.position.x)<f.width/2+30&&b.position.y>=e.position.y-35&&b.position.y<=before+35){f.hit.add(key);damage(game,key,5,0,false,f);}
   if(e.position.y<-80)f.life=0;
  }
  if(f.kind==='ninja-pair'&&f.tick<=0){f.tick=.45;const candidates=balls.length?balls:game.world.query('collider').filter(([,a])=>a.boss||a.stageProp?.encounter);const target=candidates[Math.floor(game.rng()*candidates.length)]?.[1];if(target){const dx=target.position.x-e.position.x,dy=target.position.y-e.position.y,length=Math.hypot(dx,dy)||1;const fired=require('./abilities').echo(game,e.position,{x:dx/length*620,y:dy/length*620},r.stats.damage,{},{life:1.6});if(fired){f.lastThrow=f.age;f.throwAngle=Math.atan2(dy,dx);}}}
  if(f.kind==='thorn-root'&&f.tick<=0){f.tick=.25;const top=game.layout.slingY-Math.min(1,f.age/.55)*(game.layout.slingY-75);for(const[key,b]of balls)if(Math.abs(b.position.x-e.position.x)<f.width/2&&b.position.y>top){mark(f,b.position,'wind',31);damage(game,key,2,0,false);}}
  if(f.kind==='bounce-bomb'){
   const pose=require('./bomb-motion').pose(f);f.motion=pose;
   e.position.x=pose.x;e.position.y=pose.y;
   const u=clamp(f.age/1.5,0,1);
   if(!f.exploded&&(f.sample===undefined||f.age-f.sample>.04)){f.sample=f.age;if(!f.trail)f.trail=[];f.trail.push({...e.position});if(f.trail.length>8)f.trail.shift();}
   for(const[key,b]of balls)if(!f.hit.has(key)&&Math.hypot(b.position.x-e.position.x,b.position.y-e.position.y)<b.collider.radius+18){f.hit.add(key);mark(f,b.position,'fire',29);damage(game,key,2,0,false);}
   if(u>=1&&!f.exploded){f.exploded=true;f.radius=f.volley?Math.min(85,40+f.hit.size*7):Math.min(180,55+f.hit.size*14);game.sound('shield_break',f.volley?.4:1);for(const[key,b]of game.world.query('balloon'))if(Math.hypot(b.position.x-e.position.x,b.position.y-e.position.y)<f.radius)erase(game,key,damage);for(const[key,b]of game.world.query('boss'))if(Math.hypot(b.position.x-e.position.x,b.position.y-e.position.y)<f.radius+40)damage(game,key,f.volley?3:8,0,false,f);}
  }
  if(f.kind==='echo-thunder'&&(!f.first||f.age>=1&&!f.second)){
   if(!f.first)f.first=true;else f.second=true;
   for(const[key,b]of balls)if(Math.abs(b.position.x-e.position.x)<f.width/2+b.collider.radius*.3){mark(f,b.position,'electric',44);damage(game,key,5,0,false);}
   for(const[key,b]of game.world.query('boss'))if(Math.abs(b.position.x-e.position.x)<f.width/2+30)damage(game,key,4,0,false,f);
   game.sound('shield_break',.65);
  }
  if(f.kind==='ice-plow'){
   const top=(64+game.layout.dangerY)/2,old=e.position.y;e.position.y=Math.max(top,e.position.y-f.speed*dt);
   for(const[key,b]of balls)if(b.position.y+b.collider.radius>=e.position.y&&b.position.y-b.collider.radius<=old+15){if(!f.hit.has(key)){mark(f,b.position,'ice',32);f.hit.add(key);}b.position.y=e.position.y-b.collider.radius;b.balloon.returning=null;b.balloon.launch=null;const s=b.status||(b.status={});s.frost=Math.max(s.frost||0,1);s.ice=1;}
   if(e.position.y<=top)f.life=Math.min(f.life,.25);
  }
  if(f.kind==='shock-trail'){
   const source=game.world.get(f.source);
   if(source&&f.age<1.3&&(f.sample===undefined||f.age-f.sample>.035)){f.points.push({...source.position});f.sample=f.age;if(f.points.length>48)f.points.shift();}
   if(f.tick<=0){f.tick=.22;let count=0;for(const[key,b]of game.world.query('collider').filter(([,t])=>t.balloon||t.boss)){
    if(count>=6)break;
    if(f.points.some((p,i)=>i>0&&segmentCircle(f.points[i-1],p,b.position,b.collider.radius+12)!==null)){damage(game,key,b.boss?.5:1,0,false);count++;}
   }}
  }
  require('./boss-card-effects').step(game,e,bossCardBefore,damage);
  if(f.life<=0)game.world.destroy(id);
 }
 game.relicStepScale=0;
}
module.exports={init,draw,onPop,eligible,reason,cancel,begin,move,release,play,enqueue,pump,step,effect,erase};

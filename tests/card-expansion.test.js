const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),C=require('../src/game/active-cards'),E=require('../src/game/card-expansion');
const {damage,projectileSystem,balloonSystem}=require('../src/game/systems');
const {spawnBalloon,shoot,spawnBoss}=require('../src/game/factory'),rules=require('../src/game/balloon-rules');
function game(){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.level=99;g.run.spawnIn=99999;g.run.nextBossAt=99999;return g;}
function use(g,id){const c=g.giveCard(id);assert.ok(c,id);assert.ok(g.useCard(c.uid,195,300),id);}
function step(g,n){for(let t=0;t<n;t+=.01)C.step(g,.01,damage);}
function ball(g,x,y,hp=1000){const id=spawnBalloon(g,x,y);Object.assign(g.world.get(id).balloon,{hp,maxHp:hp,layered:false,xp:0});return id;}
test('冰息冻结自身，持续回血；首批进入区域的气球冻结后立即解锁拉弓',()=>{
 const g=game();g.run.lives=1;g.autoEnabled=true;use(g,'frost-haven');assert.equal(g.beginAim(g.slingX,g.layout.slingY),false);assert.equal(shoot(g,{x:0,y:96}),false);
 step(g,1.8);assert.equal(g.run.lives,3);assert.ok(E.frozenBow(g));
 const a=ball(g,195,g.layout.slingY-60),b=ball(g,215,g.layout.slingY-70);step(g,.01);assert.equal(E.frozenBow(g),false);assert.equal(g.world.get(a).status.frozen,3);assert.equal(g.world.get(b).status.frozen,3);assert.ok(g.beginAim(g.slingX,g.layout.slingY));
});
test('冰扇只消费一次待发，五箭真实命中才生成巨箭，漏箭和Boss命中不计奖励',()=>{
 const g=game();use(g,'frost-volley');const waiting=g.giveCard('magma-trail');assert.equal(g.useCard(waiting.uid),false);assert.equal(shoot(g,{x:0,y:2}),false);assert.equal(g.run.active.nextShot,'frost-volley');
 assert.ok(shoot(g,{x:0,y:96}));const shots=g.world.query('projectile');assert.equal(shots.length,5);assert.equal(g.run.active.nextShot,null);
 for(const[,s]of shots){const t=.46;ball(g,s.position.x+s.velocity.x*t,s.position.y+s.velocity.y*t,20);}
 for(let i=0;i<60;i++)projectileSystem(g,.01);
 assert.equal(g.run.active.hand.filter(c=>c.id==='glacial-arrow').length,1);
 const missed=game();use(missed,'frost-volley');shoot(missed,{x:0,y:96});const shots2=missed.world.query('projectile');const target={balloon:{},status:{}};for(const[,s]of shots2.slice(0,4))E.onProjectileHit(missed,s.projectile,target);assert.equal(missed.run.active.hand.length,0);
 const last=shots2[4][1];E.onProjectileHit(missed,last.projectile,{boss:{}});assert.equal(missed.run.active.hand.length,0);E.onProjectileHit(missed,last.projectile,target);E.onProjectileHit(missed,last.projectile,target);assert.equal(missed.run.active.hand.length,1);
});
test('巨箭宽度半屏并留下三秒冰道，岩浆沿实际弹道持续伤害且不过量派生',()=>{
 const g=game();use(g,'glacial-arrow');shoot(g,{x:0,y:96});const shot=g.world.query('projectile')[0][1];assert.equal(shot.collider.radius*2,195);
 for(let i=0;i<40;i++){C.step(g,.01,damage);projectileSystem(g,.01);}
 const lane=g.world.query('activeEffect')[0][1];assert.equal(lane.activeEffect.total,3);assert.ok(lane.activeEffect.points.length>3);
 const point=lane.activeEffect.points[4],id=ball(g,point.x+70,point.y);step(g,.21);assert.ok(g.world.get(id).status.frozen>0);step(g,3);assert.equal(g.world.query('activeEffect').length,0);
 const m=game();use(m,'magma-trail');shoot(m,{x:0,y:96});for(let i=0;i<35;i++){C.step(m,.01,damage);projectileSystem(m,.01);}const path=m.world.query('activeEffect')[0][1].activeEffect.points,p=path[4],target=ball(m,p.x,p.y,30);step(m,.6);assert.ok(m.world.get(target).balloon.hp<30);assert.equal(m.world.query('activeEffect').length,1);
 for(let i=0;i<20;i++)m.update(1/60);assert.ok(Number.isFinite(m.world.get(target).balloon.hp));assert.ok(Number.isFinite(m.world.get(target).status.burnTick));
});
test('吸血按二十次真实伤害计数，太极只挪移，石阵困住八秒并在到期后放行',()=>{
 const g=game();g.run.lives=1;for(let i=0;i<5;i++)ball(g,160+i*15,330);use(g,'leech-circle');step(g,.5);assert.equal(g.run.lives,2);step(g,.6);assert.equal(g.run.lives,3);
 const t=game(),id=ball(t,245,340);use(t,'taiji-circle');const target=t.world.get(id),before={...target.position};step(t,.5);assert.notDeepEqual(target.position,before);assert.equal(target.balloon.hp,1000);
 const s=game(),sid=ball(s,195,330);use(s,'stone-prison');for(let i=0;i<600;i++){C.step(s,.01,damage);balloonSystem(s,.01);}assert.equal(s.world.get(sid).position.y,330);step(s,2.1);balloonSystem(s,.04);balloonSystem(s,.04);assert.ok(s.world.get(sid).position.y>330);
});
test('裂界与古剑实际伤害，水阵仅吞噬局部，月读在圈内改变轨迹而不伤害',()=>{
 const s=game(),id=ball(s,195,345);use(s,'shatter-sword');step(s,.5);assert.ok(s.world.get(id).balloon.hp<1000);
 const a=game(),aid=ball(a,230,345);use(a,'ancient-swords');step(a,1.2);assert.ok(a.world.get(aid).balloon.hp<1000);
 const w=game(),inside=ball(w,195,345),outside=ball(w,20,550);use(w,'tidal-mouth');step(w,1.55);assert.equal(w.world.get(inside),undefined);assert.ok(w.world.get(outside));
 const m=game(),mid=ball(m,220,350);use(m,'scarlet-moon');const old={...m.world.get(mid).position};step(m,.8);assert.notDeepEqual(m.world.get(mid).position,old);assert.equal(m.world.get(mid).balloon.hp,1000);
});
test('植物发射有伤害的种子，小丑两秒无受击消失，三次真实弹丸命中才变三盒',()=>{
 const p=game(),target=ball(p,195,300,30);use(p,'thorn-twins');for(let i=0;i<100;i++){C.step(p,.01,damage);projectileSystem(p,.01);}assert.ok(p.world.get(target).balloon.hp<30);assert.ok(p.world.query('projectile').length<20);
 const n=game();use(n,'trick-clown');step(n,2.1);assert.equal(n.world.query('activeEffect').length,0);
 const c=game();ball(c,195,180);use(c,'trick-clown');const e=c.world.query('decoy')[0][1];
 for(let i=0;i<3;i++){
  c.world.create({position:{x:e.position.x,y:e.position.y+50},velocity:{x:0,y:-600},collider:{radius:6},projectile:{age:0,damage:100,remaining:1,bounce:0,blast:0,hit:new Set(),build:{speed:1},proc:{remaining:8,fieldReady:false}},appearance:{build:{}}});projectileSystem(c,.1);
  if(i<2)assert.equal(e.decoy.hits,i+1);
 }
 assert.equal(e.activeEffect.kind,'clown-boxes');assert.equal(c.world.query('decoy').length,0);step(c,.1);assert.equal(c.world.query('projectile').length,3);
});
test('炸弹三段轨迹连续且为抛物线，反弹高度递减，第三次接触才爆炸',()=>{
 const motion=require('../src/game/bomb-motion'),f={originX:195,originY:680,targetX:260,targetY:300};
 for(const seam of[.72,1.18]){const a=motion.pose({...f,age:seam-1e-6}),b=motion.pose({...f,age:seam+1e-6});assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.01);assert.ok(b.sx>1&&b.sy<1);}
 const lifts=[.36,.95,1.34].map(age=>motion.pose({...f,age}).lift);assert.ok(lifts[0]>lifts[1]&&lifts[1]>lifts[2]);
 const g=game();use(g,'bounce-bomb');step(g,1.49);const b=g.world.query('activeEffect')[0][1].activeEffect;assert.equal(b.exploded,undefined);step(g,.02);assert.equal(b.exploded,true);
});
test('自动拉弓在无紧急漏球时能三次点中小丑，变箱后及时恢复正常目标',()=>{
 const g=game();g.autoEnabled=true;use(g,'trick-clown');const e=g.world.query('decoy')[0][1];
 for(let i=0;i<230;i++)g.update(1/120);
 assert.equal(e.activeEffect.kind,'clown-boxes');assert.equal(g.world.query('decoy').length,0);assert.notEqual(g.auto.target?.kind,'decoy');
});
test('第五Boss旋转木马三招真实产生威胁、保留安全通道，蓄力击中可打断返场',()=>{
 const g=game();g.run.encounters=4;spawnBoss(g);const e=g.world.query('boss')[0][1],b=e.boss;assert.equal(b.kind,'carousel');
 const {bossSystem}=require('../src/game/director');b.phase='tell';b.turn=1;b.phaseTime=0;bossSystem(g,.01);assert.equal(b.phase,'waltz');for(let i=0;i<90;i++)bossSystem(g,.02);assert.ok(g.world.query('balloon').length>2);
 g.world.query('balloon').forEach(([id])=>g.world.destroy(id));b.phase='tell';b.turn=2;b.phaseTime=0;b.safeLane=1;bossSystem(g,.01);for(let i=0;i<90;i++)bossSystem(g,.02);assert.equal(b.phase,'gallop');assert.ok(g.world.query('balloon').length>=4);assert.ok(g.world.query('balloon').every(([,x])=>Math.abs(x.position.x-195)>50));
 b.phase='tell';b.turn=3;b.phaseTime=0;bossSystem(g,.01);assert.equal(b.phase,'encore');for(let i=0;i<3;i++)damage(g,g.world.query('boss')[0][0],1,1,true);assert.equal(b.phase,'stunned');assert.equal(b.stored,0);
});

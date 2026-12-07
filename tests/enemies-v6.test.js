const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{spawnBoss,spawnBalloon}=require('../src/game/factory');
const {bossSystem}=require('../src/game/director'),{projectileSystem,balloonSystem,damage}=require('../src/game/systems');
const geometry=require('../src/game/boss-geometry'),rules=require('../src/game/balloon-rules'),{bearPose}=require('../src/game/bear-director');
const {shape}=require('../src/game/enemy-shapes'),{slingPose}=require('../src/render/painted-sling');
function game(rng=()=>.5){const g=new Game({rng});g.reset();g.world.clear();return g;}
function boss(g,encounter){g.run.encounters=encounter-1;spawnBoss(g);return g.world.query('boss')[0][1];}
function shot(g,x,y,vx=0,vy=0){return g.world.create({position:{x,y},velocity:{x:vx,y:vy},collider:{radius:6},projectile:{damage:1,remaining:1,bounce:0,blast:0,build:{speed:1},hit:new Set(),age:0}});}
test('旋颈升速并扫过完整运动路径，连续命中都转为立即下冲的真气球',()=>{
 const g=game(),e=boss(g,2),b=e.boss;Object.assign(b,{phase:'neck-spin',phaseTime:4,spinAge:.6,neckAngle:0});
 bossSystem(g,.1);assert.ok(b.neckAngle>=2-1e-6);
 const start=0,end=Math.PI/2;Object.assign(b,{neckAngle:end,spinPreviousAngle:start});
 const mid=geometry.neckPoints({...e,boss:{...b,neckAngle:Math.PI/4}})[13];
 assert.ok(geometry.contact(e,mid,mid,6));const hp=b.hp;
 for(let i=0;i<2;i++)shot(g,mid.x,mid.y);
 projectileSystem(g,.01);assert.equal(g.world.query('projectile').length,0);assert.equal(b.hp,hp);
 assert.equal(g.world.query('balloon').length,2);for(const [,x]of g.world.query('balloon')){assert.equal(x.balloon.type,'bullet');assert.ok(x.balloon.boost&&x.balloon.returning.y>0);const y=x.position.y;balloonSystem(g,.1);assert.ok(x.position.y>y);}
});
test('气球扩至十一阶，逐步入池，外形可剥层且船和秃鹰产生下阶实体',()=>{
 const ids=['pirate','longcat','chick','apple','vulture'];ids.forEach((id,i)=>assert.equal(rules.rankSpec(7+i).id,id));
 assert.ok(!rules.pool({time:200}).some(t=>t.rank>=7));assert.ok(ids.every(id=>rules.pool({time:800}).some(t=>t.id===id)));
 for(const id of ['pirate','vulture']){const g=game(),type=rules.spec(id),key=spawnBalloon(g,195,300,type);damage(g,key,type.hits);assert.equal(g.world.query('balloon').length,2);assert.ok(g.world.query('balloon').every(([,e])=>e.balloon.type===type.splitInto));}
 const g=game(),key=spawnBalloon(g,195,300,rules.spec('chick'));damage(g,key,rules.spec('chick').hits);assert.equal(g.world.get(key).balloon.type,'longcat');
});
test('水花击破才转为三至六阶，溢出不吞掉新实体，转换没有额外经验',()=>{
 for(const [rng,rank]of [[0,3],[.3,4],[.6,5],[.999,6]]){
  const g=game(()=>rng),id=spawnBalloon(g,195,280,rules.spec('splash'));damage(g,id,100);
  assert.equal(g.world.get(id),undefined);const children=g.world.query('balloon');assert.equal(children.length,1);assert.equal(children[0][1].balloon.rank,rank);assert.equal(g.run.xp,0);
 }
 const full=game();for(let i=0;i<42;i++)spawnBalloon(full,195,280,rules.spec('splash'));for(const [id]of full.world.query('balloon'))damage(full,id,1);assert.ok(full.world.query('balloon').length<=42);
});
test('第三次 Boss 为倒立游泳灰熊，翻身生成水花，动作与暂停共同计时',()=>{
 const g=game(),e=boss(g,3),b=e.boss;assert.equal(b.kind,'swimming-bear');Object.assign(b,{phase:'tell',turn:1,phaseTime:0});bossSystem(g,.01);assert.equal(b.phase,'roll');
 for(let i=0;i<20;i++)bossSystem(g,.1);assert.ok(g.world.query('balloon').filter(([,x])=>x.balloon.type==='splash').length>=7);
 const age=b.skillAge;g.pause();g.update(.3);assert.equal(b.skillAge,age);g.resume();
 const p=bearPose(e);assert.ok(p.angle>0&&p.angle<Math.PI*4);assert.ok(geometry.contact(e,p.head,p.head,1));
 Object.assign(b,{phase:'tell',turn:2,phaseTime:0});bossSystem(g,.01);assert.equal(b.phase,'paw');
});
test('熊掌在挥挡窗口截弹转为六至七阶，收掌时身体可伤，没有全身无敌',()=>{
 for(const [rng,rank]of [[.2,6],[.8,7]]){
  const g=game(()=>rng),e=boss(g,3);Object.assign(e.boss,{phase:'paw',skillAge:.3,phaseTime:3});const pose=bearPose(e);assert.ok(pose.active);const hp=e.boss.hp;
  const id=shot(g,pose.paw.x-25,pose.paw.y);projectileSystem(g,.01);assert.equal(g.world.get(id),undefined);assert.equal(e.boss.hp,hp);assert.equal(g.world.query('balloon')[0][1].balloon.rank,rank);
  g.world.query('balloon').forEach(([id])=>g.world.destroy(id));e.boss.skillAge=0;shot(g,e.position.x,e.position.y);projectileSystem(g,.01);assert.ok(e.boss.hp<hp);
 }
});
test('长猫上下端可命中，轮廓控制失球与缩放，苹果缺口提供命中收益',()=>{
 const g=game(),id=spawnBalloon(g,195,300,rules.spec('longcat')),e=g.world.get(id);assert.ok(geometry.contact(e,{x:195,y:270},{x:195,y:270},2));
 e.position.y=g.layout.dangerY-shape(e).ry-1;balloonSystem(g,.01);assert.ok(g.world.get(id));
 g.resize(1000);assert.ok(g.world.get(id).position.y+shape(e).ry<g.layout.dangerY);
 const a=spawnBalloon(g,100,250,rules.spec('apple'));shot(g,116,239);projectileSystem(g,.01);assert.equal(g.world.get(a).balloon.type,'apple');assert.equal(g.world.get(a).balloon.hp,rules.spec('apple').hp-2);
});
test('更近的弹弓保留满拉安全距离和宽叉口，失球线在弹兜前十像素',()=>{
 for(const height of [600,844,1100]){const g=game();g.resize(height,1.5);const pose=slingPose(g,0);assert.ok(pose.right.x-pose.left.x>140);assert.equal(g.layout.slingY-g.layout.dangerY,10);g.beginAim(195,g.layout.slingY);g.moveAim(195,g.layout.slingY+100);assert.ok(slingPose(g,0).pouch.y<=g.layout.slingY+64.6);}
});

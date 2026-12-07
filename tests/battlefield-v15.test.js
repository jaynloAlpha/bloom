const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{spawnFormation,spawnBalloon}=require('../src/game/factory'),{balloonSystem,damage}=require('../src/game/systems');
const cards=require('../src/game/active-cards'),hand=require('../src/render/active-cards'),{slingPose}=require('../src/render/painted-sling');
function game(){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.level=99;g.run.nextBossAt=9999;g.run.spawnIn=9999;return g;}
test('普通球从出生起自然慢落，冰冻暂停运动，入口没有快速滑行或隐藏免伤',()=>{
 const g=game();spawnFormation(g,{count:4});const e=g.world.query('balloon')[0][1],start=e.position.y;
 const speed=require('../src/config/difficulties').difficulty(g).speed;
 for(let i=0;i<100;i++)balloonSystem(g,.01);assert.ok(Math.abs(e.position.y-start-18*.85*speed)<1e-6);assert.ok(!e.balloon.entry);
 const y=e.position.y;e.status={frozen:1};balloonSystem(g,.2);assert.equal(e.position.y,y);e.status.frozen=0;
 const before=e.position.y;balloonSystem(g,.1);assert.ok(Math.abs(e.position.y-before-1.53*speed)<1e-6);
 const fresh=game();spawnFormation(fresh,{count:1});const[id,b]=fresh.world.query('balloon')[0];damage(fresh,id,b.balloon.hp+100);assert.equal(fresh.world.get(id),undefined);
 const near=game();spawnBalloon(near,195,70);assert.equal(require('../src/game/auto-bow').target(near).kind,'balloon','autopilot does not wait for midfield');
});
test('下移后的失球线留足底部手势距离，弹弓保持居中，四张牌位于底部扇区',()=>{
 for(const height of[600,760,844,1100]){
  const g=game();g.resize(height,1.5);assert.equal(height-g.layout.dangerY,148);assert.equal(height-g.layout.slingY,138);
  for(const id of['absolute-winter','hammer-fall','butterfly-circle','stone-prison'])g.giveCard(id);for(const c of g.run.active.hand)c.age=1;
  for(let i=0;i<120;i++)cards.step(g,1/120,damage);
  assert.equal(g.slingX,195);const p=slingPose(g,0);assert.ok(p.left.x>90&&p.right.x<300);
  for(const card of hand.poses(g))for(const xx of[-card.w/2,card.w/2])for(const yy of[-card.h/2,card.h/2]){
   const x=card.x+xx*Math.cos(card.angle)-yy*Math.sin(card.angle),y=card.y+xx*Math.sin(card.angle)+yy*Math.cos(card.angle);assert.ok(x>=0&&x<=390&&y>g.layout.slingY);
  }
  for(const p of hand.poses(g)){const visible=hand.visiblePolygon(p.x,p.y,p.w,p.h,p.angle,height);assert.ok(visible.every(v=>v.y<=height));assert.ok(p.y>=height);}
  g.beginAim(g.slingX,g.layout.slingY);g.moveAim(g.slingX,g.layout.slingY+100);assert.ok(slingPose(g,0).pouch.y<height-70);
 }
});
test('自然下落随窗口保留进度，暂停不推进气球和新卡牌时钟',()=>{
 const g=game();spawnFormation(g,{count:1});const e=g.world.query('balloon')[0][1];e.position.y=300;const progress=(e.position.y-64)/(g.layout.dangerY-e.collider.radius-64);g.resize(1100);assert.ok(Math.abs((e.position.y-64)/(g.layout.dangerY-e.collider.radius-64)-progress)<1e-6);const at=e.position.y;balloonSystem(g,0);assert.equal(e.position.y,at);
 g.giveCard('butterfly-circle');g.useCard(g.run.active.hand[0].uid);g.pause();const before=JSON.stringify([...g.world.entities]);g.update(.05);assert.equal(JSON.stringify([...g.world.entities]),before);
});

test('手动与自动拉弓中获得卡牌均不移动发射原点',()=>{
 const g=game();for(const id of['absolute-winter','hammer-fall','butterfly-circle','stone-prison'])g.giveCard(id);for(const c of g.run.active.hand)c.age=1;
 g.aim={x:0,y:48};cards.step(g,.05,damage);assert.equal(g.slingX,195);assert.equal(g.run.handOffset,0);
 g.auto.owns=true;cards.step(g,.05,damage);assert.equal(g.slingX,195);assert.equal(g.run.handOffset,0);
 const ps=hand.poses(g);assert.ok(ps[0].x<195&&ps.at(-1).x>195);assert.ok(ps.every(p=>p.y>g.layout.slingY+50));
});

test('重锤先预告后单次命中区域，击退幸存者，不伤范围外气球也不递归派生',()=>{
 const g=game(),inside=g.world.create({position:{x:195,y:330},collider:{radius:20},balloon:{hp:100,baseX:195}}),outside=g.world.create({position:{x:350,y:330},collider:{radius:20},balloon:{hp:100,baseX:350}});
 const c=g.giveCard('hammer-fall');g.useCard(c.uid,195,330);for(let i=0;i<39;i++)cards.step(g,.01,damage);assert.equal(g.world.get(inside).balloon.hp,100);
 cards.step(g,.02,damage);assert.equal(g.world.get(inside).balloon.hp,90);assert.equal(g.world.get(inside).position.y,306);assert.equal(g.world.get(outside).balloon.hp,100);
 for(let i=0;i<80;i++)cards.step(g,.01,damage);assert.equal(g.world.get(inside).balloon.hp,90);assert.equal(g.world.query('activeEffect').length,0);assert.equal(g.world.query('field').length,0);
});
test('蝴蝶阵只追击阵内活目标，攻击数量受限，结束和暂停均正确回收',()=>{
 const g=game(),cy=(64+g.layout.dangerY)/2,a=g.world.create({position:{x:195,y:cy+40},collider:{radius:20},balloon:{hp:100,baseX:195}}),b=g.world.create({position:{x:20,y:100},collider:{radius:20},balloon:{hp:100,baseX:20}});
 const c=g.giveCard('butterfly-circle');g.useCard(c.uid);let dealt=0,max=0;g.rng=()=>{throw Error('Butterfly simulation must not need RNG');};
 const hit=(g,id,n)=>{g.world.get(id).balloon.hp-=n;dealt+=n;};
 for(let i=0;i<399;i++){cards.step(g,.01,hit);max=Math.max(max,g.world.query('activeEffect')[0]?.[1].activeEffect.swarm.length||0);}
 assert.ok(g.world.get(a).balloon.hp<100);assert.equal(g.world.get(b).balloon.hp,100);assert.ok(dealt>0&&dealt<=24);assert.ok(max<=6);cards.step(g,.02,hit);assert.equal(g.world.query('activeEffect').length,0);
});

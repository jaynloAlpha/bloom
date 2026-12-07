const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{spawnBoss,spawnBalloon}=require('../src/game/factory');
const {bossBalloon,bossSystem}=require('../src/game/director'),{balloonSystem}=require('../src/game/systems');
const geometry=require('../src/game/boss-geometry'),{slingPose}=require('../src/render/painted-sling');
const {ghostPose}=require('../src/render/painted-art'),{createLayout}=require('../src/core/layout');

test('真实吹球与吞后吐出的幽灵从当前嘴边出生，护盾反喷仍从两侧出生',()=>{
 const g=new Game({rng:()=>.5});g.reset();g.world.clear();spawnBoss(g);const e=g.world.query('boss')[0][1];
 for(const age of [0,.11,.21,.31]){
  g.world.query('balloon').forEach(([id])=>g.world.destroy(id));Object.assign(e.boss,{age,phase:'blow'});
  const p=geometry.mouth(e);bossBalloon(g,e,.5,false,true);const b=g.world.query('balloon')[0][1];
  assert.ok(Math.hypot(b.position.x-p.x,b.position.y-p.y)<.001);assert.equal(b.balloon.launch.life,.65);
 }
 g.world.query('balloon').forEach(([id])=>g.world.destroy(id));e.boss.phase='inhale';const p=geometry.mouth(e);bossBalloon(g,e,-.7,true,true);
 const ghost=g.world.query('balloon')[0][1];assert.deepEqual(ghost.position,p);assert.equal(ghost.balloon.ghost.state,'tell');
 g.world.query('balloon').forEach(([id])=>g.world.destroy(id));bossBalloon(g,e,-1);bossBalloon(g,e,1);
 assert.deepEqual(g.world.query('balloon').map(([,x])=>x.position.x),[e.position.x-42,e.position.x+42]);
});

test('短屏长屏均保留长颈鹿下方反应走廊，整圈甩头不会进入HUD',()=>{
 for(const height of [600,756,760,844,1100]){
  const g=new Game();g.resize(height);g.reset();g.world.clear();g.run.encounters=1;spawnBoss(g);const e=g.world.query('boss')[0][1];
  e.boss.phase='neck-spin';e.boss.phaseTime=4;bossSystem(g,0);
  assert.ok(e.position.y<g.layout.dangerY*.6,'the smaller body remains in the upper playfield');
  assert.equal(g.layout.slingY-g.layout.dangerY,10);
  for(let i=0;i<16;i++){
   e.boss.neckAngle=Math.PI/2+(i+.1)/16*Math.PI*2;const h=geometry.head(e),r=23*e.boss.artScale;
   assert.ok(h.y-r>=78,'upper sweep clears HUD with a margin');
   assert.ok(g.layout.dangerY-h.y-r>=135,'larger reaction corridor remains below head');
  }
  const layout=createLayout(height);assert.equal(g.layout.dangerY,layout.dangerY);
 }
});

test('满拉让叉头内收，松手有衰减回弹；取消拖动不产生发射动画',()=>{
 const g=new Game();g.reset();g.resize(844,1.5);const rest=slingPose(g,0);
 g.beginAim(195,g.layout.slingY);g.moveAim(195,g.layout.slingY+64);const held=slingPose(g,0);
 assert.ok(held.right.x-held.left.x<rest.right.x-rest.left.x-8);assert.ok(held.pouch.y>rest.pouch.y+60);
 g.releaseAim();g.update(.03);const first=slingPose(g,.03);assert.ok(Math.abs(first.kick)>1);
 g.update(.05);const second=slingPose(g,.08);assert.notEqual(first.kick,second.kick);
 g.pause();const paused=slingPose(g,.08);g.update(.2);assert.deepEqual(slingPose(g,.08),paused);
 g.reset();g.beginAim(195,g.layout.slingY);g.aim=null;assert.equal(slingPose(g,1).kick,0);
});

test('幽灵预兆渐变、冲刺软弹飘动，暂停和冻结停住动画年龄',()=>{
 const g=new Game({rng:()=>.5});g.reset();g.world.clear();const id=spawnBalloon(g,195,240,undefined,true),e=g.world.get(id),b=e.balloon;
 Object.assign(b.ghost,{state:'tell',timer:.7,tellTotal:.7});
 const early=ghostPose(b,0);b.ghost.timer=.06;const late=ghostPose(b,.6);assert.equal(early.blend,0);assert.ok(late.blend>.7);
 b.ghost.timer=.01;balloonSystem(g,.02);assert.equal(b.ghost.state,'rush');assert.notDeepEqual(ghostPose(b,.1),ghostPose(b,.25));
 const age=b.ghost.motionAge;g.pause();g.update(.05);assert.equal(b.ghost.motionAge,age);g.resume();e.status={frozen:1};balloonSystem(g,.1);assert.equal(b.ghost.motionAge,age);
});

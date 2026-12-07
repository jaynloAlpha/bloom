const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),F=require('../src/game/factory'),E=require('../src/game/boss-summon-encounters'),B=require('../src/game/boss-summon-balloons'),A=require('../src/game/boss-acting'),C=require('../src/config/boss-summons'),G=require('../src/game/boss-geometry');
function setup(kind='masked-capybara',move=0){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.spawnIn=g.run.nextBossAt=1e8;g.run.encounters=C.kinds.indexOf(kind);F.spawnBoss(g);const e=g.world.query('boss')[0][1];E.start(g,e,move,true);e.boss.age=4;A.cue(e);return{g,e};}
test('45招两阶段逐姿态使用实际本体图格，发射方向归一化且查询不改变战斗',()=>{
 for(const kind of C.kinds)for(let move=0;move<3;move++)for(const phaseTwo of[false,true])for(const dt of[0,.22,.4]){
  const{e}=setup(kind,move);e.boss.encounter.phaseTwo=phaseTwo;e.boss.age+=dt;
  const before=JSON.stringify(e),p=A.actor(e),port=A.emission(e,{slot:move});
  assert.equal(port.sheet,p.sheet,kind);assert.equal(port.index,p.index,kind);assert.ok(Number.isFinite(port.x)&&Number.isFinite(port.y),kind);assert.ok(Math.abs(Math.hypot(port.dx,port.dy)-1)<1e-8,kind);assert.equal(JSON.stringify(e),before);
 }
});
test('卡皮巴拉初次发射精确贴嘴，短屏不会被旧dangerY减220裁到身上',()=>{
 for(const height of[568,844,1024]){const{g,e}=setup();g.resize(height,1);E.position(g,e,1/120);const mouth=G.mouth(e),id=B.spawn(g,e),a=g.world.get(id);assert.deepEqual(a.position,mouth);assert.equal(a.balloon.summon.birth.frame,G.capybaraPose(e.boss).index);assert.equal(A.sample(e).frame,2);}
});
test('气球沿出口短促吐出、与本体脱离，再连续进入阵型；冻结停止出生运动',()=>{
 const{g,e}=setup(),id=B.spawn(g,e,0,{pattern:'anchor',anchor:{x:110,y:340},hold:2}),a=g.world.get(id),origin={...a.position},birth=a.balloon.summon.birth;assert.ok(require('../src/render/boss-summons').emerging(a));e.position.x+=90;
 a.status={frozen:1};B.step(g,id,a,.1);assert.deepEqual(a.position,origin);assert.equal(birth.age,0);a.status.frozen=0;
 let previous={...a.position};for(let i=0;i<100;i++){B.step(g,id,a,1/120);assert.ok(Math.hypot(a.position.x-previous.x,a.position.y-previous.y)<8);previous={...a.position};if(i===28){assert.ok(!require('../src/render/boss-summons').emerging(a));assert.ok(Math.abs(Math.hypot(a.position.x-origin.x,a.position.y-origin.y)-46)<2);}}
 assert.ok(a.position.y>300);assert.ok(a.position.x<130);
});
test('木马三张嘴、左右手/轮胎出口分开，二阶段改用实际变形图的部位',()=>{
 const car=setup('carousel');car.e.boss.encounter.move='gallop';assert.ok(A.origin(car.e,{port:0}).x<A.origin(car.e,{port:1}).x);assert.ok(A.origin(car.e,{port:1}).x<A.origin(car.e,{port:2}).x);
 for(const[kind,move]of[['barista',1],['vintage-car',1],['emperor-seal',1]]){const{e}=setup(kind,move);assert.notDeepEqual(A.origin(e,{slot:0}),A.origin(e,{slot:1}),kind);}
 const{e}=setup('loofah-granny',0),normal=A.origin(e);e.boss.encounter.phaseTwo=true;assert.notDeepEqual(A.origin(e),normal);
});
test('正式发招与通道入口在发力帧生成；母球后代仍从母球自身出现',()=>{
 const{g,e}=setup('swimming-bear',2);assert.equal(g.world.query('bossLane').length,0);for(let i=0;i<24;i++)E.step(g,e,1/120);assert.equal(g.world.query('bossLane').length,2);for(const[,ball]of g.world.query('balloon'))assert.equal(ball.balloon.summon.birth.frame,10);
 g.world.clear();const m=setup();const id=B.spawn(m.g,m.e,0,{origin:{x:130,y:300},reward:false});assert.deepEqual(m.g.world.get(id).position,{x:130,y:300});assert.equal(m.g.world.get(id).balloon.summon.birth,null);
});

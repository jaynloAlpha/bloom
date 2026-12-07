const test=require('node:test');
const assert=require('node:assert/strict');
const {Game}=require('../src/game/game');
const {spawnBalloon,spawnBoss}=require('../src/game/factory');
const {damage,balloonSystem,projectileSystem}=require('../src/game/systems');
const {bossSystem}=require('../src/game/director');
const rules=require('../src/game/balloon-rules');
const geometry=require('../src/game/boss-geometry');
const {Renderer}=require('../src/render/renderer');
const config=require('../src/config/game');
function game(){const g=new Game({rng:()=>.5});g.reset();g.world.clear();return g;}
function bullet(g,x,y,vx=0,vy=-1000){return g.world.create({position:{x,y},velocity:{x:vx,y:vy},collider:{radius:6},projectile:{damage:1,remaining:1,bounce:0,blast:70,hit:new Set(),age:0},appearance:{build:{}}});}
test('红绿蓝石逐层换形，不再靠血量圆点；大伤害能跨层且奖励只结算一次',()=>{
 const g=game(),id=spawnBalloon(g,195,250,rules.spec('stone'));
 for(const [hits,expected]of [[4,'blue'],[3,'green'],[2,'red']]){damage(g,id,hits);assert.equal(g.world.get(id).balloon.type,expected);assert.equal(g.run.popped,0);}
 damage(g,id,1);assert.equal(g.world.get(id),undefined);assert.equal(g.run.popped,1);assert.equal(g.run.xp,2.5);
 damage(g,id,50);assert.equal(g.run.popped,1);
 const blue=spawnBalloon(g,150,250,rules.spec('blue'));damage(g,blue,5);assert.equal(g.world.get(blue).balloon.type,'red');
});
test('火箭和飞碟外壳拆成下阶；分摊溢出伤害，不丢伤害、不无限增殖',()=>{
 const g=game(),id=spawnBalloon(g,195,300,rules.spec('rocket'));damage(g,id,4);
 assert.equal(g.world.get(id),undefined);const kids=g.world.query('balloon');assert.equal(kids.length,2);assert.ok(kids.every(([,e])=>e.balloon.type==='stone'&&e.balloon.hp===rules.spec('stone').hp-.5));
 const s=game(),ufo=spawnBalloon(s,195,300,rules.spec('saucer'));damage(s,ufo,rules.spec('saucer').hits);assert.equal(s.world.query('balloon').length,1);assert.ok(s.world.query('balloon').every(([,e])=>e.balloon.type==='rocket'));
 for(const [key]of s.world.query('balloon'))damage(s,key,1000);assert.equal(s.world.query('balloon').length,0);assert.ok(s.run.popped<=7);
 const full=game();for(let i=0;i<42;i++)spawnBalloon(full,50+i%5*65,250,rules.spec('saucer'));for(const [key]of full.world.query('balloon'))damage(full,key,rules.spec('saucer').hits);assert.ok(full.world.query('balloon').length<=42);
});
test('持续伤害也遵守层级，幽灵不进入拆分序列，强度按时间平滑提高',()=>{
 const g=game(),id=spawnBalloon(g,195,250,rules.spec('green'));damage(g,id,.24);assert.equal(g.world.get(id).balloon.type,'green');
 for(let i=0;i<8;i++)damage(g,id,.24);assert.equal(g.world.get(id).balloon.type,'red');
 const ghost=spawnBalloon(g,100,250,rules.spec('saucer'),true);assert.equal(g.world.get(ghost).balloon.hp,1);damage(g,ghost,1);assert.equal(g.world.get(ghost),undefined);
 const average=t=>{const p=rules.pool({time:t,bosses:0});return p.reduce((s,u)=>s+u.rank*u.weight,0)/p.reduce((s,u)=>s+u.weight,0);};
 assert.ok(average(90)>average(30));assert.ok(average(240)>average(90));assert.ok(rules.pool({time:0,bosses:0}).every(u=>u.rank===1));
 assert.ok(!rules.pool({time:1000,bosses:5}).some(u=>u.special));
});
test('第二次登场是长颈鹿，旋颈、草叶和抛弹都执行且受数量上限约束',()=>{
 const g=game();spawnBoss(g);assert.equal(g.world.query('boss')[0][1].boss.kind,'masked-capybara');g.world.clear();spawnBoss(g);
 const boss=g.world.query('boss')[0][1];assert.equal(boss.boss.kind,'giraffe');const b=boss.boss;
 for(const [turn,phase]of [[1,'neck-spin'],[2,'leaf-breath'],[3,'juggle']]){
  b.turn=turn;b.phase='tell';b.phaseTime=0;bossSystem(g,.01);assert.equal(b.phase,phase);
  for(let i=0;i<36;i++)bossSystem(g,.1);
 }
 assert.ok(g.world.query('balloon').some(([,e])=>e.balloon.type==='leaf'));assert.ok(g.world.query('balloon').some(([,e])=>e.balloon.type==='bullet'));
 assert.ok(g.world.query('balloon').some(([,e])=>e.balloon.type==='black-vortex'));assert.ok(g.world.query('balloon').length<=config.stream.maxCount);
 assert.ok(g.world.query('balloon').filter(([,e])=>e.balloon.type==='black-vortex').length<=2);
});
test('旋颈只在脖子截住子弹时转化；身体空隙可以正常伤害',()=>{
 const g=game();g.run.encounters=1;spawnBoss(g);const [id,e]=g.world.query('boss')[0];e.boss.phase='neck-spin';e.boss.age=0;e.boss.phaseTime=4;
 e.boss.neckAngle=Math.PI;
 const point=geometry.neckPoints(e).find(p=>p.x<e.position.x-36);
 assert.ok(point);const hp=e.boss.hp,b=bullet(g,point.x,point.y,0,0);projectileSystem(g,.01);
 assert.equal(g.world.get(b),undefined);assert.equal(e.boss.hp,hp);assert.equal(g.world.query('balloon')[0][1].balloon.type,'bullet');assert.equal(g.run.xp,0);
 const direct=bullet(g,e.position.x,e.position.y+24,0,-1000);projectileSystem(g,.025);assert.ok(e.boss.hp<hp);assert.equal(g.world.get(direct),undefined);
});
test('嘴部涡流将子弹收束成螺旋后吞掉；暂停中不推进，Boss消失会清理捕获弹',()=>{
 const g=game();spawnBoss(g);const [bossId,e]=g.world.query('boss')[0];e.boss.phase='inhale';e.boss.phaseTime=4;
 const id=bullet(g,e.position.x,e.position.y+120);projectileSystem(g,.01);const p=g.world.get(id).projectile;assert.ok(p.capture);
 const pos={...g.world.get(id).position};p.secondary=true;p.life=.01;p.age=.02;projectileSystem(g,.08);assert.notEqual(g.world.get(id).position.x,pos.x);assert.ok(p.suctionTrail.length>0);
 g.pause();const before=p.capture.age;g.update(.05);assert.equal(p.capture.age,before);g.resume();
 projectileSystem(g,.3);assert.equal(g.world.get(id),undefined);assert.equal(e.boss.swallowed,1);
 const id2=bullet(g,e.position.x,e.position.y+120);projectileSystem(g,.01);g.world.destroy(bossId);projectileSystem(g,.01);assert.equal(g.world.get(id2),undefined);
});
test('漏球有独立扣血反馈和重震动请求，关键音效不被满队列吞掉；重开清空',()=>{
 const g=game();g.sounds=Array.from({length:48},()=>({id:'pop',strength:1}));spawnBalloon(g,195,g.layout.dangerY);balloonSystem(g,.01);
 assert.equal(g.run.lives,4);assert.ok(g.hurt&&g.hurtHaptic);assert.ok(g.sounds.some(s=>s.id==='life_lost'));assert.equal(g.sounds.length,48);
 g.pause();const age=g.hurt.age;g.update(.05);assert.equal(g.hurt.age,age);g.resume();g.update(.05);assert.ok(g.hurt.age>age);
 g.reset();assert.equal(g.hurt,null);assert.equal(g.hurtHaptic,false);
});
test('所有新外形和长颈鹿技能在窄屏可绘制且不消耗玩法随机数',()=>{
 const ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}}),r=new Renderer({getContext:()=>ctx});r.resize({width:320,height:568,dpr:1});
 let calls=0;const g=new Game({rng:()=>{calls++;return .5;}});g.reset();g.world.clear();for(const [i,type]of require('../src/config/balloons').entries())spawnBalloon(g,50+i%5*65,150+Math.floor(i/5)*100,type);
 g.run.encounters=1;spawnBoss(g);const b=g.world.query('boss')[0][1].boss;
 const before=calls;for(const phase of ['idle','tell','neck-spin','leaf-breath','juggle']){b.phase=phase;assert.doesNotThrow(()=>r.draw(g));}assert.equal(calls,before);
});

test('风扇旋颈固定根部，头部完整绕转，脖子不再绕身体盘圈',()=>{
 const g=game();g.run.encounters=1;spawnBoss(g);const e=g.world.query('boss')[0][1],b=e.boss;
 b.phase='neck-spin';b.phaseTime=4;b.age=1;
 for(let i=0;i<12;i++){
  b.neckAngle=i*Math.PI/6;const pts=geometry.neckPoints(e),h=geometry.head(e);
  assert.deepEqual(pts[0],e.position);const length=Math.hypot(h.x-e.position.x,h.y-e.position.y);assert.ok(length>60&&length<160);
  for(let j=1;j<pts.length;j++)assert.ok(Math.hypot(pts[j].x-e.position.x,pts[j].y-e.position.y)>Math.hypot(pts[j-1].x-e.position.x,pts[j-1].y-e.position.y));
 }
 b.neckAngle=0;bossSystem(g,.1);const before=b.neckAngle;bossSystem(g,.1);assert.ok(b.neckAngle>before);
 const points=geometry.neckPoints(e),mouth=geometry.mouth(e);assert.ok(Number.isFinite(mouth.x)&&Number.isFinite(mouth.y));assert.equal(points.length,17);
});

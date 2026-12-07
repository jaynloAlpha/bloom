const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {Game}=require('../src/game/game'),factory=require('../src/game/factory');
const S=require('../src/game/systems'),D=require('../src/game/director'),F=require('../src/game/festival-director'),stage=require('../src/game/festival-stage');
const rules=require('../src/game/balloon-rules'),actors=require('../src/config/festival-balloons'),bosses=require('../src/config/festival-bosses');
function game(mode='standard'){const g=new Game({difficulty:mode,rng:()=>.5});g.reset();g.world.clear();g.run.level=1e6;g.run.spawnIn=g.run.nextBossAt=1e8;return g;}
function boss(g,index=0){g.run.encounters=5+index;factory.spawnBoss(g);return g.world.query('boss')[0];}
function shot(g,x,y,options={}){return g.world.create({position:{x,y},velocity:{x:0,y:-1000},collider:{radius:6},projectile:{damage:1,charge:1,remaining:1,bounce:0,blast:0,build:{speed:1},hit:new Set(),age:0,...options}});}
function advance(g,seconds){for(let i=0;i<seconds*120;i++)g.update(1/120);}

test('补齐的32–39阶使用本组32帧资源，实体生成与降阶恢复完整链',()=>{
 const sheet=require('../src/config/illustrations').festival_3;
 assert.ok(sheet);assert.equal(sheet.frames.length,32);
 const pool=rules.pool({time:10000,bosses:20,buildPicks:100,build:{}});
 for(const a of actors.filter(a=>a.rank>=32&&a.rank<=39)){
  assert.ok(!a.artPending);assert.ok(pool.some(t=>t.id===a.id));
  const g=game(),id=factory.spawnBalloon(g,195,240,rules.spec(a.id));
  assert.equal(g.world.get(id).balloon.type,a.id);
  assert.equal(rules.next(rules.spec(a.id)).rank,a.rank-4);
 }
});

test('50个新阶序有唯一身份和有限退化链；待补美术不进入实战，拆分不会指向自身或递归膨胀',()=>{
 assert.equal(actors.length,50);assert.equal(new Set(actors.map(a=>a.id)).size,50);
 assert.deepEqual(actors.map(a=>a.rank),Array.from({length:50},(_,i)=>16+i));
 for(const a of actors){
  let t=rules.spec(a.id),steps=0;while(t.rank>1){const n=rules.next(t);assert.ok(n.rank<t.rank);assert.ok(!n.artPending);t=n;assert.ok(++steps<30);}
  const g=game(),pool=rules.pool({time:10000,bosses:20,buildPicks:100,build:{}});
  if(a.artPending){assert.ok(!pool.some(t=>t.id===a.id));const id=factory.spawnBalloon(g,195,200,a);assert.ok(!g.world.get(id).balloon.type.startsWith('undefined'));assert.notEqual(g.world.get(id).balloon.type,a.id);}
  else {assert.ok(pool.some(t=>t.id===a.id));if(a.splitRank)assert.ok(a.splitRank<=15);}
 }
 assert.ok(rules.pool({time:10000,bosses:4,buildPicks:100,build:{}}).every(t=>t.rank<=9));
 assert.ok(rules.pool({time:10000,bosses:5,buildPicks:100,build:{}}).every(t=>t.rank<=20));
});

test('高阶批量伤害与逐击损伤的经验、击破和后代结算一致；切难度保留壳比例',()=>{
 for(const mode of ['companion','standard','carnival'])for(const a of actors.filter(a=>!a.artPending)){
  const finish=bulk=>{const g=game(mode);factory.spawnBalloon(g,195,250,rules.spec(a.id));let hits=0;while(g.world.query('balloon').length){const id=g.world.query('balloon')[0][0];S.damage(g,id,bulk?1e8:1,0,false);assert.ok(++hits<257,a.id);}return{xp:g.run.xp,popped:g.run.popped};};
  const a1=finish(false),a2=finish(true);assert.ok(Math.abs(a1.xp-a2.xp)<1e-7,mode+' '+a.id);assert.equal(a1.popped,a2.popped,a.id);
  const g=game(mode),id=factory.spawnBalloon(g,100,200,rules.spec(a.id)),b=g.world.get(id).balloon;S.damage(g,id,1,0,false);const old=rules.shell(b),fraction=old.remaining/old.total;rules.retune(b,'relaxed');assert.ok(Math.abs(rules.shell(b).remaining/rules.shell(b).total-fraction)<1e-7);
 }
});

test('刀盾、常规和满拉命中有可见反制差别；射出的小球共享八个后代预算',()=>{
 const g=game(),id=factory.spawnBalloon(g,100,200,rules.spec('blade-dog')),e=g.world.get(id);e.balloon.age=3.5;
 require('../src/game/festival-enemies').step(g,e,.01);const hp=e.balloon.hp;S.damage(g,id,1,.3,true);assert.ok(Math.abs(hp-e.balloon.hp-.65)<1e-7);S.damage(g,id,1,1,true);assert.ok(!e.balloon.festivalGuard);
 for(let i=0;i<25;i++){const n=factory.spawnBalloon(g,50+i%4*90,210,rules.spec('cry-face'));if(n){const a=g.world.get(n);a.balloon.age=3.5;require('../src/game/festival-enemies').step(g,a,.01);}}
 assert.ok(g.world.query('balloon').filter(([,e])=>e.balloon.festivalChild).length<=8);
});

test('历史十位Boss五技能入口仍可回归；半血必先变形再释放阶段技',()=>{
 assert.equal(bosses.length,10);
 for(let i=0;i<bosses.length;i++){
  const g=game(),[,e]=boss(g,i),b=e.boss,c=bosses[i];assert.equal(b.kind,c.id);assert.equal(c.skills.length,5);
  require('../src/game/boss-encounters').init(g,e);b.hp=b.maxHp*.45;D.bossSystem(g,.01);assert.equal(b.phase,'transform');
  for(let j=0;j<400&&b.phase!==c.skills[4].id;j++){D.bossSystem(g,1/120);stage.step(g,1/120);}
  assert.equal(b.phase,c.skills[4].id,c.id);
  for(const s of c.skills){
   stage.cleanup(g,b.stageId);g.world.query('balloon').forEach(([id])=>g.world.destroy(id));F.enterSkill(g,e,s);
   for(let t=0;t<Math.min(1.1,s.duration)*120;t++){D.bossSystem(g,1/120);stage.step(g,1/120);}
   assert.ok(g.world.query('stageProp').length||g.world.query('stageHazard').length||Object.keys(g.run.stageRules||{}).length||['laser','paint','refuse','trophy','lastlap'].includes(s.id),c.id+' '+s.id);
   assert.ok(g.world.query('stageProp').length<=16);assert.ok(g.world.query('stageHazard').length<=8);
   for(let t=0;t<8*120;t++){D.bossSystem(g,1/120);stage.step(g,1/120);}
   assert.ok(!['transform','stunned'].includes(b.phase)||b.phaseTime>0);
  }
 }
});

test('反制标记由真实弹道击破，破盾清理规则并开放输出；旧Boss盾也会解除',()=>{
 const g=game(),[,e]=boss(g);e.boss.phase='laser';e.boss.phaseTime=3;
 stage.rule(g,e,'full',4);const id=stage.prop(g,e,'pink',{x:195,y:330,role:'counter',hp:2,pattern:'stationary'});
 shot(g,195,390);S.projectileSystem(g,.07);assert.ok(!g.world.get(id));assert.equal(e.boss.phase,'stunned');assert.deepEqual(stage.rules(g),{});
 const old=game();factory.spawnBoss(old);const capy=old.world.query('boss')[0][1];capy.boss.shield=true;stage.stun(old,capy);assert.equal(capy.boss.shield,false);
});

test('回身与反光有可读反制窗口；普通直射不能穿过镜面，借墙弹能伤害',()=>{
 const g=game(),[id,e]=boss(g,6);e.boss.phase='paint';e.boss.phaseTime=4;
 const hp=e.boss.hp,a=shot(g,195,240,{charge:.5});S.projectileSystem(g,.1);assert.ok(!g.world.get(a));assert.equal(e.boss.hp,hp);assert.ok(g.world.query('stageProp').some(([,a])=>a.stageProp.kind==='mirror'));
 shot(g,e.position.x,e.position.y+30,{wallHits:1});S.projectileSystem(g,.1);assert.ok(e.boss.hp<hp);
 e.boss.phase='turn';const before=e.boss.hp;S.damage(g,id,100,1,false);assert.equal(e.boss.hp,before);
 e.boss.phase='confirm';e.boss.skillAge=.2;assert.ok(stage.multiplier(e,true)>1);e.boss.skillAge=1;assert.ok(stage.multiplier(e,true)<1);
});

test('静止、满拉、反向和挪移规则实际生效且有限；暂停冻结，Boss死亡恢复全部规则',()=>{
 const g=game(),[id,e]=boss(g,2),ball=factory.spawnBalloon(g,250,300),n=shot(g,195,450,{charge:.4}),p=g.world.get(n);
 stage.rule(g,e,'stasis',2);const ballY=g.world.get(ball).position.y,shotY=p.position.y;S.balloonSystem(g,.1);S.projectileSystem(g,.1);assert.equal(g.world.get(ball).position.y,ballY);assert.equal(p.position.y,shotY);
 const propId=stage.prop(g,e,'white',{x:100,y:300});const y=g.world.get(propId).position.y;stage.step(g,.1);assert.equal(g.world.get(propId).position.y,y);
 g.pause();const clock=stage.rules(g).stasis.life;g.update(.05);assert.equal(stage.rules(g).stasis.life,clock);g.resume();stage.step(g,2.1);
 assert.ok(!stage.rules(g).stasis);stage.rule(g,e,'full',2);assert.equal(factory.shoot(g,{x:0,y:40}),false);assert.equal(g.run.shots,0);
 stage.rule(g,e,'reverse',2);stage.step(g,.01);assert.ok(p.velocity.y>0);const vy=p.velocity.y;stage.step(g,.01);assert.equal(p.velocity.y,vy);
 stage.rule(g,e,'gather-left',2);const x=g.world.get(ball).position.x;stage.step(g,.1);assert.ok(g.world.get(ball).position.x<x);
 S.damage(g,id,1e8,1,false);assert.deepEqual(stage.rules(g),{});assert.equal(g.world.query('stageProp').length,0);assert.equal(g.world.query('stageHazard').length,0);
});

test('落下攻击不会在技能结束时消失；触底扣血遵守保护间隔；所有攻击有容量和寿命上限',()=>{
 const g=game(),[,e]=boss(g);e.boss.phase='symbols';e.boss.phaseTime=0;e.boss.skillAge=1;e.boss.emitted=99;e.boss.emitIn=1;
 const id=stage.prop(g,e,'coffee',{x:120,y:300});D.bossSystem(g,.01);assert.ok(g.world.get(id));
 const p=g.world.get(id);p.position.y=g.layout.dangerY-1;p.velocity.y=100;stage.step(g,.03);assert.equal(g.run.lives,4);
 const a=stage.prop(g,e,'coffee',{y:g.layout.dangerY-1});g.world.get(a).position.y=g.layout.dangerY;stage.step(g,.03);assert.equal(g.run.lives,4);
 for(let i=0;i<100;i++){stage.prop(g,e,'speech');stage.hazard(g,e,'ice');}assert.ok(g.world.query('stageProp').length<=16);assert.ok(g.world.query('stageHazard').length<=8);
 stage.step(g,25);assert.equal(g.world.query('stageProp').length,0);assert.equal(g.world.query('stageHazard').length,0);
});

test('所有已接入图集是真透明且每个动画格有完整绘画；首屏不增加资源',()=>{
 const {png}=require('../tools/inspect-raster'),sheets=require('../src/config/illustrations-v19'),packs=require('../src/config/art-packs');
 assert.equal(packs.core.length,6);
 for(const[id]of Object.entries(sheets)){
  const m=require('../src/config/illustrations')[id];
  if(id.startsWith('lobby_'))continue; // Printed full-page art and clipped medallions are not actor cels.
  const file=packs.image(id),a=png(file);assert.equal(a.channels,4,file);assert.ok(fs.statSync(file).size<4*1024*1024);
  assert.equal(m.frames.length,m.cols*m.rows);for(const f of m.frames){assert.equal(f.sourceScale,true);assert.ok(f.rect.x>=0&&f.rect.y>=0&&f.rect.x+f.rect.w<=a.width&&f.rect.y+f.rect.h<=a.height);}
  const rows=m.paletteRows||m.rows,cols=m.paletteCols||m.cols;
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   let clear=0,solid=0;for(let y=2;y<40;y++)for(let x=2;x<40;x++){const alpha=a.pixel((col+x/40)*a.width/cols,(row+y/40)*a.height/rows)[3];if(alpha<16)clear++;if(alpha>150)solid++;}
   // Soft VFX deliberately dissolve toward alpha; actor cels stay opaque.
   assert.ok(clear>80&&solid>(id.startsWith('fusion_')?5:40),id+' cell '+row+','+col);
  }
 }
});

test('新增Boss、反制道具和退场在手机及iPad绘制不修改玩法或消耗随机数',()=>{
 const {Renderer}=require('../src/render/renderer'),ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}});
 const images=[],r=new Renderer({getContext:()=>ctx},null,()=>{const i={};images.push(i);return i;});r.art.ensure(Object.keys(require('../src/config/illustrations')));for(const image of images)image.onload();
 for(const size of [{width:320,height:568,dpr:1},{width:1180,height:820,dpr:1,top:48,bottom:20}]){
  r.resize(size);for(let i=0;i<10;i++){
   const g=game(),[id,e]=boss(g,i);g.resize(r.height,r.pullGain);e.boss.phaseTwo=true;e.boss.hp=e.boss.maxHp*.4;F.enterSkill(g,e,bosses[i].skills[0]);D.bossSystem(g,.1);stage.step(g,.1);
   let rng=0;g.rng=()=>{rng++;return .5;};const before=JSON.stringify(g.run),world=JSON.stringify([...g.world.entities]);r.draw(g,0);r.draw(g,0);assert.equal(JSON.stringify(g.run),before);assert.equal(JSON.stringify([...g.world.entities]),world);assert.equal(rng,0);
   e.boss.phase='idle';S.damage(g,id,1e8,1,false);g.run.defeat.age=.8;assert.doesNotThrow(()=>r.draw(g,0));
  }
 }
});

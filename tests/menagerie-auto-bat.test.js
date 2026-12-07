const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{spawnBalloon,spawnBoss,shoot}=require('../src/game/factory');
const {damage,balloonSystem,projectileSystem}=require('../src/game/systems'),rules=require('../src/game/balloon-rules');
const {bossSystem}=require('../src/game/director'),bat=require('../src/game/bat-director'),seal=require('../src/game/build-seal');
const auto=require('../src/game/auto-bow'),{modes}=require('../src/config/difficulties'),catalog=require('../src/config/upgrades');
const {Renderer}=require('../src/render/renderer'),{demand}=require('../src/game/art-demand');
function game(difficulty='standard',rng=()=>.5){const g=new Game({difficulty,rng});g.reset();g.world.clear();g.run.spawnIn=9999;g.run.nextBossAt=9999;return g;}
function boss(g,n=4){g.run.encounters=n-1;spawnBoss(g);const e=g.world.query('boss')[0][1];Object.assign(e.boss,{phase:'idle',phaseTime:999,hp:10000,maxHp:10000});return e;}
function shot(g,x,y,vy=-1000){return g.world.create({position:{x,y},velocity:{x:0,y:vy},collider:{radius:6},projectile:{damage:1,remaining:1,bounce:0,blast:0,build:{speed:1},hit:new Set(),age:0}});}
function advance(g,seconds){for(let i=0;i<Math.ceil(seconds*120);i++)g.update(1/120);}

test('每种正常形态按独立基础命中数破壳，未破不换形；所有拆分链完整成本有界',()=>{
 const types=require('../src/config/balloons').filter(t=>!t.special&&!t.festival),cost={};assert.equal(types.length,15);
 for(const t of types){
  const g=game(),id=spawnBalloon(g,195,240,t);
  for(let i=1;i<t.hits;i++){damage(g,id,1);assert.equal(g.world.get(id).balloon.type,t.id);assert.equal(g.run.popped,0);}
  damage(g,id,1);
  if(t.splitCount){assert.equal(g.world.get(id),undefined);assert.equal(g.world.query('balloon').length,t.splitCount);}
  else if(t.rank===1)assert.equal(g.world.get(id),undefined);
  else assert.equal(g.world.get(id).balloon.rank,t.rank-1);
  cost[t.id]=t.hits+(t.splitCount?t.splitCount*cost[t.splitInto]:t.rank>1?cost[rules.rankSpec(t.rank-1).id]:0);
  assert.ok(cost[t.id]<=192,t.id+' '+cost[t.id]);
 }
});

test('大伤害跨过普通壳时仍触发途中拆分，分配溢出；持续小数伤害不提前换形',()=>{
 const g=game(),id=spawnBalloon(g,195,280,rules.spec('longcat'));
 damage(g,id,rules.spec('longcat').hits+rules.spec('pirate').hits+1);
 assert.equal(g.world.get(id),undefined);const children=g.world.query('balloon');assert.equal(children.length,2);
 assert.ok(children.every(([,e])=>e.balloon.type==='saucer'&&e.balloon.hp===rules.spec('saucer').hp-.5));
 const key=spawnBalloon(g,100,200,rules.spec('green'));for(let i=0;i<7;i++)damage(g,key,.25,0,false);assert.equal(g.world.get(key).balloon.type,'green');damage(g,key,.25,0,false);assert.equal(g.world.get(key).balloon.type,'red');
});

test('自动拉弓只能从暂停设置，五种难度真实蓄力发射并击破，开关跨重开保留',()=>{
 for(const mode of modes){const g=game(mode.id);assert.equal(g.setAuto(true),false);g.pause();assert.ok(g.setAuto(true));g.resume();spawnBalloon(g,195,300);advance(g,.4);assert.ok(g.aim&&g.pullStrength()>0&&g.pullStrength()<1);advance(g,1.6);assert.ok(g.run.shots>0,mode.id);assert.ok(g.run.popped>0,mode.id);g.reset();assert.equal(g.autoEnabled,true);}
});

test('手动拉弓接管、取消与暂停不会自动误发，后台和选卡均冻结自动状态机',()=>{
 const g=game();g.pause();g.setAuto(true);g.resume();spawnBalloon(g,195,250);advance(g,.4);assert.ok(g.auto.owns);
 assert.ok(g.beginAim(195,g.layout.slingY));g.moveAim(195,g.layout.slingY+40);const aim={...g.aim};advance(g,.1);assert.deepEqual(g.aim,aim);g.releaseAim();const shots=g.run.shots;
 advance(g,.5);assert.equal(g.run.shots,shots);g.pause();const state=JSON.stringify(g.auto);advance(g,1);assert.equal(JSON.stringify(g.auto),state);assert.equal(g.run.shots,shots);g.resume();
 g.suspended=true;advance(g,1);assert.equal(g.run.shots,shots);g.suspended=false;g.mode='upgrade';const clock=g.run.time;advance(g,1);assert.equal(g.run.time,clock);assert.equal(g.run.shots,shots);
});

test('自动拉弓无目标不空射，吸收时使用真实墙面路径，旋颈时等待并优先救压线球',()=>{
 const g=game();g.autoEnabled=true;advance(g,2);assert.equal(g.run.shots,0);
 const e=boss(g,1);Object.assign(e.boss,{phase:'inhale'});const t=auto.target(g),p=auto.aim(g,t,require('../src/config/auto-bow').standard);assert.ok(Math.abs(p.x)>25);
 g.world.clear();const giraffe=boss(g,2);Object.assign(giraffe.boss,{phase:'neck-spin',phaseTime:99,spinAge:.6,neckAngle:1});advance(g,1.3);assert.equal(g.run.shots,0);assert.equal(g.auto.phase,'hold');
 spawnBalloon(g,195,g.layout.dangerY-65);advance(g,.4);assert.ok(g.run.shots>0);
});

test('第四Boss倒立蝙蝠轮换三种技能，封印不删除所有权或原属性，暂停冻结倒计时',()=>{
 const g=game(),e=boss(g);assert.equal(e.boss.kind,'bat');
 const chosen=catalog.slice(0,14);for(const u of chosen){g.run.build[u.id]=1;for(const[k,v]of Object.entries(u.effect))g.run.stats[k]+=v;}
 const owned={...g.run.build},stats={...g.run.stats};
 for(const [turn,phase]of [[1,'sonic'],[2,'downburst'],[3,'seal']]){Object.assign(e.boss,{phase:'tell',phaseTime:0,turn});bossSystem(g,.01);assert.equal(e.boss.phase,phase);}
 assert.equal(g.run.seal.ids.length,10);assert.deepEqual(g.run.build,owned);assert.deepEqual(g.run.stats,stats);
 const active=seal.effective(g.run);for(const id of g.run.seal.ids)assert.ok(!active.build[id]);
 const left=g.run.seal.left;g.pause();advance(g,1);assert.equal(g.run.seal.left,left);g.resume();Object.assign(e.boss,{phase:'idle',phaseTime:999});advance(g,7.2);assert.equal(g.run.seal,null);assert.deepEqual(g.run.build,owned);assert.deepEqual(g.run.stats,stats);
});

test('封印作用于新弹丸、派生属性及蓄力装饰，不改写已经发射的弹丸',()=>{
 const g=game(),e=boss(g);g.run.build={fire:1,multi:1,bounce:1};g.run.stats.projectiles=2;g.run.stats.bounce=1;
 shoot(g,{x:0,y:96});const old=g.world.query('projectile');assert.equal(old.length,2);assert.equal(old[0][1].projectile.build.fire,1);
 seal.apply(g,e);g.run.cooldown=0;const before=g.world.query('projectile').length;shoot(g,{x:0,y:96});const all=g.world.query('projectile');assert.equal(all.length,before+1);assert.ok(!all.at(-1)[1].projectile.build.fire);assert.equal(all.at(-1)[1].projectile.bounce,0);assert.equal(old[0][1].projectile.build.fire,1);
});

test('同次满拉散射只计一次破封，连续满拉可解封，Boss死亡和逃离均及时归还',()=>{
 for(const end of ['counter','death','escape']){
  const g=game(),e=boss(g);g.run.build={fire:1,ice:1};seal.apply(g,e);
  if(end==='counter'){for(let i=0;i<8;i++)damage(g,g.world.query('boss')[0][0],1,1);assert.equal(e.boss.cageHits,1);assert.ok(g.run.seal);for(let i=0;i<2;i++){g.run.time+=.4;damage(g,g.world.query('boss')[0][0],1,1);}assert.equal(e.boss.phase,'stunned');}
  else if(end==='death')damage(g,g.world.query('boss')[0][0],999999);
  else{e.boss.age=999;bossSystem(g,.01);}
  assert.equal(g.run.seal,null);assert.equal(g.run.build.fire,1);
 }
});

test('超声波线段相交会转成八至十五阶，多个波共用上限，靠近失球线不转化',()=>{
 for(const [rng,rank]of [[0,8],[.999,15]]){
  const g=game('standard',()=>rng),e=boss(g);const budget={remaining:2};
  for(let i=0;i<2;i++)g.world.create({position:{x:195,y:230},sonic:{source:e,budget,age:.5,total:2.4,radius:150,previous:150,limit:3,converted:0}});
  for(let i=0;i<4;i++)shot(g,90+i*70,420,-2000);projectileSystem(g,.05);
  assert.equal(g.world.query('balloon').length,2);assert.ok(g.world.query('balloon').every(([,e])=>e.balloon.rank===rank));assert.equal(budget.remaining,0);
 }
 const g=game(),e=boss(g),near=g.layout.dangerY-64;g.world.create({position:{x:195,y:230},sonic:{source:e,age:1,total:2.4,radius:near-230-20,previous:near-230-20,limit:3,converted:0}});shot(g,195,near,-600);projectileSystem(g,.05);assert.equal(g.world.query('balloon').length,0);
});

test('顺风和海豚护航加快气球但不叠乘，冰冻仍停住；Boss离场清理波与风',()=>{
 const baseline=game(),id=spawnBalloon(baseline,195,300),y=baseline.world.get(id).position.y;balloonSystem(baseline,.1);const delta=baseline.world.get(id).position.y-y;
 const g=game(),e=boss(g),key=spawnBalloon(g,195,300),ball=g.world.get(key);bat.wind(g,e,3,.6);ball.balloon.airBoost=1;balloonSystem(g,.1);assert.ok(Math.abs((ball.position.y-300)/delta-1.6)<1e-6);
 ball.status={frozen:1};const pos={...ball.position};balloonSystem(g,.1);assert.deepEqual(ball.position,pos);
 g.world.create({position:{x:195,y:230},sonic:{source:e,age:0,total:2,radius:18,previous:18}});g.world.destroy(g.world.query('boss')[0][0]);bat.advanceHazards(g,.1);assert.equal(g.run.downburst,null);assert.equal(g.world.query('sonic').length,0);
});

test('新四阶形态有明确行为和出场门槛，战机吐弹受预算限制，海豚会护航同伴',()=>{
 const g=game();assert.ok(!rules.pool({time:600}).some(t=>t.rank>=12&&!t.festival));assert.ok(rules.pool({time:1100}).some(t=>t.id==='dolphin'));
 const id=spawnBalloon(g,100,250,rules.spec('thunder-fighter')),e=g.world.get(id);e.balloon.age=2.5;balloonSystem(g,.01);assert.ok(e.balloon.abilityTell>0);e.balloon.age=3.1;balloonSystem(g,.01);assert.ok(g.world.query('balloon').some(([,e])=>e.balloon.type==='bullet'));
 const dolphin=spawnBalloon(g,195,300,rules.spec('dolphin')),friend=spawnBalloon(g,210,300);g.world.get(dolphin).balloon.escortIn=0;balloonSystem(g,.01);assert.ok(g.world.get(friend).balloon.airBoost>0);
});

test('Boss防御对应动作且保留奖励输出窗：翻滚抗伤、旋颈身体精准伤害、恢复期易伤',()=>{
 const g=game(),e=boss(g,3),key=g.world.query('boss')[0][0];e.boss.phase='roll';let hp=e.boss.hp;damage(g,key,10);assert.ok(Math.abs(hp-e.boss.hp-6)<1e-6);e.boss.phase='idle';hp=e.boss.hp;damage(g,key,10);assert.ok(Math.abs(hp-e.boss.hp-11.5)<1e-6);
 const f=game(),ge=boss(f,2),gid=f.world.query('boss')[0][0];ge.boss.phase='neck-spin';hp=ge.boss.hp;damage(f,gid,8);assert.equal(hp-ge.boss.hp,10);
});

test('新角色与封印渲染使用绘画图集且不消费RNG，暂停开关与短屏热区不冲突',()=>{
 let rng=0;const g=game('standard',()=>{rng++;return .5;}),e=boss(g);g.run.build={fire:1,wind:1};seal.apply(g,e);g.run.downburst={left:2,total:3,strength:.6,source:e};
 const frames=[],ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}}),r=new Renderer({getContext:()=>ctx});r.art={state:'ready',ready:()=>true,frame(c,id,index){frames.push([id,index]);return true;},sequence(){return true;}};
 for(const[id,x]of [['kabutack',60],['monkey',150],['thunder-fighter',240],['dolphin',330]])spawnBalloon(g,x,350,rules.spec(id));
 r.resize({width:390,height:600,dpr:1});g.resize(r.height);const before=rng;r.draw(g);assert.equal(rng,before);assert.ok(frames.some(([id])=>id==='bat'));assert.equal(frames.filter(([id])=>id==='menagerie').length,4);
 g.pause();g.pauseView='settings';r.draw(g);const toggle=r.actions.find(a=>a.action==='auto-bow'),back=r.actions.filter(a=>a.action==='pause-menu').at(-1);assert.ok(toggle&&toggle.h>=44);assert.ok(toggle.y+toggle.h<back.y);assert.ok(r.actions.every(a=>a.y>=0&&a.y+a.h<=r.height));
 const d=demand(g);assert.ok(d.required.includes('bat')&&d.required.includes('menagerie')&&d.required.includes('enemies'));
});


test('自动拉弓安全时优先破除蝙蝠封印、打断木马核心，残血贴线球仍优先救急',()=>{
 const auto=require('../src/game/auto-bow'),g=game();g.world.clear();g.run.encounters=3;require('../src/game/factory').spawnBoss(g);const[id,e]=g.world.query('boss')[0];
 e.boss.phase='seal';g.run.seal={ids:['fire'],source:e};const b=spawnBalloon(g,90,g.layout.dangerY-100);assert.equal(auto.target(g).id,id);
 g.world.get(b).position.y=g.layout.dangerY-30;assert.equal(auto.target(g).id,id);g.run.lives=1;assert.equal(auto.target(g).id,b);g.run.lives=5;
 g.world.get(b).position.y=g.layout.dangerY-100;e.boss.kind='carousel';e.boss.phase='tell';e.boss.turn=3;g.run.seal=null;assert.equal(auto.target(g).id,id);
});


test('高难自动拉弓按更快压力提高蓄力操作速度，不额外改变冷却、伤害或瞄准精度',()=>{
 const p=require('../src/config/auto-bow'),sum=x=>x.charge+x.hold+x.gap;
 assert.ok(sum(p.challenge)<=sum(p.standard));assert.ok(sum(p.carnival)<=sum(p.challenge));assert.ok(p.carnival.error>p.standard.error);
 const g=game('carnival');g.autoEnabled=true;spawnBalloon(g,195,300,rules.spec('stone'));advance(g,1.3);assert.ok(g.run.shots>=2);assert.equal(g.run.stats.damage,1);
});

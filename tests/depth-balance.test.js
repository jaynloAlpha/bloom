const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{shoot,spawnBalloon}=require('../src/game/factory');
const {damage,projectileSystem,balloonSystem}=require('../src/game/systems'),elements=require('../src/game/elements'),abilities=require('../src/game/abilities');
const cards=require('../src/config/upgrades'),{eligible}=require('../src/game/build'),recipes=require('../src/game/recipes');
const {Renderer}=require('../src/render/renderer'),{IllustrationAtlas}=require('../src/render/illustration-atlas'),painted=require('../src/render/painted-art');
function game(){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.nextBossAt=999;g.run.spawnIn=999;return g;}
function target(g,x=195,y=250,hp=100){const id=spawnBalloon(g,x,y);Object.assign(g.world.get(id).balloon,{hp,maxHp:hp,layered:false});return id;}
const quiet=()=>{};

test('同次多弹共用留场额度；龙卷有有限伤害且不能无限续场',()=>{
 const g=game();g.run.build={wind:1,tornado:1,multi:2};g.run.stats.projectiles=3;shoot(g,{x:0,y:96});
 const shots=g.world.query('projectile');for(const [i,[,e]]of shots.entries())elements.hit(g,target(g,90+i*100),e.projectile,damage,quiet);
 assert.equal(g.world.query('field').length,1);
 const field=g.world.query('field')[0][1],p={damage:1,build:{wind:1,tornado:1}};
 for(let i=0;i<12;i++){target(g,field.position.x+(i%3)*5,field.position.y+Math.floor(i/3)*5);}
 for(let i=0;i<300;i++){
  if(i%20===0)elements.addField(g,field.position,'tornado',{...p});
  elements.step(g,.01,damage);
  if(i<209)assert.ok(field.field.fuel>=-1e-8);
 }
 assert.ok(![...g.world.query('field')].some(([,e])=>e===field),'original field must expire despite repeated refresh');
 assert.equal(field.field.radius,42);
});

test('领域不附赠冰冻，重叠吸力不翻倍且普通球能继续下落',()=>{
 const g=game(),id=target(g,195,300);elements.addField(g,{x:180,y:250},'tornado',{damage:1,build:{wind:1,fire:1,ice:1,freeze:1}});
 elements.addField(g,{x:220,y:250},'tornado',{damage:1,build:{wind:1}});
 const e=g.world.get(id),before=e.position.y;for(let i=0;i<120;i++){balloonSystem(g,1/120);elements.step(g,1/120,damage);}
 assert.ok(e.position.y>before);assert.ok(!(e.status?.frozen>0)&&!(e.status?.burn>0));
});

test('回旋刃真的折返并可二次命中，回程不重置领域与次级预算',()=>{
 const g=game();g.run.build={ninja:1,boomerang:1};const id=target(g,195,400,10);shoot(g,{x:0,y:96});
 const shot=g.world.query('projectile')[0][1],proc=shot.projectile.proc;let returned=false;
 for(let i=0;i<150;i++){projectileSystem(g,.01);returned=returned||shot.projectile.returned;}
 assert.ok(returned);assert.equal(g.world.get(id).balloon.hp,8);assert.equal(shot.projectile.proc,proc);assert.equal(g.world.query('projectile').length,0);
 const s=game();s.run.build={boomerang:1,mirror:1,bounce:1};s.run.stats.bounce=1;shoot(s,{x:-80,y:45});target(s,260,400,10);
 const e=s.world.query('projectile')[0][1];e.position={x:195,y:400};e.velocity={x:1000,y:0};e.projectile.remaining=1;projectileSystem(s,.25);
 assert.equal(e.projectile.returned,true);assert.equal(e.projectile.wallHits,undefined);assert.equal(s.world.query('projectile').length,1,'turning before a wall must not trigger mirror shards');
});

test('霜镜每次发射只折射一次，冰针不继续分裂或留下领域',()=>{
 const g=game();g.run.build={ice:1,bounce:2,mirror:1,tornado:1};g.run.stats.bounce=2;shoot(g,{x:-80,y:45});
 const original=g.world.query('projectile')[0][1];original.position={x:370,y:400};original.velocity={x:1000,y:-100};
 projectileSystem(g,.03);const shards=g.world.query('projectile').filter(([,e])=>e.projectile.secondary);assert.equal(shards.length,2);
 assert.ok(shards.every(([,e])=>e.projectile.build.ice&&!e.projectile.build.mirror&&!e.projectile.build.tornado));
 abilities.mirror(g,original);assert.equal(g.world.query('projectile').length,3);
});

test('储星随战斗蓄积且只满拉消耗，压线反击有位置和冷却条件',()=>{
 const g=game();g.run.build={mage:1,seed:1,starvault:1};for(let i=0;i<48;i++)abilities.step(g,.5);assert.equal(g.run.stars,3);
 g.pause();const timer=g.run.starTime;g.update(1);assert.equal(g.run.starTime,timer);g.resume();
 shoot(g,{x:0,y:40});assert.equal(g.run.stars,3);g.world.clear();g.run.cooldown=0;shoot(g,{x:0,y:96});assert.equal(g.run.stars,0);assert.equal(g.world.query('projectile').filter(([,e])=>e.projectile.homing).length,3);
 g.world.clear();g.run.build={clutch:1};const p={damage:1,build:{clutch:1}};
 elements.hit(g,target(g,195,250),p,damage,quiet);assert.equal(g.world.query('projectile').length,0);
 const low=target(g,195,g.layout.dangerY-70);elements.hit(g,low,{...p},damage,quiet);elements.hit(g,low,{...p},damage,quiet);assert.equal(g.world.query('projectile').length,2);
});

test('接种余火只迁移一次，霜雷必须先冰封再击中，不能生成递归连锁',()=>{
 const g=game(),id=target(g);g.world.get(id).status={burn:8,burnTick:.3,burnDamage:.1};
 elements.addField(g,{x:195,y:250},'inferno',{damage:1,build:{fire:1,rekindle:1}});for(let i=0;i<245;i++)elements.step(g,.01,damage);
 assert.equal(g.world.query('field').length,1);assert.equal(g.world.query('field')[0][1].field.reborn,true);for(let i=0;i<150;i++)elements.step(g,.01,damage);assert.equal(g.world.query('field').length,0);
 const s=game(),a=target(s),b=target(s,225),c=target(s,255),build={ice:1,electric:1,freeze:1,frostshock:1};
 elements.hit(s,a,{damage:1,build},damage,quiet);assert.equal(s.world.query('pulse').filter(([,e])=>e.pulse.kind==='link:frostshock').length,0);
 elements.hit(s,a,{damage:1,build},damage,quiet);assert.equal(s.world.query('pulse').filter(([,e])=>e.pulse.kind==='link:frostshock').length,2);
 assert.ok(s.world.get(b)&&s.world.get(c));
});

test('融合卡真实前置与配方一致，选择后现有领域进化但不补满燃料',()=>{
 assert.equal(cards.filter(u=>u.set!=='depth-expansion').length,49);assert.equal(cards.length,87);const g=game();g.run.build={fire:1,wind:1,tornado:1,pierce:1};
 const u=cards.find(u=>u.id==='firestorm');assert.ok(eligible(u,g.run));assert.deepEqual(recipes.ingredients(u,g.run.build),['tornado','fire']);
 elements.addField(g,{x:195,y:250},'tornado',{damage:1,build:g.run.build});const f=g.world.query('field')[0][1].field;f.fuel=.5;
 g.mode='upgrade';g.run.pending=1;g.run.choices=['firestorm'];assert.equal(g.choose('firestorm'),true);assert.equal(f.kind,'firestorm');assert.equal(f.fuel,.5);assert.equal(g.fusionNotice.id,'firestorm');
 assert.equal(eligible(cards.find(u=>u.id==='thunderstorm'),g.run),false);
 assert.equal(eligible(cards.find(u=>u.id==='rekindle'),{...g.run,build:{thunderstorm:1,inferno:1,seed:1,fire:1,wind:1,tornado:1}}),false);
 assert.equal(eligible(cards.find(u=>u.id==='frostshock'),{...g.run,build:{ice:1,electric:1,conduit:1,pierce:1,speed:1}}),false);
});

test('玻璃的额外漏球代价持续存在，护符依然能挡住整次扣心',()=>{
 const g=game();g.run.build={glass:1};target(g,195,g.layout.dangerY,1);balloonSystem(g,.01);assert.equal(g.run.lives,3);
 g.run.wardReady=true;target(g,195,g.layout.dangerY,1);balloonSystem(g,.01);assert.equal(g.run.lives,3);assert.equal(g.run.wardReady,false);
});

test('电链保留逐跳时差和独立形状，燃烧贴住实体边缘且不再画地面火场',()=>{
 const g=game(),ids=[target(g,100),target(g,150),target(g,200),target(g,250),target(g,300)];elements.hit(g,ids[0],{damage:1,build:{electric:1,conduit:1}},damage,quiet);
 const arcs=g.world.query('pulse').filter(([,e])=>e.pulse.kind==='link:electric');assert.equal(arcs.length,4);assert.ok(arcs[3][1].pulse.delay>arcs[0][1].pulse.delay);
 const frames=[],strokes=[],ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:k==='stroke'?()=>strokes.push(o.lineWidth):()=>{}});
 const r={ctx,time:.2,art:{state:'ready',ready:()=>true,frame:(c,id,...args)=>frames.push([id,...args])}};
 painted.status(r,{position:{x:195,y:300},collider:{radius:21},status:{burn:1},balloon:{phase:0}});assert.ok(frames.length>=3);assert.ok(frames.every(f=>f[0]!=='fields'));
 r.art.frame=()=>{};const arc=arcs[0][1];arc.pulse.life-=.06;painted.impact(r,arc);assert.ok(strokes.some(w=>w>=3));
});

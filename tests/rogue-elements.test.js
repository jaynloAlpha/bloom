const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{spawnBalloon,shoot,spawnFormation}=require('../src/game/factory'),{damage,projectileSystem}=require('../src/game/systems');
const E=require('../src/game/elements'),B=require('../src/game/rogue-elements');
function game(){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.level=99;g.run.spawnIn=g.run.nextBossAt=9999;return g;}
function ball(g,x=195,y=300,hp=100){const id=spawnBalloon(g,x,y);Object.assign(g.world.get(id).balloon,{hp,maxHp:hp,layered:false});return id;}
function step(g,s){for(let i=0;i<Math.round(s*100);i++)E.step(g,.01,damage);}
test('追猎龙卷真实移动并换目标，定风仅短牵一次且不影响Boss，不无限刷新寿命',()=>{
 const hunter=game();ball(hunter,250,300);E.addField(hunter,{x:170,y:300},'tornado',{damage:1,build:{'wind-hunter':1}});step(hunter,.5);const f=hunter.world.query('field')[0][1];assert.ok(f.position.x>190);assert.ok(f.field.life<1.2);
 const g=game(),id=ball(g);E.addField(g,{x:195,y:300},'tornado',{damage:1,build:{'wind-anchor':1}});step(g,.01);assert.equal(g.world.get(id).balloon.cardHold,.3);assert.ok(g.world.get(id).status.anchorResist>0);assert.equal(g.world.query('field')[0][1].field.anchorUsed,true);
});
test('传薪只迁移一次，爆燃提前结束并以有限燃料结算一次冲击',()=>{
 const g=game(),id=ball(g,215,300);g.world.get(id).status={burn:8,burnDamage:.01,burnTick:100};
 E.addField(g,{x:195,y:300},'inferno',{damage:1,build:{'fire-spread':1}});step(g,2.41);assert.equal(g.world.query('field').length,1);assert.ok(g.world.query('field')[0][1].field.reborn);step(g,1.2);assert.equal(g.world.query('field').length,0);
 const nova=game(),a=ball(nova,195,300),outside=ball(nova,350,300);E.addField(nova,{x:195,y:300},'inferno',{damage:2,build:{'fire-nova':1}});step(nova,1.1);assert.equal(nova.world.query('field').length,0);assert.ok(nova.world.get(a).balloon.hp<100);assert.equal(nova.world.get(outside).balloon.hp,100);assert.ok(nova.world.get(a).balloon.hp>=94.4);
});
test('冰棱是两枚真实次级弹，不能递归；解冻重击一次且保留冻结抗性',()=>{
 const g=game(),id=ball(g,195,300,1);ball(g,240,300);ball(g,150,300);g.world.get(id).status={frozen:.5,freezeResist:2};
 E.hit(g,id,{damage:1,build:{ice:1,freeze:1,'ice-shards':1}},damage,()=>{});const shots=g.world.query('projectile');assert.equal(shots.length,2);assert.ok(shots.every(([,e])=>e.projectile.secondary&&!e.projectile.build['ice-shards']));
 const thaw=game(),a=ball(thaw);E.hit(thaw,a,{damage:2,build:{ice:1,freeze:1,'ice-thaw':1}},damage,()=>{});step(thaw,1);assert.ok(Math.abs(thaw.world.get(a).balloon.hp-94.8)<1e-8);step(thaw,.4);assert.ok(Math.abs(thaw.world.get(a).balloon.hp-94.8)<1e-8);assert.ok(thaw.world.get(a).status.freezeResist>0);
});
test('雷网分支分散和回击的命中集合不同，消耗同一次级预算，无递归链接',()=>{
 for(const branch of['chain-relay','chain-loop']){const g=game(),ids=Array.from({length:7},(_,i)=>ball(g,25+i*52,300));const p={damage:1,build:{electric:1,conduit:1,[branch]:1}};
 E.hit(g,ids[0],p,damage,()=>{});const hit=ids.filter(id=>g.world.get(id).balloon.hp<100);assert.equal(hit.length,branch==='chain-relay'?6:3);
 assert.ok(p.proc.remaining>=2);if(branch==='chain-loop')assert.ok(g.world.get(ids[0]).balloon.hp<98.5);
 }
});
test('雷针每次发射只留一枚、最多三枚，并能桥接原本够不到的目标',()=>{
 const g=game(),first=ball(g,25,300),far=ball(g,300,300),cast={fieldReady:false};
 g.world.create({position:{x:135,y:300},relayNode:{age:0,life:2.5,total:2.5}});
 const p={damage:1,build:{electric:1,conduit:1,'relay-nail':1},cast};E.hit(g,first,p,damage,()=>{});assert.ok(g.world.get(far).balloon.hp<100);const count=g.world.query('relayNode').length;E.hit(g,first,p,damage,()=>{});assert.equal(g.world.query('relayNode').length,count);
 for(let i=0;i<6;i++)B.nail(g,{x:i*20,y:200},{build:{'relay-nail':1},proc:{}});assert.equal(g.world.query('relayNode').length,3);step(g,2.6);assert.equal(g.world.query('relayNode').length,0);
});
test('逆燃沿真实弹道来路回烧，借命风眼只吞一颗且尊重更早的目标碰撞',()=>{
 const g=game(),id=ball(g,195,300);E.hit(g,id,{damage:1,build:{fire:1,inferno:1,'reverse-flame':1}},damage,()=>{},Math.PI/2);
 const field=g.world.query('field')[0][1],x=field.position.x;step(g,.5);assert.ok(field.position.x<x-18);
 const eye=game();E.addField(eye,{x:195,y:300},'tornado',{damage:1,build:{'borrowed-eye':1}});
 const shot={projectile:{damage:1,build:{fire:1}}};assert.equal(B.absorb(eye,shot,{x:195,y:400},{x:195,y:200},.2),false);assert.equal(B.absorb(eye,shot,{x:195,y:400},{x:195,y:200},1),true);assert.equal(eye.world.query('projectile').length,2);assert.equal(B.absorb(eye,shot,{x:195,y:400},{x:195,y:200},1),false);assert.ok(eye.world.query('projectile').every(([,e])=>e.projectile.secondary));
});
test('残影满拉后延迟发射，冻结时钟、不继承复射能力，最多两项排队',()=>{
 const g=game();g.run.build={afterimage:1,fire:1};shoot(g,{x:0,y:96});assert.equal(g.run.replays.length,1);const before=g.world.query('projectile').length;
 g.pause();for(let i=0;i<40;i++)g.update(.02);assert.equal(g.run.replays[0].left,.25);g.resume();for(let i=0;i<26;i++)g.update(.01);assert.equal(g.run.replays.length,0);assert.ok(g.world.query('projectile').length>before);assert.ok(g.world.query('projectile').filter(([,e])=>e.projectile.secondary).every(([,e])=>!e.projectile.build.afterimage));
});
test('特殊遭遇最多每幕一次，使用真实球与原容量，击破奖励只结算一次',()=>{
 const g=game();g.run.time=60;g.run.formation=8;spawnFormation(g,{count:3});const entry=g.world.query('balloon').find(([,e])=>e.balloon.encounter);assert.ok(entry);assert.equal(g.world.query('balloon').length,3);
 const before=g.run.active.earned;damage(g,entry[0],9999);damage(g,entry[0],9999);assert.equal(g.run.active.earned,before+1);assert.equal(g.run.draft.opportunities,1);
 g.run.formation=17;spawnFormation(g,{count:3});assert.ok(!g.world.query('balloon').some(([,e])=>e.balloon.encounter));
});


test('职业满拉对Boss追加一次攻击，共用预算且短拉和次级状态伤害不会递归',()=>{
 for(const style of ['mage','ninja']){const g=game();require('../src/game/factory').spawnBoss(g);const[id,e]=g.world.query('boss')[0];e.boss.phase='idle';e.boss.shield=0;
 const hits=[],p={damage:2,charge:1,build:{[style]:1},proc:{remaining:2,fieldReady:false}};
 E.hit(g,id,p,(_,key,n)=>hits.push([key,n]),()=>{});assert.deepEqual(hits,[[id,2],[id,1.5]]);assert.equal(p.proc.remaining,1);
 hits.length=0;E.hit(g,id,{...p,charge:.6},(_,key,n)=>hits.push([key,n]),()=>{});assert.deepEqual(hits,[[id,2]]);
 hits.length=0;E.secondary(g,id,p,(_,key,n)=>hits.push([key,n]));assert.deepEqual(hits,[[id,2]]);
 }
});

test('漏球保护合并同一波连续扣心，暂停不消耗窗口，玻璃风险和Boss逃走仍完整结算',()=>{
 const g=game(),pos={x:195,y:g.layout.dangerY},enemy={type:'red'};g.run.time=10;g.loseLife(pos,1,enemy);assert.equal(g.run.lives,4);
 g.run.time=10.3;g.loseLife(pos,1,enemy);assert.equal(g.run.lives,4);g.pause();g.update(.1);assert.equal(g.run.time,10.3);g.resume();
 g.run.time=10.81;g.run.build.glass=1;g.loseLife(pos,1,enemy);assert.equal(g.run.lives,2);g.loseLife(pos,2);assert.equal(g.run.lives,0);
});


test('Boss技能结束后有可预测反击窗口，狂暴缩短但不会逐帧刷新窗口',()=>{
 const C=require('../src/game/boss-combat'),b={phase:'idle',phaseTime:1,enraged:false};C.recovery(b,'gallop');assert.equal(b.phaseTime,2.4);
 b.phaseTime=1.3;C.recovery(b,'idle');assert.equal(b.phaseTime,1.3);b.enraged=true;C.recovery(b,'gallop');assert.equal(b.phaseTime,1.8);
 b.phase='tell';C.recovery(b,'idle');assert.equal(b.phaseTime,1.8);
});


test('八槽位主局限制普通流累积密度，无尽保留后段压力；不改变正常下落行为',()=>{
 const D=require('../src/game/director');const main=game(),endless=game();for(const g of [main,endless]){g.run.time=325;g.run.bosses=3;g.run.spawnIn=0;g.run.nextBossAt=9999;}
 endless.run.endless=true;D.directorSystem(main,.01);D.directorSystem(endless,.01);
 assert.ok(main.run.spawnIn>=1.85);assert.ok(endless.run.spawnIn<main.run.spawnIn);assert.ok(main.world.query('balloon').length<=endless.world.query('balloon').length);
});


test('狂欢固定期限覆盖其更厚Boss的控制流派输出，不随本局DPS或拥有能力动态延长',()=>{
 const {difficulty}=require('../src/config/difficulties'),D=require('../src/game/director'),g=game();g.difficultyId='carnival';require('../src/game/factory').spawnBoss(g);const[id,e]=g.world.query('boss')[0];
 e.boss.age=194.9;e.boss.phase='idle';e.boss.phaseTime=999;g.run.stats.damage=999;g.run.build={multi:2,fire:1};D.bossSystem(g,.05);assert.ok(g.world.get(id));
 g.run.stats.damage=1;D.bossSystem(g,.1);assert.ok(!g.world.get(id));assert.equal(g.run.lives,3);assert.equal(g.run.bosses,0);assert.equal(difficulty(g).bossEscape,195);
});

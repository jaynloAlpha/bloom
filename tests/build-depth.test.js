const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{shoot,spawnBalloon}=require('../src/game/factory');
const P=require('../src/game/progression'),L=require('../src/game/loadout'),R=require('../src/game/build-ranks'),B=require('../src/game/build');
const E=require('../src/game/elements'),M=require('../src/game/build-mastery'),S=require('../src/game/systems'),cards=require('../src/config/upgrades');
const card=id=>cards.find(u=>u.id===id),quiet=()=>{};
function game(){const g=new Game({rng:()=>.5});g.world.clear();g.mode='running';g.run.spawnIn=g.run.nextBossAt=9999;return g;}
function take(g,id){g.run.pending=1;g.mode='upgrade';g.run.choices=[id];return g.choose(id);}
function ready(){const g=game();for(const id of ['mage','fire','wind','multi','blast','pierce','inferno','tornado'])assert.ok(take(g,id),id);return g;}
function late(g){g.run.bosses=5;g.run.buildPicks=20;return g;}
function ball(g,x=195,y=300,hp=100){const id=spawnBalloon(g,x,y);Object.assign(g.world.get(id).balloon,{hp,maxHp:hp,layered:false});return id;}
function shot(build,extra={}){return{damage:1,charge:1,build,cast:{fieldReady:false},proc:{remaining:8,fieldReady:false},...extra};}
function runElements(g,s){for(let i=0;i<Math.ceil(s*100);i++)E.step(g,.01,S.damage,quiet);}

test('17条现有能力增加31条真实升阶，保留旧的双弹/穿透/反弹二阶属性',()=>{
 const ranked=cards.filter(u=>u.ranks&&u.set!=='depth-expansion');assert.equal(ranked.length,17);assert.equal(ranked.reduce((n,u)=>n+u.ranks.filter(r=>r.clause).length,0),31);
 for(const u of ranked){assert.equal(u.max,3);for(const r of u.ranks.filter(r=>r.clause))assert.deepEqual(r.effect,{});}
 assert.deepEqual(R.total(card('multi'),3),{projectiles:2});assert.deepEqual(R.total(card('tornado'),3),{tornado:1});
 for(const u of cards)for(const key of [...u.ports?.produce||[],...u.ports?.consume||[]])assert.ok(require('../src/config/ports')[key],u.id+' '+key);
});

test('满槽能升阶但需要Boss进度，升阶既不重复一阶数值也不额外占槽，三阶最多三项',()=>{
 const g=ready(),before={...g.run.stats};assert.equal(B.eligible(card('mage'),g.run),false);
 late(g);for(const id of ['mage','tornado','inferno']){assert.ok(take(g,id));assert.ok(take(g,id));}
 assert.equal(g.run.stats.mage,before.mage);assert.equal(g.run.stats.tornado,before.tornado);assert.equal(g.run.stats.inferno,before.inferno);
 assert.equal(R.mastered(g.run),3);assert.ok(take(g,'multi'));assert.equal(B.eligible(card('multi'),g.run),false);
 assert.equal(L.groups(g.run).support.length,3);assert.equal(L.groups(g.run).core.length,2);
 assert.ok(take(g,'wind-anchor'));assert.ok(take(g,'wind-anchor'));assert.equal(B.eligible(card('wind-anchor'),g.run),false);
});

test('封印和移除按每阶增量回退，保留主动牌永久交易收益；移除精修后释放名额',()=>{
 const g=late(ready());take(g,'mage');take(g,'mage');take(g,'multi');take(g,'multi');
 g.run.stats.damage+=2;g.run.active.boons.damage+=2;
 g.run.seal={ids:['mage','multi'],left:1};const active=require('../src/game/build-seal').effective(g.run);
 assert.equal(active.stats.mage,0);assert.equal(active.stats.projectiles,1);assert.equal(active.stats.damage,3);assert.equal(g.run.build.mage,3);
 L.remove(g,['mage']);assert.equal(g.run.stats.mage,0);assert.equal(g.run.stats.damage,3);assert.equal(R.mastered(g.run),1);
 L.remove(g,['multi']);assert.equal(g.run.stats.projectiles,1);
});

test('依赖保护跨位置生效，遗忘有级联清单；替换不会留下孤儿分支',()=>{
 const g=game();for(const id of ['ninja','wind','bounce','multi','ward','boomerang','tornado','wind-anchor'])assert.ok(take(g,id),id);
 const swap=L.replacement(card('blast'),g.run);assert.ok(swap);assert.ok(!swap.ids.includes('bounce'),'bounce protects boomerang');
 const removed=L.remove(g,['wind']);for(const id of ['wind','tornado','wind-anchor'])assert.ok(removed.includes(id));assert.ok(g.run.build.boomerang);
 L.remove(g,['bounce']);assert.ok(!g.run.build.boomerang);
 for(const u of cards.filter(u=>g.run.build[u.id]))assert.ok(L.prerequisites(u,g.run.build),u.id);
});

test('扩槽由击败Boss数决定而非遭遇数，至14槽封顶，端口亲和不叠乘',()=>{
 const g=game(),cap=n=>L.capacity({...g.run,bosses:n});
 assert.deepEqual(cap(2),{style:1,element:2,core:2,support:3});assert.deepEqual(cap(4),{style:1,element:2,core:3,support:4});
 assert.deepEqual(cap(100),{style:1,element:3,core:4,support:6});assert.equal(Object.values(cap(100)).reduce((a,b)=>a+b),14);
 g.run.build={fire:1,wind:1};g.run.keepsake='candle';assert.equal(B.affinityWeight(card('firestorm'),g.run,cards),card('firestorm').weight*1.18);
});

test('初期草拟含职业或元素；后期满槽依旧能获得升阶，不提早退化成手牌补给',()=>{
 for(let i=0;i<20;i++){const g=game();g.rng=()=>i/20;g.run.pending=1;P.offer(g);const choices=g.run.choices;assert.ok(choices.some(id=>['style','element'].includes(card(id).role)));}
 const g=late(ready());g.run.pending=1;g.mode='running';P.offer(g);assert.equal(g.mode,'upgrade');assert.ok(g.run.choices.some(id=>g.run.build[id]));
});

test('多弹三阶改变两翼弹道但不增加弹量，穿透三阶仅在真实耗尽时派生一次',()=>{
 const g=game();g.run.build={multi:3};g.run.stats.projectiles=3;shoot(g,{x:0,y:96});
 const p=g.world.query('projectile').map(([,e])=>e.projectile);assert.equal(p.length,3);assert.deepEqual(p.map(p=>p.homing),[true,false,true]);
 const h=game(),a=ball(h,195,300),b=ball(h,230,300),p2=shot({pierce:3});p2.hit=new Set([a]);
 const e={projectile:p2};M.exhausted(h,e,{x:195,y:300});M.exhausted(h,e,{x:195,y:300});assert.equal(h.world.query('projectile').length,1);assert.equal(p2.proc.remaining,7);
 const base=game();ball(base);M.exhausted(base,{projectile:{build:{},hit:new Set()}},{x:190,y:300});assert.equal(base.world.query('projectile').length,0);
});

test('借墙影针、满拉击破双刃共享整次发射两次追加预算，不能被多弹放大',()=>{
 const g=game(),target=ball(g,170,300),cast={fieldReady:false};
 const p=shot({ninja:3},{cast,hit:new Set(),wallHits:1});M.wall(g,{position:{x:20,y:300},projectile:p});assert.equal(g.world.query('projectile').length,1);
 const p2=shot({ninja:3},{cast});const id=ball(g,200,300,1);E.hit(g,id,p2,S.damage,quiet);assert.equal(g.world.query('projectile').length,1,'two blades cannot fit one remaining shared contact');
 assert.ok(g.world.get(target));
});

test('星术师精修先救压线，击破邻敌后才折返首敌，短拉不能折返',()=>{
 for(const charge of [1,.5]){const g=game(),a=ball(g,195,300),near=ball(g,210,300),low=ball(g,195,390,1),p=shot({mage:3},{charge});
 E.hit(g,a,p,S.damage,quiet);assert.ok(!g.world.get(low));assert.equal(g.world.get(near).balloon.hp,100);assert.equal(g.world.get(a).balloon.hp,charge===1?98:99);}
});

test('风场三阶仅用剩余燃料收束，火场精修提前点火要花燃料，爆燃不叠自然退场招',()=>{
 const g=game();ball(g,195,300);E.addField(g,{x:195,y:300},'tornado',shot({tornado:3}));const f=g.world.query('field')[0][1];f.field.life=.01;f.field.fuel=.4;
 E.step(g,.02,S.damage,quiet);const p=g.world.query('projectile')[0]?.[1].projectile;assert.ok(p);assert.equal(p.damage,.4);assert.equal(f.field.fuel,0);
 const h=game();ball(h);E.addField(h,{x:195,y:300},'inferno',shot({inferno:3}));const field=h.world.query('field')[0][1];field.field.tick=100;const before=field.field.fuel;E.step(h,.01,S.damage,quiet);assert.equal(field.field.fuel,before-.25);assert.ok(h.world.query('balloon')[0][1].status.burn>0);
 field.field.nova=true;field.field.life=0;const hp=h.world.query('balloon')[0][1].balloon.hp;E.step(h,.01,S.damage,quiet);assert.equal(h.world.query('balloon')[0][1].balloon.hp,hp);
});

test('霜核二阶在抗性中只传减速，三阶主动破冰不会重置抗性或递归',()=>{
 const g=game(),id=ball(g),near=ball(g,230),e=g.world.get(id);e.status={freezeResist:2,frozen:0};
 E.hit(g,id,shot({ice:1,freeze:2}),S.damage,quiet);assert.equal(e.status.frozen,0);assert.ok(g.world.get(near).status.frost>0);assert.ok(!g.world.get(near).status.frozen);
 e.status.frozen=.6;E.hit(g,id,shot({ice:1,freeze:3}),S.damage,quiet);assert.equal(e.status.frozen,0);assert.equal(e.status.freezeResist,2);assert.ok(g.world.get(near).balloon.hp<100);
});

test('雷网独敌补闭路一次，远行断链借霜火跳板，闭环精修明确耗尽后续预算',()=>{
 const g=game(),id=ball(g),p=shot({electric:1,conduit:3});E.hit(g,id,p,S.damage,quiet);assert.equal(g.world.get(id).balloon.hp,98.5);assert.equal(p.proc.remaining,7);
 E.hit(g,id,p,S.damage,quiet);assert.equal(g.world.get(id).balloon.hp,97.5);
 const h=game(),a=ball(h,30),far=ball(h,240);h.world.get(far).status={burn:1};E.hit(h,a,shot({electric:1,conduit:1,'chain-relay':2}),S.damage,quiet);assert.ok(h.world.get(far).balloon.hp<100);
 const l=game(),first=ball(l,120);ball(l,160);ball(l,200);const lp=shot({electric:1,conduit:1,'chain-loop':3});E.hit(l,first,lp,S.damage,quiet);assert.equal(lp.proc.remaining,0);assert.ok(l.world.get(first).balloon.hp<98.5);
});

test('猎风击破可跃迁一次，定风可换牵一次，均不恢复场寿命',()=>{
 for(const kind of ['wind-hunter','wind-anchor']){const g=game(),a=ball(g,195),b=ball(g,205);E.addField(g,{x:195,y:300},'tornado',shot({[kind]:3}));
 E.step(g,.01,S.damage,quiet);const f=g.world.query('field')[0][1];if(kind==='wind-hunter')f.field.trackTarget=a;
 g.world.destroy(a);E.step(g,.01,S.damage,quiet);assert.ok(f.field.life<1.6);assert.ok(kind==='wind-hunter'?f.field.hunterJumped:f.field.anchorTransferred);assert.ok(g.world.get(b));}
});

test('传薪精修无燃烧跳板仍只迁移一次，爆燃锁厚球且不补充燃料',()=>{
 const g=game();ball(g,260);E.addField(g,{x:195,y:300},'inferno',shot({'fire-spread':3}));runElements(g,2.41);assert.equal(g.world.query('field').length,1);assert.ok(g.world.query('field')[0][1].field.reborn);runElements(g,1.2);assert.equal(g.world.query('field').length,0);
 const h=game();ball(h,180,300,100);ball(h,225,300,200);E.addField(h,{x:195,y:300},'inferno',shot({'fire-nova':3}));runElements(h,.61);const f=h.world.query('field')[0][1];assert.equal(f.position.x,225);assert.ok(f.field.fuel<=2.8);runElements(h,.4);assert.equal(h.world.query('field').length,0);
});

test('冰棱精修只增加一次贯穿，解冻精修仅按幸存或击破分支结算一次',()=>{
 const g=game(),a=ball(g,195,300,1);ball(g,200,390);ball(g,210,300);E.hit(g,a,shot({ice:1,freeze:1,'ice-shards':3}),S.damage,quiet);
 assert.equal(g.world.query('projectile').length,2);assert.ok(g.world.query('projectile').every(([,e])=>e.projectile.remaining===2&&!e.projectile.build['ice-shards']));
 const h=game(),id=ball(h,195,300,2),other=ball(h,230);E.hit(h,id,shot({ice:1,freeze:1,'ice-thaw':3}),S.damage,quiet);runElements(h,1);assert.ok(!h.world.get(id));assert.equal(h.world.query('projectile').length,1);runElements(h,.5);assert.equal(h.world.query('projectile').length,1);assert.ok(h.world.get(other));
});

test('契约期间不抢占唯一异变名额，Boss兑现后才解除限制',()=>{
 const g=ready();g.run.draft.investment={due:1};assert.equal(require('../src/game/rogue-progress').eligible(card('afterimage'),g.run),false);
 require('../src/game/rogue-progress').bossReward(g,{x:195,y:100});assert.equal(g.run.draft.investment,null);assert.ok(g.run.draft.guaranteed);assert.equal(require('../src/game/rogue-progress').eligible(card('afterimage'),g.run),true);
});

test('墙面与穿透耗尽通过真实碰撞入口激活，借墙推退不会持续抖动',()=>{
 const g=game();g.run.build={ninja:2};shoot(g,{x:-80,y:45});ball(g,300,300);const original=g.world.query('projectile')[0];original[1].position={x:382,y:300};original[1].velocity={x:800,y:0};S.projectileSystem(g,.01);
 assert.ok(!g.world.get(original[0]));assert.equal(g.world.query('projectile').length,1,'terminal wall still throws the ninja needle');
 const h=game();g.run.cooldown=0;h.run.build={bounce:3};h.run.stats.bounce=2;shoot(h,{x:-80,y:45});const p=h.world.query('projectile')[0][1];p.position={x:380,y:300};p.velocity={x:800,y:0};S.projectileSystem(h,.02);assert.ok(p.projectile.bankShot);
 const primary=ball(h,300,300),neighbor=ball(h,300,340);E.hit(h,primary,p.projectile,S.damage,quiet);const y=h.world.get(neighbor).position.y;assert.ok(y<340);E.hit(h,primary,p.projectile,S.damage,quiet);assert.equal(h.world.get(neighbor).position.y,y);
 const k=game();ball(k,195,300,100);ball(k,240,300,100);k.run.build={pierce:3};shoot(k,{x:0,y:96});const main=k.world.query('projectile')[0];main[1].position={x:195,y:340};main[1].velocity={x:0,y:-800};main[1].projectile.remaining=1;S.projectileSystem(k,.1);assert.ok(!k.world.get(main[0]));assert.ok(k.world.query('projectile').some(([,e])=>e.projectile.secondary));
});

test('精修正向触发受共享预算约束，雷链能处理首敌消失与末跳击破',()=>{
 const g=game(),a=ball(g,195,300,1);ball(g,230,300);const p=shot({ninja:3});E.hit(g,a,p,S.damage,quiet);assert.equal(g.world.query('projectile').length,2);assert.equal(p.proc.remaining,6);
 const h=game(),first=ball(h,30),last=ball(h,80,300,1);E.hit(h,first,shot({electric:1,conduit:1,'chain-relay':3}),S.damage,quiet);assert.ok(!h.world.get(last));assert.ok(Math.abs(h.world.get(first).balloon.hp-98.6)<1e-8);
 const k=game(),origin=ball(k,30,300,1),neighbor=ball(k,80);E.hit(k,origin,shot({electric:1,conduit:1,'chain-loop':2}),S.damage,quiet);assert.ok(!k.world.get(origin));assert.ok(Math.abs(k.world.get(neighbor).balloon.hp-98.35)<1e-8);
});

test('霜火覆盖按当前拥有状态排序，三阶多弹在五颗主弹时仍只有两翼追踪',()=>{
 const g=game(),a=ball(g,100),burnt=ball(g,140),frosted=ball(g,160);g.world.get(burnt).status={burn:1};g.world.get(frosted).status={frost:1};
 E.hit(g,a,shot({electric:1,conduit:2,fire:1},{proc:{remaining:1,fieldReady:false}}),S.damage,quiet);assert.equal(g.world.get(burnt).balloon.hp,100);assert.ok(g.world.get(frosted).balloon.hp<100);
 const h=game();h.run.build={multi:3};h.run.stats.projectiles=5;shoot(h,{x:0,y:96});assert.equal(h.world.query('projectile').filter(([,e])=>e.projectile.homing).length,2);
});

test('跨Boss进度的多条草拟路径保持合法、增量属性一致和精修上限，不模拟通关',()=>{
 const {random}=require('../tools/bots/policies');
 for(let seed=1;seed<=40;seed++){const g=game();g.rng=random(seed);g.run.level=99;g.run.endless=true;
  for(let i=0;i<44;i++){
   g.run.bosses=Math.min(11,Math.floor(i/4));g.run.pending=1;g.mode='running';if(i%5===0)require('../src/game/rogue-progress').opportunity(g,'boss');P.offer(g);
   if(g.mode==='upgrade')assert.ok(g.choose(g.run.choices[Math.floor(g.rng()*g.run.choices.length)]));
   for(const[role,group]of Object.entries(L.groups(g.run)))assert.ok(group.length<=L.capacity(g.run)[role]);
   assert.ok(R.mastered(g.run)<=3);for(const u of cards)if(g.run.build[u.id])assert.ok(L.prerequisites(u,g.run.build),seed+' '+u.id);
   const stats={...require('../src/config/game').player};for(const u of cards)if(g.run.build[u.id])for(const[k,v]of Object.entries(R.total(u,g.run.build[u.id])))stats[k]=(stats[k]||0)+v;
   for(const[k,v]of Object.entries(stats))assert.ok(Math.abs((g.run.stats[k]||0)-v)<1e-8,seed+' '+k);
  }
 }
});

test('成长耗尽且无合法特殊奖励时，剩余机会标记不会反复打开换装菜单',()=>{
 const g=ready();for(const id of ['multi','pierce','firestorm','wind-anchor','fire-spread'])assert.ok(take(g,id));
 g.run.draft.rareChosen='afterimage';g.run.draft.trades=['safety-net','invest-boss'];g.run.draft.opportunities=2;
 g.mode='running';g.run.pending=1;const before=g.run.active.earned;P.offer(g);assert.equal(g.mode,'running');assert.equal(g.run.pending,0);assert.equal(g.run.active.earned,before+1);
});

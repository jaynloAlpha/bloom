const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),C=require('../src/game/active-cards'),cfg=require('../src/config/active-cards');
const {spawnBalloon,spawnBoss,shoot}=require('../src/game/factory'),rules=require('../src/game/balloon-rules');
const {damage,balloonSystem,projectileSystem}=require('../src/game/systems');
function game(){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.level=99;g.run.spawnIn=9999;g.run.nextBossAt=9999;return g;}
function use(g,id,x=195,y=250){const c=g.giveCard(id);assert.ok(c,id);assert.ok(g.useCard(c.uid,x,y),id);return c;}
function step(g,seconds){for(let i=0;i<Math.ceil(seconds/.01);i++)C.step(g,.01,damage);}

test('普通球独立概率掉牌且有节流，Boss必给；满手奖励合并存储，不丢失也不随帧数增长',()=>{
 const g=game();let id=spawnBalloon(g,100,250);damage(g,id,1);assert.equal(g.run.active.hand.length,0);
 g.rng=()=>0;id=spawnBalloon(g,100,250);damage(g,id,1);assert.equal(g.run.active.hand.length,1);
 for(let i=0;i<30;i++)damage(g,spawnBalloon(g,100,250),1);assert.equal(g.run.active.hand.length,1);
 g.run.time=cfg.dropCooldown;damage(g,spawnBalloon(g,100,250),1);assert.equal(g.run.active.hand.length,2);
 g.giveCard('heal-one');g.giveCard('heal-one');assert.equal(g.run.active.hand.length,4);
 spawnBoss(g);const[idBoss]=g.world.query('boss')[0];damage(g,idBoss,100000);damage(g,idBoss,100000);
 assert.equal(g.run.active.reserve.reduce((n,s)=>n+s.count,0),1);
 for(let i=0;i<20;i++)g.giveCard('heal-one');assert.ok(g.run.active.reserve.length<=cfg.cards.length);
});

test('权重体现强度，飓风仅命中生成，风险牌按真实条件入池',()=>{
 const g=game();assert.ok(cfg.byId('absolute-winter').weight>cfg.byId('sword-rain').weight);assert.ok(cfg.byId('heal-one').weight>cfg.byId('heal-three').weight);
 assert.equal(cfg.byId('hurricane').weight,0);assert.equal(C.eligible(g,cfg.byId('forget-five')),false);
 g.run.maxLives=1;assert.equal(C.eligible(g,cfg.byId('last-heart')),false);assert.equal(C.eligible(g,cfg.byId('blood-oath')),false);
});

test('拖回、取消、暂停均不消耗；成功出牌只结算一次，卡牌手不改变弹道坐标',()=>{
 const g=game(),card=g.giveCard('absolute-winter');C.begin(g,card.uid,300,760);C.move(g,300,700);C.release(g,300,760);assert.equal(g.run.active.hand.length,1);
 C.begin(g,card.uid,300,760);g.pause();assert.equal(g.run.active.drag,null);assert.equal(g.useCard(card.uid,195,200),false);g.resume();
 C.begin(g,card.uid,300,760);assert.equal(C.release(g,200,250),true);assert.equal(g.useCard(card.uid,200,250),false);
 g.giveCard('heal-one');step(g,.5);assert.equal(g.slingX,195);g.run.cooldown=0;shoot(g,{x:0,y:96});assert.equal(g.world.query('projectile')[0][1].position.x,g.slingX);
});

test('冰封全屏三秒，无敌五秒拦截所有漏球/Boss扣血，三品质治疗受最大心约束',()=>{
 const g=game(),id=spawnBalloon(g,195,250,rules.spec('stone')),e=g.world.get(id);use(g,'absolute-winter');assert.equal(e.status.frozen,3);balloonSystem(g,.1);assert.equal(e.position.y,250);
 use(g,'aegis');g.loseLife({x:195,y:650},3);assert.equal(g.run.lives,5);g.run.wardReady=true;spawnBalloon(g,100,g.layout.dangerY);balloonSystem(g,.01);assert.equal(g.run.wardReady,true);step(g,5.02);g.loseLife({x:195,y:650});assert.equal(g.run.lives,4);
 for(const[id,amount]of [['heal-one',1],['heal-two',2],['heal-three',3]]){g.run.lives=1;use(g,id);assert.equal(g.run.lives,1+amount);}
 const card=g.giveCard('heal-one');g.run.lives=g.run.maxLives;assert.equal(g.useCard(card.uid),false);assert.ok(g.run.active.hand.some(c=>c.uid===card.uid));
});

test('剑雨与黑洞处理厚球及拆分壳，击破只结算一次；冰墙推回上半场',()=>{
 const g=game();for(const[x,type]of [[70,'pirate'],[195,'rocket'],[320,'dolphin']])spawnBalloon(g,x,250,rules.spec(type));use(g,'sword-rain');step(g,.75);assert.equal(g.world.query('balloon').length,0);assert.equal(g.run.popped,3);
 for(const[x,y]of [[40,120],[195,400],[350,550]])spawnBalloon(g,x,y,rules.spec('stone'));use(g,'black-hole');step(g,5);assert.equal(g.world.query('balloon').length,0);
 const id=spawnBalloon(g,195,500);use(g,'ice-plow');step(g,2);assert.ok(g.world.get(id).position.y<360);
});

test('车、剑气、飓风和树根按指定宽度命中；风斩命中仅生成一张飓风',()=>{
 const g=game();spawnBalloon(g,195,350,rules.spec('stone'));const outside=spawnBalloon(g,315,350,rules.spec('stone'));use(g,'spike-car');step(g,1.3);assert.equal(g.world.query('balloon').length,1);assert.ok(g.world.get(outside));
 for(const[id]of g.world.query('activeEffect'))g.world.destroy(id);
 const hit=spawnBalloon(g,195,350);use(g,'wind-cut');step(g,.7);assert.equal(g.world.get(hit),undefined);assert.equal(g.run.active.hand.filter(c=>c.id==='hurricane').length,1);
 g.world.clear();spawnBalloon(g,195,350,rules.spec('dolphin'));const far=spawnBalloon(g,30,350,rules.spec('stone'));use(g,'hurricane');step(g,1.6);assert.ok(g.world.get(far));assert.equal(g.world.query('balloon').length,1);
 g.world.clear();spawnBalloon(g,195,250,rules.spec('stone'));use(g,'thorn-root');step(g,2);assert.equal(g.world.query('balloon').length,0);
});

test('冲击波绑定下一颗主弹，持续三秒；雷电在一秒后真实二次伤害',()=>{
 const g=game();use(g,'shock-trail');assert.equal(g.run.active.nextWake,true);assert.equal(shoot(g,{x:0,y:2}),false);assert.equal(g.run.active.nextWake,true);
 shoot(g,{x:0,y:96});assert.equal(g.run.active.nextWake,false);assert.equal(g.world.query('activeEffect').filter(([,e])=>e.activeEffect.kind==='shock-trail').length,1);
 g.run.cooldown=0;shoot(g,{x:0,y:96});assert.equal(g.world.query('activeEffect').length,1);step(g,3.1);assert.equal(g.world.query('activeEffect').length,0);
 const id=spawnBalloon(g,195,250,rules.spec('dolphin')),e=g.world.get(id);e.balloon.layered=false;const hp=e.balloon.hp;use(g,'echo-thunder');step(g,.1);assert.equal(e.balloon.hp,hp-5);step(g,.8);assert.equal(e.balloon.hp,hp-5);step(g,.2);assert.equal(e.balloon.hp,hp-10);
});

test('双忍者发出真实手里剑且预算受限，炸弹命中更多目标扩大第三拍爆炸',()=>{
 const g=game();spawnBalloon(g,195,250,rules.spec('stone'));use(g,'ninja-pair');step(g,.5);assert.equal(g.world.query('activeEffect').length,2);assert.ok(g.world.query('projectile').length>=2);projectileSystem(g,.1);
 const b=game();use(b,'bounce-bomb',195,250);const f=b.world.query('activeEffect')[0][1].activeEffect;step(b,.3);assert.equal(f.exploded,undefined);f.hit.add(1);f.hit.add(2);step(b,1.25);assert.equal(f.exploded,true);assert.equal(f.radius,83);
});

test('遗忘恰好五项并回滚对应属性，永久弹丸加一；两种血契正确降低生命上限和强化伤害',()=>{
 const g=game();for(const id of ['fire','ice','wind','electric','pierce']){const card=require('../src/config/upgrades').find(c=>c.id===id);g.run.build[id]=1;for(const[k,v]of Object.entries(card.effect))g.run.stats[k]+=v;}
 use(g,'forget-five');assert.equal(Object.keys(g.run.build).length,0);assert.equal(g.run.stats.pierce,0);assert.equal(g.run.stats.fire,0);assert.equal(g.run.stats.projectiles,2);
 use(g,'blood-oath');assert.equal(g.run.maxLives,3);assert.equal(g.run.lives,3);assert.equal(g.run.stats.damage,3);
 use(g,'last-heart');assert.equal(g.run.maxLives,1);assert.equal(g.run.lives,1);assert.equal(g.run.stats.damage,6);g.run.lives=0;use(g,'heal-three');assert.equal(g.run.lives,1);
});

test('暂停、后台和升级冻结主动效果及手牌，重开清空临时和永久卡牌影响',()=>{
 const g=game();use(g,'aegis');use(g,'black-hole');const before=JSON.stringify(g.run.active)+JSON.stringify(g.world.query('activeEffect'));
 for(const mode of ['paused','upgrade']){g.mode=mode;g.update(.05);assert.equal(JSON.stringify(g.run.active)+JSON.stringify(g.world.query('activeEffect')),before);}
 g.mode='running';g.suspended=true;g.update(.05);assert.equal(JSON.stringify(g.run.active)+JSON.stringify(g.world.query('activeEffect')),before);g.suspended=false;
 g.reset();assert.equal(g.run.maxLives,5);assert.equal(g.run.stats.damage,1);assert.equal(g.run.active.hand.length,0);assert.equal(g.world.query('activeEffect').length,0);
});

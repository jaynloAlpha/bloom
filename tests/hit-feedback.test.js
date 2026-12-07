const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{spawnBalloon,spawnBoss}=require('../src/game/factory');
const {damage}=require('../src/game/systems'),elements=require('../src/game/elements'),rules=require('../src/game/balloon-rules');
function game(){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.sounds=[];return g;}

test('真实龙卷和燃烧持续扣血，不请求震动、不反复挤压或播放受击声',()=>{
 const g=game(),id=spawnBalloon(g,195,250,rules.spec('stone')),b=g.world.get(id).balloon;
 elements.addField(g,{x:195,y:250},'tornado',{damage:1,build:{wind:1,tornado:1}});
 g.world.get(id).status={burn:2,burnTick:0,burnDamage:.12};
 const hp=b.hp;
 for(let i=0;i<120;i++)elements.step(g,1/120,damage);
 assert.ok(b.hp<hp);assert.equal(g.hitFeedback,false);assert.ok(!(b.shellFlash>0));assert.ok(!g.sounds.some(s=>s.id==='boss_hit'));
});

test('间接伤害仍降阶和击破，保留较小的爆裂但不会触发震动；直接命中有反馈',()=>{
 const g=game(),id=spawnBalloon(g,195,250,rules.spec('stone'));
 damage(g,id,4,0,false);assert.equal(g.world.get(id).balloon.type,'blue');assert.equal(g.world.get(id).balloon.shellFlash,0);assert.equal(g.hitFeedback,false);
 assert.equal(g.world.query('pulse')[0][1].pulse.radius,15);
 const red=spawnBalloon(g,100,250);damage(g,red,1,0,false);
 assert.equal(g.world.get(red),undefined);assert.equal(g.hitFeedback,false);assert.equal(g.world.query('particle').length,2);
 assert.ok(g.world.query('pulse').some(([,e])=>e.pulse.radius===22));
 damage(g,id,.1);assert.equal(g.hitFeedback,true);assert.ok(g.world.get(id).balloon.shellFlash>0);
 const another=spawnBalloon(g,100,250);damage(g,another,1,0,false);assert.equal(g.hitFeedback,true,'secondary damage must not erase a pending direct hit');
});

test('Boss 持续伤害没有频闪和受击音连发，直接攻击与扣血负反馈仍独立',()=>{
 const g=game();spawnBoss(g);g.sounds=[];const[id,e]=g.world.query('boss')[0],hp=e.boss.hp;
 for(let i=0;i<20;i++)damage(g,id,.1,0,false);
 assert.ok(e.boss.hp<hp);assert.equal(e.boss.flash,0);assert.equal(g.hitFeedback,false);assert.equal(g.sounds.length,0);
 damage(g,id,1);assert.ok(e.boss.flash>0);assert.ok(g.sounds.some(s=>s.id==='boss_hit'));
 g.loseLife({x:195,y:g.layout.dangerY});assert.equal(g.hurtHaptic,true);assert.ok(g.hurt);assert.equal(g.run.lives,4);
});

test('入口不振动持续伤害，密集直击限频，扣血仍立即使用重振动',()=>{
 const {start}=require('../src/main');let next;const calls=[];
 const ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}});
 const app=start({canvas:{getContext:()=>ctx},readRecord:()=>0,saveRecord(){},haptic:type=>calls.push(type||'light'),size:()=>({width:390,height:844,dpr:1}),bind(){},frame:fn=>next=fn});
 const g=app.game;g.reset();g.world.clear();g.run.nextBossAt=999;g.run.spawnIn=999;
 const id=spawnBalloon(g,195,250,rules.spec('stone'));Object.assign(g.world.get(id).balloon,{hp:100,layered:false});
 for(let i=0;i<30;i++){damage(g,id,.1);next(1000+i*20);}
 assert.equal(calls.length,2);
 for(let i=0;i<30;i++){damage(g,id,.1,0,false);next(1600+i*20);}
 assert.equal(calls.length,2);
 damage(g,id,.1);g.loseLife({x:195,y:g.layout.dangerY});next(2220);assert.equal(calls.at(-1),'heavy');assert.equal(calls.length,3);
});

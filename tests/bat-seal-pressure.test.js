const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{spawnBoss,spawnBalloon}=require('../src/game/factory');
const {bossSystem}=require('../src/game/director'),{damage}=require('../src/game/systems');
const bat=require('../src/game/bat-director'),seal=require('../src/game/build-seal'),cfg=require('../src/config/bat-seal');
function setup(mode='standard',build={fire:1,wind:1}){
 const g=new Game({difficulty:mode,rng:()=>.5});g.reset();g.world.clear();g.run.level=99;g.run.nextBossAt=g.run.spawnIn=9999;
 g.run.encounters=3;spawnBoss(g);const [key,e]=g.world.query('boss')[0];
 Object.assign(e.boss,{hp:10000,maxHp:10000,phase:'tell',phaseTime:0,turn:3});g.run.build={...build};bossSystem(g,1/120);return{g,e,key};
}
function advance(g,seconds){for(let i=0;i<Math.round(seconds*120);i++)g.update(1/120);}
test('封印覆盖完整进攻窗口，五档护卫数量与阶数有上限、中央留有直击路线',()=>{
 for(const[mode,p]of Object.entries(cfg.profiles)){
  const {g,e}=setup(mode);assert.equal(e.boss.phase,'seal');advance(g,p.duration-.15);
  assert.equal(e.boss.phase,'seal',mode);assert.ok(g.run.seal);
  const guards=g.world.query('balloon');assert.equal(guards.length,p.count*p.volleys,mode);
  assert.ok(guards.every(([,b])=>b.balloon.rank===p.rank));assert.equal(g.world.query('sonic').length,0);
  assert.ok(guards.every(([,b])=>Math.abs(b.position.x-e.position.x)>30));
  advance(g,.3);assert.equal(g.run.seal,null);assert.equal(e.boss.sealAttack,null);assert.equal(e.boss.phase,'idle');
 }
});
test('护卫先在真实出生点预示，首批不会无提示瞬发；无构筑时不空放长封印',()=>{
 const {g,e}=setup();assert.deepEqual(bat.sealTell(g,e),[]);advance(g,.6);
 const tells=bat.sealTell(g,e);assert.equal(tells.length,2);assert.equal(g.world.query('balloon').length,0);
 assert.ok(tells.every(p=>p.t>0&&p.t<1&&Math.abs(Math.abs(p.x-e.position.x)-68)<1e-8&&p.y===e.position.y+36));
 advance(g,.6);assert.equal(g.world.query('balloon').length,2);
 const empty=setup('standard',{});advance(empty.g,1);assert.equal(empty.g.run.seal,null);assert.equal(empty.e.boss.sealAttack,null);assert.equal(empty.g.world.query('balloon').length,0);assert.notEqual(empty.e.boss.phase,'seal');
});
test('破封立即中止剩余护卫和封印阵风，保留返还能量、眩晕与比例伤害奖励',()=>{
 const {g,e,key}=setup();advance(g,3.05);assert.ok(g.run.downburst?.sealAssault);const count=g.world.query('balloon').length,hp=e.boss.hp;
 for(let i=0;i<3;i++){g.run.time+=.3;damage(g,key,1,1);}
 assert.equal(g.run.seal,null);assert.equal(e.boss.sealAttack,null);assert.equal(g.run.downburst,null);assert.equal(e.boss.phase,'stunned');assert.ok(hp-e.boss.hp>=800);
 advance(g,.5);assert.equal(g.world.query('balloon').length,count);assert.equal(g.run.build.fire,1);
 const early=setup();seal.clear(early.g);advance(early.g,1.3);assert.equal(early.g.world.query('balloon').length,0);
});
test('暂停、升级、后台冻结封印和护卫预告，恢复时不补发堆积弹幕',()=>{
 const {g,e}=setup();advance(g,.6);const snapshot=JSON.stringify({seal:g.run.seal.left,attack:e.boss.sealAttack});
 for(const mode of['paused','upgrade']){g.mode=mode;advance(g,2);assert.equal(JSON.stringify({seal:g.run.seal.left,attack:e.boss.sealAttack}),snapshot);}
 g.mode='running';g.suspended=true;advance(g,2);assert.equal(JSON.stringify({seal:g.run.seal.left,attack:e.boss.sealAttack}),snapshot);
 g.suspended=false;advance(g,.6);assert.equal(g.world.query('balloon').length,2);assert.equal(e.boss.sealAttack.volley,1);
});
test('满场跳过护卫而不积欠生成，封印到期或Boss离场移除后续进攻',()=>{
 const {g,e}=setup('companion'),cap=require('../src/config/difficulties').difficulty(g).cap;
 for(let i=0;i<cap;i++)spawnBalloon(g,40+i*40,260);
 advance(g,1.2);assert.equal(g.world.query('balloon').length,cap);assert.equal(e.boss.sealAttack.volley,1);
 for(const[key]of g.world.query('balloon'))g.world.destroy(key);advance(g,1);assert.equal(g.world.query('balloon').length,0);
 const other=setup();advance(other.g,.6);other.g.world.destroy(other.key);advance(other.g,.7);assert.equal(other.g.run.seal,null);assert.equal(other.g.world.query('balloon').length,0);
});

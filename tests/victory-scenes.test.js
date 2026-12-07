const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{spawnBoss,spawnBalloon}=require('../src/game/factory'),{damage}=require('../src/game/systems');
const scene=require('../src/game/scenery-director'),{demand}=require('../src/game/art-demand');
function game(){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.level=99;g.run.spawnIn=9999;g.run.nextBossAt=9999;return g;}

test('十五位Boss只结算一次奖励，退场形象退出碰撞，保留自身美术直到动画结束',()=>{
 for(let kind=0;kind<require('../src/config/bosses').length;kind++){
  const g=game();g.run.encounters=kind;spawnBoss(g);const[id,e]=g.world.query('boss')[0],name=e.boss.kind;damage(g,id,1000000);
  assert.equal(g.world.query('boss').length,0);assert.equal(g.run.defeat.kind,name);assert.equal(g.run.bosses,1);assert.equal(g.run.score,1500);assert.equal(g.run.active.hand.length,1);
  damage(g,id,1000000);assert.equal(g.run.score,1500);assert.equal(g.run.active.hand.length,1);
  const sheet=['capybara','giraffe_acting','bear','bat','carousel'][kind]||require('../src/config/festival-bosses')[kind-5].sheet;assert.ok(demand(g).required.includes(sheet));
 }
});

test('胜利后远景逐渐进入夜场，柔和换景不中断气球、拉弓和出牌，暂停及后台冻结',()=>{
 const g=game();spawnBoss(g);damage(g,g.world.query('boss')[0][0],1000000);
 const age=g.run.defeat.age;g.pause();g.update(.05);assert.equal(g.run.defeat.age,age);g.resume();g.suspended=true;g.update(.05);assert.equal(g.run.defeat.age,age);g.suspended=false;
 for(let i=0;i<5;i++)g.update(.05);assert.equal(g.run.scenery.chapter,0);assert.equal(g.run.scenery.transition.kind,'dissolve');
 const id=spawnBalloon(g,195,250),ball=g.world.get(id),y=ball.position.y;g.update(.05);assert.ok(ball.position.y>y);
 assert.equal(g.beginAim(g.slingX,g.layout.slingY+35),true);g.moveAim(g.slingX,g.layout.slingY+75);assert.ok(g.releaseAim());
 g.run.lives=3;const card=g.giveCard('heal-one');assert.ok(g.useCard(card.uid));assert.equal(g.run.lives,4);
 const before=JSON.stringify(g.run.scenery);g.pause();g.update(.05);assert.equal(JSON.stringify(g.run.scenery),before);g.resume();
 for(let i=0;i<160;i++)g.update(.05);assert.equal(g.run.scenery.transition,null);assert.equal(g.run.scenery.chapter,1);
});

test('所有章节使用连续换景，未来场景未就绪不弹加载面板或提前改变背景',()=>{
 for(let from=0;from<15;from++){
  const g=game();g.run.scenery.chapter=from;g.run.scenery.pending=(from+1)%15;g.sceneArtReady=false;g.update(.05);assert.equal(g.run.scenery.transition,null);assert.equal(g.run.scenery.chapter,from);
  g.sceneArtReady=true;g.update(.05);assert.equal(g.run.scenery.transition.kind,'dissolve');
  const t=g.run.scenery.transition;t.age=t.total;scene.transitionStep(g,0);assert.equal(g.run.scenery.chapter,(from+1)%15);
 }
});

test('夜场进入温室也不停表、不关闭画面、不取消拉弓或拖牌',()=>{
 const g=game();g.run.scenery.chapter=1;g.run.scenery.pending=2;assert.ok(g.beginAim(g.slingX,g.layout.slingY+30));
 scene.transitionStep(g,.05);const t=g.run.scenery.transition;assert.ok(g.aim);assert.equal(t.kind,'dissolve');
 const id=spawnBalloon(g,195,280),e=g.world.get(id),y=e.position.y,time=g.run.time;g.update(.05);assert.ok(e.position.y>y&&g.run.time>time);
 const card=g.giveCard('heal-one'),active=require('../src/game/active-cards');assert.ok(active.begin(g,card.uid,320,g.layout.height-60));
 g.update(.05);assert.equal(g.run.active.selection,card.uid);assert.ok(g.run.active.drag);
 active.cancel(g);for(let i=0;i<150;i++)g.update(.05);assert.equal(g.run.scenery.transition,null);assert.equal(g.run.scenery.chapter,2);
});

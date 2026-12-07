const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),E=require('../src/game/economy'),P=require('../src/game/run-profile'),S=require('../src/game/treasure-show');
function game(){const g=new Game({rng:()=>.5,metaRng:()=>0});g.reset();g.world.clear();g.run.spawnIn=g.run.nextBossAt=1e9;g.run.level=999;return g;}
function step(g,seconds){for(let i=0;i<Math.round(seconds*120);i++)g.update(1/120);}
function swipe(g,x=70,y=180){assert.ok(g.beginAim(x,y));g.moveAim(x,y+80);return g.releaseAim();}
test('50/80/120毫秒再次按下都能预拉，冷却内松手不吞发、不突破真实攻速',()=>{
 for(const delay of[.05,.08,.12]){const g=game();assert.ok(swipe(g));step(g,delay);assert.ok(swipe(g));assert.equal(g.run.shots,1);assert.equal(g.pendingShots.length,1);step(g,.5-delay);assert.equal(g.run.shots,2);assert.equal(g.pendingShots.length,0);step(g,1);assert.equal(g.run.shots,2);}
 const g=game();swipe(g);assert.ok(swipe(g));assert.ok(swipe(g));assert.equal(g.pendingShots.length,2);step(g,1);assert.equal(g.run.shots,3);
});
test('狂热仍缩短射击间隔；点击/上滑不缓存，暂停与选卡取消旧输入',()=>{
 const g=game();g.run.active.fervor=5;swipe(g);swipe(g);step(g,.23);assert.equal(g.run.shots,2);
 g.beginAim(50,150);assert.equal(g.releaseAim(),false);g.beginAim(50,150);g.moveAim(50,100);assert.equal(g.releaseAim(),false);assert.equal(g.pendingShots.length,0);
 swipe(g);assert.equal(g.pendingShots.length,1);g.pause();g.resume();step(g,.6);assert.equal(g.run.shots,2);
 swipe(g);swipe(g);g.run.pending=1;require('../src/game/progression').offer(g);assert.equal(g.mode,'upgrade');assert.equal(g.pendingShots.length,0);
});
test('回主界面保留本局和已获得金币，抽奖换装不改变暂停中的装备，无额外结算',()=>{
 const g=game(),id=g.world.create({position:{x:100,y:200},balloon:{type:'normal'}});E.onPop(g,{x:60,y:230});g.run.score=123;g.run.build.fire=1;const run=g.run,time=run.time;
 g.pause();assert.ok(g.returnHome());assert.equal(g.mode,'ready');assert.ok(g.pausedRun);step(g,.5);assert.equal(g.run,run);assert.equal(g.run.time,time);assert.ok(g.world.get(id));assert.equal(g.profile.coins,9);assert.equal(g.run.settled,undefined);
 g.profile.skins.push('seraph');assert.ok(P.skin(g,'seraph'));assert.equal(g.run.skin,'classic');g.profile.unlocked.push('halo-crown');assert.ok(P.select(g,'halo-crown'));assert.equal(g.run.keepsake,'ticket');assert.ok(g.resumeRun());assert.equal(g.run.score,123);assert.equal(g.run.build.fire,1);assert.equal(g.autoEnabled,false);g.reset();assert.equal(g.run.skin,'seraph');assert.equal(g.run.keepsake,'halo-crown');
});
test('密集金币立即入账，飞行金额守恒，入袋按组轻响且暂停不推进',()=>{
 const g=game();for(let i=0;i<60;i++)E.onPop(g,{x:100,y:240});assert.equal(g.profile.coins,540);assert.equal(g.coinFlights.reduce((a,f)=>a+f.value,0),540);g.sounds=[];
 for(let i=0;i<23;i++)E.step(g,.05);assert.equal(g.coinFlights.length,0);assert.equal(g.coinHud.amount,540);assert.equal(g.sounds.filter(s=>s.id==='coin_collect').length,1);assert.equal(g.profile.coins,540);const age=g.coinHud.age;g.pause();E.step(g,.05);assert.equal(g.coinHud.age,age);
});
test('宝箱分拍中弹、纸蛇喷奖，恢复不补播已发生声音，绘制不推进事务',()=>{
 const g=game();g.mode='ready';g.profile.tokens=10;g.lotteryCount=5;S.open(g);S.begin(g);for(let i=0;i<49;i++)g.update(.05);S.close(g);const tokens=g.profile.tokens;S.open(g);g.sounds=[];g.update(.001);assert.equal(g.sounds.length,0);assert.equal(g.profile.tokens,tokens);
 const a=require('../src/render/treasure-performance'),p=a.pose(S.hitAt(0)+.02,0);assert.ok(p.sx>1&&p.sy<1);assert.equal(a.pose(S.burstAt(0)+.2,0).frame,6);assert.ok(S.burstAt(4)>S.burstAt(0));
 const c=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}}),r={ctx:c,time:3,art:{frame(){return true;},ready(){return true;}},line(){},circle(){},box(){},text(){}};g.lotteryShow.age=3;const before=JSON.stringify([g.profile,g.lotteryShow,g.run]);a.draw(r,g,{top:12,bottom:820,cy:360,n:5,t:3,tier:0,act:g.lotteryShow});assert.equal(JSON.stringify([g.profile,g.lotteryShow,g.run]),before);
});


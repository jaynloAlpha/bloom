const test=require('node:test'),assert=require('node:assert/strict'),{Game}=require('../src/game/game'),A=require('../src/game/active-cards'),P=require('../src/game/run-profile'),E=require('../src/game/economy'),cfg=require('../src/config/economy');
function game(){const g=new Game({rng:()=>.5,metaRng:()=>0});g.reset();g.world.clear();g.run.spawnIn=g.run.nextBossAt=1e9;g.run.level=999;return g;}
function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
test('任意场地触点采用相对下滑拉弓，原地点击和上滑不射，系统外区域不接管',()=>{
 for(const [x,y]of[[30,100],[350,300],[195,500]]){const g=game();assert.ok(g.beginAim(x,y));assert.deepEqual(g.aim,{x:0,y:0});assert.equal(g.releaseAim(),false);g.run.cooldown=0;g.beginAim(x,y);g.moveAim(x,y-30);assert.equal(g.releaseAim(),false);g.beginAim(x,y);g.moveAim(x+15,y+60);assert.deepEqual(g.aim,{x:15,y:60});assert.ok(g.releaseAim());assert.equal(g.slingX,195);}
 const g=game();assert.equal(g.beginAim(-1,200),false);assert.equal(g.beginAim(30,g.layout.height+10),false);g.pause();assert.equal(g.beginAim(100,200),false);
});
test('上推召唤可逆、长按不消费、松手只释放一次，拖回不会发出忍者',()=>{
 const g=game(),card=g.giveCard('ninja-pair');A.begin(g,card.uid,195,770);g.update(.05);assert.equal(g.world.query('activeEffect').length,0);A.move(g,195,640);A.move(g,195,750);assert.equal(A.release(g,195,750),false);assert.equal(g.run.active.hand.length,1);A.begin(g,card.uid,195,770);A.move(g,195,640);assert.equal(A.release(g,195,640),true);assert.equal(g.world.query('activeEffect').length,2);assert.equal(A.release(g,195,640),false);
});
test('金币独立概率掉落、立即保存、每局封顶；曲线飞行尺寸先鼓起再缩小，暂停冻结',()=>{
 const g=game();g.rng=()=>{throw Error('经济不得消耗战斗随机数');};let saves=0;g.saveProfile=()=>saves++;for(let i=0;i<100;i++)E.onPop(g,{x:70,y:300});assert.equal(g.profile.coins,540);assert.equal(g.run.coinEarned,540);assert.equal(saves,60);assert.ok(g.coinFlights.length<=24);const f=g.coinFlights[0],a=E.point(f);assert.equal(a.x,70);assert.equal(a.y,300);f.age=f.life;const b=E.point(f);assert.ok(Math.abs(b.x-E.target.x)<1e-8);assert.ok(b.size<a.size);g.pause();const age=f.age;E.step(g,.05);assert.equal(f.age,age);
 g.mode='running';g.finish('won');assert.equal(g.profile.coins,900);g.finish('won');assert.equal(g.profile.coins,900);
});
test('900金币换箱一次，余额不足或演出中不能换；金币奖励与重复返币不会重发',()=>{
 const g=game();g.mode='ready';g.homePanel={kind:'lottery'};g.profile.coins=900;assert.ok(E.exchange(g));assert.equal(g.profile.coins,0);assert.equal(g.profile.tokens,2);assert.equal(E.exchange(g),false);g.metaRng=()=>0;const batch=P.drawBatch(g,1);assert.equal(batch.items[0].type,'coins');assert.equal(g.profile.coins,600);g.profile=P.clean(structuredClone(g.profile));assert.equal(g.profile.pendingLottery.items[0].amount,600);assert.equal(P.drawBatch(g,1),false);assert.ok(P.claim(g));assert.equal(g.profile.coins,600);
});
test('旧票券按两票一箱迁移，奇数余票折金币，再次清洗不重复发放',()=>{
 const p=P.clean({tokens:7,coins:10,skins:['gold']});assert.equal(p.tokens,6);assert.equal(p.coins,460);assert.deepEqual(P.clean(p),p);assert.ok(p.skins.includes('gold'));
});
test('大样本基础概率正确，收藏大幅提升，补开箱与折扣互斥',()=>{
 const g=game();g.mode='ready';g.metaRng=random(8197);let coins=0,collect=0,top=0,bonus=0;const n=12000;
 for(let i=0;i<n;i++){g.profile=P.clean({tokens:2});const row=P.drawBatch(g,1).items[0];if(row.type==='coins')coins++;else if(['skin','ability'].includes(row.type)){collect++;if(row.tier===3)top++;}else bonus++;P.claim(g);}
 assert.ok(coins/n>.135&&coins/n<.165);assert.ok(collect/n>.585&&collect/n<.615);assert.equal(coins+collect+bonus,n);assert.ok(top/n>.027&&top/n<.045);assert.equal(cfg.chestPrice/(cfg.runDropCap+cfg.victoryCoins),1);
});
test('十套皮筋有不同材料和动态光绳，绘制不修改发射数据',()=>{
 const B=require('../src/render/sling-bands');assert.equal(Object.keys(B.styles).length,10);const calls=[],ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}}),r={ctx,line:(p,col,w)=>calls.push({col,w}),circle(){}};const pts=[[100,500],[195,600],[290,500]],before=JSON.stringify(pts);B.band(r,pts,'storm',1,.3);assert.ok(calls.some(c=>c.col==='#F1FFFF'));assert.equal(JSON.stringify(pts),before);
});


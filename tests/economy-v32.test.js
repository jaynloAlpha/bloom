const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),E=require('../src/config/economy'),P=require('../src/game/run-profile'),F=require('../src/game/economy'),R=require('../src/game/relic-effects'),C=require('../src/config/collection');
function game(difficulty='standard'){return new Game({difficulty,metaRng:()=>0});}
test('五档金币收益递增，通关只结算一次；调低难度后不能切回高档领币',()=>{
 const totals=[];for(const difficulty of Object.keys(E.difficultyRewards)){const g=game(difficulty),r=R.resources(g.run);for(let i=0;i<1000;i++)F.onPop(g,{x:50,y:200});assert.equal(g.run.coinEarned,r.cap);g.finish('won');assert.equal(g.profile.coins,r.cap+r.victory);totals.push(g.profile.coins);g.finish('won');assert.equal(g.profile.coins,r.cap+r.victory);}
 assert.deepEqual(totals,[360,540,900,1440,2160]);assert.equal(totals[4]/totals[0],6);const g=game('carnival');g.reset();g.pause();g.setDifficulty('companion');g.setDifficulty('carnival');assert.equal(R.resources(g.run).victory,120);assert.equal(g.run.rewardDifficulty,'companion');
});
test('再来一箱和优惠券立即且仅一次入账；重启续播、收下不重发，优惠单次630不过度叠加',()=>{
 for(const [random,type]of [[.2,'retry'],[.35,'coupon']]){const g=game();g.mode='ready';g.profile.tokens=2;g.metaRng=()=>random;const b=P.drawBatch(g,1);assert.equal(b.items[0].type,type);assert.equal(g.profile.tokens,type==='retry'?2:0);assert.equal(g.profile.chestCoupons,type==='coupon'?1:0);const saved=structuredClone(g.profile);g.profile=P.clean(saved);assert.equal(g.profile.pendingLottery.items[0].type,type);assert.equal(P.drawBatch(g,1),false);P.claim(g);assert.equal(P.claim(g),false);assert.equal(g.profile.tokens,saved.tokens);assert.equal(g.profile.chestCoupons,saved.chestCoupons);}
 const g=game();g.mode='ready';g.homePanel={kind:'lottery'};g.profile.chestCoupons=2;g.profile.coins=1259;assert.equal(F.exchange(g),true);assert.equal(g.profile.coins,629);assert.equal(g.profile.chestCoupons,1);assert.equal(F.exchange(g),false);assert.equal(g.profile.chestCoupons,1);g.profile.coins=630;assert.ok(F.exchange(g));assert.equal(g.profile.chestCoupons,0);assert.equal(E.price(g.profile),900);
});
test('四箱未出新收藏后，下一箱必出未拥有物；满收藏改900金币，保存清洗不重新领奖',()=>{
 const g=game();g.mode='ready';for(let i=0;i<4;i++){g.profile.tokens=2;P.drawBatch(g,1);P.claim(g);}assert.equal(g.profile.chestMisses,4);g.profile=P.clean(structuredClone(g.profile));g.profile.tokens=2;const row=P.drawBatch(g,1).items[0];assert.equal(row.guaranteed,true);assert.equal(row.duplicate,false);assert.ok(['skin','ability'].includes(row.type));assert.equal(g.profile.chestMisses,0);P.claim(g);
 g.profile.skins=C.skins.map(s=>s.id);g.profile.unlocked=C.relics.map(s=>s.id);g.profile.chestMisses=4;g.profile.tokens=2;const coins=g.profile.coins;assert.equal(P.drawBatch(g,1).items[0].amount,900);assert.equal(g.profile.coins,coins+900);const p=P.clean(structuredClone(g.profile));assert.equal(p.coins,coins+900);
});

const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),P=require('../src/game/progression'),L=require('../src/game/loadout'),R=require('../src/game/rogue-progress');
const {eligible,affinityWeight}=require('../src/game/build'),cards=require('../src/config/upgrades');
const {random}=require('../tools/bots/policies');
const u=id=>cards.find(u=>u.id===id);
function game(seed=1){const g=new Game({rng:random(seed)});g.reset();g.world.clear();g.run.level=99;g.run.spawnIn=g.run.nextBossAt=9999;return g;}
function take(g,id,meta){g.run.pending=1;g.mode='upgrade';g.run.choices=[id];g.run.draft.meta=meta||{};return g.choose(id);}
function prepared(){const g=game();for(const id of['mage','fire','wind','multi','blast','pierce','inferno','tornado'])assert.ok(take(g,id),id);return g;}
test('八个位置限制真实拥有的职业、元素、核心、辅助；分支进化沿用同一位置',()=>{
 const g=prepared();assert.deepEqual(Object.fromEntries(Object.entries(L.groups(g.run)).map(([k,v])=>[k,v.length])),{style:1,element:2,core:2,support:3});
 for(const id of['ninja','ice','electric','ward','meteor'])assert.equal(eligible(u(id),g.run),false,id);
 assert.ok(take(g,'fire-spread'));assert.ok(take(g,'firestorm'));assert.equal(L.groups(g.run).core.length,2);assert.equal(L.family(u('firestorm'),g.run.build),'tornado');
 assert.equal(eligible(u('fire-nova'),g.run),false);assert.equal(eligible(u('thunderstorm'),g.run),false);
});
test('满位仍能保留构筑，替换有明确清单、退回全部效果、不超过位置上限',()=>{
 const g=prepared();for(const id of['multi','pierce','firestorm','wind-anchor','fire-spread'])assert.ok(take(g,id));g.run.pending=1;g.mode='running';
 let found=false;
 for(let i=0;i<80&&!found;i++){R.opportunity(g,'boss');P.offer(g);for(const id of g.run.choices){const swap=g.run.draft.meta[id]?.replace;if(!swap)continue;
   assert.ok(g.run.choices.includes('field-supply'));const before={...g.run.stats},old=[...swap.ids],chosen=u(id),oldRole=chosen.role;
   assert.ok(g.choose(id));for(const key of old)assert.ok(!g.run.build[key]);assert.ok(g.run.build[id]);assert.equal(L.groups(g.run)[oldRole].length,oldRole==='core'?2:3);
   for(const[k,v]of Object.entries(chosen.effect)){const removed=old.reduce((n,id)=>n+(u(id).effect[k]||0),0);assert.equal(g.run.stats[k],(before[k]||0)-removed+v);}
   found=true;break;
  }if(!found){g.mode='running';g.run.pending=1;}}
 assert.ok(found);
 const held={...g.run.build};assert.ok(take(g,'field-supply'));assert.deepEqual(g.run.build,held);assert.ok(g.run.active.hand.length+g.run.active.reserve.length>0);
});
test('重抽与换取手牌有次数、没有重复当前候选，确认动画和详情期间不能重复使用',()=>{
 const g=game();g.run.pending=1;P.offer(g);const first=[...g.run.choices],count=g.run.draft.rerolls;
 assert.ok(g.reroll());assert.equal(g.run.draft.rerolls,count-1);assert.ok(g.run.choices.every(id=>!first.includes(id)));
 g.inspectUpgrade(g.run.choices[0]);assert.equal(g.reroll(),false);assert.equal(g.skipUpgrade(),false);g.upgradeDetail=null;
 const build={...g.run.build};assert.ok(g.skipUpgrade());assert.equal(g.run.pending,0);assert.deepEqual(g.run.build,build);assert.equal(g.run.draft.skips,0);assert.equal(g.skipUpgrade(),false);
});
test('稀有异变只在战利品机会出现，前置和一次选择上限都真实生效',()=>{
 const g=prepared();for(let i=0;i<200;i++)assert.ok(P.draftFor(g.run,g.rng).every(id=>!u(id).source));
 assert.equal(take(g,'afterimage'),false);g.mode='running';g.run.draft.guaranteed=true;R.opportunity(g,'boss');g.run.pending=1;P.offer(g);
 const special=g.run.choices.find(id=>u(id).role==='mutation');assert.ok(special);assert.ok(g.choose(special));assert.equal(g.run.draft.rareChosen,special);
 R.opportunity(g,'boss');g.run.draft.guaranteed=true;for(let i=0;i<20;i++)assert.ok(P.draftFor(g.run,g.rng).every(id=>u(id).role!=='mutation'));
});
test('普通亲和最多18%，三次缺配套才给可用核心，不保证指定融合',()=>{
 const g=game();g.run.build={mage:1,fire:1,multi:1};g.run.buildPicks=4;g.run.keepsake='candle';
 assert.equal(affinityWeight(u('fire'),g.run,cards),u('fire').weight*1.18);
 g.run.draft.misses=3;for(let i=0;i<100;i++)assert.ok(P.draftFor(g.run,g.rng).some(id=>u(id).role==='core'));
});
test('投资交出准确的Boss奖励，下一位Boss提供稀有候选；不删除其他同名牌',()=>{
 const g=prepared();g.run.bosses=1;const a=g.giveCard('heal-one'),boss=g.giveCard('heal-one','boss');g.run.lastBossCard=boss.uid;
 assert.ok(take(g,'invest-boss',{'invest-boss':{special:true}}));assert.ok(g.run.active.hand.some(x=>x.uid===a.uid));assert.ok(!g.run.active.hand.some(x=>x.uid===boss.uid));
 assert.deepEqual(g.run.draft.investment,{due:2});R.bossReward(g,{x:195,y:200});assert.equal(g.run.draft.investment,null);assert.ok(g.run.draft.guaranteed);
 g.mode='running';g.run.pending=1;P.offer(g);assert.ok(g.run.choices.some(id=>u(id).role==='mutation'));
});
test('遗忘按完整位置移除根能力和分支；封印不改变槽位、替换后不会残留封印属性',()=>{
 const g=prepared();take(g,'fire-spread');const owned=JSON.stringify(L.groups(g.run));
 const source={boss:{turn:0}};require('../src/game/build-seal').apply(g,source);assert.equal(JSON.stringify(L.groups(g.run)),owned);
 const removed=L.members(g.run,'inferno');L.remove(g,removed);assert.ok(!g.run.build.inferno&&!g.run.build['fire-spread']);assert.equal(g.run.stats.inferno,0);assert.equal(g.run.stats['fire-spread'],0);
 assert.ok(!g.run.seal.ids.includes('inferno'));assert.equal(L.groups(g.run).core.length,1);
});
test('局外收藏仅解锁开局选择，重开不携带攻击属性；十五Boss后可原样继续无尽',()=>{
 let saved;const g=new Game({saveProfile:p=>saved=JSON.parse(JSON.stringify(p))});g.reset();
 require('../src/game/run-profile').discover(g,'inferno');assert.ok(saved.discoveries.includes('inferno'));g.mode='ready';assert.ok(require('../src/game/run-profile').select(g,'candle'));g.reset();assert.equal(g.run.keepsake,'candle');assert.equal(g.run.stats.damage,1);assert.deepEqual(g.run.build,{fire:1});
 g.world.clear();g.run.bosses=5;g.run.score=900;P.offer(g);assert.equal(g.mode,'running');g.run.bosses=15;P.offer(g);assert.equal(g.mode,'running');g.run.finalDefeated=true;P.offer(g);assert.equal(g.mode,'won');assert.equal(g.profile.victories,1);P.offer(g);assert.equal(g.profile.victories,1);
 assert.ok(g.continueEndless());assert.equal(g.run.score,900);assert.equal(g.run.bosses,15);assert.ok(g.run.endless);P.offer(g);assert.equal(g.mode,'running');
});


test('成熟构筑普通经验无打断补给，特殊奖励仍能打开换装；满手Boss牌保持可投资身份',()=>{
 const g=prepared();for(const id of ['multi','pierce','firestorm','wind-anchor','fire-spread'])assert.ok(take(g,id));
 g.run.pending=1;g.mode='running';const before=g.run.active.earned;P.offer(g);assert.equal(g.mode,'running');assert.equal(g.run.pending,0);assert.equal(g.run.active.earned,before+1);
 R.opportunity(g,'boss');g.run.pending=1;P.offer(g);assert.equal(g.mode,'upgrade');
 const s=prepared(),A=require('../src/game/active-cards');while(s.run.active.hand.length<4)s.giveCard('heal-one');
 s.giveCard('aegis','mastery');const boss=s.giveCard('aegis','boss');s.run.lastBossCard=boss.uid;
 const stack=s.run.active.reserve.find(c=>c.id==='aegis');assert.equal(stack.count,2);assert.ok(R.eligible(u('invest-boss'),s.run));
 s.run.active.hand.pop();A.step(s,.01,()=>{});assert.ok(s.run.active.hand.some(c=>c.uid===boss.uid));assert.equal(stack.count,1);assert.ok(!stack.bossUid);
 assert.ok(take(s,'invest-boss',{'invest-boss':{special:true}}));assert.equal(stack.count,1);assert.ok(!R.eligible(u('invest-boss'),s.run));
});

test('任意正常草拟路径都不越槽，不出现互斥分支同时持有',()=>{
 for(let seed=1;seed<=60;seed++){const g=game(seed);for(let pick=0;pick<38;pick++){
  if(pick%5===0)R.opportunity(g,'boss');g.run.pending=1;g.mode='running';P.offer(g);
  if(g.mode==='upgrade'){const id=g.run.choices[Math.floor(g.rng()*g.run.choices.length)];assert.ok(g.choose(id),id);}
  for(const[role,ids]of Object.entries(L.groups(g.run)))assert.ok(ids.length<=require('../src/config/rogue').slots[role],seed+' '+role);
  for(const id of Object.keys(g.run.build))for(const other of u(id).excludes||[])assert.ok(!g.run.build[other],id+' / '+other);
 }}
});


test('契约保底在合法新异变耗尽时可重现未选异变，不突破两种展示上限',()=>{
 const g=game();for(const id of ['mage','ice','fire','multi','blast','pierce','steam','freeze'])assert.ok(take(g,id));
 g.run.draft.rareShown=['afterimage'];g.run.draft.guaranteed=true;R.opportunity(g,'boss');g.mode='running';g.run.pending=1;P.offer(g);
 assert.ok(g.run.choices.includes('afterimage'));assert.equal(g.run.draft.guaranteed,false);assert.equal(g.run.draft.rareShown.length,1);
 g.run.bosses=4;assert.equal(R.eligible(u('invest-boss'),g.run),false);
});

test('特殊候选和缺配套保护插入后，替换菜单仍保留整备补给',()=>{
 for(let seed=1;seed<=100;seed++){const g=prepared();for(const id of ['multi','pierce','firestorm','wind-anchor','fire-spread'])assert.ok(take(g,id));
  g.run.draft.misses=3;g.run.draft.guaranteed=true;R.opportunity(g,'boss');g.rng=random(seed);g.run.pending=1;g.mode='running';P.offer(g);
  if(g.run.choices.some(id=>g.run.draft.meta[id]?.replace))assert.ok(g.run.choices.includes('field-supply'));
 }
});

const test=require('node:test'),assert=require('node:assert/strict'),{Game}=require('../src/game/game'),P=require('../src/game/progression'),L=require('../src/game/loadout'),D=require('../src/game/build-removal');
function prepared(){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.level=99;g.run.nextBossAt=g.run.spawnIn=1e9;for(const id of['mage','fire','wind','multi','blast','pierce','inferno','tornado','fire-spread']){g.mode='upgrade';g.run.pending=1;g.run.choices=[id];g.run.draft.meta={};assert.ok(g.choose(id),id);}return g;}
test('点击格子才展示删除，确认移除完整家族及依赖，归还真实效果且不扣选择/重抽',()=>{
 const g=prepared();g.mode='upgrade';g.run.pending=1;g.run.choices=['multi','blast','pierce'];const pending=g.run.pending,rerolls=g.run.draft.rerolls,picks=g.run.buildPicks;
 assert.ok(D.select(g,'fire'));assert.ok(g.run.build.fire);assert.ok(g.buildRemoval.ids.includes('inferno'));assert.ok(g.buildRemoval.ids.includes('fire-spread'));
 const removed=D.confirm(g);assert.ok(removed.includes('fire'));assert.ok(!g.run.build.fire&&!g.run.build.inferno&&!g.run.build['fire-spread']);assert.equal(g.run.stats.inferno,0);assert.equal(g.run.pending,pending);assert.equal(g.run.draft.rerolls,rerolls);assert.equal(g.run.buildPicks,picks);assert.equal(g.mode,'upgrade');assert.equal(g.run.choices.length,3);
 for(const id of g.run.choices){const u=L.byId(id),s=g.run.draft.meta[id]?.replace,b={...g.run.build};s?.ids.forEach(k=>delete b[k]);assert.ok(require('../src/game/build').eligible(u,{...g.run,build:b}),id);}
});
test('删掉当前替换目标后，同一候选保留并清掉过时替换提示，确认动画期间拒绝删除',()=>{
 const g=prepared(),root='multi';g.mode='upgrade';g.run.pending=1;const replacement=require('../src/config/upgrades').find(u=>{const s=L.replacement(u,g.run);return s?.root===root;});assert.ok(replacement);
 const swap=L.replacement(replacement,g.run);g.run.choices=[replacement.id,'multi','blast'];g.run.draft.meta={[replacement.id]:{replace:swap}};
 D.select(g,root);D.confirm(g);assert.ok(g.run.choices.includes(replacement.id));assert.equal(g.run.draft.meta[replacement.id]?.replace,undefined);assert.ok(require('../src/game/build').eligible(replacement,g.run));
 g.upgradeSelection={id:replacement.id,time:0,total:.38};assert.equal(D.select(g,'tornado'),false);assert.equal(D.confirm(g),false);
});

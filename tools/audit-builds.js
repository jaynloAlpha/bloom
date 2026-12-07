// 使用正式游戏同一个 draftFor，避免审计公式和实际卡池分叉。
const fs = require('node:fs');
const cards = require('../src/config/upgrades');
const { eligible } = require('../src/game/build');
const { draftFor,draft } = require('../src/game/progression');
const {Game}=require('../src/game/game');
function rng(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function fixed(build, biased) {
  const random = rng(90210), run = { build, lives: 5 }, count = {};
  for (let i = 0; i < 30000; i++) for (const id of draftFor(run, random, biased)) count[id] = (count[id] || 0) + 1;
  return Object.fromEntries(['multi', 'mage', 'ninja', 'wind', 'electric', 'inferno', 'meteor', 'conduit'].map(id => [id, +(100 * (count[id] || 0) / 30000).toFixed(2)]));
}
const routes = {
  mage: ['mage', 'fire', 'inferno', 'meteor', 'multi', 'blast', 'wind', 'tornado', 'firestorm', 'pierce', 'ice', 'steam'],
  ninja: ['ninja', 'wind', 'tornado', 'thousand', 'multi', 'pierce', 'bounce', 'ice', 'freeze', 'blizzard'],
  electric: ['electric', 'multi', 'conduit', 'speed', 'ice', 'freeze', 'mage', 'fire', 'blast', 'inferno']
};
function completion(biased, route, choices) {
  let foundation = 0, strong = 0;
  for (let seed = 1; seed <= 4000; seed++) {
    const random=rng(seed*7817),g=new Game({rng:random});g.world.clear();const run=g.run;
    for (let i = 0; i < choices; i++) {
      run.draft.misses=0;const options=biased?draft(g):draftFor(run,random,false);g.mode='upgrade';run.pending=1;run.choices=options;if(!biased){run.draft.meta={};for(const id of options){const swap=require('../src/game/loadout').replacement(cards.find(u=>u.id===id),run);if(swap)run.draft.meta[id]={replace:swap};}}
      const chosen = routes[route].find(id => options.includes(id)) || options.find(id => cards.find(u => u.id === id).kind !== '流派') || options[0];
      if (!chosen) break;
      if(!g.choose(chosen))throw Error('Invalid draft '+chosen);
    }
    if (route === 'mage' ? run.build.mage && run.build.fire : route === 'ninja' ? run.build.ninja && run.build.wind : run.build.electric && (run.build.multi || run.build.speed || run.build.mage)) foundation++;
    if (route === 'mage' ? run.build.inferno || run.build.meteor : route === 'ninja' ? run.build.tornado || run.build.thousand : run.build.conduit) strong++;
  }
  return { foundationPercent: +(foundation / 40).toFixed(2), strongAbilityPercent: +(strong / 40).toFixed(2) };
}
const initial = { build: {}, lives: 5 };
const result = {
  samples: { fixedDrafts: 30000, directedRuns: 4000, checkpoints: [6, 14] },
  note: '正式槽位、替换与获得逻辑的抽卡对照，不模拟生存和操作；权重只有一次18%亲和，未触发战利品及缺配套保护，不代表真人成型率或胜率。',
  initialPool: cards.filter(u => eligible(u, initial)).map(u => u.id),
  initialStrongCards: cards.filter(u => u.kind === '质变' && eligible(u, initial)).length,
  firstOfferPercent: fixed({}, false),
  preparedMageOfferPercent: { neutral: fixed({ mage: 1, fire: 1, multi: 1 }, false), affinity18: fixed({ mage: 1, fire: 1, multi: 1 }, true) },
  routes: Object.fromEntries(Object.keys(routes).map(route => [route, Object.fromEntries([6, 14].map(n => [n, { neutral: completion(false, route, n), affinity18: completion(true, route, n) }]))]))
};
fs.writeFileSync('docs/build-probabilities.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));

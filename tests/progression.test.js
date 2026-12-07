const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{threshold,addXp,offer}=require('../src/game/progression');

test('前四次升级节奏保持，之后门槛逐渐加速增长，后期密集清场需要更多经验',()=>{
 assert.deepEqual([1,2,3,4].map(threshold),[6,10,14,18]);
 assert.equal([1,2,3,4].reduce((sum,level)=>sum+threshold(level),0),48);
 for(const[level,cost]of [[5,24],[10,87],[20,402],[30,967]])assert.equal(threshold(level),cost);
 for(let level=1;level<100;level++){
  assert.ok(Number.isInteger(threshold(level))&&threshold(level+1)>threshold(level));
  if(level>=4)assert.ok(threshold(level+2)-threshold(level+1)>threshold(level+1)-threshold(level));
 }
});

test('高等级仍正确应用经验加成、小数及溢出，多级奖励依次选卡且不丢经验',()=>{
 const g=new Game({rng:()=>.5});g.reset();g.run.level=20;g.run.xp=401.75;g.run.stats.xpMultiplier=1.25;
 addXp(g,.2);assert.equal(g.run.level,21);assert.equal(g.run.xp,0);assert.equal(g.run.pending,1);
 addXp(g,(threshold(21)+threshold(22)+.375)/1.25);
 assert.equal(g.run.level,23);assert.equal(g.run.pending,3);assert.equal(g.run.xp,.375);
 offer(g);assert.equal(g.mode,'upgrade');assert.equal(g.run.choices.length,3);
 assert.equal(g.choose(g.run.choices[0]),true);assert.equal(g.run.pending,2);assert.equal(g.run.xp,.375);
});

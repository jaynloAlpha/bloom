const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),act=require('../src/game/home-performance'),{FrameBudget}=require('../src/core/frame-budget');
const {start}=require('../src/main');
function fixture(){let handlers;const c=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}});const app=start({canvas:{getContext:()=>c},size:()=>({width:390,height:844,dpr:1}),bind:h=>handlers=h,frame(){},readRecord:()=>0,saveRecord(){},haptic(){}});return{...app,input:handlers};}
function tick(g,seconds){for(let i=0;i<Math.ceil(seconds*120);i++)g.update(1/120);}
test('点击立绘须抬手确认，拖出或取消不射球，重复点击不堆叠',()=>{
 const {game:g,renderer:r,input}=fixture(),button=r.actions.find(a=>a.action==='home-mascot'),x=button.x+button.w/2,y=button.y+button.h/2;
 input.down(x,y,1);assert.equal(g.homePerformance,null);input.move(385,800,1);input.up(385,800,1);assert.equal(g.homePerformance,null);
 input.down(x,y,2);input.cancel();input.up(x,y,2);assert.equal(g.homePerformance,null);
 input.down(x,y,3);input.up(x,y,3);assert.ok(g.homePerformance);assert.equal(g.mode,'ready');
 const first=g.homePerformance;input.down(x,y,4);input.up(x,y,4);assert.equal(g.homePerformance,first);
});
test('放球和撞屏分别只发声一次，演出结束复原且不改战斗状态/随机序列',()=>{
 let random=0;const g=new Game({rng:()=>{random++;return .5;}}),state=JSON.stringify(g.run),entities=g.world.entities.size,before=random;
 g.sounds=[];assert.equal(act.trigger(g),true);tick(g,act.releaseAt-.02);assert.ok(!g.sounds.some(s=>s.id==='release_full'));
 tick(g,.05);assert.equal(g.sounds.filter(s=>s.id==='release_full').length,1);assert.ok(!g.sounds.some(s=>s.id==='shield_break'));
 tick(g,.4);assert.equal(g.sounds.filter(s=>s.id==='shield_break').length,1);assert.equal(g.homePerformance.impacted,true);
 tick(g,2.5);assert.equal(g.homePerformance,null);assert.equal(g.sounds.filter(s=>s.id==='release_full').length,1);assert.equal(g.sounds.filter(s=>s.id==='shield_break').length,1);
 assert.equal(JSON.stringify(g.run),state);assert.equal(g.world.entities.size,entities);assert.equal(random,before);
});
test('后台冻结演出，开始游戏/打开面板清除裂纹，动作期间临时提高显示帧率',()=>{
 const g=new Game(),budget=new FrameBudget();act.trigger(g);tick(g,1);g.suspended=true;const age=g.homePerformance.age;tick(g,1);assert.equal(g.homePerformance.age,age);
 g.suspended=false;assert.equal(budget.fps(g),60);g.homePanel={kind:'skins'};g.update(.01);assert.equal(g.homePerformance,null);assert.equal(budget.fps(g),20);
 g.homePanel=null;act.trigger(g);g.reset();assert.equal(g.homePerformance,null);assert.equal(act.trigger(g),false);
});
test('首页去除旧中英文标题，待机使用不同整帧，点击后变脸/拉弓仍可开始',()=>{
 const {game:g,renderer:r,input}=fixture(),text=[],c=r.ctx;const original=c.fillText;c.fillText=t=>text.push(t);
 r.draw(g);assert.ok(!text.includes('气球游园会'));assert.ok(!text.includes('SLING · POP · ENCORE'));assert.ok(text.includes('开始游戏'));
 const seq=require('../src/config/home-motion');assert.notEqual(act.pose(0,null).index,act.pose(1.05,null).index);assert.equal(act.pose(0,{age:.5}).index,seq.attackStart+15);assert.equal(act.pose(0,{age:act.releaseAt}).index,seq.attackStart+18);assert.equal(act.pose(0,{age:2.5}).index,seq.attackStart+seq.attackCount-1,'impact hold stays angry rather than switching to the smiling idle');
 act.trigger(g);tick(g,1.1);r.draw(g);const a=r.actions.find(a=>a.action==='start');input.down(a.x+a.w/2,a.y+a.h/2,5);input.up(a.x+a.w/2,a.y+a.h/2,5);assert.equal(g.mode,'running');assert.equal(g.homePerformance,null);c.fillText=original;
});

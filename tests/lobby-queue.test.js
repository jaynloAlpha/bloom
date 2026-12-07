const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),A=require('../src/game/active-cards'),F=require('../src/game/factory'),P=require('../src/game/run-profile'),{shotProfile}=require('../src/game/build');
function game(options={}){const g=new Game({rng:()=>.5,...options});g.reset();g.world.clear();g.run.spawnIn=g.run.nextBossAt=1e8;g.run.level=99999;return g;}
function tick(g,s){for(let i=0;i<Math.round(s*120);i++)g.update(1/120);}
test('拿牌不清除拉弓，不减慢时钟；队列不会覆盖另一张正在拖动的牌',()=>{
 const g=game(),a=g.giveCard('aegis'),b=g.giveCard('absolute-winter'),c=g.giveCard('fervor');g.aim={x:0,y:80};
 A.begin(g,a.uid,330,730);assert.deepEqual(g.aim,{x:0,y:80});const time=g.run.time;tick(g,.2);assert.ok(Math.abs(g.run.time-time-.2)<.01);
 A.enqueue(g,a.uid);A.enqueue(g,b.uid);assert.equal(g.run.active.queue.length,1);
 A.begin(g,c.uid,330,730);tick(g,.2);assert.equal(g.run.active.drag.uid,c.uid);assert.equal(g.run.active.queue.length,0);
});
test('快速释放下一球卡按顺序等待，狂热翻倍冷却，弹跳轰炸在攻击时生成五颗',()=>{
 const g=game(),one=g.giveCard('frost-volley'),two=g.giveCard('bomb-volley'),three=g.giveCard('fervor');
 assert.ok(A.enqueue(g,one.uid));assert.ok(A.enqueue(g,two.uid));assert.ok(A.enqueue(g,three.uid));assert.equal(g.run.active.nextShot,'frost-volley');
 tick(g,.4);assert.equal(g.run.active.queue.length,2);F.shoot(g,{x:0,y:80});tick(g,.6);
 assert.equal(g.run.active.nextShot,'bomb-volley');assert.ok(g.run.active.fervor>0);const fast=shotProfile(g.run).cooldown;g.run.active.fervor=0;assert.equal(shotProfile(g.run).cooldown,fast*2);g.run.active.fervor=5;
 g.run.cooldown=0;F.shoot(g,{x:0,y:80});assert.equal(g.world.query('activeEffect').filter(([,e])=>e.activeEffect.volley).length,5);assert.equal(g.run.active.nextShot,null);assert.equal(g.run.cooldown,fast);
 g.pause();const timer=g.run.active.fervor;tick(g,1);assert.equal(g.run.active.fervor,timer);
});
test('队列容量和永久失效有回退；满血恢复牌退回而不堵住后续',()=>{
 const g=game();g.run.lives=2;const h=g.giveCard('heal-one'),b=g.giveCard('fervor');g.run.active.castRest=.2;A.enqueue(g,h.uid);A.enqueue(g,b.uid);g.run.lives=g.run.maxLives;tick(g,.5);assert.equal(g.run.active.queue.length,0);assert.ok(g.run.active.fervor>0);assert.ok(g.run.active.hand.some(i=>i.id==='heal-one')||g.run.active.reserve.some(i=>i.id==='heal-one'));
});
test('兑换开箱、重复返币、锁定装备和胜败结算可保存且不重复领奖',()=>{
 let saved;const g=game({metaRng:()=>.999,saveProfile:p=>saved=structuredClone(p)});g.mode='ready';g.profile.tokens=8;const before=g.profile.tokens;
 const a=P.lottery(g);assert.equal(a.type,'skin');assert.equal(g.profile.tokens,before-2);assert.ok(P.skin(g,a.id));const b=P.lottery(g);assert.equal(b.duplicate,true);assert.equal(g.profile.tokens,before-4);assert.equal(P.select(g,'lucky-root'),false);
 g.profile.unlocked.push('lucky-root');assert.ok(P.select(g,'lucky-root'));g.reset();assert.equal(g.run.keepsake,'lucky-root');assert.ok(g.run.draft.rerolls>=3);g.finish('lost');const tokens=g.profile.tokens;g.finish('lost');assert.equal(g.profile.tokens,tokens);assert.equal(g.mode,'lost');assert.ok(P.home(g));assert.ok(P.clean(saved).skins.includes(a.id));
});
test('追踪弹80毫秒内复用目标，目标消失即重选，避免每帧全排序',()=>{
 const g=game(),a=g.world.create({position:{x:195,y:220},collider:{radius:20},balloon:{}}),b=g.world.create({position:{x:250,y:180},collider:{radius:20},balloon:{}});
 const e={position:{x:195,y:500},velocity:{x:0,y:-600},projectile:{homing:true,age:0,hit:new Set()}};let q=0;const query=g.world.query.bind(g.world);g.world.query=(...k)=>{q++;return query(...k);};
 for(let i=0;i<8;i++){g.run.time+=1/120;require('../src/game/abilities').advance(g,0,e,1/120);}assert.equal(q,1);assert.equal(e.projectile.homingTarget,a);g.world.destroy(a);require('../src/game/abilities').advance(g,0,e,1/120);assert.equal(e.projectile.homingTarget,b);
});
test('构筑/首页在窄屏与iPad可绘制，锁定能力与图标热区完整且只读',()=>{
 const {Renderer}=require('../src/render/renderer'),ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}}),r=new Renderer({getContext:()=>ctx}),g=game();
 for(const size of [{width:320,height:568,dpr:1},{width:1180,height:820,top:48,bottom:20,dpr:1}]){r.resize(size);g.resize(r.height,r.pullGain);for(const mode of ['ready','won','lost']){g.mode=mode;g.homePanel=null;r.draw(g);assert.ok(r.actions.some(a=>a.action==='home-lottery'));assert.ok(r.actions.some(a=>a.action==='start'));}
  g.mode='ready';g.homePanel={kind:'traits',page:2};r.draw(g);assert.ok(r.actions.some(a=>a.action==='home-prev'));
  g.homePanel=null;g.mode='paused';g.run.build={corrode:3,fire:1};g.loadoutView={id:'corrode'};const snapshot=JSON.stringify(g.run);r.draw(g);assert.equal(JSON.stringify(g.run),snapshot);assert.ok(r.actions.some(a=>a.action==='build-list'));
 }
});
test('透明首页启动入口只微浮动，四枚功能徽章左侧竖排，不请求整张海报',()=>{
 const {Renderer}=require('../src/render/renderer'),ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}}),r=new Renderer({getContext:()=>ctx}),g=game();r.resize({width:390,height:844,dpr:1});g.mode='ready';
 let worlds=0;r.background=()=>{worlds++;};r.time=0;r.draw(g);assert.equal(worlds,1);const first=r.actions.find(a=>a.action==='start'),actions=['home-lottery','home-skins','home-traits','home-builds'].map(id=>r.actions.find(a=>a.action===id));assert.equal(new Set(actions.map(a=>a.x)).size,1);assert.equal(new Set(actions.map(a=>a.y)).size,4);assert.ok(actions.every(a=>a.x+a.w<first.x));
 r.time=1;r.draw(g);const second=r.actions.find(a=>a.action==='start');assert.ok(Math.abs(first.y-second.y)>0&&Math.abs(first.y-second.y)<=4);assert.equal(r.actionAt(second.x+20,second.y+20),'start');
 assert.ok(!require('../src/game/art-demand').demand(g).prefetch.includes('lobby_poster'));assert.ok(!require('../src/config/illustrations').lobby_poster);
});

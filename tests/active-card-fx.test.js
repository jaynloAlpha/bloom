const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),{Renderer}=require('../src/render/renderer');
const fx=require('../src/render/active-card-fx'),cards=require('../src/game/active-cards');
const {damage}=require('../src/game/systems');
function fixture(){
 const paths=[],frames=[],ctx=new Proxy({globalAlpha:1,moveTo:(...p)=>paths.push(['move',...p]),lineTo:(...p)=>paths.push(['line',...p])},{get:(o,k)=>k in o?o[k]:()=>{}});
 const r=new Renderer({getContext:()=>ctx});r.resize({width:390,height:844,dpr:1});
 r.art={state:'ready',ready:()=>true,frame:(c,id,index,...rest)=>{frames.push({id,index,rest});return true;}};
 const g=new Game();g.reset();g.world.clear();r.sceneGame=g;return{g,r,paths,frames};
}
test('主动牌世界特效使用独立动作帧，密集装饰有预算；绘制不改变实体或玩法随机数',()=>{
 const{g,r,frames}=fixture();let random=0;g.rng=()=>{random++;return.5;};
 for(const kind of ['winter','sword-rain','black-hole','spike-car','wind-cut','hurricane','ninja-pair','thorn-root','bounce-bomb','echo-thunder','ice-plow','shock-trail']){
  cards.effect(g,kind,{x:195,y:320,life:2,age:.18,hit:new Set([1]),points:[{x:180,y:700},{x:195,y:400}],marks:[{x:195,y:300,age:.1,kind:'ice'}]});
 }
 const before=JSON.stringify([...g.world.entities]);
 for(const dense of [false,true]){
  frames.length=0;r.vfxDense=dense;fx.effects(r,g,'back');fx.effects(r,g,'front');
  assert.ok(frames.some(f=>f.id==='card_fx'));assert.ok(frames.some(f=>f.id==='fields'));
  assert.ok(frames.filter(f=>f.id==='card_art').every(f=>f.index===20||f.index===21),'card illustrations must not be scaled up as combat spells');
  assert.ok(frames.length<180,'a full twelve-spell screen has bounded draw calls');
 }
 assert.equal(JSON.stringify([...g.world.entities]),before);assert.equal(random,0);
});
test('主动领域先绘制后景、再绘制目标、最后绘制前景；吸入变形不写回碰撞体',()=>{
 const{g,r}=fixture(),order=[],render=require('../src/render/active-cards'),original=render.effects;
 g.world.create({position:{x:195,y:300},collider:{radius:20},balloon:{type:'red',hp:1,baseX:195}});
 cards.effect(g,'black-hole',{x:190,y:300,life:5,age:.5});r.balloon=()=>order.push('target');r.hud=()=>{};r.sling=()=>{};
 render.effects=(r,g,layer)=>{order.push(layer);original(r,g,layer);};const before=JSON.stringify([...g.world.entities]);
 try{r.draw(g);}finally{render.effects=original;}
 assert.deepEqual(order,['back','target','front']);assert.equal(JSON.stringify([...g.world.entities]),before);
});
test('回响落雷使用同一条可辨识的路径，二次劈击不会随机偏离原痕',()=>{
 const{g,r,paths}=fixture();cards.effect(g,'echo-thunder',{x:195,y:320,life:1.4,age:.07});
 const f=g.world.query('activeEffect')[0][1].activeEffect;fx.effects(r,g,'front');const first=JSON.stringify(paths);paths.length=0;
 f.age=1.07;fx.effects(r,g,'front');assert.equal(JSON.stringify(paths),first);assert.ok(paths.length>30);
});
test('持续命中特效只保留有限短暂触点，退出后回收，不产生震动或音效洪泛',()=>{
 const{g}=fixture();for(let i=0;i<40;i++)g.world.create({position:{x:195,y:200+i*8},collider:{radius:20},balloon:{type:'red',hp:1000,xp:0,layered:false,baseX:195}});
 cards.effect(g,'thorn-root',{x:195,width:130,life:3,age:.6});let haptics=0,sounds=0;g.haptic=()=>haptics++;g.sound=()=>sounds++;
 cards.step(g,.01,damage);const f=g.world.query('activeEffect')[0][1].activeEffect;assert.equal(f.marks.length,6);
 for(const[id]of g.world.query('balloon'))g.world.destroy(id);
 cards.step(g,.4,damage);assert.equal(f.marks.length,0);assert.equal(haptics,0);assert.equal(sounds,0);
});
test('新增七种阵法完整绘在目标下面，渲染不改变阵法、实体位置或随机数',()=>{
 const logic=require('../src/game/card-expansion');
 for(const kind of logic.formations){
  const{g,r,frames}=fixture(),order=[];g.rng=()=>{throw Error('render used gameplay RNG');};
  g.world.create({position:{x:195,y:300},collider:{radius:21},balloon:{type:'red',hp:100,baseX:195}});
  cards.effect(g,kind,{x:195,y:320,life:3,age:.4,radius:118,visits:new Map(),drain:0});
  const original=r.art.frame;r.art.frame=(c,id,...args)=>{if(['formation_a','formation_b','rituals','energy','arcana','card_tall_fx'].includes(id))order.push('formation');return original(c,id,...args);};
  r.balloon=()=>order.push('target');r.hud=()=>{};r.sling=()=>{};
  const before=JSON.stringify([...g.world.entities]);r.draw(g);
  assert.ok(order.includes('formation'),kind);assert.ok(order.lastIndexOf('formation')<order.indexOf('target'),kind);assert.equal(JSON.stringify([...g.world.entities]),before);
 }
});
test('扇形牌堆只绘真实卡牌，不绘持牌手，接牌保持飞入且绘制不推进游戏',()=>{
 const{g,r,frames}=fixture(),hand=require('../src/render/active-cards');g.giveCard('heal-one');g.run.active.hand[0].age=1;
 hand.hand(r,g);assert.deepEqual(frames.map(f=>f.id),['card_art']);
 const card=g.run.active.hand[0],before=JSON.stringify(card);hand.hand(r,g);assert.equal(JSON.stringify(card),before);
 const settled=hand.poses(g)[0];assert.equal(settled.angle,0);card.age=.1;const receiving=hand.poses(g)[0];assert.ok(receiving.w<settled.w);assert.notEqual(receiving.y,settled.y);
 const packs=require('../src/config/art-packs');assert.ok(!packs.cards.includes('card_hand'));assert.ok(!require('../src/config/illustrations').card_hand);
});

test('一至四张牌按获取顺序扇形展开、约三分之二藏在屏幕下方，露出区域可准确选中并以上层优先',()=>{
 const hand=require('../src/render/active-cards');
 for(const height of[600,760,844,1100])for(let count=1;count<=4;count++){
  const{g,r}=fixture();g.resize(height,1.5);r.height=height;
  for(let i=0;i<count;i++){g.giveCard(['absolute-winter','leech-circle','stone-prison','trick-clown'][i]);g.run.active.hand[i].age=1;}
  g.run.handOffset=-95;
  const layout=hand.poses(g);assert.deepEqual(layout.map(p=>p.card.uid),g.run.active.hand.map(c=>c.uid));
  r.actions=[];hand.hand(r,g);
  for(const p of layout){
   for(const xx of[-p.w/2,p.w/2])for(const yy of[-p.h/2,p.h/2]){
    const x=p.x+xx*Math.cos(p.angle)-yy*Math.sin(p.angle),y=p.y+xx*Math.sin(p.angle)+yy*Math.cos(p.angle);
    assert.ok(x>=0&&x<=390&&y>=0,'fan stays horizontally inside stage');
   }
   const xx=-p.w/2+7,yy=-p.h/2+13,x=p.x+xx*Math.cos(p.angle)-yy*Math.sin(p.angle),y=p.y+xx*Math.sin(p.angle)+yy*Math.cos(p.angle);
   assert.equal(r.actionAt(x,y),'active:'+p.card.uid,'exposed left corner selects its own card');
  }
  const top=r.actions[0];assert.equal(r.actionAt(top.x+top.w/2,top.y+top.h/2),top.action);assert.ok(r.actions.every(a=>a.y+a.h<=height));assert.equal(r.actionAt(195,height+2),undefined,'hidden half cannot capture input');
  assert.equal(r.actionAt(389,height-1),undefined,'empty corner cannot select a rotated card');
 }
});

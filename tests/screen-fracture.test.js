const test=require('node:test'),assert=require('node:assert/strict');
const fracture=require('../src/game/screen-fracture'),{Game}=require('../src/game/game'),cards=require('../src/game/active-cards'),logic=require('../src/game/card-expansion');
const {segmentCircle}=require('../src/core/math');
test('屏幕裂纹从接触时刻按路径扩散，已揭露裂缝不缩放漂移，中心密外缘疏且有界',()=>{
 assert.equal(fracture.visible(.17).length,0);assert.equal(fracture.visible(fracture.contact).length,0);
 const early=fracture.visible(.24),late=fracture.visible(.7);assert.ok(early.length>0&&late.length>early.length);assert.ok(late.length<180);
 for(const s of early){const full=late.find(t=>t.id===s.id);assert.ok(full);assert.deepEqual(s.a,full.a);assert.ok(Math.hypot(s.b.x-s.a.x,s.b.y-s.a.y)<=Math.hypot(full.b.x-full.a.x,full.b.y-full.a.y)+1e-8);}
 const core=late.filter(s=>Math.hypot(s.a.x,s.a.y)<45),edge=late.filter(s=>Math.hypot(s.a.x,s.a.y)>100);assert.ok(core.length>edge.length*4);
 assert.ok(late.every(s=>Math.hypot(s.a.x,s.a.y)<220&&Math.hypot(s.b.x,s.b.y)<220));
 const pose=fracture.pose(1);assert.ok(pose.contact);assert.ok(pose.tip>pose.height*.45&&pose.tip<pose.height*.55);
});
test('尚未裂开的远端不提前伤害，实际碰撞与画出的传播末端使用同一网络',()=>{
 const g=new Game();g.reset();g.world.clear();const item=g.giveCard('shatter-sword');g.useCard(item.uid);
 const e=g.world.query('activeEffect')[0][1],origin=e.position,full=fracture.visible(1).find(s=>Math.hypot(s.b.x,s.b.y)>180),target={x:origin.x+full.b.x,y:origin.y+full.b.y};
 const id=g.world.create({position:target,collider:{radius:3},balloon:{hp:100,maxHp:100,layered:false}});let hits=0;
 const damage=(game,key)=>{assert.equal(key,id);hits++;};
 e.activeEffect.age=.17;logic.step(g,e,.01,damage,()=>{});assert.equal(hits,0);
 e.activeEffect.age=.25;e.activeEffect.tick=0;logic.step(g,e,.01,damage,()=>{});assert.equal(hits,0);
 e.activeEffect.age=.8;e.activeEffect.tick=0;assert.ok(logic.cracks(e).some(([a,b])=>segmentCircle(a,b,target,8)!==null));logic.step(g,e,.01,damage,()=>{});assert.equal(hits,1);
});

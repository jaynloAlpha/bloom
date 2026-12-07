const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),C=require('../src/game/active-cards'),{damage}=require('../src/game/systems');
const {poses}=require('../src/game/clown-formation'),{spawnBalloon}=require('../src/game/factory');
const fx=require('../src/render/card-expansion-fx'),{effects}=require('../src/render/active-card-fx');
const ctx=()=>new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}});
test('三个小丑盒子形成上下分明的三角，在边缘也不挤回横排或超出场地',()=>{
 const g=new Game();g.reset();for(const[x,y]of [[195,350],[0,60],[390,g.layout.dangerY]]){
  const p=poses(g,{position:{x,y},activeEffect:{age:1}});
  const area=Math.abs((p[1].x-p[0].x)*(p[2].y-p[0].y)-(p[2].x-p[0].x)*(p[1].y-p[0].y))/2;
  assert.ok(area>2500);assert.ok(p[0].y<Math.min(p[1].y,p[2].y)-60);assert.ok(p[1].x>p[0].x&&p[2].x<p[0].x);
  assert.ok(p.every(b=>b.x>=24&&b.x<=366&&b.y-29>0&&b.y+29<g.layout.dangerY));
 }
});
test('盒子绘制与实际飞镖从同一组三角位置发射，不是只改画面',()=>{
 const g=new Game();g.reset();g.world.clear();g.run.level=99;
 const key=spawnBalloon(g,190,150);g.world.get(key).balloon.hp=1000;
 const id=C.effect(g,'clown-boxes',{x:195,y:350,life:4}),e=g.world.get(id);e.activeEffect.age=1;C.step(g,.01,damage);
 const p=poses(g,e),shots=g.world.query('projectile');assert.equal(shots.length,3);
 assert.deepEqual(shots.map(([,s])=>s.position),p.map(b=>b.muzzle));
 const draws=[];fx.draw({ctx:ctx()},g,e,'front',(...a)=>draws.push(a),()=>{});
 assert.deepEqual(draws.filter(a=>a[1]==='rituals').map(a=>({x:a[3],y:a[4]})),p.map(({x,y})=>({x,y})));
});
test('刺剑剑气始终朝上直刺，帧之间不转向、不横扫，剑尖与攻击前沿对齐',()=>{
 const g=new Game();g.reset();g.world.clear();C.effect(g,'wind-cut',{x:195,y:350,width:65,speed:620,life:2});
 const e=g.world.query('activeEffect')[0][1],turns=[],draws=[];
 const c=ctx();c.rotate=a=>turns.push(a);const r={ctx:c,vfxDense:false,art:{ready:()=>true,frame(c,sheet,index,x,y,w,h,pivot){draws.push({sheet,index,w,h,pivot});}}};
 for(const age of [.1,.22,.45,.8]){e.activeEffect.age=age;effects(r,g,'front');}
 assert.ok(turns.every(a=>a===0));assert.equal(draws.length,4);assert.ok(draws.every(d=>d.sheet==='card_tall_fx'&&d.index===11&&d.h>d.w*2&&d.pivot.y===0));
});
test('古剑阵单次突刺锁定方向，绘制方向与实际命中线一致且仍处于气球下层',()=>{
 const g=new Game();g.reset();g.world.clear();g.run.level=99;
 const cast=require('../src/game/card-expansion'),formation=require('../src/game/sword-formation');
 cast.cast(g,'ancient-swords',195,350);const e=g.world.query('activeEffect')[0][1],f=e.activeEffect;
 f.age=.25;const a=formation.pose(f.age,f.radius).angle;
 assert.equal(formation.pose(.27,f.radius).angle,a);assert.notEqual(formation.pose(.45,f.radius).angle,a);
 const hits=[],on=spawnBalloon(g,195+Math.cos(a)*85,350+Math.sin(a)*85),off=spawnBalloon(g,195-Math.sin(a)*85,350+Math.cos(a)*85);
 cast.step(g,e,0,(game,id)=>hits.push(id),()=>{});assert.ok(hits.includes(on));assert.ok(!hits.includes(off));
 const turns=[],draws=[],c=ctx();c.rotate=v=>turns.push(v);const r={ctx:c,vfxDense:true,art:{ready:()=>true,frame(c,sheet,index){draws.push({sheet,index});}}};
 fx.draw(r,g,e,'back',()=>{},()=>{});assert.ok(turns.includes(a+Math.PI/2));assert.ok(turns.includes(a+Math.PI*1.5));assert.deepEqual(draws,[{sheet:'formation_a',index:2},{sheet:'formation_a',index:3},{sheet:'card_tall_fx',index:11},{sheet:'card_tall_fx',index:11}]);
 draws.length=0;fx.draw(r,g,e,'front',()=>{},()=>{});assert.equal(draws.length,0);
});
test('忍者剑气沿真实来弹方向定向，普通与密集模式都不走风纹或弧线分支',()=>{
 const g=new Game();g.reset();g.world.clear();g.run.level=99;const target=spawnBalloon(g,195,250);g.world.get(target).balloon.hp=1000;
 const systems=require('../src/game/systems'),velocity={x:600,y:0};
 g.world.create({position:{x:120,y:250},velocity,collider:{radius:6},projectile:{damage:1,remaining:1,bounce:0,blast:0,build:{ninja:1},age:0,hit:new Set(),proc:{remaining:0,fieldReady:false}}});
 systems.projectileSystem(g,.12);
 const heading=Math.atan2(velocity.y,velocity.x)+Math.PI/2;
 const e=g.world.query('pulse').find(([,e])=>e.pulse.kind==='slash')[1];assert.equal(e.pulse.angle,heading);
 e.pulse.life=e.pulse.total-.11;const before=JSON.stringify(e);
 for(const dense of[false,true]){const turns=[],draws=[],c=ctx();c.rotate=a=>turns.push(a);c.quadraticCurveTo=()=>{throw Error('curved energy');};c.bezierCurveTo=c.quadraticCurveTo;
  const r={ctx:c,vfxDense:dense,art:{ready:()=>true,frame(c,sheet,index){draws.push({sheet,index});}}};
  require('../src/render/vfx-impact').impact(r,e);assert.deepEqual(turns,[heading]);assert.deepEqual(draws,[{sheet:'card_tall_fx',index:11}]);assert.equal(JSON.stringify(e),before);
 }
});
test('剑气素材尚未就绪时仍退化为直线尖芒，消散后停止绘制',()=>{
 const c=ctx(),calls=[];c.moveTo=(...p)=>calls.push(p);c.lineTo=(...p)=>calls.push(p);c.quadraticCurveTo=()=>{throw Error('curve');};
 const r={ctx:c,vfxDense:true,art:{ready:()=>false}},beam=require('../src/render/thrust-energy');
 beam.impact(r,{position:{x:0,y:0},pulse:{radius:25,life:.2,total:.3}});assert.equal(calls.length,3);assert.ok(calls[0][1]<calls[1][1]);
 calls.length=0;beam.impact(r,{position:{x:0,y:0},pulse:{radius:25,life:0,total:.3}});assert.equal(calls.length,0);
});

const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),scene=require('../src/game/scenery-director');
const {profiles,wheel}=require('../src/config/scenery'),moving=require('../src/render/moving-stage');
const {Renderer}=require('../src/render/renderer');
function game(){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.spawnIn=9999;g.run.nextBossAt=9999;return g;}
test('背景共用战斗节奏，压力加速、喘息放缓，预警/Boss/回场具有优先级',()=>{
 const g=game();for(const [time,phase]of [[3,'intro'],[18,'flow'],[32,'pressure'],[46,'breathe'],[55,'rise']]){g.run.time=time;assert.equal(scene.phase(g),phase);}
 g.run.bossWarning=true;assert.equal(scene.phase(g),'warning');const id=g.world.create({boss:{kind:'swimming-bear'}});assert.equal(scene.phase(g),'boss');
 g.world.destroy(id);g.run.bossWarning=false;g.run.recoveryUntil=60;assert.equal(scene.phase(g),'recovery');
 assert.ok(profiles.pressure.wheel>profiles.flow.wheel&&profiles.breathe.wheel<profiles.flow.wheel);assert.ok(profiles.warning.wheel<profiles.breathe.wheel);
});
test('背景参数平滑过渡，长期进入暮色，暂停/选卡/后台冻结且重开恢复白天',()=>{
 const g=game(),s=g.run.scenery;g.run.time=32;scene.step(g,.05);assert.ok(s.wheel>profiles.intro.wheel&&s.wheel<profiles.pressure.wheel);
 g.run.time=630;for(let i=0;i<960;i++)scene.step(g,1/120);assert.ok(s.dusk>.99&&s.age>8);const angle=s.wheelAngle;
 for(const mode of ['paused','upgrade']){g.mode=mode;const before=JSON.stringify(s);g.update(.05);assert.equal(JSON.stringify(s),before);}
 g.mode='running';g.suspended=true;g.update(.05);assert.equal(s.wheelAngle,angle);g.suspended=false;g.update(.05);assert.notEqual(s.wheelAngle,angle);
 g.reset();assert.equal(g.run.scenery.dusk,0);assert.equal(g.run.scenery.age,0);
});
test('背景绘画不改变玩法状态或随机数，暂停时反复绘制保持同一动画姿态',()=>{
 let rng=0;const g=game();g.rng=()=>{rng++;return .5;};g.run.time=32;for(let i=0;i<120;i++)scene.step(g,1/120);g.pause();
 const calls=[],ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}}),r={ctx,height:844,time:12,art:{ready:()=>true,frame(...args){calls.push(args.slice(1));}}};
 const before=JSON.stringify([...g.world.entities])+JSON.stringify(g.run);moving.background(r,g);moving.foreground(r,g);const first=JSON.stringify(calls);calls.length=0;r.time=20;moving.background(r,g);moving.foreground(r,g);
 assert.equal(JSON.stringify(calls),first);assert.equal(JSON.stringify([...g.world.entities])+JSON.stringify(g.run),before);assert.equal(rng,0);
});
test('轮盘旋转时吊舱保持直立并沿同一椭圆轨道运动，前景光只裁切边缘',()=>{
 const draws=[],stack=[];let angle=0;const ctx=new Proxy({globalAlpha:1,save(){stack.push(angle);},restore(){angle=stack.pop();},rotate(a){angle+=a;}},{get:(o,k)=>k in o?o[k]:()=>{}});
 const r={ctx,height:844,art:{frame(c,sheet,index,x,y){draws.push({index,x,y,angle});}}};moving.wheel(r,{wheelAngle:1.2,dusk:.5});
 assert.equal(draws.filter(d=>d.index===5).length,wheel.cabins);assert.equal(draws.find(d=>d.index===4).angle,1.2);assert.ok(draws.filter(d=>d.index===5).every(d=>d.angle===0));
 for(const d of draws.filter(d=>d.index===5)){const radius=((d.x-wheel.x*390)/wheel.rx)**2+((d.y-wheel.y*844)/(wheel.ry*844))**2;assert.ok(Math.abs(radius-1)<1e-9);}
 const clips=[];ctx.rect=(...args)=>clips.push(args);r.art.ready=()=>true;r.time=0;moving.foreground(r,game());assert.deepEqual(clips,[],'theme props stay in the background instead of adding unrelated foreground lamps');
});
test('钟楼星光纹理仅初始化一次，窗口缩放后重新匹配天空渐变坐标',()=>{
 let layers=0,gradients=0,blits=0;
 const ctx=new Proxy({globalAlpha:1,drawImage(){blits++;},createLinearGradient(){gradients++;return{addColorStop(){}};}},{get:(o,k)=>k in o?o[k]:()=>{}});
 const r={ctx,height:844,time:0,scale:1,offsetX:0,offsetY:0,info:{dpr:2},createLayer(){layers++;return{getContext(){return{createRadialGradient(){return{addColorStop(){}};},fillRect(){}};}};},art:{ready:()=>true,frame(){}}};
 const g=game();g.run.time=32;g.run.scenery.chapter=3;for(let i=0;i<360;i++)scene.step(g,1/120);
 moving.background(r,g);const firstLayers=layers,firstGradients=gradients;for(let i=0;i<10;i++)moving.background(r,g);
 assert.equal(layers,firstLayers);assert.ok(layers<=3&&blits>10);assert.equal(gradients,firstGradients);
 r.scale=1.5;r.offsetX=60;moving.background(r,g);assert.ok(gradients>firstGradients);assert.equal(layers,firstLayers);
});

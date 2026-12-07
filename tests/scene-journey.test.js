const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),scene=require('../src/game/scenery-director'),cfg=require('../src/config/scenery');
const journey=require('../src/render/scene-journey'),{Renderer}=require('../src/render/renderer');
function game(){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.spawnIn=g.run.nextBossAt=9999;return g;}
test('临近Boss与击败进度逐步预示下一场，资源未就绪不显露未来场景',()=>{
 const g=game();g.run.nextBossAt=72;g.run.time=30;scene.step(g,.05);assert.equal(g.run.scenery.hint,0);
 g.run.time=65;for(let i=0;i<120;i++)scene.step(g,1/120);const before=g.run.scenery.hint;assert.ok(before>.1&&before<1);
 g.run.time=71.99;for(let i=0;i<600;i++)scene.step(g,1/120);const warning=g.run.scenery.hint;
 const id=g.world.create({boss:{kind:'giraffe',hp:100,maxHp:100}});for(let i=0;i<120;i++)scene.step(g,1/120);assert.ok(g.run.scenery.hint>=warning,'boss entrance must not retreat from the destination');
 g.world.get(id).boss.hp=10;for(let i=0;i<120;i++)scene.step(g,1/120);assert.ok(g.run.scenery.hint>before);
 g.sceneArtReady=false;for(let i=0;i<1200;i++)scene.step(g,1/120);assert.ok(g.run.scenery.hint<.001);
});
test('远景先到、地面后到，蒙版逐点单调变化，没有全画面叠影或结束时跳变',()=>{
 const m={preview:false,initial:.13,progress:0},last=Array(21).fill(0);
 for(let frame=0;frame<=120;frame++){
  m.progress=scene.smooth(frame/120);
  for(let y=0;y<=20;y++){const alpha=journey.maskAlpha(m,y/20);assert.ok(alpha>=last[y]-1e-10&&alpha>=0&&alpha<=1);last[y]=alpha;}
 }
 assert.ok(last.every(a=>a===1));m.progress=.5;assert.ok(journey.maskAlpha(m,.1)>.99&&journey.maskAlpha(m,.9)<.01);
 assert.equal(journey.maskAlpha({preview:true,initial:.14,progress:0},1),0);
});
test('十五个Boss场景共享7.2秒渐变曲线，两端平滑且中途不提前跳章节',()=>{
 for(let chapter=0;chapter<15;chapter++){
  const g=game();g.run.scenery.chapter=chapter;g.run.scenery.pending=(chapter+1)%15;scene.transitionStep(g,0);
  const t=g.run.scenery.transition;assert.equal(t.kind,'dissolve');assert.equal(t.total,7.2);assert.equal(scene.mix(g.run.scenery).progress,0);
  scene.transitionStep(g,t.total/2);assert.equal(g.run.scenery.chapter,chapter);assert.equal(scene.mix(g.run.scenery).progress,.5);
  scene.transitionStep(g,t.total/2);assert.equal(g.run.scenery.chapter,(chapter+1)%15);assert.equal(g.run.scenery.transition,null);
 }
});
test('手机和平板切景期间仍绘出HUD和弹弓，没有整屏幕布绘制层',()=>{
 for(const[width,height,top,bottom]of [[390,844,54,34],[1180,820,48,20]]){
  const records=[],stack=[];let clip=false;
  const c=new Proxy({globalAlpha:1,save(){stack.push(clip);},restore(){clip=stack.pop();},clip(){clip=true;},setTransform(...a){records.push({type:'transform',a,clip});},fillRect(...a){records.push({type:'fill',a,clip});}}, {get:(o,k)=>k in o?o[k]:()=>{}});
  const r=new Renderer({getContext:()=>c});r.resize({width,height,top,bottom,dpr:1});r.art={state:'ready',ready:()=>false,frame(){}};
  const g=game();g.resize(r.height);g.run.scenery.transition={kind:'dissolve',from:1,to:2,age:3,total:7.2,initial:.12};
  r.hud=()=>records.push({type:'hud'});r.sling=()=>records.push({type:'sling'});r.draw(g);
  assert.ok(records.some(e=>e.type==='hud')&&records.some(e=>e.type==='sling'));
  assert.equal(records.filter(e=>e.type==='transform').length,1,'no full-viewport curtain pass');
  assert.equal(stack.length,0,'save/restore balanced');
 }
});
test('柔和换景绘制不改游戏状态与随机流，蒙版复用且不逐帧申请画布',()=>{
 let layers=0,rng=0,gradients=0;const g=game();g.rng=()=>{rng++;return .5;};g.run.scenery.transition={kind:'dissolve',from:0,to:1,age:3,total:7.2,initial:.12};
 const ctx=()=>new Proxy({globalAlpha:1,createLinearGradient(){gradients++;return{addColorStop(){}};}},{get:(o,k)=>k in o?o[k]:()=>{}});
 const c=ctx(),r={ctx:c,height:844,art:{ready:()=>true,frame(){}},createLayer(){layers++;return{width:0,height:0,getContext:()=>ctx()};}};
 const before=JSON.stringify(g.run);for(let i=0;i<10;i++)journey.background(r,g,g.run.scenery);assert.equal(layers,1);assert.equal(JSON.stringify(g.run),before);assert.equal(rng,0);
 g.run.scenery.transition=null;g.run.scenery.hint=.8;journey.background(r,g,g.run.scenery);const cached=gradients;
 for(let i=0;i<20;i++)journey.background(r,g,g.run.scenery);assert.equal(gradients,cached,'stable anticipation reuses its mask');
 assert.equal(layers,1);
});

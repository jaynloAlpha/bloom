const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),S=require('../src/game/systems'),E=require('../src/game/elements'),C=require('../src/game/depth-combat'),F=require('../src/game/factory');
const visuals=require('../src/config/fusion-visuals'),art=require('../src/render/fusion-art');
function game(){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.run.level=9999;g.run.spawnIn=g.run.nextBossAt=1e6;return g;}
function ball(g,hp=100,x=195){return g.world.create({position:{x,y:300},collider:{radius:20},balloon:{type:'stone',hp,maxHp:hp,layered:false,baseX:x,age:0}});}
function shot(build={corrode:1},damage=1){return{damage,build,charge:1,cast:{fieldReady:true,id:1},proc:{remaining:8,fieldReady:true}};}
function tick(g,seconds){for(let n=0;n<Math.round(seconds*100);n++)E.step(g,.01,S.damage,()=>{});}
test('基础酸蚀不等剥壳也能伤害厚球；单次剂量有限、三层封顶、次级传播不续酸',()=>{
 const g=game(),id=ball(g),e=g.world.get(id);E.hit(g,id,shot(),S.damage,()=>{});
 assert.equal(e.balloon.hp,99);tick(g,.49);assert.equal(e.balloon.hp,99);
 tick(g,.02);assert.ok(Math.abs(e.balloon.hp-98.82)<1e-8);assert.ok(e.status.corrodeFlash>0);
 tick(g,3.5);assert.ok(Math.abs(e.balloon.hp-98.46)<1e-8);
 const h=game(),other=ball(h),t=h.world.get(other);for(let i=0;i<8;i++)C.mark(t,shot());
 assert.equal(t.status.corrodeStacks,3);assert.ok(Math.abs(t.status.corrodeFuel-1.62)<1e-8);
 for(let i=0;i<10;i++)C.mark(t,{...shot(),secondary:true});assert.ok(Math.abs(t.status.corrodeFuel-1.62)<1e-8);
 tick(h,3);assert.ok(Math.abs(t.balloon.hp-98.38)<1e-8);
 const k=game(),third=ball(k);C.mark(k.world.get(third),{...shot(),secondary:true});tick(k,3);assert.equal(k.world.get(third).balloon.hp,100);
});
test('酸蚀不能复制分裂剂量；冻蚀暂停侵蚀并在实际解冻时播放融合反应',()=>{
 const g=game(),id=ball(g),e=g.world.get(id),p=shot({corrode:1,ice:1,freeze:1,cryocorrode:1});E.hit(g,id,p,S.damage,()=>{});
 const child=C.splitStatus(e.status);for(const k of ['corrodeSource','corrodePower','corrodeFuel','corrodeTick'])assert.ok(!(k in child));
 const before=e.balloon.hp;tick(g,.7);assert.equal(e.balloon.hp,before);
 tick(g,.22);assert.ok(e.balloon.hp<before);assert.ok(g.world.query('pulse').some(([,e])=>e.pulse.kind==='fusion:cryocorrode'));
 const h=game(),a=ball(h);E.hit(h,a,shot(),S.damage,()=>{});const hp=h.world.get(a).balloon.hp;h.pause();for(let i=0;i<120;i++)h.update(1/60);assert.equal(h.world.get(a).balloon.hp,hp);
});
test('酸焰与电解由真实传蚀和传导触发；融合反馈有总容量且不震屏',()=>{
 const g=game(),a=ball(g,1),b=ball(g,100,220);E.hit(g,a,shot({corrode:1,fire:1,acidfire:1}),S.damage,()=>{});E.step(g,0,S.damage,()=>{});
 assert.ok(g.world.get(b).status.burn>0);assert.ok(g.world.query('pulse').some(([,e])=>e.pulse.kind==='fusion:acidfire'));
 const h=game(),c=ball(h),d=ball(h,100,220),p=shot({corrode:1,electric:1,electrolysis:1});C.mark(h.world.get(c),p);C.onChain(h,c,d,p);
 assert.ok(h.world.query('pulse').some(([,e])=>e.pulse.kind==='fusion:electrolysis'));
 for(let i=0;i<300;i++)require('../src/game/fusion-feedback').emit(h,'electrolysis',{x:i*30,y:300},{x:220,y:320});
 assert.ok(h.world.query('pulse').length<=require('../src/config/game').limits.pulses);assert.equal(h.hitFeedback,false);
});
test('有节拍的千刃、陨星、蓄星只在真实发射上变形；次级星击不进入主命中链',()=>{
 const g=game();g.run.build={ninja:1,wind:1,thousand:1};
 const fire=()=>{g.run.cooldown=0;F.shoot(g,{x:0,y:80});const list=g.world.query('projectile').map(([,e])=>e);g.world.clear();return list;};
 const first=fire(),second=fire(),third=fire();assert.ok(first.every(e=>!e.appearance.fusion));assert.ok(second.every(e=>!e.appearance.fusion));assert.equal(third.filter(e=>e.appearance.fusion==='thousand').length,2);
 const m=game();m.run.build={mage:1,fire:1,meteor:1};F.shoot(m,{x:0,y:80});assert.ok(m.world.query('projectile').every(([,e])=>!e.projectile.meteor));m.world.clear();m.run.shots=2;m.run.cooldown=0;F.shoot(m,{x:0,y:80});assert.equal(m.world.query('projectile').filter(([,e])=>e.projectile.meteor&&e.appearance.meteor).length,1);
 const h=game();h.run.build={mage:1,starvault:1};h.run.stars=2;require('../src/game/abilities').releaseStars(h,1);
 assert.equal(h.world.query('projectile').length,2);for(const[,e]of h.world.query('projectile')){assert.equal(e.appearance.fusion,'starvault');assert.equal(e.projectile.secondary,true);}
});
test('16种融合都有独立绘画行，场域在球下；渲染只读且资源缺失可退回原画',()=>{
 const sheets=require('../src/config/illustrations'),calls=[],c=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}});
 for(const key of ['fusion_fx','fusion_legacy']){
  const cells=sheets[key].frames.map(f=>f.rect);
  for(let i=0;i<cells.length;i++)for(let j=i+1;j<cells.length;j++){
   const a=cells[i],b=cells[j];assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,key+' cells overlap '+i+','+j);
  }
 }
 const r={ctx:c,time:.5,art:{ready:()=>true,frame(ctx,sheet,frame,...rest){calls.push({sheet,frame,rest});}},vfxDense:false};
 assert.equal(Object.keys(visuals).length,16);
 for(const[id,s]of Object.entries(visuals)){
  const key=s.sheet||'fusion_fx';assert.equal(sheets[key].frames.length,32);
  const e={position:{x:195,y:300},pulse:{kind:'fusion:'+id,radius:24,life:.3,total:.52,to:{x:250,y:320}}},snapshot=JSON.stringify(e);
  assert.ok(art.impact(r,e),id);assert.equal(JSON.stringify(e),snapshot);
  assert.ok(calls.some(c=>c.sheet===key&&Math.floor(c.frame/4)===s.row));
 }
 for(const kind of ['miasma','lavastone','icewall','sandstorm','thunderstorm']){
  const e={position:{x:195,y:300},field:{kind:kind==='lavastone'?'lava':kind,root:kind==='miasma'?'corrosion':'stone',build:{[kind]:1},radius:45,age:.5,life:1,fuel:1}};
  const n=calls.length;assert.ok(art.field(r,e,'front'));assert.equal(calls.length,n);assert.ok(art.field(r,e,'back'));
 }
 assert.equal(art.projectile({...r,art:{ready:()=>false}},6,{acidfire:1},.5,{}),false);
});

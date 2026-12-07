const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const sheets=require('../src/config/illustrations');
const {IllustrationAtlas}=require('../src/render/illustration-atlas');
const {Renderer}=require('../src/render/renderer');
const {Game}=require('../src/game/game');
const {drawGiraffe}=require('../src/render/giraffe-art');
const geometry=require('../src/game/boss-geometry');
const painted=require('../src/render/painted-art');
function finish(images){for(const image of images)image.onload();}
function fixture(){const images=[];const atlas=new IllustrationAtlas(()=>{const image={};images.push(image);return image;});atlas.ensure(Object.keys(sheets));return{atlas,images};}
function context(calls=[]){return new Proxy({globalAlpha:1,drawImage:(...args)=>calls.push(args)}, {get:(o,k)=>k in o?o[k]:()=>{}});}

test('生产绘画图集与裁切元数据一致，整帧角色锚点和判定轨迹有界',()=>{
  assert.equal(Object.keys(sheets).length,31+Object.keys(require('../src/config/illustrations-v19')).length+Object.keys(require('../src/config/illustrations-v23')).length+14+5+17+4+Object.keys(require('../src/config/boss-summon-art-v37')).length+4);
  for(const [id,m]of Object.entries(sheets)){
    const b=fs.readFileSync(path.join(__dirname,'..',m.image));
    if(m.image.endsWith('.jpg')){
      assert.equal(b.readUInt16BE(0),0xFFD8);let offset=2,dimensions;
      while(offset<b.length){const marker=b[offset+1],size=b.readUInt16BE(offset+2);if([0xC0,0xC1,0xC2].includes(marker)){dimensions={height:b.readUInt16BE(offset+5),width:b.readUInt16BE(offset+7)};break;}offset+=size+2;}
      assert.deepEqual(dimensions,{width:m.width,height:m.height});
    }else{
      assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');
      assert.equal(b.readUInt32BE(16),m.width);assert.equal(b.readUInt32BE(20),m.height);
      assert.ok([2,3,6].includes(b[25]));
    }
    for(const f of m.frames||[]){
      if(f.rect){const r=f.rect;assert.ok(r.w>2&&r.h>2&&r.x>=0&&r.y>=0&&r.x+r.w<=m.width+.01&&r.y+r.h<=m.height+.01,id);}
      if(f.pivot)assert.ok(f.pivot.x>=0&&f.pivot.x<=1&&f.pivot.y>=0&&f.pivot.y<=1,id);
      if(f.neck){assert.equal(f.neck.length,17);assert.deepEqual(f.neck[0],{x:0,y:0});assert.deepEqual(f.neck.at(-1),f.head);}
    }
  }
  assert.ok(sheets.balloons.frames[12].rect.y>1000);
  assert.equal(sheets.status.frames[8].rect.y,660);
  assert.equal(sheets.status.frames[12].rect.y,966);
});

test('分包准备完才创建图片，失败门禁和重试不会被旧请求覆盖',async()=>{
  const pending=[],images=[];
  const atlas=new IllustrationAtlas(()=>{const image={};images.push(image);return image;},()=>new Promise(resolve=>pending.push(resolve)));
  assert.equal(images.length,0);pending.splice(0).forEach(resolve=>resolve());await Promise.resolve();
  assert.equal(images.length,2);assert.equal(atlas.state,'loading');
  const old=images[0];old.onerror();assert.equal(atlas.state,'error');atlas.retry();old.onload();assert.equal(atlas.loaded,0);
  for(let step=0;step<20;step++){pending.splice(0).forEach(resolve=>resolve());await Promise.resolve();finish(images);}
  assert.equal(atlas.state,'ready');assert.equal(atlas.loaded,6,'only boot art is decoded');
  assert.equal(atlas.ready('giraffe_idle'),false);
  const calls=[],c=context(calls);assert.equal(atlas.frame(c,'stage',0,195,220,180),true);assert.equal(calls.length,1);
  assert.equal(atlas.frame(c,'giraffe_idle',NaN,0,0,10),false);
});

test('加载和错误页面不能开始游戏，就绪后才开放开始按钮',()=>{
  const images=[],r=new Renderer({getContext:()=>context()},null,()=>{const i={};images.push(i);return i;});
  const g=new Game();r.resize({width:390,height:844,dpr:1});r.draw(g);
  assert.ok(!r.actions.some(a=>a.action==='start'));
  images[0].onerror();r.draw(g);assert.ok(r.actions.some(a=>a.action==='art-retry'));
  r.art.retry();finish(images);r.draw(g);assert.ok(r.actions.some(a=>a.action==='start'));
});

test('长颈鹿主体与高速残影均采样完整角色，身体固定锚点并共享颈部判定',()=>{
  const {atlas,images}=fixture();finish(images);const calls=[],c=context(calls);
  for(let i=0;i<16;i++){
    const e={position:{x:195,y:227},collider:{radius:50},boss:{kind:'giraffe',phase:'neck-spin',neckAngle:Math.PI/2+(i+.1)/16*Math.PI*2,artScale:1}};
    calls.length=0;drawGiraffe({art:atlas,ctx:c},e);assert.equal(calls.length,1);
    const f=sheets.giraffe_spin.frames[i],draw=calls[0];assert.equal(draw[0],atlas.entries.giraffe_spin.image);
    assert.ok(Math.abs(draw[5]+draw[7]*f.pivot.x-e.position.x)<.001);
    assert.ok(Math.abs(draw[6]+draw[8]*f.pivot.y-e.position.y)<.001);
    const neck=geometry.neckPoints(e);assert.deepEqual(neck[0],e.position);
    assert.deepEqual(neck.at(-1),geometry.head(e));
  }
  const e={position:{x:195,y:227},boss:{kind:'giraffe',phase:'idle',age:0}};
  assert.ok(geometry.head(e).y>e.position.y+80,'idle head hangs well below the small torso');
  e.boss={kind:'giraffe',phase:'neck-spin',neckAngle:2,spinAge:1};calls.length=0;drawGiraffe({art:atlas,ctx:c},e);
  assert.equal(calls.length,3);assert.ok(calls.every(args=>args[0]===atlas.entries.giraffe_spin.image));
});

test('风火冰电与领域使用绘画图集，空构筑使用手绘弹丸且不提前出现元素装饰',()=>{
  const {atlas,images}=fixture();finish(images);const calls=[],r={art:atlas,ctx:context(calls),time:.35,vfxTier:0};
  painted.projectile(r,100,300,6,{},.35,{},[]);
  assert.equal(calls.length,0,'plain marble uses ink paths, not a balloon face');
  for(const kind of ['wind','fire','ice','electric','arcane','pop','steam','ward']){
    const before=calls.length;assert.ok(painted.impact(r,{position:{x:100,y:200},pulse:{kind,radius:24,life:.25,total:.4}}));assert.ok(calls.length>before,kind);
  }
  for(const kind of ['tornado','inferno','firestorm']){
    const before=calls.length;painted.field(r,{position:{x:100,y:200},field:{kind,radius:60,age:.5,life:1,total:2}},'back');assert.ok(calls.length>before);
  }
});

test('生产绘画渲染不使用玩法随机数，暂停冻结播放时钟',()=>{
  let rng=0;const g=new Game({rng:()=>{rng++;return .5;}});g.reset();
  const images=[],r=new Renderer({getContext:()=>context()},null,()=>{const i={};images.push(i);return i;});finish(images);r.resize({width:390,height:844,dpr:1});
  const before=rng;r.draw(g,.02);assert.equal(rng,before);g.pause();const time=r.time;r.draw(g,.04);assert.equal(r.time,time);
  assert.equal(Object.keys(r.fx.entries).length,0,'legacy gold-ring textures are not loaded');
});

test('裁切坐标只准备一次，复用时保持显式锚点和 sourceScale 的精确绘制范围',()=>{
 const {atlas,images}=fixture();finish(images);const calls=[],c=context(calls),entry=atlas.entries.giraffe_spin,table=entry.samples;
 for(let i=0;i<24;i++)atlas.frame(c,'giraffe_spin',i,180,220,160,190);
 assert.equal(entry.samples,table);const rect=entry.spec.frames[0].rect,pivot=entry.spec.frames[0].pivot,w=entry.spec.frameWidth||entry.spec.width/entry.spec.cols,h=entry.spec.frameHeight||entry.spec.height/entry.spec.rows;
 assert.deepEqual(calls[0].slice(1),[rect.x+1,rect.y+1,rect.w-2,rect.h-2,180-160*rect.w/w*pivot.x,220-190*rect.h/h*pivot.y,160*rect.w/w,190*rect.h/h]);
 calls.length=0;atlas.frame(c,'lobby_motion',48,100,200,60,80,{x:.2,y:1});assert.deepEqual(calls[0].slice(5),[88,120,60,80]);
 assert.equal(atlas.snapshot().drawCalls,25);assert.ok(atlas.snapshot().estimatedDecodedMiB>=31.25);
});

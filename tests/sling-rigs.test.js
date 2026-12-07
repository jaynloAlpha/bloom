const test=require('node:test'),assert=require('node:assert/strict'),{Game}=require('../src/game/game'),rig=require('../src/config/sling-rigs'),{slingPose}=require('../src/render/painted-sling'),hand=require('../src/render/active-cards'),character=require('../src/render/sling-character');
const area=p=>Math.abs(p.reduce((n,a,i)=>{const b=p[(i+1)%p.length];return n+a.x*b.y-a.y*b.x;},0))/2;
test('握持层只采样独立透明手套，不带入旧弓木柄',()=>{
 const frames=[],ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{if(k==='drawImage')throw Error('Old sling pixels must not be copied');}}),r={ctx,art:{ready:id=>id==='sling_glove',frame(c,id){frames.push(id);return true;}}};character.hand(r);assert.deepEqual(frames,['sling_glove']);
});
test('十款弓用各自图像绑点，同一变换驱动弓、绑带与皮筋端点',()=>{
 const ids=require('../src/config/collection').skins.map(s=>s.id);assert.equal(new Set(ids.map(id=>JSON.stringify([rig.get(id).left,rig.get(id).right]))).size,10);
 for(const height of [600,844,1100])for(const id of ids)for(const aim of [null,{x:-60,y:65},{x:60,y:65}]){const g=new Game();g.reset();g.resize(height,1.5);g.run.skin=id;g.aim=aim;const p=slingPose(g,.2),uv=rig.get(id);for(const side of ['left','right']){const l=rig.point(uv[side]),x=p.grip.x+l.x*p.sx*Math.cos(p.angle)-l.y*p.sy*Math.sin(p.angle),y=p.grip.y+l.x*p.sx*Math.sin(p.angle)+l.y*p.sy*Math.cos(p.angle);assert.ok(Math.hypot(x-p[side].x,y-p[side].y)<1e-8);assert.ok(p[side].x>20&&p[side].x<370);}}
});

test('十款皮肤各安全区的静止球托位于绑点中点，拉弓从绷直位置连续位移',()=>{
 const g=new Game();g.reset();
 for(const height of[600,844,1100])for(const inset of[0,20,34])for(const id of Object.keys(rig.rigs)){
  g.resize(height,1.5);g.run.skin=id;g.aim=null;const p=slingPose(g,.2,inset);
  assert.ok(Math.abs(p.pouch.x-(p.left.x+p.right.x)/2)<1e-8);assert.ok(Math.abs(p.pouch.y-(p.left.y+p.right.y)/2)<1e-8);
  g.aim={x:30,y:60};const drawn=slingPose(g,.2,inset);assert.ok(Math.abs(drawn.pouch.x-drawn.rest.x-20)<1e-8);assert.ok(Math.abs(drawn.pouch.y-drawn.rest.y-40)<1e-8);
 }
});
test('保留原画表情，只整体下移，不接柄、不拉伸柄、不添加手臂',()=>{
 assert.equal(character.eyes,undefined);assert.equal(character.gaze,undefined);assert.equal(character.handle,undefined);assert.equal(character.arm,undefined);assert.equal(rig.handles,undefined);assert.ok(Object.values(rig.rigs).every(v=>!('eyes' in v)));
 const g=new Game();g.reset();g.rng=()=>{throw Error('Render RNG');};const ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}}),r={ctx,circle(){},art:{ready:()=>false},box(){},line(){}};const before=JSON.stringify(g.run);
 for(const id of Object.keys(rig.rigs)){g.run.skin=id;const a=slingPose(g,.2,0),b=slingPose(g,.2,34);assert.equal(b.grip.y-a.grip.y,34);assert.equal(b.left.y-a.left.y,34);assert.equal(b.right.y-a.right.y,34);assert.equal(b.sx,a.sx);assert.equal(b.sy,a.sy);assert.equal(b.grip.y,g.layout.height+46);character.ties(r,id);character.hand(r);}g.run.skin=JSON.parse(before).skin;assert.equal(JSON.stringify(g.run),before);
});
test('一至四张牌在真实屏幕底边只露约三分之一，旋转热区只覆盖可见多边形',()=>{
 for(const height of [600,844,1100])for(const inset of [0,20,34])for(let n=1;n<=4;n++){const g=new Game();g.reset();g.resize(height);for(let i=0;i<n;i++){const card=g.giveCard('absolute-winter');card.age=1;}for(const p of hand.poses(g,inset)){const edge=height+inset,visible=hand.visiblePolygon(p.x,p.y,p.w,p.h,p.angle,edge),ratio=area(visible)/(p.w*p.h);assert.ok(ratio>.28&&ratio<=.34);assert.ok(visible.every(v=>v.y<=edge));assert.ok(p.y>=edge);}}
});

const test=require('node:test'),assert=require('node:assert/strict');
const material=require('../src/render/energy-material'),painted=require('../src/render/painted-art');
function fixture(dense=false){
 const stack=[],calls=[],counter={layers:0,gradients:0,reads:0};
 const c={globalAlpha:1,globalCompositeOperation:'source-over',save(){stack.push([this.globalAlpha,this.globalCompositeOperation]);},restore(){[this.globalAlpha,this.globalCompositeOperation]=stack.pop();},drawImage(){calls.push({kind:'glow',alpha:this.globalAlpha,blend:this.globalCompositeOperation});},getImageData(){counter.reads++;throw Error('Runtime readback');}};
 const ctx=new Proxy(c,{get:(o,k)=>k in o?o[k]:()=>{}});
 const r={ctx,time:1,vfxDense:dense,art:{state:'ready',ready:()=>true,frame(c,id,index){calls.push({id,index,blend:c.globalCompositeOperation,alpha:c.globalAlpha});}},createLayer(){counter.layers++;return{getContext(){return{createRadialGradient(){counter.gradients++;return{addColorStop(){}};},fillRect(){}};}};}};
 return{r,calls,counter};
}
test('透明材质亮光只缓存六种小纹理，流光与柔光共享每帧预算，不读回像素',()=>{
 const{r,calls,counter}=fixture();material.begin(r);
 for(let i=0;i<100;i++)material.ring(r,1,195,300,260,i*.1,{color:'blood'});
 assert.equal(counter.layers,1);assert.equal(counter.gradients,1);assert.equal(counter.reads,0);
 assert.ok(calls.filter(c=>c.kind==='glow'||c.blend==='lighter').length<=18);assert.equal(r.energyBudget,0);
 assert.equal(r.ctx.globalCompositeOperation,'source-over');assert.equal(r.ctx.globalAlpha,1);
 for(let i=0;i<5;i++){material.begin(r);material.ring(r,1,195,300,260,i,{color:'blood'});}assert.equal(counter.layers,1);
});
test('低性能档保留能量轮廓并限制六次流光，不额外创建光照画布；未就绪用原画回退',()=>{
 const{r,calls,counter}=fixture(true);material.begin(r);
 for(let i=0;i<30;i++)material.ring(r,3,195,300,260,i);
 assert.equal(counter.layers,0);assert.equal(calls.filter(c=>c.blend==='lighter').length,6);
 r.art.ready=()=>false;calls.length=0;material.flame(r,100,200,20,32,1);
 assert.deepEqual(calls.map(c=>[c.id,c.index]),[['sigils',0]]);
});
test('附着燃烧与火焰场采样连续透明帧，渲染不修改状态，风场保留原来帧',()=>{
 const{r,calls}=fixture();material.begin(r);
 const e={position:{x:100,y:200},collider:{radius:20},balloon:{phase:1},status:{burn:2},field:{kind:'inferno',radius:60,age:.5,life:1,total:2}};
 const before=JSON.stringify(e);painted.status(r,e);painted.field(r,e,'back');
 assert.ok(calls.some(c=>c.id==='energy'&&c.index>=24&&c.index<32));assert.ok(calls.some(c=>c.id==='energy'&&c.index>=8&&c.index<16));assert.equal(JSON.stringify(e),before);
 calls.length=0;e.field.kind='tornado';r.art.sequence=(c,id)=>calls.push({id});painted.field(r,e,'back');assert.ok(calls.some(c=>c.id==='fields'));
});

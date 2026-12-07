const test=require('node:test'),assert=require('node:assert/strict');
const {Renderer}=require('../src/render/renderer'),{Game}=require('../src/game/game');
const {threshold}=require('../src/game/progression'),hud=require('../src/render/compact-hud');
function context(records){return new Proxy({globalAlpha:1,fillText(...args){records.text.push({args,font:this.font});},fillRect(...args){records.fills.push(args);},rect(...args){records.rects.push(args);}}, {get:(o,k)=>k in o?o[k]:()=>{}});}
test('紧凑HUD保留等级分数时间五心经验护符和Boss血条，不再铺顶部实色遮罩',()=>{
 const records={text:[],fills:[],rects:[]},r=new Renderer({getContext:()=>context(records)}),g=new Game();r.resize({width:390,height:844,dpr:1});g.reset();g.run.level=12;g.run.score=123456789;g.run.time=125;g.run.xp=threshold(12)/2;g.run.lives=3;g.run.build.ward=1;g.run.wardReady=true;
 const hearts=[],lines=[],original=r.line.bind(r);r.heart=(...args)=>hearts.push(args);r.line=(...args)=>{lines.push(args);original(...args);};
 g.world.create({position:{x:195,y:200},collider:{radius:50},boss:{hp:5,maxHp:10}});r.hud(g);
 assert.deepEqual(records.text.map(t=>t.args[0]),['Lv.12','123456789','2:05']);assert.equal(hearts.length,5);assert.equal(hearts.filter(h=>h[2]).length,3);assert.ok(hearts.every(h=>h[1]===hud.hearts.y));
 assert.ok(lines.some(([p])=>p[0][0]===18&&p[0][1]===38&&p[1][0]===98),'half XP shown');
 assert.ok(lines.some(([p])=>p[0][0]===98&&p[0][1]===51&&p[1][0]===195),'half boss HP shown');
 const score=records.text[1];assert.ok(parseFloat(score.font.replace('bold ',''))*9*.66<=112.01);assert.ok(records.text.every(t=>t.args[2]<44));
 r.art={state:'ready',frame:()=>true,ready:()=>false};r.background(g);assert.ok(!records.fills.some(f=>f[0]===0&&f[1]===0&&f[2]===390&&f[3]<=100));
 assert.equal(hud.worldTop,0,'floating HUD does not cut incoming sprites at the XP baseline');
});
test('手机平板的小暂停图标仍保留44物理像素热区，坐标换算与状态切换一致',()=>{
 for(const [width,height,top]of [[320,568,24],[390,844,54],[768,1024,56],[1180,820,48]]){
  const records={text:[],fills:[],rects:[]},r=new Renderer({getContext:()=>context(records)}),g=new Game();r.resize({width,height,top,bottom:20,dpr:2});g.resize(r.height,r.pullGain);g.reset();r.hud(g);
  const a=r.actions.find(a=>a.action==='pause');assert.ok(a.w*r.scale>=44-1e-8&&a.h*r.scale>=44-1e-8);assert.ok(a.x>=0&&a.x+a.w<=390&&a.y>=0);
  const logical=r.toLogical(r.offsetX+(a.x+a.w/2)*r.scale,r.offsetY+(a.y+a.h/2)*r.scale);assert.equal(r.actionAt(logical.x,logical.y),'pause');
  r.actions=[];g.pause();r.hud(g);assert.ok(!r.actions.some(a=>a.action==='pause'));g.resume();r.hud(g);assert.ok(r.actions.some(a=>a.action==='pause'));
 }
});

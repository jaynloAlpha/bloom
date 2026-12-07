const test=require('node:test'),assert=require('node:assert/strict');
const {viewport}=require('../src/core/viewport'),themes=require('../src/config/boss-scenes');
const {Game}=require('../src/game/game'),{demand}=require('../src/game/art-demand');
const ambience=require('../src/render/boss-scene-ambience');
test('所有Boss对应独立原画，后续十四场放在非首屏分包',()=>{
 const bosses=require('../src/config/bosses'),packs=require('../src/config/art-packs'),sheets=require('../src/config/illustrations'),fs=require('node:fs');
 assert.equal(themes.themes.length,bosses.length);assert.equal(new Set(themes.themes.map(t=>t.sheet)).size,15);
 themes.themes.forEach((t,i)=>{assert.equal(t.boss,bosses[i]);assert.equal(packs.group(t.sheet),i?'worlds':'stage');assert.equal(sheets[t.sheet].height,1280);assert.ok(fs.existsSync(sheets[t.sheet].image));});
});
test('背景上下铺满窗口，安全区交互原点不动，iPad仍保留黑色侧边',()=>{
 for(const info of [{width:440,height:956,top:104,bottom:34,dpr:3},{width:320,height:568,top:24,bottom:20},{width:1180,height:820,top:48,bottom:20}]){
  const v=viewport(info);assert.ok(Math.abs(v.offsetY+v.backgroundY*v.scale)<1e-9);
  assert.ok(Math.abs(v.backgroundHeight*v.scale-info.height)<1e-9);
  assert.equal(v.offsetY,info.top);assert.equal(v.stageHeight,info.height-info.top-info.bottom);
  assert.ok(v.logicalHeight>=600);if(info.width===1180)assert.ok(v.offsetX>300);
 }
});
test('只预读当前与下一张背景，未来美术不会进入战斗阻塞清单',()=>{
 const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.mode='running';
 for(let chapter=0;chapter<15;chapter++){
  g.run.scenery.chapter=chapter;g.run.scenery.transition=null;g.run.scenery.pending=null;
  const d=demand(g),ids=d.prefetch.filter(id=>themes.themes.some(t=>t.sheet===id));
  assert.deepEqual(new Set(ids),new Set([themes.at(chapter).sheet,themes.at(chapter+1).sheet]));
  assert.ok(d.required.every(id=>!id.startsWith('scene_')));
 }
 g.run.scenery.transition={from:0,to:5};assert.equal(themes.destination(g.run.scenery),'scene_barista');
 assert.ok(demand(g).prefetch.includes('scene_barista'));
});
test('十五场的美术小动画可见变化，暂停可复现且不消耗玩法随机数',()=>{
 const g=new Game({rng:()=>.5});g.rng=()=>{throw Error('background must not consume RNG');};
 g.run.scenery=require('../src/game/scenery-director').create();
 for(let chapter=0;chapter<15;chapter++){
  const calls=[],stack=[];const c=new Proxy({globalAlpha:1,save(){stack.push(this.globalAlpha);},restore(){this.globalAlpha=stack.pop();}},{get:(o,k)=>k in o?o[k]:(...args)=>calls.push([k,...args])});
  const r={ctx:c,height:844,art:{ready:()=>true,frame(c,...args){calls.push(['frame',c.globalAlpha,...args]);}}};
  const s={...g.run.scenery,chapter,hint:0,age:.7},before=JSON.stringify(s);
  ambience.draw(r,s);const a=JSON.stringify(calls);assert.ok(calls.some(row=>row[0]==='frame'));calls.length=0;
  ambience.draw(r,s);assert.equal(JSON.stringify(calls),a);assert.equal(JSON.stringify(s),before);calls.length=0;
  ambience.draw(r,{...s,age:1.8});assert.notEqual(JSON.stringify(calls),a);assert.equal(stack.length,0);
 }
});

const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),F=require('../src/game/factory'),D=require('../src/game/director'),S=require('../src/game/systems'),E=require('../src/game/boss-encounters'),stage=require('../src/game/festival-stage');
const ids=require('../src/config/bosses'),{designs,profiles}=require('../src/config/boss-designs');
function setup(kind,mode='standard'){
 const g=new Game({difficulty:mode,rng:()=>.5});g.reset();g.world.clear();g.run.level=1e6;g.run.spawnIn=g.run.nextBossAt=1e8;g.run.encounters=ids.indexOf(kind);F.spawnBoss(g);const e=g.world.query('boss')[0][1];E.init(g,e);return{g,e,b:e.boss,s:e.boss.encounter};
}
function advance(g,seconds){for(let i=0;i<Math.ceil(seconds*120);i++){g.run.time+=1/120;D.bossSystem(g,1/120);stage.step(g,1/120);}}
function breakPart(g,e,key){const id=e.boss.encounter.parts[key],a=g.world.get(id);assert.ok(a,'Missing '+key);S.damage(g,id,a.stageProp.hp+.01,1,true);}
test('十五位独立技能图完整执行，每档都有充足预警，攻击实体和记录有界',()=>{
 assert.equal(Object.keys(designs).length,15);assert.equal(new Set(Object.values(designs).map(d=>d.idea)).size,15);
 for(const mode of Object.keys(profiles))for(const kind of ids){
  const {g,e,b,s}=setup(kind,mode);g.run.lives=g.run.maxLives=100;
  for(const move of Object.keys(designs[kind].moves)){
   stage.cleanup(g,b.stageId);s.parts={};E.start(g,e,move);
   assert.ok(s.phaseTotal>=profiles[mode].tell);advance(g,s.phaseTotal+.02);assert.equal(s.stage,'active',kind+' '+move);
   advance(g,2.4);assert.ok(g.world.query('stageProp').length<=16);assert.ok(g.world.query('stageHazard').length<=8);assert.ok(s.events.length<=24);
   for(const[,a]of g.world.query('position'))assert.ok(Number.isFinite(a.position.x)&&Number.isFinite(a.position.y),kind+' '+move+' finite coordinates');
  }
  b.hp=b.maxHp*.45;advance(g,.01);assert.equal(s.stage,'transform');advance(g,1.7);assert.equal(s.move,designs[kind].second[0]);
 }
});
test('危险波实际抵达防线扣血，同波保护不连续扣光；击碎波体或机关能真正取消攻击',()=>{
 for(const counter of ['none','front','valve']){
  const {g,e,s}=setup('loofah-granny');E.start(g,e,'steam',true);s.pressure=.7;
  const id=E.threat(g,e,'pressure-jet',{guard:'valve-1',travel:1.6}),a=g.world.get(id),hp=g.run.lives;
  assert.ok(a.stageHazard.warning>=1.35);
  if(counter==='front')S.damage(g,a.stageHazard.front,100,0,false);
  if(counter==='valve')breakPart(g,e,'valve-1');
  // Advance only the physical threats, without generating the next skill.
  for(let i=0;i<500;i++){g.run.time+=1/120;stage.step(g,1/120);}
  assert.equal(g.run.lives,counter==='none'?hp-1:hp);assert.ok(!g.world.get(id));
  if(counter==='valve'){assert.ok(s.pressure<.2);assert.notEqual(e.boss.phase,'stunned');}
 }
});
test('固定弹弓的所有Boss在防御、转阶段和终局都可由普通与持续伤害推进，不锁血或偷回血',()=>{
 for(const kind of ids){const {g,e,b}=setup(kind);for(const phase of ['transform',...Object.keys(designs[kind].moves)]){
  if(phase!=='transform')E.start(g,e,phase,true);else{b.encounter.stage='transform';b.phase='transform';}
  for(const direct of [false,true]){const hp=b.hp;S.damage(g,b.stageId,.1,.3,direct);assert.ok(b.hp<hp,kind+' '+phase+' '+direct);}
 }}
});
test('技能收招移走机关不会抹掉已发出的攻击波，波体仍可在真实到达前击碎',()=>{
 const{g,e}=setup('loofah-granny');E.start(g,e,'pressure',true);const id=E.threat(g,e,'pressure-jet',{guard:'valve-1',warning:1.5,travel:3});
 E.removeParts(g,e);for(let i=0;i<60;i++){g.run.time+=1/120;stage.step(g,1/120);}assert.ok(g.world.get(id));
 const h=g.world.get(id).stageHazard;S.damage(g,h.front,1e6,0,false);stage.step(g,.01);assert.ok(!g.world.get(id));assert.equal(g.run.lives,5);
});
test('部件与本体共享同一命中预算，范围覆盖多个部件不把伤害重复放大，独立攻击仍结算',()=>{
 const {g,e,b}=setup('masked-capybara');b.encounter.phaseTwo=true;E.start(g,e,'guard',true);const p={},hp=b.hp;
 const left=b.encounter.parts['mask-1'],right=b.encounter.parts.mask1;
 S.damage(g,left,1,.4,true,p);S.damage(g,right,1,.4,true,p);S.damage(g,b.stageId,1,.4,true,p);
 assert.ok(Math.abs(hp-b.hp-1)<1e-8);const before=b.hp;S.damage(g,b.stageId,1,.4,true,{});assert.ok(Math.abs(before-b.hp-1)<1e-8);
});
test('反冲、颈绳、水闸和传动轴有不同结果，不共用眩晕清场',()=>{
 for(const[kind,move,key,check]of[
  ['masked-capybara','inhale','recoil',s=>s.vulnerable>0],
  ['giraffe','neck-spin','rigging',s=>s.control>0],
  ['swimming-bear','roll','float-1',s=>s.flowDir===-1],
  ['carousel','encore','axle',s=>s.vulnerable>0]
 ]){const{g,e,b,s}=setup(kind);E.start(g,e,move,true);const unrelated=E.attack(g,e,'coin',85,350,{vy:70});breakPart(g,e,key);assert.ok(check(s));assert.notEqual(b.phase,'stunned');assert.ok(g.world.get(unrelated));}
});
test('木马零件拆除后不复活，旧部件剩余耐久不会在技能轮换时重置',()=>{
 const{g,e,s}=setup('carousel');E.start(g,e,'waltz',true);const old=E.find(g,e,'horse1');S.damage(g,s.parts.horse1,1);const hp=old.stageProp.hp;
 breakPart(g,e,'horse0');E.start(g,e,'gallop',true);assert.ok(!E.find(g,e,'horse0'));assert.equal(E.find(g,e,'horse1').stageProp.hp,hp);
});
test('蝙蝠只抓走部分能力，两个笼子可分别归还，基础拉弓与已选能力所有权始终保留',()=>{
 const{g,e,s}=setup('bat');g.run.build={fire:1,ice:1,wind:1,mage:1,multi:1,corrode:1};E.start(g,e,'seal',true);require('../src/game/boss-mechanics').begin(g,e,'seal');
 assert.ok(g.run.seal.ids.length<=3&&g.run.seal.ids.length<6);const owned={...g.run.build},first=E.find(g,e,'cage0').stageProp.saved;
 breakPart(g,e,'cage0');assert.ok(first.every(k=>!g.run.seal?.ids.includes(k)));assert.deepEqual(g.run.build,owned);
 assert.equal(F.shoot(g,{x:0,y:80}),true);breakPart(g,e,'cage1');assert.equal(g.run.seal,null);assert.notEqual(e.boss.phase,'stunned');
});
test('棋盘断一子取消五连，翻页不颠倒触控或冻结玩家子弹',()=>{
 for(const cut of [false,true]){const{g,e,s}=setup('trick-board');E.start(g,e,'rules',true);if(cut)breakPart(g,e,'stone2');advance(g,2.4);
  assert.equal(g.world.query('stageHazard').some(([,a])=>a.stageHazard.kind==='five-in-row'),!cut);assert.deepEqual(stage.rules(g),{});
 }
});
test('生产线拆不同环节会少料、停机或失去厚壳；倒送仍有清晰方向',()=>{
 for(const key of ['raw','machine','press']){const{g,e,s}=setup('zipper-bun');E.start(g,e,'ingredients',true);breakPart(g,e,key);advance(g,4);
  const batch=g.world.query('stageProp').filter(([,a])=>a.stageProp.group==='production-batch');
  if(key==='machine')assert.equal(batch.length,0);else{assert.ok(batch.length>0);assert.ok(batch.every(([,a])=>a.stageProp.maxHp===1));if(key==='raw')assert.equal(batch.length,1);}
 }
});
test('赛道开关只改变行驶目标，车真的到达边界后才碰撞并暴露引擎',()=>{
 const{g,e,s}=setup('vintage-car');E.start(g,e,'drift',true);breakPart(g,e,'route1');assert.equal(s.crashSide,1);assert.ok(!s.crashed);
 advance(g,3);assert.ok(s.crashed);assert.ok(s.successes>=2);assert.notEqual(e.boss.phase,'stunned');
});
test('羊的便签分区修补且每次只补一张，半血脱毛后不再贴纸或按受击频率回血',()=>{
 const{g,e,b,s}=setup('affirmation-sheep');E.start(g,e,'affirm',true);for(const k of ['paper-left','paper-mid','paper-right'])breakPart(g,e,k);
 E.start(g,e,'affirm',true);assert.equal(Object.keys(s.parts).filter(k=>k.startsWith('paper')).length,1);
 b.hp=b.maxHp*.45;advance(g,.01);assert.equal(Object.keys(s.parts).filter(k=>k.startsWith('paper')).length,0);advance(g,1.7);assert.equal(s.move,'allow');
 const hp=b.hp;for(let i=0;i<10;i++)S.damage(g,b.stageId,.1);assert.ok(b.hp<hp);assert.equal(b.healBank,undefined);
});
test('最终Boss开放时间覆盖拉弓和飞行，打掉手机会停止对应催款，普通攻击可穿过终局',()=>{
 const{g,e,b,s}=setup('emperor-seal');E.start(g,e,'edict',true);const h=E.threat(g,e,'imperial-edict',{guard:'phone'});breakPart(g,e,'phone');assert.ok(!g.world.get(h));
 s.phaseTwo=true;E.start(g,e,'confirm',true);advance(g,.4);assert.equal(s.buttonOpen,true);advance(g,.8);assert.equal(s.buttonOpen,true);
 const hp=b.hp;S.damage(g,b.stageId,1);assert.ok(b.hp<hp);
});
test('暂停和后台不推进机关/危险波，Boss死亡彻底清理，长时间不消失假装被打败',()=>{
 const{g,e,b,s}=setup('loofah-granny');E.start(g,e,'steam',true);E.threat(g,e,'pressure-jet',{guard:'valve-1'});const before=JSON.stringify([...g.world.entities]);g.pause();g.update(.1);assert.equal(JSON.stringify([...g.world.entities]),before);g.resume();
 b.age=1000;advance(g,.02);assert.equal(g.run.bosses,0);assert.ok(g.world.get(b.stageId));assert.ok(s.late);
 S.damage(g,b.stageId,1e9);assert.equal(g.run.bosses,1);assert.equal(g.world.query('stageProp').length,0);assert.equal(g.world.query('stageHazard').length,0);
});
test('范围牌能伤机关、召唤物没有杂兵时也攻击Boss，追踪目标包含实体机关',()=>{
 const{g,e,s}=setup('loofah-granny');E.start(g,e,'steam',true);const part=E.find(g,e,'valve-1'),hp=part.stageProp.hp;
 g.giveCard('sword-rain');g.useCard(g.run.active.hand[0].uid);require('../src/game/active-cards').step(g,.3,S.damage);assert.ok(!g.world.get(s.parts['valve-1'])||part.stageProp.hp<hp);
 g.world.query('activeEffect').forEach(([id])=>g.world.destroy(id));g.giveCard('ninja-pair');g.useCard(g.run.active.hand[0].uid);require('../src/game/active-cards').step(g,.5,S.damage);assert.ok(g.world.query('projectile').length>0);
});
test('陪伴档真实击中Boss攻击物也能推进战斗，但不操作或持续伤害不会自动触发护航伤害',()=>{
 const{g,e,b}=setup('emperor-seal','companion');E.start(g,e,'money',true);b.age=7;const hp=b.hp;
 const id=E.attack(g,e,'coin',100,320,{hp:10});S.damage(g,id,.1,0,false);assert.equal(b.hp,hp);
 S.damage(g,id,.1,1,true);assert.ok(hp-b.hp>=b.maxHp/14-.001);const after=b.hp;S.damage(g,id,.1,1,true);assert.ok(after-b.hp<b.maxHp/14);
 const untouched=setup('emperor-seal','companion');advance(untouched.g,8);assert.equal(untouched.b.hp,untouched.b.maxHp);assert.equal(untouched.g.autoEnabled,false);
});
test('旧Boss半血发生可操作的机制变化：整面具裂开、笼子搬动、木马扩轨、五连后过热',()=>{
 const cap=setup('masked-capybara');E.start(cap.g,cap.e,'guard',true);assert.ok(E.find(cap.g,cap.e,'mask0'));assert.ok(!E.find(cap.g,cap.e,'mask-1'));
 cap.b.hp=cap.b.maxHp*.45;advance(cap.g,1.7);assert.ok(!E.find(cap.g,cap.e,'mask0'));assert.ok(E.find(cap.g,cap.e,'mask-1'));assert.ok(E.find(cap.g,cap.e,'mask1'));
 const bat=setup('bat');bat.s.phaseTwo=true;bat.g.run.build={fire:1,ice:1,wind:1,mage:1};E.start(bat.g,bat.e,'seal',true);advance(bat.g,.4);const cage=E.find(bat.g,bat.e,'cage0');assert.ok(Math.abs(cage.position.x-bat.e.position.x-cage.stageProp.offset.x)>2);
 const horse=setup('carousel');horse.s.phaseTwo=true;E.start(horse.g,horse.e,'waltz',true);advance(horse.g,.5);const mount=E.find(horse.g,horse.e,'horse0');assert.ok(Math.abs((mount.position.x-horse.e.position.x)/Math.sin(horse.b.age*.8)-112)<.001);
 const sword=setup('roaring-sword');sword.s.phaseTwo=true;E.start(sword.g,sword.e,'ban',true);advance(sword.g,5.3);assert.equal(sword.s.combo,5);assert.equal(sword.s.stage,'recover');assert.ok(sword.s.vulnerable>1.8);
});
test('十五位的预警、进攻、受击和变形绘制不修改玩法或随机数，小屏与宽屏均可绘制',()=>{
 const{Renderer}=require('../src/render/renderer'),ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}}),r=new Renderer({getContext:()=>ctx});
 r.art={state:'ready',ready:()=>true,frame:()=>true,sequence:()=>true};
 for(const size of [{width:320,height:568,dpr:1},{width:1180,height:820,dpr:1,top:48,bottom:20}])for(const kind of ids){
  r.resize(size);const{g,e,b,s}=setup(kind);g.resize(r.height,r.pullGain);E.start(g,e,designs[kind].first[0]);
  for(const state of ['tell','active','transform']){s.stage=state;s.clock=.6;b.phase=state==='active'?s.move:state;E.threat(g,e,'test',{travel:3});let rng=0;g.rng=()=>{rng++;return .5;};const before=JSON.stringify([g.run,[...g.world.entities]]);r.draw(g,0);r.draw(g,0);assert.equal(JSON.stringify([g.run,[...g.world.entities]]),before);assert.equal(rng,0);}
 }
});

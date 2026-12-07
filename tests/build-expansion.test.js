const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../src/game/game'),F=require('../src/game/factory'),E=require('../src/game/elements'),S=require('../src/game/systems');
const D=require('../src/game/depth-runtime'),C=require('../src/game/depth-combat'),P=require('../src/game/depth-professions'),H=require('../src/game/depth-support'),A=require('../src/game/depth-fields');
const cards=require('../src/config/upgrades'),newCards=require('../src/config/build-expansion'),L=require('../src/game/loadout'),B=require('../src/game/build'),R=require('../src/game/build-ranks');
const card=id=>cards.find(u=>u.id===id),quiet=()=>{};
function game(build={}){const g=new Game({rng:()=>.5});g.reset();g.world.clear();g.mode='running';g.run.spawnIn=g.run.nextBossAt=9999;g.run.build={...build};for(const[id,n]of Object.entries(build))Object.assign(g.run.stats,Object.fromEntries(Object.entries(R.total(card(id),n)).map(([k,v])=>[k,g.run.stats[k]+v])));return g;}
function ball(g,x=195,y=300,hp=100){const id=F.spawnBalloon(g,x,y);Object.assign(g.world.get(id).balloon,{hp,maxHp:hp,layered:false});return id;}
function shot(build,extra={}){return{damage:1,remaining:3,charge:1,build:{...build},cast:{fieldReady:true,id:1},proc:{remaining:8,fieldReady:true},...extra};}
function hit(g,id,p){E.hit(g,id,p,S.damage,quiet);}
function tick(g,s){for(let i=0;i<Math.ceil(s*100);i++)E.step(g,.01,S.damage,quiet);}
function take(g,id){g.run.pending=1;g.mode='upgrade';g.run.choices=[id];return g.choose(id);}

test('38项扩展全部有真实前置、可点图标、有限阶数；10条升阶新增20个条款',()=>{
 assert.equal(cards.length,87);assert.equal(newCards.length,38);assert.equal(newCards.filter(u=>u.ranks).length,10);
 assert.equal(newCards.reduce((n,u)=>n+(u.ranks?.filter(r=>r.clause).length||0),0),20);
 const art=require('../src/render/depth-art');for(const u of newCards){assert.ok(art.has(u.icon),u.id);for(const id of [...Object.keys(u.requires||{}),...u.requiresAny||[],...u.evolves||[],...u.excludes||[]])assert.ok(card(id),u.id+' '+id);}
 for(const style of ['mage','ninja','cleric','alchemist']){const g=game({[style]:1});for(const id of ['mage','ninja','cleric','alchemist'].filter(id=>id!==style))assert.equal(B.eligible(card(id),g.run),false);}
 const g=game();assert.ok(take(g,'alchemist'));assert.ok(take(g,'corrode'));assert.ok(take(g,'stone'));g.run.buildPicks=20;
 assert.ok(take(g,'pierce'));assert.ok(take(g,'power'));assert.ok(take(g,'corrosion-cloud'));assert.ok(take(g,'stone-well'));assert.ok(take(g,'miasma-spread'));assert.ok(take(g,'shatter-ring'));
 assert.equal(L.groups(g.run).core.length,2);assert.equal(B.eligible(card('acid-rain'),g.run),false);assert.equal(B.eligible(card('gravity-well'),g.run),false);
 assert.equal(B.eligible(card('igniter'),game({fire:1}).run),false);assert.equal(B.eligible(card('coil'),game({electric:1}).run),false);
});

test('腐蚀只在真实击破转移并消费层数，次级命中不递归；酸云与多弹共用留场额度',()=>{
 const g=game({corrode:1,'corrosion-cloud':1}),a=ball(g,195,300,1),b=ball(g,230),p=shot(g.run.build);hit(g,a,p);
 assert.equal(g.world.get(a),undefined);assert.equal(g.world.query('field').length,1);assert.equal(D.state(g).queue.length,1);
 E.step(g,0,S.damage,quiet);assert.ok(g.world.get(b).status.corrodeStacks>0);assert.ok(g.world.get(b).balloon.hp<100);
 const f=g.world.query('field')[0][1],fuel=f.field.fuel;for(let i=0;i<5;i++)hit(g,ball(g,220,300,1),{...p,proc:{remaining:8}});
 assert.equal(g.world.query('field').length,1);assert.equal(f.field.fuel,fuel);assert.ok(p.cast.mastery.left>=0);
 const secondary=shot(g.run.build,{secondary:true});E.secondary(g,b,secondary,S.damage);assert.equal(D.state(g).queue.length,0);
});

test('酸蚀三阶消耗三层改贯穿针，Boss按三次命中触发而非血量百分比',()=>{
 const g=game({corrode:3}),a=ball(g),b=ball(g,230),p=shot(g.run.build);for(let i=0;i<3;i++)C.mark(g.world.get(a),p);
 C.onBreak(g,a,g.world.get(a),'peel');assert.equal(g.world.get(a).status.corrodeStacks,0);D.flush(g,S.damage);
 const needle=g.world.query('projectile')[0][1].projectile;assert.equal(needle.remaining,2);assert.equal(needle.secondary,true);assert.equal(p.cast.mastery.left,0);
 const h=game({corrode:2}),boss=h.world.create({position:{x:195,y:180},collider:{radius:40},boss:{kind:'masked-capybara',hp:1000,maxHp:1000,phase:'idle'}});
 for(let i=0;i<3;i++)hit(h,boss,shot(h.run.build,{cast:{fieldReady:true,id:i+1}}));assert.ok(D.state(h).queue.length>0);const hp=h.world.get(boss).boss.hp;E.step(h,0,S.damage,quiet);assert.ok(hp-h.world.get(boss).boss.hp<=.35*1.15+.001);
 assert.ok(g.world.get(b));
});

test('分裂后只继承可见定时印记，不复制来源、回收或移动控制器',()=>{
 const parent={corrodeStacks:2,corrodeTime:3,massMark:1,massTime:1,corrodeSource:{},stoneSource:{},rockMotion:{},alchemyMark:4,depthBossHits:2};
 const copy=C.splitStatus(parent);assert.equal(copy.corrodeStacks,2);assert.equal(copy.massMark,1);for(const k of ['corrodeSource','stoneSource','rockMotion','alchemyMark','depthBossHits'])assert.ok(!(k in copy));assert.ok(parent.rockMotion);
});

test('磐石必须真的横推碰撞才碎击，冻结目标不移动，Boss只崩石片不位移',()=>{
 const g=game({stone:3}),a=ball(g,160),b=ball(g,210),c=ball(g,260),p=shot(g.run.build);hit(g,a,p);assert.equal(g.world.get(b).balloon.hp,100);tick(g,.23);
 assert.ok(g.world.get(a).position.x>160);assert.ok(g.world.get(b).balloon.hp<100);assert.equal(g.world.get(a).status.massMark,0);assert.equal(g.world.query('projectile').length,1);assert.ok(g.world.get(c));
 const h=game({stone:1}),far=ball(h,150),other=ball(h,225);hit(h,far,shot(h.run.build));tick(h,.24);assert.equal(h.world.get(other).balloon.hp,100);
 h.world.get(far).status.frozen=.8;const x=h.world.get(far).position.x;hit(h,far,shot(h.run.build));tick(h,.1);assert.equal(h.world.get(far).position.x,x);
 const k=game({stone:1}),id=k.world.create({position:{x:195,y:180},collider:{radius:40},boss:{kind:'masked-capybara',hp:100,maxHp:100,phase:'idle'}});for(let i=0;i<3;i++)hit(k,id,shot(k.run.build));tick(k,.01);assert.deepEqual(k.world.get(id).position,{x:195,y:180});assert.ok(k.world.get(id).boss.hp<97);
});

test('酸云迁移只有一次且不补燃料，酸雨、游走、冻蚀各有独立事件',()=>{
 const g=game(),p=shot({corrode:1,'corrosion-cloud':3,'miasma-spread':3});A.create(g,{x:195,y:300},'corrosion',p);const f=g.world.query('field')[0][1];
 const a=ball(g,220),e=g.world.get(a);C.mark(e,p);const fuel=f.field.fuel;A.peel(g,a,e);const move=f.field.move;A.peel(g,a,e);assert.equal(f.field.move,move);assert.equal(f.field.fuel,fuel);assert.equal(f.field.acidTrail.length,2);tick(g,.3);assert.equal(f.position.x,220);
 const h=game(),id=ball(h),q=shot({corrode:1,ice:1,freeze:1,cryocorrode:1});hit(h,id,q);const s=h.world.get(id).status;tick(h,.4);assert.ok(s.corrodeTime>3.99);tick(h,.51);assert.equal(s.corrodeStacks,0);const hp=h.world.get(id).balloon.hp;tick(h,.2);assert.equal(h.world.get(id).balloon.hp,hp);
});

test('重力井放弃伤害，碎石环提前爆开，熔岩与冰障替换井且不重置燃料',()=>{
 for(const [branch,duration]of [['gravity-well',2],['shatter-ring',.81]]){
  const g=game(),id=ball(g,200),p=shot({stone:1,'stone-well':1,[branch]:3});A.create(g,{x:195,y:300},'stone',p);tick(g,duration);assert.equal(g.world.query('field').length,0);
  if(branch==='gravity-well')assert.equal(g.world.get(id).balloon.hp,100);else {assert.ok(g.world.get(id).balloon.hp<100);assert.ok(g.world.query('pulse').some(([,e])=>e.pulse.kind==='stone'));}
 }
 for(const kind of ['lavastone','icewall']){const g=game(),id=ball(g,195,310),p=shot({stone:1,'stone-well':1,[kind]:1});A.create(g,{x:195,y:300},'stone',p);const f=g.world.query('field')[0][1];f.field.fuel=.4;tick(g,.7);assert.equal(f.field.kind,kind==='lavastone'?'lava':'icewall');assert.ok(f.field.fuel<=.4);if(kind==='icewall'){assert.ok(g.world.get(id).position.y<300);assert.ok(!(g.world.get(id).status.frozen>0));}}
});

test('圣职自带护符、哨兵有冷却和弹数；三次满拉命中在冷却后才补回',()=>{
 const g=game();assert.ok(take(g,'cleric'));const hp=g.run.lives;g.loseLife({x:180,y:g.layout.dangerY});assert.equal(g.run.lives,hp);assert.equal(D.state(g).clericReady,false);assert.equal(g.world.query('depthGuard').length,1);
 const id=ball(g,200,g.layout.dangerY-75);for(let i=0;i<4;i++)P.step(g,.7);assert.equal(g.world.query('projectile').length,4);assert.ok(g.world.query('depthGuard').length===1);P.step(g,.3);assert.equal(g.world.query('depthGuard').length,0);
 for(let i=0;i<3;i++)P.before(g,id,shot(g.run.build));assert.equal(D.state(g).clericReady,false);P.step(g,5);
 for(let i=0;i<3;i++)P.before(g,id,shot(g.run.build));assert.equal(D.state(g).clericReady,true);
 g.run.seal={ids:['cleric'],left:2};assert.equal(P.protect(g,{x:180,y:600}),false);g.run.seal=null;L.remove(g,['cleric']);assert.equal(D.state(g).clericReady,false);
});

test('哨兵二阶优先救压线，三阶只继承一种状态且封印时不发射',()=>{
 const g=game({cleric:3,fire:1,ice:1});ball(g,195,150);const low=ball(g,220,620);P.protectedHit(g,{x:195,y:700});const guard=g.world.query('depthGuard')[0][1];assert.equal(Object.keys(guard.depthGuard.build).length,1);
 g.run.seal={ids:['cleric'],left:2};P.step(g,.2);assert.equal(g.world.query('projectile').length,0);g.run.seal=null;const y=g.world.get(low).position.y;P.step(g,.1);assert.ok(g.world.get(low).position.y<y);assert.equal(g.world.query('projectile').length,1);assert.equal(g.world.query('projectile')[0][1].projectile.secondary,true);
});

test('炼金无元素可开机，必须重复命中自己的标记；双瓶互异、短拉保留且逐发FIFO',()=>{
 const g=game({alchemist:3}),id=ball(g);hit(g,id,shot(g.run.build));assert.equal(D.state(g).vials.length,0);hit(g,id,shot(g.run.build));assert.equal(D.state(g).vials[0].kind,'neutral');
 const e=g.world.get(id);e.status.alchemyMark=4;e.status.burn=1;P.before(g,id,shot(g.run.build));assert.deepEqual(D.state(g).vials.map(v=>v.kind),['neutral','fire']);assert.equal(e.status.burn,0);
 const short={};P.prepare(g,short,.4);assert.equal(D.state(g).vials.length,2);const full={};P.prepare(g,full,1);assert.equal(full.vial.kind,'neutral');assert.deepEqual(D.state(g).vials.map(v=>v.kind),['fire']);
 e.status.alchemyMark=4;e.status.burn=1;P.before(g,id,shot(g.run.build));assert.equal(D.state(g).vials.length,1);assert.equal(e.status.burn,1,'duplicate vial must not consume a source');
 L.remove(g,['alchemist']);assert.equal(D.state(g).vials.length,0);
});

test('被容量拒绝的发射不消耗药剂，满弦转换不能白拿职业满拉收益',()=>{
 const g=game({alchemist:2});D.state(g).vials=[{kind:'fire',damage:1}];for(let i=0;i<require('../src/config/game').limits.projectiles;i++)g.world.create({projectile:{}});assert.equal(F.shoot(g,{x:0,y:96}),false);assert.equal(D.state(g).vials.length,1);
 const h=game({cleric:1,'string-to-momentum':1}),id=ball(h);D.state(h).clericReady=false;hit(h,id,shot(h.run.build));assert.equal(D.state(h).clericHits,0);assert.equal(D.state(h).momentum,1);
});

test('六种储放互斥，火种真的收走当前燃烧，风袋和雷瓶不能凭空储放',()=>{
 const ids=['ember-jar','ice-cellar','wind-bag','capacitor','string-box','momentum-pool'];for(const id of ids)for(const other of ids.filter(x=>x!==id))assert.ok(card(id).excludes.includes(other));
 const g=game({fire:1,'ember-jar':1}),a=ball(g),b=ball(g,230),p=shot(g.run.build);hit(g,a,p);assert.equal(g.world.get(a).status.burn,0);assert.equal(D.state(g).store.port,'burn');
 g.world.clear();D.state(g).store={id:'ember-jar',port:'burn',damage:1};F.shoot(g,{x:0,y:96});const cast=g.world.query('projectile')[0][1].projectile.cast;assert.equal(D.state(g).store,null);assert.equal(cast.storedPayload.port,'burn');
 const c=ball(g),d=ball(g,230);hit(g,c,g.world.query('projectile')[0][1].projectile);E.step(g,0,S.damage,quiet);assert.ok(g.world.get(d).status.burn>0);assert.ok(b);
 for(const id of ['wind-bag','capacitor']){const h=game({[id]:1,[id==='wind-bag'?'wind':'electric']:1}),i=ball(h);hit(h,i,shot(h.run.build));assert.equal(D.state(h).store,null);ball(h,230);hit(h,i,shot(h.run.build));assert.ok(D.state(h).store);}
});

test('霜匣不收冻结，弦匣借走一次贯穿并还给下一发中央弹',()=>{
 const g=game({ice:1,'ice-cellar':1}),id=ball(g);g.world.get(id).status={frost:1,frozen:1};H.before(g,id,shot(g.run.build));assert.equal(D.state(g).store,null);g.world.get(id).status.frozen=0;H.before(g,id,shot(g.run.build));assert.equal(D.state(g).store.port,'frost');assert.equal(g.world.get(id).status.frost,0);
 const h=game({pierce:1,'string-box':1}),a=ball(h),p=shot(h.run.build,{remaining:2});H.before(h,a,p);assert.equal(p.remaining,1);assert.equal(D.state(h).store.port,'string');F.shoot(h,{x:0,y:96});assert.equal(h.world.query('projectile')[0][1].projectile.remaining,3);
});

test('节拍池与重锤放弃第三发伴射，短弦改变折返，稳持必须满拉后持续',()=>{
 for(const id of ['momentum-pool','momentum-hammer']){const g=game({crit:1,[id]:1});g.run.shots=2;F.shoot(g,{x:0,y:96});assert.equal(g.world.query('projectile').length,1);const p=g.world.query('projectile')[0][1].projectile,a=ball(g),b=ball(g,230);hit(g,a,p);if(id==='momentum-pool')assert.equal(D.state(g).store.port,'momentum');else {E.step(g,0,S.damage,quiet);assert.ok(g.world.get(b).balloon.hp<100);}}
 const q=game({'quick-string':1});F.shoot(q,{x:0,y:35});assert.equal(q.world.query('projectile')[0][1].projectile.returnAt,.45);assert.ok(q.world.query('projectile')[0][1].projectile.build.speed);
 const f=game({'fixed-string':1});f.run.chargeTime=1;F.shoot(f,{x:0,y:96});assert.equal(f.world.query('projectile')[0][1].projectile.homing,false);f.world.clear();f.run.cooldown=0;f.run.fullChargeTime=.31;F.shoot(f,{x:0,y:96});assert.equal(f.world.query('projectile')[0][1].projectile.homing,true);
});

test('借墙生产、短拉散霜与贴墙横收都有条件；连中按发射计数且漏球清空',()=>{
 const g=game({fire:1,igniter:1}),a=ball(g,60),b=ball(g,100);hit(g,a,shot(g.run.build,{wallHits:0}));assert.equal(D.state(g).queue.length,0);hit(g,a,shot(g.run.build,{wallHits:1}));E.step(g,0,S.damage,quiet);assert.ok(g.world.get(b).status.burn>0);
 const h=game({ice:1,condenser:1}),c=ball(h),d=ball(h,230);hit(h,c,shot(h.run.build,{charge:.4}));E.step(h,0,S.damage,quiet);assert.ok(h.world.get(d).status.frost>0);assert.ok(!(h.world.get(d).status.frozen>0));
 const k=game({wind:1,blower:1}),x=ball(k,60),y=ball(k,110);hit(k,x,shot(k.run.build));assert.ok(k.world.get(y).balloon.baseX<110);
 const m=game({'combo-talisman':1}),i=ball(m),p=shot(m.run.build);for(let n=0;n<3;n++)H.before(m,i,p);assert.equal(D.state(m).combo,1);H.before(m,i,shot(m.run.build));H.before(m,i,shot(m.run.build));assert.equal(D.state(m).momentum,1);D.state(m).combo=2;m.loseLife({x:195,y:700});assert.equal(D.state(m).combo,0);
});

test('六条转换消耗真实来源；无邻敌、不足时长、没有余荷时不扣资源',()=>{
 const g=game({fire:1,'burn-to-gust':1}),a=ball(g),b=ball(g,230);hit(g,a,shot(g.run.build));assert.ok(g.world.get(a).status.burn<1.3);assert.ok(g.world.get(b).position.y<300);
 const h=game({'frost-to-charge':1}),c=ball(h);h.world.get(c).status={frost:1};H.before(h,c,shot(h.run.build));assert.equal(h.world.get(c).status.frost,1);const d=ball(h,230);H.before(h,c,shot(h.run.build));E.step(h,0,S.damage,quiet);assert.ok(h.world.get(d).balloon.hp<100);assert.ok(h.world.get(c).status.frost<.5);
 const k=game({wind:1,'gust-to-string':1}),i=ball(k),j=ball(k,230);hit(k,i,shot(k.run.build));assert.equal(k.world.get(j).position.y,300);assert.equal(D.state(k).stringCredit,1);
 const l=game({'charge-to-burn':1}),n=ball(l);H.conduction(l,n,shot(l.run.build));assert.equal(D.state(l).queue.length,0);l.world.get(n).status={chargeMark:.8};H.conduction(l,n,shot(l.run.build));E.step(l,0,S.damage,quiet);assert.equal(l.world.get(n).status.chargeMark,0);assert.ok(l.world.get(n).status.burn>0);
 const o=game({'momentum-to-frost':1}),v=ball(o),p=shot(o.run.build,{cast:{id:1,fieldReady:true,third:true}});H.before(o,v,p);E.step(o,0,S.damage,quiet);assert.ok(o.world.get(v).status.frost>0);assert.equal(p.cast.momentumSpent,true);assert.ok(!(o.world.get(v).status.frozen>0));
});

test('同次多弹转换最多两跳，不构成循环，也不放大两次追加预算',()=>{
 const g=game({fire:1,wind:1,'burn-to-gust':1,'gust-to-string':1}),a=ball(g),b=ball(g,230),p=shot(g.run.build);hit(g,a,p);assert.equal(p.cast.conversions.left,0);assert.equal(p.cast.mastery.left,0);assert.equal(D.state(g).stringCredit,1);assert.equal(g.world.get(b).position.y,300);
 const burn=g.world.get(a).status.burn;H.before(g,a,{...p,proc:{remaining:8}});assert.equal(g.world.get(a).status.burn,burn);assert.ok(p.cast.mastery.left>=0);
});

test('转换协议目标拒绝或抛错会原样还来源，未成功不记账；深度及同事件去重',()=>{
 const {convert,ledger}=require('../src/game/ports'),cast={};let fuel=2,received=0;const source={read:()=>fuel,consume:n=>{fuel-=n;return true;},restore:n=>fuel=n};
 const args={cast,eventId:'hit:7',sourceId:7,targetId:9,from:'burn',to:'gust',source,target:{canAccept:()=>true,accept:()=>false}};
 assert.equal(convert(args),null);assert.equal(fuel,2);assert.equal(ledger(cast).left,2);
 assert.throws(()=>convert({...args,target:{canAccept:()=>true,accept:()=>{throw Error('reject');}}}),/reject/);assert.equal(fuel,2);
 const yes={canAccept:()=>true,accept:()=>{received++;return true;}};const trace=convert({...args,target:yes});assert.equal(fuel,1);assert.equal(received,1);assert.equal(convert({...args,target:yes}),null);assert.equal(convert({...args,eventId:'other',depth:2,target:yes}),null);assert.ok(trace.visited.includes('burn>gust'));
});

test('新融合消费状态且不复制；电解每次发射只搬一层，封印与移除清理私有储存',()=>{
 const g=game({corrode:1,electric:1,electrolysis:1}),a=ball(g),b=ball(g,230),c=ball(g,260),p=shot(g.run.build);C.mark(g.world.get(a),p);C.mark(g.world.get(a),p);C.onChain(g,a,b,p);C.onChain(g,a,c,p);assert.equal(g.world.get(a).status.corrodeStacks,1);assert.equal(g.world.get(b).status.corrodeStacks,1);assert.ok(!g.world.get(c).status?.corrodeStacks);
 const h=game({corrode:1,stone:1,shatterstone:1}),d=ball(h),e=ball(h,230),q=shot(h.run.build);C.mark(h.world.get(d),q);C.onBreak(h,d,h.world.get(d),'peel');assert.equal(h.world.get(d).status.massMark,0);assert.equal(h.world.get(d).status.corrodeStacks,0);assert.ok(D.state(h).queue.length);D.flush(h,S.damage);assert.ok(h.world.get(e).balloon.hp<100);
 D.state(g).store={id:'capacitor',port:'charge'};D.state(g).stringCredit=1;D.state(g).momentum=1;D.state(g).momentumSource='combo-talisman';H.removed(g,['capacitor','gust-to-string','combo-talisman']);assert.equal(D.state(g).store,null);assert.equal(D.state(g).momentum,0);assert.equal(D.state(g).stringCredit,0);
});

test('新美术逐帧采样独立酸雾与碎石图集，不改变玩法状态或消耗随机数',()=>{
 const art=require('../src/render/depth-art'),calls=[],ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}}),r={ctx,time:.4,art:{state:'ready',ready:()=>true,frame:(c,id,...args)=>calls.push([id,...args])}};
 const e={position:{x:195,y:300},collider:{radius:21},field:{depth:true,root:'corrosion',kind:'corrosion',radius:46,age:.4,life:1,total:1.8,build:{}},status:{corrodeStacks:2,massMark:1}};
 const before=structuredClone(e);art.field(r,e,'back');art.status(r,e);art.impact(r,{position:e.position,pulse:{kind:'stone',life:.2,total:.4,radius:40}});assert.deepEqual(e,before);assert.ok(calls.some(([id])=>id==='depth_fx'));assert.ok(calls.some(([id])=>id==='depth_icons'));for(const[id,frame]of calls)assert.ok(Number.isFinite(frame),id);
 for(const id of newCards.map(u=>u.id))assert.equal(art.sigil(r,id,195,300,32),true,id);
});

test('磐石借墙独敌解围，井二阶选中点，三阶在真实散井后留短印',()=>{
 const g=game({stone:2}),id=ball(g),p=shot(g.run.build,{wallHits:1});hit(g,id,p);assert.ok(g.world.get(id).position.y<300);assert.equal(g.world.get(id).status.massMark,0);
 const h=game(),a=ball(h,160),b=ball(h,220),q=shot({stone:1,'stone-well':3});A.create(h,{x:160,y:300},'stone',q,a);const f=h.world.query('field')[0][1];assert.equal(f.position.x,190);tick(h,1.25);assert.ok(h.world.get(a).status.massMark);assert.ok(h.world.get(b).status.massMark);assert.ok(h.world.get(a).status.massTime<=.7);
});

test('酸云三阶只在满拉收招Boss留场，酸雨三阶最后一轮优先未染纵向球',()=>{
 const g=game({corrode:1,'corrosion-cloud':3}),id=g.world.create({position:{x:195,y:180},collider:{radius:40},boss:{kind:'masked-capybara',hp:100,maxHp:100,phase:'idle'}});
 hit(g,id,shot(g.run.build,{charge:.5}));assert.equal(g.world.query('field').length,0);hit(g,id,shot(g.run.build));assert.equal(g.world.query('field').length,1);
 const h=game(),a=ball(h,195,300),b=ball(h,195,355),q=shot({corrode:1,'corrosion-cloud':1,'acid-rain':3});h.world.get(a).status={corrodeStacks:2,corrodeTime:3};A.create(h,{x:195,y:300},'corrosion',q);const f=h.world.query('field')[0][1];f.field.rainAimed=true;f.field.age=1.28;f.field.tick=0;f.field.fuel=.22;E.step(h,.01,S.damage,quiet);assert.ok(h.world.get(b).status.corrodeStacks);assert.equal(h.world.get(a).balloon.hp,100);
});

test('重力井最多留两球并在退场向上释放；沙暴不靠往返白赚碰撞伤害',()=>{
 const g=game(),ids=[ball(g,190),ball(g,195),ball(g,200)],p=shot({stone:1,'stone-well':1,'gravity-well':3});A.create(g,{x:195,y:300},'stone',p);tick(g,.1);assert.equal(ids.filter(id=>g.world.get(id).balloon.cardHold>0).length,2);tick(g,1.82);for(const id of ids){assert.equal(g.world.get(id).balloon.hp,100);assert.ok(g.world.get(id).position.y<300);}
 const h=game(),a=ball(h,160),q=shot({stone:1,'stone-well':1,sandstorm:1});A.create(h,{x:195,y:300},'stone',q);tick(h,.2);const x=h.world.get(a).position.x;tick(h,.4);assert.ok(h.world.get(a).position.x<x);assert.equal(h.world.get(a).balloon.hp,100);
});

test('进化排除会覆盖事件的组合；冻蚀必须已有冻结核心才进池',()=>{
 const g=game({stone:1,'stone-well':1,'shatter-ring':1,fire:1});g.run.buildPicks=20;g.run.bosses=4;assert.equal(B.eligible(card('lavastone'),g.run),false);assert.equal(B.eligible(card('gravity-well'),g.run),false);
 const h=game({corrode:1,ice:1});h.run.buildPicks=20;assert.equal(B.eligible(card('cryocorrode'),h.run),false);h.run.build.freeze=1;assert.equal(B.eligible(card('cryocorrode'),h.run),true);
 const k=game({corrode:1,wind:1,'corrosion-cloud':1,'acid-rain':1});k.run.buildPicks=20;assert.equal(B.eligible(card('miasma'),k.run),false);
});

test('借墙线圈只扩大真实首跳；新图集失败保留主战斗和原画降级',()=>{
 const g=game({electric:1,coil:1}),a=ball(g,100),b=ball(g,265);hit(g,a,shot(g.run.build,{wallHits:0}));assert.equal(g.world.get(b).balloon.hp,100);hit(g,a,shot(g.run.build,{wallHits:1}));assert.ok(g.world.get(b).balloon.hp<100);
 const demand=require('../src/game/art-demand').demand(g);for(const id of ['depth_icons','depth_fx']){assert.ok(demand.prefetch.includes(id));assert.ok(!demand.required.includes(id));}
 const calls=[],ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}}),r={ctx,art:{state:'ready',ready:id=>id==='sigils',frame:(c,id,index)=>calls.push([id,index])}};assert.equal(require('../src/render/depth-art').sigil(r,'alchemist',0,0,30),true);assert.ok(calls.some(([id])=>id==='sigils'));
});

test('自动拉弓能执行快弦短拉与稳持定弦，不需要伪造满拉时间',()=>{
 for(const [id,short]of [['quick-string',true],['fixed-string',false]]){
  const g=game({[id]:1});g.autoEnabled=true;ball(g,195,200);let fired;for(let i=0;i<180&&!fired;i++){S.step(g,1/120);fired=g.world.query('projectile')[0]?.[1].projectile;}
  assert.ok(fired,id);assert.equal(fired.charge<.65,short);if(short)assert.equal(fired.returnAt,.45);else assert.equal(fired.homing,true);
 }
});

test('新增能力详情按行排版，正文可读且不压住返回按钮',()=>{
 const ui=require('../src/render/upgrade-cards'),texts=[],ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}});
 const r={ctx,art:{state:'ready',ready:()=>true,frame(){}},actions:[],poster(){},box(){},line(){},circle(){},button(){},text(text,x,y,size){texts.push({text,y,size});}};
 const g=game();for(const u of newCards){texts.length=0;g.upgradeDetail=u.id;ui.drawCards(r,g);const body=texts.filter(t=>t.y>=456&&t.y<539);assert.ok(body.length,u.id);assert.ok(body.every(t=>t.size>=11&&t.y+6<539),u.id);}
});

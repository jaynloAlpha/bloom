const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {IllustrationAtlas}=require('../src/render/illustration-atlas'),packs=require('../src/config/art-packs');
const {FrameBudget}=require('../src/core/frame-budget'),{Game}=require('../src/game/game'),{demand}=require('../src/game/art-demand');
const {Renderer}=require('../src/render/renderer'),{start}=require('../src/main');
function canvas(){return{getContext:()=>new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{}})};}
function finish(images){for(const image of images)image.onload?.();}
function begin(app,h){const a=app.renderer.actions.find(a=>a.action==='start'),r=app.renderer,x=r.offsetX+(a.x+a.w/2)*r.scale,y=r.offsetY+(a.y+a.h/2)*r.scale;h.down(x,y,1);h.up(x,y,1);}

test('首屏只解码六张，最多两个并发；后续包失败不关闭开始按钮，重试不覆盖成功资源',()=>{
 const images=[],atlas=new IllustrationAtlas(()=>{const i={};images.push(i);return i;});assert.equal(images.length,2);
 const progresses=[atlas.progress()];for(const image of images){image.onload();progresses.push(atlas.progress());}
 assert.ok(progresses.every((p,i)=>i===0||p>=progresses[i-1]));assert.equal(atlas.progress(),1);assert.equal(images.length,6);assert.equal(atlas.state,'ready');
 const stage=atlas.entries.stage.image;atlas.ensure(['giraffe_acting','giraffe_spin']);
 const old=atlas.entries.giraffe_acting.image;old.onerror();assert.equal(atlas.state,'ready');assert.ok(atlas.failed(packs.groups.giraffe));
 atlas.retry(['giraffe_acting','giraffe_spin']);old.onload();assert.equal(atlas.ready('giraffe_acting'),false);finish(images);
 assert.ok(atlas.available(['giraffe_acting','giraffe_spin']));assert.equal(atlas.entries.stage.image,stage);
 atlas.release(packs.groups.giraffe);assert.equal(atlas.loaded,6);assert.equal(atlas.ready('giraffe_idle'),false);assert.equal(atlas.state,'ready');
});

test('微信按包复用任务，真实进度传给全部订阅者，失败可以重新下载',async()=>{
 const old=global.wx,tasks=[];try{
  global.wx={createCanvas:canvas,loadSubpackage(options){const task={options,onProgressUpdate(fn){this.progress=fn;}};tasks.push(task);return task;}};
  const p=require('../src/platform/wechat').createWechatPlatform(),one=[],two=[];
  const first=p.prepareArt('stage',v=>one.push(v)),same=p.prepareArt('stage',v=>two.push(v));assert.equal(first,same);assert.equal(tasks.length,1);
  tasks[0].progress({progress:47});assert.equal(one.at(-1),.47);assert.equal(two.at(-1),.47);tasks[0].options.success();await first;assert.equal(one.at(-1),1);
  const fail=p.prepareArt('giraffe');tasks[1].options.fail(new Error('offline'));await assert.rejects(fail,/offline/);
  const retry=p.prepareArt('giraffe');assert.equal(tasks.length,3);tasks[2].options.success();await retry;
 }finally{global.wx=old;}
});

test('微信本地图片先真实解码，分包回调不返回也不会卡住已有资源',()=>{
 const images=[];let downloads=0;const prepare=()=>{downloads++;return new Promise(()=>{});};prepare.localFirst=true;
 const atlas=new IllustrationAtlas(()=>{const i={};images.push(i);return i;},prepare);finish(images);assert.equal(atlas.state,'ready');assert.equal(downloads,0);
 atlas.ensure(['card_art','sigils'],true);finish(images);assert.ok(atlas.available(['card_art','sigils']));assert.equal(downloads,0);assert.ok(atlas.active<=2);
});
test('微信未安装图片先下载再解码，初次探测失败不污染错误状态和重试',async()=>{
 const images=[],requests=[];const prepare=(pack,progress,file)=>new Promise(resolve=>requests.push({pack,file,resolve}));prepare.localFirst=true;
 const atlas=new IllustrationAtlas(()=>{const i={};images.push(i);return i;},prepare);const probe=images[0];probe.onerror();assert.equal(requests.length,1);assert.equal(requests[0].file,require('../src/config/illustrations').stage.image);assert.equal(atlas.failed(packs.core),false);
 requests[0].resolve();await Promise.resolve();const actual=atlas.entries.stage.image;assert.notEqual(actual,probe);probe.onload();assert.equal(atlas.ready('stage'),false);actual.onload();finish(images);assert.equal(atlas.state,'ready');
});
test('开局一张瞬时手牌不要求整套阵法/重锤/车图集，阵法只等自己一张',()=>{
 const g=new Game();g.reset();g.world.clear();g.giveCard('aegis');let d=demand(g);assert.ok(d.required.includes('card_art'));for(const id of['hammer','rush_car','formation_a','formation_b','rift','ice_arrow'])assert.ok(!d.required.includes(id),id);
 g.run.active.hand=[];g.giveCard('taiji-circle');d=demand(g);assert.ok(d.required.includes('formation_a'));assert.ok(!d.required.includes('formation_b'));assert.ok(!d.required.includes('hammer'));
 g.run.active.hand=[];g.giveCard('butterfly-circle');d=demand(g);assert.ok(d.required.includes('formation_b'));assert.ok(d.required.includes('arcana'));
});

test('首屏就绪即预取首位Boss，战斗期间预取下一位；只把场上角色列为必需资源',()=>{
 const g=new Game();let d=demand(g);assert.ok(d.prefetch.includes('capybara'));assert.ok(!d.required.includes('capybara'));
 g.reset();g.run.encounters=1;g.world.create({boss:{kind:'masked-capybara'}});
 d=demand(g);assert.ok(d.prefetch.includes('giraffe_spin'));assert.ok(d.required.includes('capybara'));assert.ok(!d.required.includes('giraffe_spin'));
 g.world.clear();g.run.time=g.run.nextBossAt+.1;d=demand(g);assert.ok(!d.required.includes('giraffe_spin'));
 g.run.encounters=2;g.world.create({boss:{kind:'giraffe'}});d=demand(g);assert.ok(d.required.includes('giraffe_spin'));assert.ok(d.prefetch.includes('bear'));assert.ok(!d.prefetch.includes('bat'));
});

test('未来图集失败自动退避重试，成功图片不重载，并发保持两路',()=>{
 const images=[],atlas=new IllustrationAtlas(()=>{const i={};images.push(i);return i;});finish(images);
 const stage=atlas.entries.stage.image;atlas.prefetch(['capybara','fields','impacts'],0);
 const old=atlas.entries.capybara.image;old.onerror();atlas.prefetch(['capybara'],0);
 atlas.prefetch(['capybara'],1999);assert.equal(atlas.entries.capybara.image,null,'failed native image reference is released during backoff');assert.equal(atlas.entries.capybara.retries,undefined);
 atlas.prefetch(['capybara'],2000);assert.notEqual(atlas.entries.capybara,undefined);assert.equal(atlas.entries.capybara.retries,1);assert.ok(atlas.active<=2);
 finish(images);assert.ok(atlas.available(['capybara','fields','impacts']));
 const count=images.length;atlas.prefetch(['capybara'],50000);assert.equal(images.length,count);assert.equal(atlas.entries.stage.image,stage);
});

test('120Hz 回调限制到60帧，暂停/后台零绘制，持续超载降到30且恢复有滞回',()=>{
 const b=new FrameBudget(),g={mode:'running'};let draws=0;
 for(let i=0;i<120;i++)if(b.due(i*1000/120,b.fps(g)))draws++;assert.ok(draws>=59&&draws<=61);
 g.mode='paused';assert.equal(b.fps(g),0);assert.equal(b.fps(g,true),0);g.suspended=true;assert.equal(b.fps(g,true),0);
 for(let i=0;i<240;i++)b.sample(18,1/60,true);g.suspended=false;g.mode='running';assert.equal(b.fps(g),30);
 for(let i=0;i<60;i++)b.sample(2,1/60,true);assert.equal(b.fps(g),30);
 for(let i=0;i<1100;i++)b.sample(2,1/60,true);assert.equal(b.fps(g),60);
});

test('后台停止RAF链，暂停不重复绘制，返回时不会补跑离开期间的游戏时间',()=>{
 let h,next,scheduled=0;const app=start({canvas:canvas(),readRecord:()=>0,saveRecord(){},haptic(){},size:()=>({width:390,height:844,dpr:2}),bind(v){h=v;},frame(fn){next=fn;scheduled++;}});
 begin(app,h);let draws=0;const original=app.renderer.draw.bind(app.renderer);app.renderer.draw=(...args)=>{draws++;original(...args);};
 next(0);next(17);app.game.pause();const time=app.game.run.time;
 for(let i=0;i<30;i++)next(1000+i*17);assert.equal(draws,2);assert.equal(app.game.run.time,time);
 h.hide();const before=scheduled;next(2000);assert.equal(scheduled,before);assert.equal(draws,2);
 h.show();assert.equal(scheduled,before+1);app.game.resume();next(10000);assert.equal(app.game.run.time,time);next(10017);assert.ok(app.game.run.time>time);
});

test('高分手机与平板受像素预算控制，CSS输入、安全区和满拉尺度不变',()=>{
 const r=new Renderer(canvas());r.resize({width:390,height:844,dpr:3});assert.equal(r.canvas.width,780);assert.equal(r.canvas.height,1688);assert.deepEqual(r.toLogical(195,300),{x:195,y:300});
 r.resize({width:1024,height:1366,dpr:3,top:56,bottom:20});assert.ok(r.canvas.width*r.canvas.height<1603000);assert.ok(r.pullGain>=1.35);assert.equal(r.offsetY,56);
});

test('Boss 弱网不冻结、不弹面板，持续下落普通球；后台重试成功后完整预警再开战',()=>{
 let h,next;const images=[];
 const app=start({canvas:canvas(),createImage(){const i={};images.push(i);return i;},readRecord:()=>0,saveRecord(){},haptic(){},size:()=>({width:390,height:844,dpr:1}),bind(v){h=v;},frame(fn){next=fn;}});
 finish(images);app.renderer.art.ensure(['skin_art','sling_glove']);finish(images);app.renderer.draw(app.game);begin(app,h);app.game.run.time=app.game.run.nextBossAt-.1;
 const before=app.game.run.time;next(1000);assert.equal(app.renderer.resourceBlocked,false);
 // Resolve combat, then fail the upcoming boss image.
 for(let step=0;step<8&&!app.renderer.art.entries.capybara?.image;step++)for(const image of images)if(!image.src.includes('/capybara/'))image.onload?.();
 const boss=app.renderer.art.entries.capybara;assert.ok(boss.image);boss.image.onerror();next(1060);
 assert.ok(app.game.run.time>before);assert.equal(app.renderer.resourceBlocked,false);assert.ok(!app.renderer.actions.some(a=>a.action==='art-retry'));assert.equal(app.game.world.query('boss').length,0);
 app.game.world.clear();app.game.run.spawnIn=0;next(1080);assert.ok(app.game.world.query('balloon').length>0);
 const balloon=app.game.world.query('balloon')[0][1],y=balloon.position.y;
 next(3060);assert.notEqual(app.renderer.art.entries.capybara,boss);finish(images);next(3080);
 assert.ok(balloon.position.y>y);assert.equal(app.renderer.resourceBlocked,false);
 const time=app.game.run.time;assert.ok(app.game.run.nextBossAt-time>3.3);
 for(let i=0;i<230;i++)next(3100+i*20);
 assert.equal(app.game.world.query('boss').length,1);assert.ok(app.game.run.time>time);assert.equal(app.renderer.resourceBlocked,false);
});

test('真正需要的构筑资源失败仍冻结并提供重试，恢复不补跑等待时间',()=>{
 let h,next;const images=[];
 const app=start({canvas:canvas(),createImage(){const i={};images.push(i);return i;},readRecord:()=>0,saveRecord(){},haptic(){},size:()=>({width:390,height:844,dpr:1}),bind(v){h=v;},frame(fn){next=fn;}});
 finish(images);app.renderer.draw(app.game);begin(app,h);app.game.run.build.fire=1;
 const before=app.game.run.time;next(1000);assert.equal(app.renderer.resourceBlocked,true);
 const fields=app.renderer.art.entries.impacts;fields.image.onerror();next(1060);assert.ok(app.renderer.actions.some(a=>a.action==='art-retry'));
 app.renderer.art.retry(app.renderer.resourceDemand);finish(images);next(1120);assert.equal(app.renderer.resourceBlocked,false);assert.equal(app.game.run.time,before);
 next(1140);assert.ok(app.game.run.time>before);
});

test('各包路径、字节权重和配置一致；首屏比全量资源少一半以上',()=>{
 const sheets=require('../src/config/illustrations'),bytes=require('../src/config/art-bytes'),config=require('../game.json');let core=0,total=0;
 for(const pack of config.subpackages)assert.ok(fs.statSync(pack.root+'game.js').isFile(),'Missing subpackage entry: '+pack.name);
 for(const[id,s]of Object.entries(sheets)){assert.ok(config.subpackages.some(p=>p.name===s.pack&&s.image.startsWith(p.root)));const actual=fs.statSync(s.image).size;assert.equal(bytes[id],actual);total+=actual;if(packs.core.includes(id))core+=actual;}
 assert.ok(core/total<.45);assert.equal(config.subpackages.filter(p=>p.name!=='music').length,Object.keys(packs.groups).length);
 assert.equal(config.subpackages.find(p=>p.name==='music').root,'music/');
});

test('能量材质只后台预取，未就绪或失败不成为战斗或卡牌的加载门禁',()=>{
 const g=new Game();g.reset();g.run.build.fire=1;g.giveCard('leech-circle');
 const d=demand(g);assert.ok(d.prefetch.includes('energy'));assert.ok(!d.required.includes('energy'));assert.ok(!packs.core.includes('energy'));
 const images=[],atlas=new IllustrationAtlas(()=>{const i={};images.push(i);return i;});finish(images);atlas.ensure(['energy']);atlas.entries.energy.image.onerror();
 assert.equal(atlas.state,'ready');assert.ok(atlas.available(packs.core));
});

test('新Boss图集保留到退场结束，回收旧图且保留下一位，重开释放上一局图片',()=>{
 let next;const images=[],app=start({canvas:canvas(),createImage(){const i={};images.push(i);return i;},readRecord:()=>0,saveRecord(){},haptic(){},size:()=>({width:390,height:844,dpr:1}),bind(){},frame(fn){next=fn;}});
 const g=app.game,a=app.renderer.art;finish(images);g.reset();g.mode='paused';g.run.encounters=6;
 g.world.create({boss:{kind:'barista'}});
 next(0);finish(images);
 const current=a.entries.boss_barista.image,upcoming=a.entries.boss_loofah_granny.image;
 assert.ok(a.ready('boss_barista'));assert.ok(a.ready('boss_loofah_granny'));
 g.world.clear();g.run.defeat={kind:'barista'};next(17);
 assert.equal(a.entries.boss_barista.image,current,'whole outro must retain its sheet');
 g.run.defeat=null;next(34);
 assert.equal(a.ready('boss_barista'),false);assert.equal(current.onload,null);
 assert.equal(a.entries.boss_loofah_granny.image,upcoming,'successor must not decode twice');
 g.reset();g.mode='paused';next(51);finish(images);
 assert.equal(a.ready('boss_loofah_granny'),false);assert.equal(upcoming.onload,null);
 assert.ok(a.ready('capybara'));assert.ok(a.available(packs.core));
});

test('首页大动画进入战斗后回收，返回首页可恢复，静态立绘仍在且不重复解码',()=>{
 let next;const images=[],app=start({canvas:canvas(),createImage(){const i={};images.push(i);return i;},readRecord:()=>0,saveRecord(){},haptic(){},size:()=>({width:390,height:844,dpr:1}),bind(){},frame(fn){next=fn;}});
 const g=app.game,a=app.renderer.art;finish(images);a.ensure(['lobby_mascot','lobby_motion']);finish(images);
 const motion=a.entries.lobby_motion.image,still=a.entries.lobby_mascot.image;
 const before=a.snapshot().estimatedDecodedMiB;g.reset();next(0);
 assert.equal(a.ready('lobby_motion'),false);assert.equal(motion.onload,null);assert.equal(motion.onerror,null);
 assert.equal(a.entries.lobby_mascot.image,still);assert.ok(a.snapshot().estimatedDecodedMiB<=before-31.24);
 const revision=a.revision;a.release(['lobby_motion']);assert.equal(a.revision,revision,'empty release must not invalidate art state each frame');
 g.mode='lost';next(20);finish(images);assert.equal(a.ready('lobby_motion'),true);assert.notEqual(a.entries.lobby_motion.image,motion);assert.equal(a.entries.lobby_mascot.image,still);
});

test('点击开始时仍在解码的首页动画，完成后也会被回收',()=>{
 let next;const images=[],app=start({canvas:canvas(),createImage(){const i={};images.push(i);return i;},readRecord:()=>0,saveRecord(){},haptic(){},size:()=>({width:390,height:844,dpr:1}),bind(){},frame(fn){next=fn;}});
 const a=app.renderer.art;finish(images);a.ensure(['lobby_motion']);const pending=a.entries.lobby_motion.image;
 app.game.reset();next(0);assert.ok(!a.ready('lobby_motion'));pending.onload();next(20);assert.ok(!a.entries.lobby_motion);assert.equal(pending.onload,null);
});

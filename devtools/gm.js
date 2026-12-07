// BALLOON_DEV_GM_ONLY — imported only by the generated development entry.
// Never import this module from src/ or the production game.js.
const C=require('../src/config/collection'),P=require('../src/game/run-profile'),T=require('../src/game/training');
const storageKey='balloon-build:dev-gm:v1',marker='BALLOON_DEV_GM_ONLY';
const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
function localStore(){
 if(typeof wx!=='undefined'&&wx.getStorageSync)return{get:()=>wx.getStorageSync(storageKey)||null,set:v=>wx.setStorageSync(storageKey,v)};
 if(typeof localStorage!=='undefined')return{get:()=>{const v=localStorage.getItem(storageKey);return v?JSON.parse(v):null;},set:v=>localStorage.setItem(storageKey,JSON.stringify(v))};
 let value=null;return{get:()=>value,set:v=>{value=clone(v);}};
}
function amount(n,max){n=Number(n);if(!Number.isFinite(n)||n<1)throw Error('请输入正整数');return Math.min(max,Math.floor(n));}
function createHarness(base,store=localStore()){
 let data;try{data=store.get();}catch(_){data=null;}if(!data||data.schema!==1)data={schema:1,profile:P.clean(clone(base.readProfile?.())),record:base.readRecord?.()||0,difficulty:base.readDifficulty?.()||'standard',auto:false};
 const state={open:false,tab:0,relic:0,skin:0,boss:0,card:0,notice:'测试数据单独保存，不写入正常存档',resume:false,pressed:null,resetArmed:false};let app,input,buttons=[];
 function persist(){store.set(clone(data));}
 const platform={...base,readProfile:()=>clone(data.profile),saveProfile:v=>{data.profile=clone(v);persist();},readRecord:()=>data.record,saveRecord:v=>{data.record=v;persist();},readDifficulty:()=>data.difficulty,saveDifficulty:v=>{data.difficulty=v;persist();},readAuto:()=>!!data.auto,saveAuto:v=>{data.auto=!!v;persist();},frame(fn){return base.frame(now=>{if(state.open&&!app?.game.suspended){platform.frame(fn);return;}fn(now);});},bind(h){input=h;base.bind({...h,down,move,up,cancel(){state.pressed=null;h.cancel();},hide(){state.pressed=null;h.hide();}});}};
 function save(){platform.saveProfile(app.game.profile);}
 function redraw(){if(app)app.renderer.draw(app.game);}
 function close(resume=true){state.open=false;state.pressed=null;if(resume&&state.resume)app.game.resume();state.resume=false;if(!app.game.suspended)input.show();redraw();}
 function open(){input.cancel();state.resume=app.game.mode==='running';if(state.resume)app.game.pause();app.audio?.stopAll();app.music?.stopAll();state.open=true;state.resetArmed=false;redraw();}
 function addCoins(n){app.game.profile.coins=Math.min(99999999,app.game.profile.coins+amount(n,99999999));save();}
 function addChests(n){app.game.profile.tokens=Math.min(999998,app.game.profile.tokens+amount(n,499999)*2);save();}
 function unlockRelics(){app.game.profile.unlocked=C.relics.map(r=>r.id);save();}
 function unlockSkins(){app.game.profile.skins=C.skins.map(r=>r.id);save();}
 function equip(id){const k=C.relics.find(r=>r.id===id);if(!k)throw Error('遗物不存在');const p=app.game.profile;if(!p.unlocked.includes(id))p.unlocked.push(id);p.keepsake=id;save();}
 function restart(){input.cancel();app.game.reset();close(false);}
 function spawnBoss(index){if(!Number.isInteger(index)||index<0||index>=require('../src/config/bosses').length)throw Error('Boss序号无效');input.cancel();const g=app.game;g.reset();g.world.clear();g.run.encounters=g.run.bosses=index;g.run.scenery.chapter=index;g.run.spawnIn=2;require('../src/game/factory').spawnBoss(g);close(false);}
 function gold(){const g=app.game;if(!['running','paused'].includes(g.mode)||g.pausedRun)throw Error('请先开一局再生成金币气球');if(g.world.query('balloon').some(([,e])=>e.balloon.coinSurprise))throw Error('场上已有金币气球');const saved={time:g.run.time,seen:g.run.goldSeen,next:g.run.nextGoldAt,rng:g.metaRng,ready:g.relicArtReady};try{g.run.time=Math.max(35,g.run.time);g.run.goldSeen=0;g.run.nextGoldAt=0;g.metaRng=()=>0;g.relicArtReady=true;require('../src/game/special-relics').goldRoll(g,{});}finally{g.run.time=saved.time;g.run.goldSeen=saved.seen;g.run.nextGoldAt=saved.next;g.metaRng=saved.rng;g.relicArtReady=saved.ready;}if(!g.world.query('balloon').some(([,e])=>e.balloon.coinSurprise))throw Error('气球已达上限，请先清理场地');}
 function reset(){input.cancel();data={schema:1,profile:P.clean({}),record:0,difficulty:'standard',auto:false};persist();const g=app.game;g.profile=clone(data.profile);g.record=0;g.difficultyId='standard';g.autoEnabled=false;g.reset();g.mode='ready';g.world.clear();g.pausedRun=false;g.resultOpen=false;g.homePanel=null;close(false);}
 const api={marker,open,close,addCoins,addChests,unlockRelics,unlockSkins,equip,spawnBoss,gold,reset};
 function action(id){try{state.notice='已完成（仅测试存档）';if(!id.startsWith('reset'))state.resetArmed=false;
  if(id==='open')open();else if(id==='close')close();else if(id.startsWith('tab:'))state.tab=Number(id.slice(4));
  else if(id.startsWith('coins:'))addCoins(Number(id.slice(6)));else if(id==='relics')unlockRelics();else if(id==='skins')unlockSkins();else if(id==='chests')addChests(10);
  else if(id==='discoveries'){app.game.profile.discoveries=require('../src/config/upgrades').map(u=>u.id);save();}
  else if(id==='points'||id==='points-max'){const t=T.clean(app.game.profile.training),max=require('../src/config/training').maxPoints;t.points=id==='points-max'?max:Math.min(max,t.points+10);app.game.profile.training=t;save();}
  else if(id==='relic-prev'||id==='relic-next')state.relic=(state.relic+(id==='relic-next'?1:C.relics.length-1))%C.relics.length;
  else if(id==='equip'||id==='relic-run'){equip(C.relics[state.relic].id);if(id==='relic-run')restart();else state.notice='已装备，下局生效';}
  else if(id==='skin-prev'||id==='skin-next')state.skin=(state.skin+(id==='skin-next'?1:C.skins.length-1))%C.skins.length;
  else if(id==='skin-equip'){const p=app.game.profile,k=C.skins[state.skin].id;if(!p.skins.includes(k))p.skins.push(k);p.skin=k;save();state.notice='已换装，下局生效';}
  else if(id==='boss-prev'||id==='boss-next'){const n=require('../src/config/bosses').length;state.boss=(state.boss+(id==='boss-next'?1:n-1))%n;}
  else if(id==='boss-run')spawnBoss(state.boss);
  else if(id==='card-prev'||id==='card-next'){const n=require('../src/config/active-cards').cards.length;state.card=(state.card+(id==='card-next'?1:n-1))%n;}
  else if(id==='card-give'){if(app.game.mode!=='paused')throw Error('请先开一局');if(!app.game.giveCard(require('../src/config/active-cards').cards[state.card].id))throw Error('手牌已满，请先释放手牌');}
  else if(id==='heal'){if(app.game.mode!=='paused')throw Error('请先开一局');app.game.run.lives=app.game.run.maxLives;}
  else if(id==='gold')gold();else if(id==='reset'){if(state.resetArmed){reset();state.resetArmed=false;}else{state.resetArmed=true;state.notice='再次点击以清空测试存档，正常存档不受影响';}}
 }catch(e){state.notice='未执行：'+e.message;}redraw();}
 function hit(x,y){if(!app)return null;const p=app.renderer.toLogical(x,y);return buttons.find(b=>p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h)?.id||null;}
 function down(x,y,id){const button=hit(x,y);if(state.open||button==='open'){state.pressed={id,button};return;}input.down(x,y,id);}
 function move(x,y,id){if(state.open||state.pressed?.id===id)return;input.move(x,y,id);}
 function up(x,y,id){if(state.pressed?.id===id){const b=state.pressed.button;state.pressed=null;if(b&&hit(x,y)===b)action(b);return;}if(state.open)return;input.up(x,y,id);}
 function draw(){const r=app.renderer,c=r.ctx,dpr=r.info.dpr;buttons=[];c.save();c.setTransform(dpr*r.scale,0,0,dpr*r.scale,dpr*r.offsetX,dpr*r.offsetY);c.globalAlpha=1;
  const text=(s,x,y,size=12,color='#F2E9D1')=>r.text(s,x,y,size,color,'center',true),button=(id,label,x,y,w=150,h=36)=>{r.box(x,y,w,h,6,'#315463','#B2C4BF');text(label,x+w/2,y+h/2,12);buttons.push({id,x,y,w,h});};
  if(!state.open){button('open','GM 测试',180,8,70,28);c.restore();return;}
  c.fillStyle='#071B26E8';c.fillRect(0,0,390,r.height);const top=22,bottom=r.height-22;r.box(15,top,360,bottom-top,12,'#142D39','#7DADA9');text('GM · 仅开发测试',195,top+26,20);button('close','×',326,top+9,34,34);text('独立测试存档 · Release 无此面板',195,top+54,11,'#ABD3C5');
  ['资源','装备','战斗'].forEach((s,i)=>button('tab:'+i,(i===state.tab?'● ':'')+s,30+i*112,top+74,106,32));let y=top+122;
  const pair=(a,b)=>{button(a[0],a[1],30,y,158);button(b[0],b[1],202,y,158);y+=47;};
  if(state.tab===0){text('金币 '+app.game.profile.coins+'  · 宝箱 '+Math.floor(app.game.profile.tokens/2),195,y+3,13);y+=25;for(let i=0;i<3;i++)button('coins:'+([1000,10000,100000][i]),['+1千金币','+1万金币','+10万金币'][i],30+i*112,y,106);y+=47;pair(['relics','解锁全部遗物'],['skins','解锁全部皮肤']);pair(['discoveries','解锁全部图鉴'],['chests','增加10个宝箱']);pair(['points','加练 +10点'],['points-max','加练点数补满']);button('reset',state.resetArmed?'确认清空测试存档':'重置测试存档',30,y,330);}
  else if(state.tab===1){const relic=C.relics[state.relic],skin=C.skins[state.skin];button('relic-prev','‹',30,y,42);button('relic-next','›',318,y,42);text(relic.name,195,y+17,16);y+=48;require('../src/render/collection-art').item(r,relic,195,y+40,100);y+=106;const lines=relic.detail.match(/.{1,26}/g)||[];lines.forEach((s,i)=>text(s,195,y+i*16,10));y+=Math.max(46,lines.length*16+10);pair(['equip','解锁并装备（下局）'],['relic-run','带此遗物重开']);button('skin-prev','‹',30,y,42);button('skin-next','›',318,y,42);text(skin.name,195,y+17,15);y+=45;button('skin-equip','解锁并换装（下局生效）',30,y,330);}
  else{const names=['卡皮巴拉','长颈鹿','灰熊','蝙蝠','木马','咖啡师','丝瓜奶奶','诡术滑板','高雅企鹅','咆哮宝剑','拉链包子','老爷车','城市巴士','肯定绵羊','皇帝玉玺'];button('boss-prev','‹',30,y,42);button('boss-next','›',318,y,42);text((state.boss+1)+' / 15 · '+names[state.boss],195,y+17,14);y+=46;button('boss-run','重新开局，直达所选Boss',30,y,330);y+=56;const card=require('../src/config/active-cards').cards[state.card];button('card-prev','‹',30,y,42);button('card-next','›',318,y,42);text(card.name,195,y+17,14);y+=46;button('card-give','获得所选手牌',30,y,330);y+=47;pair(['heal','恢复本局生命'],['gold','生成金币气球']);text('开面板时暂停战斗，关闭后继续',195,y+14,11,'#ABD3C5');}
  const notice=state.notice.match(/.{1,27}/g)||[];notice.slice(0,2).forEach((s,i)=>text(s,195,bottom-45+i*17,11,'#F5DA9F'));c.restore();
 }
 function attach(value){if(app)throw Error('GM already attached');app=value;const original=app.renderer.draw;app.renderer.draw=function(...args){original.apply(this,args);draw();};if(typeof GameGlobal!=='undefined')GameGlobal.__balloonDevGM=api;if(typeof globalThis!=='undefined')globalThis.__balloonDevGM=api;redraw();return api;}
 return{platform,attach,state,action,get buttons(){return buttons;},api};
}
function startWechat(){const h=createHarness(require('../src/platform/wechat').createWechatPlatform());h.attach(require('../src/main').start(h.platform));return h;}
function startBrowser(){const h=createHarness(require('../src/platform/browser').createBrowserPlatform());h.attach(require('../src/main').start(h.platform));return h;}
module.exports={createHarness,startWechat,startBrowser,storageKey,marker};

const { Game } = require('./game/game');
const { Renderer } = require('./render/renderer');
const compliance = require('./game/compliance');
const log = require('./core/log');
const { AudioBus } = require('./audio/bus');
const { MusicBus } = require('./audio/music');
const {FrameBudget}=require('./core/frame-budget');
const {demand}=require('./game/art-demand');
const artPacks=require('./config/art-packs');
const bossSheets=['capybara','giraffe_idle','giraffe_spin','giraffe_cast','bear','bat','carousel',...require('./config/festival-bosses').map(b=>b.sheet),...Object.values(require('./config/boss-skill-art')).map(s=>s.id)];

function start(platform) {
  log.time('boot');

  const game = new Game({ record: platform.readRecord(), saveRecord: value => platform.saveRecord(value),
    difficulty: platform.readDifficulty ? platform.readDifficulty() : undefined,
    profile:platform.readProfile?.(),saveProfile:value=>{if(compliance.accepted(value))platform.saveProfile?.(value);},
    auto:platform.readAuto?platform.readAuto():false,saveAuto:value=>{if(platform.saveAuto)platform.saveAuto(value);},
    saveDifficulty: value => { if (platform.saveDifficulty) platform.saveDifficulty(value); } });
  const renderer = new Renderer(platform.canvas, platform.createLayer, platform.createImage, platform.prepareArt, platform.createShaderLayer,platform.loadingPolicy);
  game.runtime=platform.runtime;
  game.loadingPolicy=platform.loadingPolicy;
  // 首次进入不再拦弹窗：首页底部有勾选行，未勾选点开始会给提示。
  log.info('compliance', 'prompt=' + !!platform.privacyPrompt, 'need=' + compliance.need(game),
    'accepted=' + compliance.accepted(game.profile));
  const audio = new AudioBus(platform);
  const music = new MusicBus(platform);
  const budget=new FrameBudget();let preferred=0,scheduled=false,retired=0;
  let wasBlocked=false;
  function requestFrame(){if(!scheduled){scheduled=true;platform.frame(frame);}}

  let pointer = null, cardPointer=null,homePointer=null,activatingHome=false,complianceDrag=null,input,previous = null, lastHaptic = 0;
  let lastMode = game.mode, fpsMark = 0, fpsFrames = 0;

  function beginRun() { audio.stopAll(); music.stopAll(); game.reset(); }

  function cancel() {
    if (pointer !== null || game.aim) log.trace('input', 'cancel', 'pointer=' + pointer);
    pointer = null;cardPointer=null;homePointer=null;complianceDrag=null;renderer.homePressed=null; game.aim = null;game.aimOrigin=null;game.pendingShots=[];require('./game/active-cards').cancel(game);
    require('./game/auto-bow').reset(game);
    audio.stop(audio.charge); audio.charge = null;
  }

  function resize() {
    cancel();
    renderer.resize(platform.size());
    game.resize(renderer.height, renderer.pullGain,(renderer.viewport.safe.bottom||0)/renderer.scale);
    previous=null;budget.last=null;
    renderer.draw(game);requestFrame();
    log.info('layout', 'value=' + renderer.scale.toFixed(3) +
      ' offset=' + Math.round(renderer.offsetX) + ',' + Math.round(renderer.offsetY) +
      ' canvas=' + renderer.canvas.width + 'x' + renderer.canvas.height);
  }

  resize();

  platform.bind(input={
    pointer: () => pointer,

    down(x, y, id) {
      audio.show(); audio.unlock(); music.show(); music.unlock();
      // 能点到屏幕说明已经回到前台：只在 onHide/onShow 失配时才需要这一步
      if (game.suspended) {
        log.warn('life', '触摸时仍处于挂起态，自动恢复');
        game.suspended = false;
        requestFrame();
      }

      const p = renderer.toLogical(x, y);
      const action = renderer.actionAt(p.x, p.y);

      // 条款面板：可上下拖动阅读；未同意时提供「同意并开始 / 暂不同意」。
      if (game.compliance) {
        const fromStart = !!game.compliance.fromStart;
        complianceDrag = { id, y: p.y, scroll: game.compliance.scroll || 0 };
        if (action === 'consent-accept-start') {
          compliance.accept(game);
          if (fromStart) beginRun();
        } else if (action === 'consent-decline' || action === 'compliance-close') {
          compliance.close(game);
        }
        renderer.draw(game); previous = null; budget.last = null;
        return;
      }
      // 未同意就点开始：直接弹出同意窗口，同意后立即开局。
      if (platform.privacyPrompt && ['start','restart','resume-run','result-again'].includes(action) && !compliance.accepted(game.profile)) {
        compliance.open(game, 'privacy', { fromStart: true });
        renderer.draw(game); previous = null; budget.last = null;
        return;
      }
      if(!activatingHome&&['ready','won','lost'].includes(game.mode)&&!game.homePanel&&['start','resume-run','home-mascot','home-lottery','home-skins','home-traits','home-builds','home-training'].includes(action)){
        if(!homePointer){homePointer={id,action};renderer.homePressed=action;renderer.draw(game);}return;
      }
      if(renderer.resourceBlocked&&!action)return;
      if(platform.privacyPrompt&&!compliance.accepted(game.profile)&&action&&(/^(train-|keepsake:|skin:)/.test(action)||['lottery-draw','lottery-exchange'].includes(action))){compliance.open(game,'privacy');renderer.draw(game);return;}
      log.debug('input', 'down raw=' + Math.round(x) + ',' + Math.round(y) +
        ' logical=' + Math.round(p.x) + ',' + Math.round(p.y) +
        ' action=' + (action || 'none'));

      if(action?.startsWith('active:')){
        if(cardPointer===null&&require('./game/active-cards').begin(game,Number(action.slice(7)),p.x,p.y)){cardPointer=id;renderer.draw(game);}return;
      }
      if (action) {
        cancel();
        if (action === 'art-retry') renderer.art.retry(renderer.resourceDemand);
        else if (action === 'start' || action === 'restart'||action==='result-again') { beginRun(); }
        else if(action==='result-home'){game.resultOpen=false;game.homePanel=null;}
        else if(action==='result-skip'){game.resultSkipped=true;game.resultAge=Math.max(3.1,game.resultAge);}
        else if (action === 'pause') { audio.stopAll(); music.pause(); game.pause(); }
        else if (action === 'resume') game.resume();
        else if(action==='pause-home'){audio.stopAll();music.stopAll();game.returnHome();}
        else if(game.mode==='paused'&&['pause-menu','pause-settings','pause-restart','pause-performance'].includes(action))game.pauseView=action.slice(6)==='menu'?'main':action.slice(6);
        else if(action==='resume-run')game.resumeRun();
        else if (action === 'sound') { audio.setMuted(!audio.muted); music.setMuted(audio.muted); game.soundMuted = audio.muted; }
        else if(action==='auto-bow')game.setAuto(!game.autoEnabled);
        else if (action.startsWith('difficulty:')) game.setDifficulty(action.slice(11));
        else if(action==='upgrade-reroll')game.reroll();
        else if(action==='upgrade-skip')game.skipUpgrade();
        else if(action.startsWith('build-removal:'))require('./game/build-removal').select(game,action.slice(14));
        else if(action==='build-remove-confirm')require('./game/build-removal').confirm(game);
        else if(action==='endless')game.continueEndless();
        else if(action.startsWith('keepsake:'))require('./game/run-profile').select(game,action.slice(9));
        else if(action.startsWith('skin:'))require('./game/run-profile').skin(game,action.slice(5));
        else if(action==='train-buy')require('./game/training').buy(game);
        else if(action==='train-reset')require('./game/training').reset(game);
        else if(action.startsWith('train-plus:'))require('./game/training').allocate(game,action.slice(11),1);
        else if(action.startsWith('train-minus:'))require('./game/training').allocate(game,action.slice(12),-1);
        else if(action==='home-mascot')require('./game/home-performance').trigger(game);
        else if(action==='consent-toggle'){const accepted=compliance.accepted(game.profile);compliance.toggle(game);if(accepted)platform.saveProfile?.(game.profile);}
        else if(action==='open-age')compliance.open(game,'age');
        else if(action==='open-privacy')compliance.open(game,'privacy');
        else if(action==='open-terms')compliance.open(game,'terms');
        else if(action.startsWith('home-')){
          const kind=action.slice(5);
          if(kind==='close')require('./game/treasure-show').close(game);
          else if(kind==='prev'||kind==='next'){const n=game.homePanel?.kind==='skins'?require('./game/run-profile').skins.length:game.homePanel?.kind==='builds'?require('./config/upgrades').length:require('./game/run-profile').keepsakes.length;game.homePanel.page=Math.max(0,Math.min(Math.ceil(n/4)-1,(game.homePanel.page||0)+(kind==='next'?1:-1)));}
          else if(kind==='lottery')require('./game/treasure-show').open(game);
          else game.homePanel={kind:kind==='traits'?'traits':kind,page:0};
        }
        else if(action==='lottery-draw')require('./game/treasure-show').begin(game);
        else if(action==='lottery-claim')require('./game/run-profile').claim(game);
        else if(action==='lottery-exchange')require('./game/economy').exchange(game);
        else if(action==='lottery-pool'&&!game.lotteryShow&&game.homePanel)game.homePanel.pool=!game.homePanel.pool;
        else if(['lottery-pool-prev','lottery-pool-next'].includes(action)&&game.homePanel?.pool)game.homePanel.poolPage=Math.max(0,Math.min(Math.ceil(require('./config/collection').pool.length/12)-1,(game.homePanel.poolPage||0)+(action==='lottery-pool-next'?1:-1)));
        else if(action.startsWith('collection-focus:')&&game.homePanel)game.homePanel.focus=action.slice(17);
        else if(action.startsWith('lottery-count:')&&!game.lotteryShow)game.lotteryCount=Number(action.slice(14));
        else if(action.startsWith('build-open:'))game.loadoutView={role:action.slice(11)==='all'?null:action.slice(11),page:0};
        else if(action.startsWith('build-inspect:'))game.loadoutView={id:action.slice(14),page:0};
        else if(action==='build-close')game.loadoutView=null;
        else if(action==='build-list')game.loadoutView={role:game.loadoutView?.role,page:game.loadoutView?.page||0};
        else if(action.startsWith('build-item:'))game.loadoutView.id=action.slice(11);
        else if(action==='build-next'||action==='build-prev'){const n=require('./render/build-inspector').entries(game,game.loadoutView.role).length;game.loadoutView.page=Math.max(0,Math.min(Math.ceil(n/4)-1,game.loadoutView.page+(action==='build-next'?1:-1)));}
        else if (action === 'detail-close') game.upgradeDetail = null;
        else if (action.startsWith('detail:')) game.inspectUpgrade(action.slice(7));
        else if (action.startsWith('upgrade:')) game.selectUpgrade(action.slice(8));
        renderer.draw(game);
        previous=null;budget.last=null;
      } else if (pointer===null&&game.beginAim(p.x, p.y)) {
        pointer = id;
        log.trace('input', '起弓 id=' + id);
      } else {
        log.trace('input', 'down 既没命中按钮，也不在弹弓判定圈内');
      }
    },

    move(x, y, id) {
      const p = renderer.toLogical(x, y);
      if (complianceDrag && complianceDrag.id === id && game.compliance) {
        const next = complianceDrag.scroll - (p.y - complianceDrag.y);
        game.compliance.scroll = Math.max(0, Math.min(game.compliance.maxScroll || 0, next));
        renderer.draw(game); previous = null; budget.last = null;
        return;
      }
      if(homePointer?.id===id){renderer.homePressed=renderer.actionAt(p.x,p.y)===homePointer.action?homePointer.action:null;renderer.draw(game);return;}
      if(id===cardPointer&&game.run.active.drag){require('./game/active-cards').move(game,p.x,p.y);return;}
      if(id!==pointer)return;
      game.moveAim(p.x, p.y);
      log.trace('input', 'move logical=' + Math.round(p.x) + ',' + Math.round(p.y));
    },

    up(x, y, id) {
      const p = renderer.toLogical(x, y);
      if (complianceDrag && complianceDrag.id === id) { complianceDrag = null; return; }
      if(homePointer?.id===id){const action=homePointer.action;homePointer=null;renderer.homePressed=null;if(renderer.actionAt(p.x,p.y)===action){activatingHome=true;try{input.down(x,y,id);}finally{activatingHome=false;}}else renderer.draw(game);return;}
      if(id===cardPointer&&game.run.active.drag){require('./game/active-cards').release(game,p.x,p.y);cardPointer=null;return;}
      if(id!==pointer)return;
      game.moveAim(p.x, p.y);
      log.debug('input', 'up logical=' + Math.round(p.x) + ',' + Math.round(p.y));
      game.releaseAim();
      pointer = null;
    },

    cancel,
    hide() { log.info('life', 'hide → 挂起'); cancel(); audio.suspend(); music.suspend(); game.sounds = []; game.suspended = true; previous = null;budget.last=null; },
    show() { log.info('life', 'show → 恢复'); audio.show(); music.show(); game.suspended = false; previous = null;budget.last=null;requestFrame(); },
    resize
  });

  function frame(now) {
    scheduled=false;
    if(game.suspended){previous=null;return;}
    const needed=require('./platform/loading-policy').demand(game,demand(game),require('./config/illustrations'));renderer.resourceDemand=needed.required;
    if(game.loadingPolicy?.maxDecodedMiB)renderer.art.retain([...needed.required,...needed.prefetch]);
    game.resultArtReady=renderer.art.ready(game.lastRun?.result==='won'?'result_victory':'result_defeat');
    if(!game.resultOpen)renderer.art.release(['result_victory','result_defeat'].filter(id=>!needed.prefetch.includes(id)));
    // Home's 80-cel sheet is ~31.25 MiB decoded. Keep the small static mascot
    // for immediate menu returns, and release the motion image during combat.
    // Retry on later frames if it was still decoding when the player started.
    if(!['ready','won','lost'].includes(game.mode))renderer.art.release(['lobby_motion']);
    if(game.world.query('boss').length||game.run.defeat)retired=-1;
    else if(retired!==game.run.encounters){
      // Keep the whole death performance and the prefetched successor. Also
      // retire the previous run's boss sheets when restarting at encounter 0.
      if(renderer.art.state!=='disabled')renderer.art.release(bossSheets.filter(id=>!needed.required.includes(id)&&!needed.prefetch.includes(id)));
      retired=game.run.encounters;
    }
    renderer.art.ensure(needed.required,true);
    if(renderer.art.state==='ready')renderer.art.prefetch(needed.prefetch,now);
    game.bossArtReady=renderer.art.available(needed.boss);
    game.cardArtReady=renderer.art.available(require('./game/card-art-demand').reserve(game));game.sceneArtReady=renderer.art.available([require('./config/boss-scenes').destination(game.run.scenery)]);
    const keepScenes=new Set([...needed.required,...needed.prefetch]);
    renderer.art.release(require('./config/boss-scenes').themes.map(t=>t.sheet).filter(id=>id!=='stage'&&!keepScenes.has(id)));
    const missing=!renderer.art.available(needed.required);
    if(renderer.art.state==='ready')music.prefetch(now/1000);
    music.update(game,now/1000,missing);
    game.homeMotionReady=renderer.art.ready('lobby_motion');
    game.treasureArtReady=renderer.art.available(artPacks.collection);game.relicArtReady=renderer.art.ready('relic_stage');
    if(!['ready','won','lost'].includes(game.mode))renderer.art.release(artPacks.collection.filter(id=>!needed.required.includes(id)));
    const target=budget.fps(game,missing);
    // Paused screens are painted by input handlers. No full scene work per RAF.
    if(preferred!==target){preferred=target;if(platform.setFrameRate)platform.setFrameRate(target||10);}
    if(!budget.due(now,target)){requestFrame();return;}
    const clock=()=>typeof performance!=='undefined'&&performance.now?performance.now():Date.now(),mark=clock();
    const dt = previous === null ? 0 : Math.max(0,(now - previous) / 1000);
    previous = now;
    const blocked=renderer.resourceBlocked=missing;
    if(!blocked){game.update(wasBlocked?0:dt);audio.update(game,now/1000);}
    else if(!wasBlocked){cancel();audio.stopAll();}
    wasBlocked=blocked;

    if (!game.suspended && game.hurtHaptic) { platform.haptic(game.difficultyId === 'companion' ? 'medium' : 'heavy'); lastHaptic = now; }
    else if (!game.suspended && game.hitFeedback && now - lastHaptic > 280) { platform.haptic(); lastHaptic = now; }
    game.hurtHaptic = false;
    game.hitFeedback = false;

    if (game.mode !== lastMode) {
      log.info('state', lastMode + ' → ' + game.mode);
      lastMode = game.mode;
    }

    // 每 120 帧报一次帧率；慢帧单独告警（>50ms 说明掉到了 20fps 以下）
    if (dt > 0.05) log.warn('perf', '慢帧 dt=' + Math.round(dt * 1000) + 'ms');
    fpsFrames += 1;
    if (!fpsMark) fpsMark = now;
    if (fpsFrames >= 120) {
      log.debug('perf', 'fps=' + Math.round(fpsFrames * 1000 / (now - fpsMark)),
        'entities=' + game.world.entities.size);
      fpsMark = now; fpsFrames = 0;
    }

    renderer.draw(game, dt);
    budget.sample(clock()-mark,dt,game.mode==='running'&&!blocked);
    if(budget.draws%60===0)game.performance={...budget.snapshot(),entities:game.world.entities.size,projectiles:game.world.query('projectile').length,homing:game.world.query('projectile').filter(([,e])=>e.projectile.homing).length,art:renderer.art.snapshot(),materials:renderer.materials?.snapshot()};
    requestFrame();
  }

  renderer.draw(game);
  requestFrame();

  log.timeEnd('boot');
  log.debug('boot', '入口就绪 mode=' + game.mode + ' record=' + game.record);

  const app = { game: game, renderer: renderer, audio, music, performance:budget };
  try {
    if (typeof GameGlobal !== 'undefined') GameGlobal.__app = app;
    if (typeof globalThis !== 'undefined') globalThis.__app = app;
  } catch (e) { /* 忽略 */ }
  return app;
}

module.exports = { start: start };


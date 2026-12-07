const config = require('../config/game');
const log = require('../core/log');

// 只接受有限数值，其余一律回退到默认值（防止 NaN 污染布局计算）
function finite(v, d) {
  return typeof v === 'number' && isFinite(v) ? v : d;
}

function coord(t, a, b, c) {
  const v = t[a] !== undefined ? t[a] : (t[b] !== undefined ? t[b] : t[c]);
  return typeof v === 'number' ? v : undefined;
}

// 模拟器与真机的触摸对象不完全一致：identifier 可能缺失，坐标可能只有 pageX/pageY，
// changedTouches 也可能为空。统一归一化，避免 pointer 卡在 undefined 后"再也点不动"。
function pointOf(e) {
  const list = (e.changedTouches && e.changedTouches.length ? e.changedTouches : (e.touches || []));
  const t = list[0];
  if (!t) return null;
  const x = coord(t, 'clientX', 'pageX', 'x');
  const y = coord(t, 'clientY', 'pageY', 'y');
  if (x === undefined || y === undefined) return null;
  return { x: x, y: y, id: t.identifier === undefined ? 0 : t.identifier };
}

function matchPoint(e, id) {
  const list = (e.changedTouches && e.changedTouches.length ? e.changedTouches : (e.touches || []));
  const same = function (touch) { return (touch.identifier === undefined ? 0 : touch.identifier) === id; };
  const t = list.find(same) || list[0];
  if (!t) return null;
  const x = coord(t, 'clientX', 'pageX', 'x');
  const y = coord(t, 'clientY', 'pageY', 'y');
  if (x === undefined || y === undefined) return null;
  return { x: x, y: y, id: t.identifier === undefined ? 0 : t.identifier };
}

function readEnv() {
  const w = typeof wx !== 'undefined' ? wx : null;
  if (!w) return { env: 'node' };
  const info = {};
  try {
    if (w.getAccountInfoSync) {
      const acc = w.getAccountInfoSync();
      if (acc && acc.miniProgram) {
        info.env = acc.miniProgram.envVersion;
        info.appId = acc.miniProgram.appId;
      }
    }
  } catch (e) { /* 老基础库 */ }
  try {
    if (w.getAppBaseInfo) {
      const base = w.getAppBaseInfo();
      info.sdk = base.SDKVersion;
      info.lib = base.version;
    } else if (w.getSystemInfoSync) {
      const base = w.getSystemInfoSync();
      info.sdk = base.SDKVersion;
      info.lib = base.version;
    }
  } catch (e) { /* 忽略 */ }
  try {
    if (w.getDeviceInfo) {
      const dev = w.getDeviceInfo();
      info.brand = dev.brand; info.model = dev.model; info.platform = dev.platform;info.system=dev.system;
    }
  } catch (e) { /* 忽略 */ }
  if(!info.platform||!info.system)try{const sys=w.getSystemInfoSync?.();if(sys){info.platform=info.platform||sys.platform;info.system=info.system||sys.system;info.model=info.model||sys.model;info.brand=info.brand||sys.brand;}}catch(_){/* Older SDK */}
  return info;
}

function createWechatPlatform() {
  const canvas = wx.createCanvas();
  const env = readEnv();
  const loadingPolicy=require('./loading-policy').forDevice(env);
  const runtime=require('./runtime-mode').runtimeMode(env.platform,typeof GameGlobal!=='undefined'?GameGlobal:null);
  const remoteArt=require('./art-downloads').createArtDownloads(wx,require('../config/asset-delivery'));
  const artTasks={};
  function prepareArt(name,onProgress,imagePath,options={}) {
    if(remoteArt.has(name))return remoteArt.prepare(name,onProgress);
    // Local package images may already be installed even when the IDE never
    // completes a repeated loadSubpackage callback. Decode the requested file
    // normally; existence alone never marks the atlas image ready.
    if(!options.forcePackage&&imagePath&&/^art\/[a-z0-9_-]+\/[a-z0-9_.-]+\.(png|jpg)$/i.test(imagePath))try{
      const fs=wx.getFileSystemManager?.();
      if(fs?.accessSync){fs.accessSync(imagePath);if(onProgress)onProgress(1);return Promise.resolve();}
    }catch(_){/* Not installed: use the normal subpackage download below. */}
    let entry=artTasks[name];
    if(entry?.complete&&options.reloadPackage){delete artTasks[name];entry=null;}
    if(entry){if(onProgress){if(entry.progress<1)entry.listeners.push(onProgress);onProgress(entry.progress);}return entry.promise;}
    entry=artTasks[name]={progress:0,listeners:onProgress?[onProgress]:[]};
    let timer;
    entry.promise = new Promise((resolve, reject) => {
      if (!wx.loadSubpackage) { reject(new Error('小游戏分包不可用')); return; }
      let settled=false;
      const emit=p=>{entry.progress=Math.max(entry.progress,Math.min(1,p));entry.listeners.forEach(fn=>fn(entry.progress));};
      const finish=error=>{if(settled)return;settled=true;entry.complete=true;if(timer)clearTimeout(timer);if(error){try{entry.task?.abort?.();}catch(_){/* SDK may not support abort. */}reject(error);}else{emit(1);entry.listeners=[];resolve();}};
      if(typeof setTimeout==='function'){timer=setTimeout(()=>finish(new Error('分包下载超时: '+name)),25000);if(timer?.unref)timer.unref();}
      const task=entry.task=wx.loadSubpackage({ name, success(){finish();}, fail:finish });
      if(task?.onProgressUpdate)task.onProgressUpdate(e=>{if(!settled)emit((e.progress||0)/100);});
    }).catch(error => {if(timer)clearTimeout(timer);entry.listeners=[];delete artTasks[name];throw error;});
    return entry.promise;
  }
  // Probe installed images with wx.createImage before requesting the package.
  // This is an actual decode, including when code-package accessSync is absent.
  prepareArt.localFirst=true;

  log.info('boot', 'mode=' + log.mode,
    'level=' + log.level,
    'env=' + (env.env || '?'),
    'sdk=' + (env.sdk || '?'),
    'device=' + (env.brand || '?') + ' ' + (env.model || '?'), 'system='+(env.system||'?'),'runtime='+runtime.id,'loading='+loadingPolicy.id);

  // 界面上不再显示任何调试信息，日志只写文件
  log.info('log', 'file=' + (log.file || '(不可用，仅内存)'), 'bytes=' + log.fileBytes);

  // 运行时异常也要进日志，否则线上只能靠用户口述
  try {
    if (wx.onError) wx.onError(function (err) {
      log.error('crash', (err && err.message) || String(err), (err && err.stack) || '');
    });
    if (wx.onUnhandledRejection) wx.onUnhandledRejection(function (res) {
      log.error('promise', res && res.reason ? String(res.reason) : 'unhandled rejection');
    });
  } catch (e) { /* 忽略 */ }

  function size() {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    const width = Math.max(1, finite(info.windowWidth, 390)), height = Math.max(1, finite(info.windowHeight, 844));
    const insets = require('../core/viewport').windowInsets(info, width, height);
    let top = insets.top;
    let menuBottom = 0;
    if (wx.getMenuButtonBoundingClientRect) {
      try {
        // 注意：部分基础库/模拟器会返回 {} 或缺少 bottom，
        // undefined + 8 会变成 NaN，进而让 scale 和偏移全部变成 NaN，
        // 表现为画面正常但所有点击失效（Canvas 会忽略 NaN 的 translate/scale）。
        const rect = wx.getMenuButtonBoundingClientRect();
        const bottom = rect ? finite(rect.bottom, 0) : 0;
        if (bottom > 0 && bottom + 8 < height * 0.2) { menuBottom = bottom; top = Math.max(top, bottom + 8); }
      } catch (_) { /* older SDK */ }
    }
    const result = {
      width,
      height,
      dpr: Math.min(finite(info.pixelRatio, 1) || 1, 3),
      top: top,
      bottom: insets.bottom,
      left: insets.left,
      right: insets.right
    };
    log.debug('size', JSON.stringify(result), 'menuBottom=' + menuBottom,
      'safeTop=' + (info.safeArea ? info.safeArea.top : 'n/a'),
      'screen='+info.screenWidth+'x'+info.screenHeight+' origin='+info.screenLeft+','+info.screenTop);
    return result;
  }

  return {
    canvas: canvas,
    runtime,
    loadingPolicy,
    // 真机与开发者工具都要求先给出隐私指引，由 main.js 在首启弹出。
    privacyPrompt: true,
    createLayer() { return wx.createCanvas(); },
    createShaderLayer() { return wx.createCanvas(); },
    createImage() { return wx.createImage(); },
    prepareArt,
    prepareMusic() { return prepareArt('music'); },
    setFrameRate(fps){try{if(wx.setPreferredFramesPerSecond)wx.setPreferredFramesPerSecond(fps);}catch(_){/* RAF limiter remains active. */}},
    createAudioContext() { if (!wx.createWebAudioContext) throw new Error('Older SDK'); return wx.createWebAudioContext(); },
    readAudio(path) { return new Promise((resolve, reject) => wx.getFileSystemManager().readFile({ filePath: path, success: result => resolve(result.data), fail: reject })); },
    createSound() { const audio = wx.createInnerAudioContext(); audio.autoplay = false; return audio; },

    size: size,

    frame(fn) { return requestAnimationFrame(fn); },

    bind(handlers) {
      wx.onTouchStart(function (e) {
          for(const t of e.changedTouches?.length?e.changedTouches:e.touches||[]){const p=pointOf({changedTouches:[t]});if(p)handlers.down(p.x,p.y,p.id);}
      });
      wx.onTouchMove(function (e) {
          for(const t of e.changedTouches?.length?e.changedTouches:e.touches||[]){const p=pointOf({changedTouches:[t]});if(p)handlers.move(p.x,p.y,p.id);}
      });
      wx.onTouchEnd(function (e) {
          for(const t of e.changedTouches?.length?e.changedTouches:e.touches||[]){const p=pointOf({changedTouches:[t]});if(p)handlers.up(p.x,p.y,p.id);}
      });
      wx.onTouchCancel(function () { log.debug('touch', 'cancel'); handlers.cancel(); });
      wx.onHide(function () { log.info('life', 'hide'); log.flush(); handlers.hide(); });
      wx.onShow(function () { log.info('life', 'show'); handlers.resize(); handlers.show(); });
      if (wx.onWindowResize) wx.onWindowResize(function () { log.info('life', 'resize'); handlers.resize(); });
    },

    readProfile(){try{return wx.getStorageSync(config.storageKey+':profile');}catch(_){return null;}},
    saveProfile(value){try{wx.setStorageSync(config.storageKey+':profile',value);}catch(_){}},
    readDifficulty() { try { return wx.getStorageSync(config.storageKey + ':difficulty'); } catch (_) { return null; } },
    readAuto(){try{return wx.getStorageSync(config.storageKey+':auto')===true;}catch(_){return false;}},
    saveAuto(value){try{wx.setStorageSync(config.storageKey+':auto',!!value);}catch(_){/* Session still works. */}},
    saveDifficulty(id) { try { wx.setStorageSync(config.storageKey + ':difficulty', id); } catch (_) { /* 不影响游戏 */ } },
    readRecord() {
      try {
        const value = Number(wx.getStorageSync(config.storageKey)) || 0;
        log.debug('storage', 'read', config.storageKey, '=', value);
        return value;
      } catch (_) { return 0; }
    },

    saveRecord(score) {
      try {
        wx.setStorageSync(config.storageKey, score);
        log.debug('storage', 'write', config.storageKey, '=', score);
      } catch (_) { log.warn('storage', '写入失败（不影响游戏）'); }
    },

    haptic(type = 'light') { if (wx.vibrateShort) wx.vibrateShort({ type, fail() {} }); }
  };
}
module.exports = { createWechatPlatform: createWechatPlatform };

const config = require('../config/game');
const log = require('../core/log');
function createBrowserPlatform() {
  // 浏览器预览是开发工具，强制 dev：日志全开（输出到浏览器 Console）
  log.setMode('dev').setLevel('debug');
  log.info('boot', 'browser preview', 'mode=' + log.mode);
  const canvas = document.querySelector('canvas');
  return {
    canvas,
    runtime:require('./runtime-mode').runtimeMode('browser'),
    createLayer() { return document.createElement('canvas'); },
    createShaderLayer() { return document.createElement('canvas'); },
    createImage() { return new Image(); },
    prepareArt(name){const delivery=require('../config/asset-delivery'),files=delivery.packs[name];return files?Promise.resolve(Object.fromEntries(files.map(s=>[s.path,delivery.baseUrl+'/'+s.url]))):Promise.resolve();},
    createAudioContext() { const Audio = window.AudioContext || window.webkitAudioContext; return new Audio(); },
    readAudio(path) { return fetch('/' + path).then(r => { if (!r.ok) throw new Error('Audio unavailable'); return r.arrayBuffer(); }); },
    createSound() { return new Audio(); },
    size() {
      let css;
      try { css = getComputedStyle(document.documentElement); } catch (_) { /* headless test */ }
      const inset = (name, minimum = 8) => Math.max(minimum, parseFloat(css && css.getPropertyValue('--safe-' + name)) || 0);
      return { width: innerWidth, height: innerHeight, dpr: Math.min(devicePixelRatio || 1, 3), top: inset('top'), bottom: inset('bottom'), left: inset('left', 0), right: inset('right', 0) };
    },
    frame(fn) { return requestAnimationFrame(fn); },
    bind(h) {
      canvas.addEventListener('pointerdown', e => { if (e.button !== 0) return; canvas.setPointerCapture(e.pointerId); h.down(e.clientX, e.clientY, e.pointerId); });
      canvas.addEventListener('pointermove', e => h.move(e.clientX, e.clientY, e.pointerId));
      canvas.addEventListener('pointerup', e => h.up(e.clientX, e.clientY, e.pointerId));
      canvas.addEventListener('pointercancel', () => h.cancel());
      // Normal pointerup releases capture after the gesture already completed.
      // Only a still-active gesture should be cancelled; otherwise tapping a
      // card would immediately dismiss its lifted preview.
      canvas.addEventListener('lostpointercapture', e => { if(h.pointer()===e.pointerId)h.cancel(); });
      addEventListener('resize', () => h.resize());
      if (typeof window !== 'undefined' && window.visualViewport) window.visualViewport.addEventListener('resize', () => h.resize());
      document.addEventListener('visibilitychange', () => document.hidden ? h.hide() : h.show());
    },
    readRecord() { try { return Number(localStorage.getItem(config.storageKey)) || 0; } catch (_) { return 0; } },
    readProfile(){try{return JSON.parse(localStorage.getItem(config.storageKey+':profile'));}catch(_){return null;}},
    saveProfile(value){try{localStorage.setItem(config.storageKey+':profile',JSON.stringify(value));}catch(_){}},
    readDifficulty() { try { return localStorage.getItem(config.storageKey + ':difficulty'); } catch (_) { return null; } },
    readAuto(){try{return localStorage.getItem(config.storageKey+':auto')==='true';}catch(_){return false;}},
    saveAuto(value){try{localStorage.setItem(config.storageKey+':auto',String(!!value));}catch(_){/* Session still works. */}},
    saveDifficulty(id) { try { localStorage.setItem(config.storageKey + ':difficulty', id); } catch (_) { /* private mode */ } },
    saveRecord(score) { try { localStorage.setItem(config.storageKey, score); } catch (_) { /* private mode */ } },
    haptic() {}
  };
}
module.exports = { createBrowserPlatform };

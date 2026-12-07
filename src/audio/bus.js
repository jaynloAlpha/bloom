const sounds = require('../config/sounds');
const log = require('../core/log');

class AudioBus {
  constructor(platform) {
    this.platform = platform; this.context = null; this.master = null;
    this.buffers = {}; this.bytes = {}; this.voices = []; this.last = {}; this.variant = 0;
    this.unlocked = false; this.hidden = false; this.muted = false; this.charge = null; this.chargeReady = false; this.now = 0;
    // Load bytes early, but create/unlock audio only inside the first user gesture.
    if (platform.readAudio) for (const [id, sound] of Object.entries(sounds)) {
      this.bytes[id] = Promise.resolve().then(() => platform.readAudio(sound.src)).catch(() => null);
    }
  }
  unlock() {
    if (this.hidden) return;
    this.unlocked = true;
    if (!this.context && this.platform.createAudioContext) {
      try {
        const ctx = this.platform.createAudioContext();
        if (!ctx || !ctx.createBufferSource || !ctx.createGain) throw new Error('WebAudio unavailable');
        this.context = ctx;
        this.master = ctx.createGain(); this.master.gain.value = 0.55;
        if (ctx.createDynamicsCompressor) {
          const limiter = ctx.createDynamicsCompressor();
          limiter.threshold.value = -10; limiter.knee.value = 4; limiter.ratio.value = 10;
          limiter.attack.value = 0.003; limiter.release.value = 0.12;
          this.master.connect(limiter); limiter.connect(ctx.destination);
        } else this.master.connect(ctx.destination);
        const pending=Object.entries(this.bytes);let active=0;
        const pump=()=>{while(active<2&&pending.length){const[id,promise]=pending.shift();active++;promise.then(bytes=>{
          if(!bytes){active--;pump();return;}
          let settled = false;
          const done = buffer => { if (!settled) { settled = true; this.buffers[id] = buffer;active--;pump(); } };
          const fail = () => { if(!settled){settled = true;active--;pump();} };
          try {
            const decoded = ctx.decodeAudioData(bytes, done, fail);
            if (decoded && decoded.then) decoded.then(done, fail);
          } catch (_) { fail(); }
        });}};pump();
      } catch (_) { this.context = null; log.info('audio', '使用短音效兼容播放'); }
    }
    try { const result = this.context && this.context.resume && this.context.resume(); if (result && result.catch) result.catch(() => {}); } catch (_) { /* OS focus */ }
  }
  trim() { this.voices = this.voices.filter(v => !v.ended); }
  play(id, options = {}) {
    if (this.hidden || this.muted || !this.unlocked || !sounds[id]) return null;
    const spec = sounds[id]; this.trim();
    if (!options.loop && this.now - (this.last[id] === undefined ? -Infinity : this.last[id]) < spec.cooldown) return null;
    if (this.voices.length >= 6) {
      const victim = this.voices.filter(v => !v.loop && v.priority < spec.priority).sort((a, b) => a.priority - b.priority)[0];
      if (!victim) return null; this.stop(victim, false); this.trim();
    }
    // Never queue a shot for later: a late decoded sample is worse than silence.
    if (this.context && !this.buffers[id]) return null;
    const voice = { priority: spec.priority, loop: !!options.loop, ended: false, id };
    try {
      if (this.context) {
        const ctx = this.context, source = ctx.createBufferSource(), gain = ctx.createGain();
        source.buffer = this.buffers[id]; source.loop = voice.loop;
        source.playbackRate.value = options.rate || 1;
        const volume = spec.gain * (options.gain === undefined ? 1 : options.gain);
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.006);
        source.connect(gain); gain.connect(this.master);
        source.onended = () => { voice.ended = true; try { source.disconnect(); gain.disconnect(); } catch (_) {} };
        voice.source = source; voice.gain = gain; source.start();
      } else if (this.platform.createSound) {
        // This branch is bounded by the same six-voice budget. No per-frame creation.
        const sound = this.platform.createSound(); voice.sound = sound;
        sound.src = spec.src; sound.loop = voice.loop; sound.volume = Math.min(1, spec.gain * 0.55 * (options.gain === undefined ? 1 : options.gain));
        try { sound.playbackRate = options.rate || 1; } catch (_) {}
        const ended = () => { voice.ended = true; if (sound.destroy) sound.destroy(); };
        if (sound.onEnded) sound.onEnded(ended); else sound.onended = ended;
        if (sound.onError) sound.onError(ended); else sound.onerror = ended;
        const playing = sound.play(); if (playing && playing.catch) playing.catch(ended);
        if (!voice.loop) voice.timer = setTimeout(() => { if (!voice.ended) this.stop(voice, false); }, spec.duration * 1000 + 300);
      } else return null;
      this.voices.push(voice); this.last[id] = this.now; return voice;
    } catch (_) { this.stop(voice, false); return null; }
  }
  stop(voice, fade = true) {
    if (!voice || voice.ended) return;
    voice.ended = true; if (voice.timer) clearTimeout(voice.timer);
    try {
      if (voice.source) {
        const now = this.context.currentTime;
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setValueAtTime(voice.gain.gain.value, now);
        voice.gain.gain.linearRampToValueAtTime(0, now + (fade ? 0.018 : 0.001));
        voice.source.stop(now + (fade ? 0.02 : 0.002));
      } else if (voice.sound) { voice.sound.stop ? voice.sound.stop() : voice.sound.pause(); if (voice.sound.destroy) voice.sound.destroy(); }
    } catch (_) { /* already ended */ }
  }
  stopAll() { for (const voice of this.voices) this.stop(voice); this.voices = []; this.charge = null; this.chargeReady = false; }
  setMuted(muted) { this.muted = muted; if (muted) this.stopAll(); }
  suspend() { this.hidden = true; this.stopAll(); try { if (this.context && this.context.suspend) { const p = this.context.suspend(); if (p && p.catch) p.catch(() => {}); } } catch (_) {} }
  show() { this.hidden = false; /* next touch resumes: never replay old events */ }
  update(game, now) {
    this.now = now; this.trim();
    const active = !game.suspended && game.mode === 'running' && !this.hidden && !this.muted;
    const strength = active && game.aim ? game.pullStrength ? game.pullStrength() : Math.min(1, Math.hypot(game.aim.x, game.aim.y) / 96) : 0;
    if (strength > 0.1) {
      if (!this.charge || this.charge.ended) this.charge = this.play('charge_loop', { loop: true, gain: 0.32, rate: 0.75 + strength * 0.65 });
      if (this.charge) {
        const rate = 0.75 + strength * 0.65, volume = sounds.charge_loop.gain * (0.13 + strength * 0.32);
        if (this.charge.source) {
          const t = this.context.currentTime;
          const rateParam = this.charge.source.playbackRate, gainParam = this.charge.gain.gain;
          try {
            if (rateParam.setTargetAtTime) rateParam.setTargetAtTime(rate, t, 0.04); else rateParam.value = rate;
            if (gainParam.setTargetAtTime) gainParam.setTargetAtTime(volume, t, 0.04); else gainParam.value = volume;
          } catch (_) { this.stop(this.charge); this.charge = null; }
        } else if (this.charge.sound) {
          try { this.charge.sound.playbackRate = rate; this.charge.sound.volume = volume * 0.55; } catch (_) {}
        }
      }
      if (strength >= 0.88 && !this.chargeReady) { this.play('charge_ready', { gain: 0.55 }); this.chargeReady = true; }
      else if (strength < 0.8) this.chargeReady = false;
    } else { this.stop(this.charge); this.charge = null; this.chargeReady = false; }
    const events = game.sounds.splice(0);
    if (game.suspended || this.hidden) return;
    const seen = new Set();
    const alert=events.some(e=>['life_lost','game_over','boss_warning','boss_tell'].includes(e.id));
    // Important alerts keep their place in a large burst of simultaneous pops.
    events.sort((a, b) => (sounds[b.id] ? sounds[b.id].priority : 3) - (sounds[a.id] ? sounds[a.id].priority : 3));
    for (const event of events) {
      if (seen.has(event.id)) continue; seen.add(event.id);
      if(event.id==='coin_collect'&&alert)continue;
      let id = event.id;
      if (id === 'release') id = event.strength >= 0.88 ? 'release_full' : event.strength >= 0.5 ? 'release_mid' : 'release_soft';
      if (id === 'pop') {
        if (now - (this.last.pop === undefined ? -Infinity : this.last.pop) < 0.065) continue;
        this.last.pop = now; id = 'pop_' + (this.variant++ % 3 + 1);
      }
      this.play(id);
    }
  }
}
module.exports = { AudioBus };

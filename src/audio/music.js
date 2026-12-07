const tracks = require('../config/music');
const { pacing } = require('../game/director');
const log = require('../core/log');

// Compressed native/media playback: never decode long music into WebAudio PCM.
// At most two players, including a pending load or an outgoing crossfade.
class MusicBus {
  constructor(platform) {
    this.platform = platform; this.slots = []; this.current = null;
    this.ready = false; this.loading = false; this.retryAt = 0;
    this.unlocked = false; this.hidden = false; this.muted = false; this.paused = true;
    this.desired = null; this.candidate = null; this.candidateAt = 0;
    this.now = 0; this.last = null; this.run = null; this.wins = 0; this.victoryUntil = 0;
    this.duck = 1; this.failed = {}; this.gesture = 0;
    this.positions = {};
  }
  prefetch(now) {
    if (this.ready || this.loading || now < this.retryAt || !this.platform.createSound) return;
    this.loading = true;
    Promise.resolve().then(() => this.platform.prepareMusic ? this.platform.prepareMusic() : null)
      .then(() => { this.loading = false; this.ready = true; })
      .catch(() => { this.loading = false; this.retryAt = this.now + 15; log.warn('music', '音乐分包暂不可用，战斗继续'); });
  }
  unlock() { this.unlocked = true; this.gesture++; }
  show() { this.hidden = false; this.last = null; }
  pause() {
    if (!this.paused) this.pauseAt = this.now;
    this.paused = true;
    for (const slot of this.slots) if (slot.playing) {
      try { slot.sound.pause(); } catch (_) {}
      slot.playing = false;
    }
  }
  suspend() { this.hidden = true; this.pause(); this.last = null; }
  setMuted(value) { this.muted = !!value; if (this.muted) this.pause(); }
  drop(slot) {
    if (!slot || slot.dead) return;
    slot.dead = true; this.slots = this.slots.filter(s => s !== slot);
    if (slot.everPlayed && tracks[slot.id].loop && Number.isFinite(slot.sound.currentTime)) this.positions[slot.id] = slot.sound.currentTime % tracks[slot.id].duration;
    if (this.current === slot) this.current = null;
    try {
      if (slot.sound.stop) slot.sound.stop(); else slot.sound.pause();
      if (slot.sound.destroy) slot.sound.destroy();
      else { slot.sound.removeAttribute?.('src'); slot.sound.load?.(); }
    } catch (_) {}
  }
  stopAll() { for (const slot of [...this.slots]) this.drop(slot); this.desired = null; }
  fail(slot, blocked = false) {
    if (slot.dead) return;
    if (blocked) { slot.playing = false; slot.blockedGesture = this.gesture; return; }
    this.failed[slot.id] = this.now + 15; this.drop(slot);
    log.warn('music', '音轨暂不可用，保留游戏音效');
  }
  play(slot) {
    if (slot.dead || slot.playing || !slot.ready || this.paused || this.hidden || this.muted || !this.unlocked || slot.blockedGesture === this.gesture) return;
    try {
      slot.playing = true; slot.everPlayed = true;
      const result = slot.sound.play();
      if (result?.catch) result.catch(error => {
        // Autoplay policy needs another human gesture, not a per-frame retry loop.
        if (!slot.dead) this.fail(slot, error?.name === 'NotAllowedError');
      });
    } catch (_) { this.fail(slot); }
  }
  make(id) {
    if (!this.ready || (this.failed[id] || 0) > this.now) return null;
    if (this.slots.length >= 2) this.drop(this.slots.find(s => s !== this.current));
    let slot;
    try {
      const sound = this.platform.createSound();
      slot = { id, sound, ready: false, playing: false, dead: false, mix: 0, volume: -1, written: -Infinity, rate: id === 'boss' ? 2.2 : id === 'victory' ? 4 : .8 };
      this.slots.push(slot);
      const ready = () => {
        if (slot.dead || slot.ready) return;
        slot.ready = true;
        // Continue the arrangement when returning to a wave, rather than
        // repeating its opening every time the pressure phase changes.
        if (tracks[id].loop && this.positions[id] > .1) {
          try { if (sound.seek) sound.seek(this.positions[id]); else sound.currentTime = this.positions[id]; } catch (_) {}
        }
        this.activate(slot);
      };
      const error = () => this.fail(slot);
      const ended = () => {
        if (!slot.dead && !tracks[id].loop) { slot.ended = true; slot.playing = false; }
      };
      if (sound.onCanplay) sound.onCanplay(ready);
      else sound.oncanplay = ready;
      if (sound.onError) sound.onError(error); else sound.onerror = error;
      if (sound.onEnded) sound.onEnded(ended); else sound.onended = ended;
      sound.autoplay = false; sound.loop = tracks[id].loop; sound.volume = 0;
      if ('preload' in sound) sound.preload = 'auto';
      sound.src = tracks[id].src;
      if (sound.readyState >= 2) ready();
      else sound.load?.();
      return slot;
    } catch (_) { if (slot) this.fail(slot); else this.failed[id] = this.now + 15; return null; }
  }
  activate(slot) {
    if (slot.dead || !slot.ready || slot.id !== this.desired || this.paused || this.hidden || this.muted || !this.unlocked) return;
    if (this.current !== slot) {
      for (const other of this.slots) if (other !== slot) other.rate = slot.rate;
      this.current = slot;
    }
    this.play(slot);
  }
  update(game, now, loading = false) {
    this.now = now;
    const dt = this.last === null ? 0 : Math.min(.1, Math.max(0, now - this.last)); this.last = now;
    const r = game.run;
    if (r !== this.run) {
      this.stopAll(); this.run = r; this.wins = r.bosses; this.victoryUntil = 0;
      this.candidate = null; this.failed = {}; this.duck = 1; this.positions = {}; this.pauseAt = undefined;
    }
    if (r.bosses > this.wins) {
      // A late download must not replay an old victory during the next fight.
      this.victoryUntil = this.ready && this.unlocked ? now + tracks.victory.duration : 0;
      this.wins = r.bosses;
    }
    if (game.mode === 'lost' || game.mode === 'won') { this.victoryUntil = 0; this.stopAll(); this.pause(); return; }
    if (this.hidden || this.muted || game.suspended || game.mode === 'paused' || loading || !this.unlocked) {
      this.pause(); return;
    }
    // Wall time can jump by minutes when RAF is suspended in the background.
    if (this.pauseAt !== undefined) {
      if (this.victoryUntil > this.pauseAt) this.victoryUntil += Math.max(0, now - this.pauseAt);
      this.pauseAt = undefined;
    }
    this.paused = false;
    const boss = r.bossWarning || game.world.query('boss').length > 0;
    const phase = pacing(r.time).name;
    const raw = boss ? 'boss' : now < this.victoryUntil ? 'victory' : ['pressure','rise'].includes(phase) && game.mode !== 'ready' ? 'pressure' : 'flow';
    if (this.candidate !== raw) { this.candidate = raw; this.candidateAt = now; }
    if (raw !== this.desired && (!this.desired || ['boss','victory'].includes(raw) || this.desired === 'victory' || now - this.candidateAt >= 1)) this.desired = raw;
    let next = this.slots.find(s => s.id === this.desired && !s.ended);
    if (!next) next = this.make(this.desired);
    if (next) this.activate(next);
    const targetDuck = game.mode === 'upgrade' ? .4 : game.hurt ? .6 : game.aim ? .75 : 1;
    this.duck += (targetDuck - this.duck) * (1 - Math.exp(-dt / (targetDuck < this.duck ? .06 : .4)));
    for (const slot of [...this.slots]) {
      if (!slot.ready) continue;
      const target = slot === this.current ? 1 : 0;
      const step = dt * slot.rate;
      slot.mix += Math.max(-step, Math.min(step, target - slot.mix));
      if (!target && slot.mix === 0 && slot.playing) { this.drop(slot); continue; }
      if (slot === this.current) this.play(slot);
      const volume = Math.max(0, Math.min(1, .42 * slot.mix * this.duck * (game.mode === 'ready' ? .65 : 1)));
      if (now - slot.written >= .04 && Math.abs(volume - slot.volume) >= .003) {
        try { slot.sound.volume = volume; slot.volume = volume; slot.written = now; } catch (_) { this.fail(slot); }
      }
    }
  }
}
module.exports = { MusicBus };

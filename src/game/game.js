const config = require('../config/game');
const log = require('../core/log');
const { World } = require('../core/world');
const { clamp } = require('../core/math');
const { spawnFormation, shoot } = require('./factory');
const progression = require('./progression');
const systems = require('./systems');
const visual = require('../config/visuals');
const { createLayout } = require('../core/layout');
const { modes, difficulty } = require('../config/difficulties');
class Game {
  constructor(options = {}) {
    this.rng = options.rng || Math.random;
    this.metaRng=options.metaRng||Math.random;
    this.saveRecord = options.saveRecord || (() => {});
    this.saveDifficulty = options.saveDifficulty || (() => {});
    this.saveAuto=options.saveAuto||(()=>{});this.autoEnabled=!!options.auto;
    this.profile=require('./run-profile').clean(options.profile);this.saveProfile=options.saveProfile||(()=>{});
    this.record = options.record || 0; this.world = new World(); this.layout = createLayout(); this.pullGain = 1;
    this.difficultyId = modes.some(m => m.id === options.difficulty) ? options.difficulty : 'standard';
    this.reset(); this.mode = 'ready';
  }
  reset() {
    this.relicGesture=null;this.relicCastScale=0;this.relicStepScale=0;this.resultOpen=false;this.resultAge=0;this.resultSkipped=false;this.buildRemoval=null;
    this.homePanel=null;this.homePerformance=null;this.lotteryShow=null;this.loadoutView=null;this.pauseView='main';this.homingFrame=null;this.coinBurst=null;this.coinFlights=[];this.coinHud={age:1,amount:0,pending:0,wait:0};this.aimOrigin=null;this.pendingShots=[];this.pausedRun=false;
    this.world.clear(); this.feedback = []; this.sounds = []; this.aim = null; this.accumulator = 0; this.hitFeedback = false; this.hurtHaptic = false; this.hurt = null; this.upgradeDetail = null; this.upgradeSelection = null;this.fusionNotice=null;
    this.run = { stats: { ...config.player }, build: {}, score: 0, popped: 0, shots: 0, time: 0, lives: config.run.lives, maxLives:config.run.lives,active:require('./active-cards').init(),handOffset:0,defeat:null,hitStop:0,level: 1, xp: 0, pending: 0, choices: [], cooldown: 0,
      spawnIn: 2.8, formation: 0, nextBossAt: difficulty(this).firstBoss||config.stream.firstBoss, bosses: 0, encounters: 0, bossWarning: false, restUntil: 0, reentryPending: false, recoveryUntil: 0, chargeTime: 0, fullChargeTime:0, seeds: [], wardReady: false, wardStart: 0, stars:0,starTime:0,clutchCooldown:0,seal:null,downburst:null,scenery:require('./scenery-director').create() };
    this.run.buildPicks=0;
    this.run.difficultyId=this.difficultyId;
    this.run.rewardDifficulty=this.difficultyId;
    this.run.draft=require('./rogue-progress').init();this.run.endless=false;this.run.replays=[];
    this.run.draft.ascensionGated=true;this.run.draft.ascensions=0;
    this.mode = 'running'; spawnFormation(this, { opening: true });
    require('./run-profile').start(this);
    require('./auto-bow').reset(this);
  }
  sound(id, strength = 1) {
    if (this.sounds.length < config.limits.sounds) this.sounds.push({ id, strength });
    else if (['life_lost', 'game_over', 'boss_warning','boss_defeat','boss_deflate','card_cast'].includes(id)) {
      const index = this.sounds.findIndex(s => ['pop', 'release', 'release_soft', 'release_mid', 'boss_hit'].includes(s.id));
      if (index >= 0) this.sounds[index] = { id, strength };
    }
  }
  loseLife(position, count = 1, escaped = null) {
    if(this.run.active.invulnerable>0){require('./depth-professions').protectedHit(this,position);return;}
    if(require('./terminal-skills').protect(this))return;
    // A split formation crossing together is one failure beat, rather than
    // several hearts disappearing in the same instant. Boss escapes bypass it.
    if(escaped&&this.run.time<(this.run.leakGuardUntil||0))return;
    if(this.run.lives>0&&require('./depth-professions').protect(this,position))return;
    if(escaped&&require('./build-seal').has(this.run,'glass'))count++;
    count=require('./companion').protect(this,count,position);
    const lost = Math.min(this.run.lives, count); if (!lost) return;
    if(escaped)this.run.leakGuardUntil=this.run.time+.8;
    this.run.lives -= lost; this.hurtHaptic = true;
    if(this.run.depth)this.run.depth.combo=0;
    const recent = this.hurt && this.hurt.age < 0.12 ? this.hurt : null;
    this.hurt = { age: 0, total: 0.65, x: position.x, y: position.y, escaped, hearts: lost + (recent ? recent.hearts : 0), from: recent ? recent.from : this.run.lives + lost };
    this.sound('life_lost');
  }
  update(dt) {
    if(this.resultOpen&&!this.suspended&&this.resultArtReady!==false)this.resultAge+=clamp(dt,0,config.maxFrame);
    require('./home-performance').update(this,dt);
    require('./treasure-show').update(this,dt);
    require('./economy').step(this,dt);
    if(this.fusionNotice&&!this.suspended&&this.mode==='running'){this.fusionNotice.left-=clamp(dt,0,config.maxFrame);if(this.fusionNotice.left<=0)this.fusionNotice=null;}
    if (this.hurt && !this.suspended && !['paused', 'upgrade'].includes(this.mode)) {
      this.hurt.age += clamp(dt, 0, config.maxFrame);
      if (this.hurt.age >= this.hurt.total) this.hurt = null;
    }
    if (this.upgradeSelection && !this.suspended) {
      this.upgradeSelection.time += clamp(dt, 0, config.maxFrame);
      if (this.upgradeSelection.time >= this.upgradeSelection.total) {
        const id = this.upgradeSelection.id; this.upgradeSelection = null; progression.choose(this, id, true);
      }
      return;
    }
    if (this.mode !== 'running' || this.suspended) return;
    const elapsed=clamp(dt,0,config.maxFrame);
    this.run.skinPulseAge=Math.min(1,(this.run.skinPulseAge??1)+elapsed);
    if(this.run.active.selection)this.run.active.pickAge=(this.run.active.pickAge||0)+elapsed;
    const stopped=require('./boss-outro').step(this,elapsed);
    require('./scenery-director').transitionStep(this,elapsed);
    if(stopped){this.accumulator=0;return;}
    this.accumulator += elapsed;
    while (this.accumulator >= config.step && this.mode === 'running') {
      systems.step(this, config.step); this.accumulator -= config.step;
    }
    if (this.mode !== 'running') this.accumulator = 0;
  }
  beginAim(x, y) {
    if(require('./card-expansion').frozenBow(this))return false;
    if (this.mode !== 'running' || this.suspended || x<0 || x>config.width || y<0 || y>this.layout.height) return false;
    require('./auto-bow').reset(this,1.5);this.run.chargeTime = 0;this.run.fullChargeTime=0;this.aimOrigin={x,y}; this.aim = { x: 0, y: 0 };require('./special-relics').begin(this,x,y);return true;
  }
  moveAim(x, y) {
    if (!this.aim) return;
    const origin=this.aimOrigin||{x:this.slingX,y:this.layout.slingY};
    const dx = (x - origin.x) * this.pullGain, dy = Math.max(0, y - origin.y) * this.pullGain;
    const factor = Math.min(1, config.sling.maxPull / (Math.hypot(dx, dy) || 1));
    this.aim = { x: dx * factor, y: dy * factor };
    require('./special-relics').move(this,x,y);
  }
  releaseAim(automatic=false) { let pull=this.aim,meta; if(pull&&!automatic){const gesture=require('./special-relics').release(this,pull);pull=gesture.pull;meta=gesture.meta;}this.relicGesture=null;this.aim=null;this.aimOrigin=null;if(!automatic)require('./auto-bow').reset(this,1.5);return pull?automatic?shoot(this,pull):require('./manual-bow').release(this,pull,meta):false; }
  resize(height, pullGain = 1, bottomInset = 0) {
    this.slingBottomInset=Number.isFinite(bottomInset)?Math.max(0,bottomInset):0;
    this.pullGain = Number.isFinite(pullGain) ? Math.max(1, pullGain) : 1;
    if (!Number.isFinite(height) || height < 600 || height === this.layout.height) return;
    const old = this.layout, next = createLayout(height);
    const ratio = (next.dangerY - config.stream.top) / (old.dangerY - config.stream.top);
    for (const [, e] of this.world.query('position')) {
      if (e.balloon) {
        const radius = require('./enemy-shapes').shape(e).ry;
        const progress = (e.position.y - config.stream.top) / (old.dangerY - radius - config.stream.top);
        e.position.y = config.stream.top + progress * (next.dangerY - radius - config.stream.top);
        if (e.balloon.ghost) e.balloon.ghost.triggerY = config.stream.top + (e.balloon.ghost.triggerY - config.stream.top) * ratio;
      }
      else if (e.projectile) {
        if(e.projectile.returnY!==undefined)e.projectile.returnY=next.slingY;
        e.position.y = next.slingY + (e.position.y - old.slingY) * ratio;
        e.velocity.y *= ratio;
      } else if (!e.boss) e.position.y *= next.height / old.height;
    }
    for (const f of this.feedback) f.y *= next.height / old.height;
    this.layout = next; this.relicGesture=null;this.aim = null;this.aimOrigin=null;this.pendingShots=[];
  }
  choose(id) { return progression.choose(this, id); }
  reroll(){return progression.reroll(this);}
  skipUpgrade(){return progression.skip(this);}
  continueEndless(){if(this.mode!=='won')return false;this.run.endless=true;this.mode='running';this.run.hitStop=0;this.accumulator=0;this.sound('choose');return true;}
  giveCard(id,source='reward'){return require('./active-cards').draw(this,id,true,source);}
  useCard(uid,x,y){return require('./active-cards').play(this,uid,x,y);}
  get slingX(){return config.sling.x;}
  pullStrength() { return this.aim ? Math.min(1, Math.hypot(this.aim.x, this.aim.y) * difficulty(this).pullPower / config.sling.maxPull) : 0; }
  setDifficulty(id) {
    if (this.mode !== 'paused' || !modes.some(m => m.id === id)) return false;
    const before = difficulty(this); this.difficultyId = id; const after = difficulty(this);
    this.run.difficultyId=id;
    if(this.pausedRun||!['ready','won','lost'].includes(this.mode))this.run.rewardDifficulty=require('../config/economy').lower(this.run.rewardDifficulty||before.id,id);
    for (const [, e] of this.world.query('balloon')) {
      require('./balloon-rules').retune(e.balloon,id);
      const progress = (e.position.y - config.stream.top) / (this.layout.dangerY - require('./enemy-shapes').shape(e).ry - config.stream.top);
      e.collider.radius = after.radius;
      const body=require('./enemy-shapes').shape(e);
      e.position.y = config.stream.top + progress * (this.layout.dangerY - body.ry - config.stream.top);
      e.balloon.baseX = Math.max(after.radius + 7, Math.min(config.width - after.radius - 7, e.balloon.baseX));
      e.position.x = Math.max(body.rx + 1, Math.min(config.width - body.rx - 1, e.position.x));
      if (e.balloon.ghost && e.balloon.ghost.state === 'tell' && after.ghostTell > before.ghostTell) e.balloon.ghost.timer = Math.max(e.balloon.ghost.timer, after.ghostTell);
    }
    for (const [, e] of this.world.query('boss')) {
      const b = e.boss, ratio = b.hp / b.maxHp;
      b.baseHp = b.baseHp || b.maxHp / before.bossHp;
      b.maxHp = Math.round(b.baseHp * after.bossHp); b.hp = b.maxHp * ratio;
      // 切换后至少保留八秒，避免已等待很久的Boss立即超时。
      if (after.bossEscape < before.bossEscape) b.age = Math.min(b.age, after.bossEscape - 8);
    }
    require('./auto-bow').reset(this);this.run.spawnIn = Math.max(this.run.spawnIn, 1.5); this.saveDifficulty(id); this.sound('choose'); return true;
  }
  setAuto(value){if(this.mode!=='paused')return false;this.autoEnabled=!!value;require('./auto-bow').reset(this);this.saveAuto(this.autoEnabled);this.sound('choose');return true;}
  selectUpgrade(id) {
    if (this.mode !== 'upgrade' || this.upgradeSelection || !this.run.choices.includes(id)) return false;
    this.buildRemoval=null;this.upgradeDetail = null; this.upgradeSelection = { id, time: 0, total: 0.38 }; this.sound('choose'); this.sound('charge_ready'); return true;
  }
  inspectUpgrade(id) { if (this.mode === 'upgrade' && this.run.choices.includes(id)) this.upgradeDetail = id; }
  pause() { if (this.mode === 'running') { this.relicGesture=null;this.mode = 'paused';this.pauseView='main'; this.aim = null;this.aimOrigin=null;this.pendingShots=[];require('./active-cards').cancel(this);require('./auto-bow').reset(this); this.accumulator = 0; log.info('game', 'pause'); } }
  resume() { if (this.mode === 'paused') { this.mode = 'running'; log.info('game', 'resume'); } }
  returnHome(){if(this.mode!=='paused')return false;this.pausedRun=true;this.mode='ready';this.homePanel=null;this.homePerformance=null;this.loadoutView=null;this.sounds=[];return true;}
  resumeRun(){if(!this.pausedRun||!['ready','won','lost'].includes(this.mode)||this.homePanel)return false;this.pausedRun=false;this.mode='running';this.accumulator=0;require('./auto-bow').reset(this,1.5);return true;}
  finish(mode) {
    if(this.run.settled)return;
    require('./build-seal').clear(this,true);require('./auto-bow').reset(this);
    this.mode = mode; this.aim = null;this.aimOrigin=null;this.pendingShots=[];this.pausedRun=false;
    this.record = Math.max(this.record, this.run.score);
    require('./run-profile').settle(this,mode);
    this.resultOpen=true;this.resultAge=0;this.resultSkipped=false;
    this.saveRecord(this.record);
    log.info('game', 'finish=' + mode, 'score=' + this.run.score,
      'popped=' + this.run.popped, 'bosses=' + this.run.bosses,
      'level=' + this.run.level, 'record=' + this.record);
    if(mode==='won'){this.profile.victories++;this.sound('boss_defeat');}else this.sound('game_over');this.saveProfile(this.profile);
  }
}
module.exports = { Game };



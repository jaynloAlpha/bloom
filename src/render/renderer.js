const config = require('../config/game');
const theme = require('../config/theme');
const upgrades = require('../config/upgrades');
const compactHud=require('./compact-hud');
const visual = require('../config/visuals');
const { drawProjectile } = require('./projectile-fx');
const retro = require('./retro');
const { FxAtlas } = require('./fx-atlas');
const { drawCards, icon: drawUpgradeIcon } = require('./upgrade-cards');
const { drawBoss, drawBossRails } = require('./boss-art');
const { scenery, foreground } = require('./scenery');
const spells = require('./spell-art');
const { shotProfile } = require('../game/build');
const vfxShapes = require('./vfx-shapes');
const vfxConfig = require('../config/vfx');
const { drawBalloon } = require('./balloon-art');
const bossGeometry = require('../game/boss-geometry');
const hurtArt = require('./hurt-feedback');
const { IllustrationAtlas } = require('./illustration-atlas');
const { difficulty } = require('../config/difficulties');
const movingStage=require('./moving-stage');

// 只接受有限数值，否则回退默认值：NaN 一旦进入 scale/offset，
// 点击判定会全部失效，而画面因为 Canvas 忽略 NaN 变换看起来仍然正常。
function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }

class Renderer {
  constructor(canvas, createLayer, createImage, prepareArt, createShaderLayer, loadingPolicy) {
    this.createLayer=createLayer;
    this.createShaderLayer=createShaderLayer;
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.actions = []; this.priority = []; this.time = 0;
    this.fx = new FxAtlas(); // Legacy golden FX are not loaded by the game.
    this.art = new IllustrationAtlas(createImage, prepareArt, loadingPolicy);
    const paper = retro.makePaper(createLayer);
    this.paperPattern = null;
    if (paper && this.ctx.createPattern) {
      try { this.paperPattern = this.ctx.createPattern(paper, 'repeat'); } catch (_) { /* 老设备回退静态纸纹 */ }
    }
  }
  resize(info) {
    const v = require('../core/viewport').viewport(info);
    this.viewport = v;
    this.info = { ...info, width: v.width, height: v.height, dpr: v.dpr };
    this.scale = v.scale;
    this.pullGain = v.pullGain;
    this.height = v.logicalHeight;
    this.offsetX = v.offsetX;
    this.offsetY = v.offsetY;
    const { width, height, dpr } = v;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
  }
  toLogical(x, y) { return { x: (x - this.offsetX) / this.scale, y: (y - this.offsetY) / this.scale }; }
  actionAt(x, y) {
    const hit = list => list.find(b => {
      if(b.polygon){let inside=false;for(let i=0,j=b.polygon.length-1;i<b.polygon.length;j=i++){const a=b.polygon[i],d=b.polygon[j];if((a.y>y)!==(d.y>y)&&x<(d.x-a.x)*(y-a.y)/(d.y-a.y)+a.x)inside=!inside;}return inside;}
      if(!b.angle)return x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;
      const dx=x-b.x-b.w/2,dy=y-b.y-b.h/2,cos=Math.cos(b.angle),sin=Math.sin(b.angle);
      return Math.abs(dx*cos+dy*sin)<=b.w/2&&Math.abs(-dx*sin+dy*cos)<=b.h/2;
    });
    const b = hit(this.priority) || hit(this.actions);
    return b && b.action;
  }
  box(x, y, w, h, r, fill, stroke = theme.ink) {
    const c = this.ctx; r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = theme.outline; c.stroke(); }
  }
  text(text, x, y, size = 14, color = theme.ink, align = 'left', bold = false) {
    const c = this.ctx; c.fillStyle = color;
    size=Math.max(10,size);const font=size>=20?theme.titleFont:/^[\d\s.,:+%×/−+()Lv.-]+$/.test(String(text))?theme.numberFont:theme.font;
    c.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
    c.textAlign = align; c.textBaseline = 'middle'; c.fillText(String(text), x, y);
  }
  circle(x, y, r, fill) { const c = this.ctx; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); }
  line(points, color, width = 2) {
    const c = this.ctx; c.beginPath(); points.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  button(action, label, x, y, w, h, primary = true) {
    this.box(x + 3, y + 4, w, h, 12, theme.ink);
    this.box(x, y, w, h, 12, primary ? theme.yellow : theme.paper);
    this.line([[x + 14, y + 7], [x + w - 14, y + 7]], '#FFF5D780', 1);
    this.text(label, x + w / 2, y + h / 2, 19, theme.ink, 'center', true);
    this.actions.push({ action, x, y, w, h });
  }
  control(action, kind, x, y, size = 44) {
    this.box(x + 2, y + 2, size, size, size / 2, theme.ink);
    this.box(x, y, size, size, size / 2, theme.paper);
    const cx = x + size / 2, cy = y + size / 2;
    if (kind === 'pause') {
      this.line([[cx - 4, cy - 6], [cx - 4, cy + 6]], theme.ink, 3);
      this.line([[cx + 4, cy - 6], [cx + 4, cy + 6]], theme.ink, 3);
    } else if (kind === 'sound' || kind === 'muted') {
      const c = this.ctx; c.fillStyle = theme.ink;
      c.beginPath(); c.moveTo(cx - 8, cy - 3); c.lineTo(cx - 4, cy - 3); c.lineTo(cx + 1, cy - 7); c.lineTo(cx + 1, cy + 7); c.lineTo(cx - 4, cy + 3); c.lineTo(cx - 8, cy + 3); c.closePath(); c.fill();
      if (kind === 'muted') { this.line([[cx + 4, cy - 4], [cx + 10, cy + 4]], theme.red, 2); this.line([[cx + 10, cy - 4], [cx + 4, cy + 4]], theme.red, 2); }
      else { c.strokeStyle = theme.ink; c.lineWidth = 1.5; c.beginPath(); c.arc(cx + 1, cy, 7, -0.8, 0.8); c.stroke(); }
    } else {
      const c = this.ctx; c.fillStyle = theme.paper; c.beginPath(); c.moveTo(cx - 4, cy - 7); c.lineTo(cx + 8, cy); c.lineTo(cx - 4, cy + 7); c.closePath(); c.fill();
    }
    this.actions.push({ action, x, y, w: size, h: size });
  }
  heart(x, y, filled, size=1) {
    const c = this.ctx; c.save(); c.translate(x, y);c.scale(size,size);
    c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-12, -3, -4, -10, 0, -4); c.bezierCurveTo(4, -10, 12, -3, 0, 4);
    retro.ink(c, filled ? theme.red : '#CDBC94', 1.2); c.restore();
  }
  background(game) {
    if(this.art.state !== 'disabled') {
      movingStage.background(this,game);
      return;
    }
    scenery(this, game);
  }
  balloon(entity) {
    if (entity.balloon.ghost && entity.balloon.ghost.state === 'rush') this.ghostBalloon(entity);
    else drawBalloon(this, entity);
    require('./rogue-fx').enemy(this,entity);
  }
  ghostBalloon(entity) {
    if(require('./painted-art').balloon(this,entity))return;
    const c = this.ctx, p = entity.position, r = entity.collider.radius;
    c.save(); c.translate(p.x, p.y);
    // 向上飘散的尾部强调向下冲刺；主体保持可命中的实体轮廓。
    for (let i = 0; i < 3; i++) {
      const side = i - 1, points = Array.from({ length: 15 }, (_, j) => { const u = j / 14; return { x: side * r * 0.5 + Math.sin(this.time * 8 - u * 5 + i) * 6 * u, y: -9 - u * (42 + i * 8), width: r * 0.2 * (1 - u) }; });
      vfxShapes.ribbon(c, points, '#9EB9AC', 3, 0.22); vfxShapes.ribbon(c, points.map(p => ({ ...p, width: p.width * 0.24 })), '#E0F1DC', 1, 0.35);
    }
    c.globalAlpha = 0.94;
    c.beginPath(); c.moveTo(-r, 11); c.bezierCurveTo(-r - 7, -29, r + 7, -29, r, 11);
    c.quadraticCurveTo(15, 23, 9, 12); c.quadraticCurveTo(1, 27, -5, 13); c.quadraticCurveTo(-14, 25, -r, 11);
    c.closePath(); retro.ink(c, '#D6E0C9', 2.1, '#536D67');
    this.line([[-r * 0.65, -9], [-r * 0.45, -15], [0, -19]], '#F0F5DD', 1.4);
    retro.oval(c, -7, -2, 3.5, 6, '#344D49', null); retro.oval(c, 7, -2, 3.5, 6, '#344D49', null);
    retro.oval(c, 0, 9, 3, 4.5, '#344D49', null); c.restore();
  }
  hud(game) {
    compactHud.draw(this,game);
    const c = this.ctx;
    const nearest = game.world.query('balloon').reduce((max, [, e]) => Math.max(max, e.position.y + require('../game/enemy-shapes').shape(e).ry), 0);
    const dangerY = game.layout.dangerY, danger = nearest > dangerY - 85;
    c.save(); c.globalAlpha = danger ? 0.65 + Math.sin(this.time * 5) * 0.15 : 0.3;
    c.setLineDash([5, 9]); this.line([[24, dangerY], [366, dangerY]], danger ? theme.red : '#8C7954', 1); c.setLineDash([]);
    retro.star(c, 24, dangerY, 3.5, theme.yellow); retro.star(c, 366, dangerY, 3.5, theme.yellow); c.restore();
  }
  sling(game) {
    if(this.art.state !== 'disabled'){require('./painted-sling').sling(this,game);require('./card-expansion-fx').frozenSling(this,game);return;}
    const c = this.ctx, s = { ...config.sling, x:game.slingX,y: game.layout.slingY }, v = visual.sling;
    const bottom = this.height;
    const aim = game.aim || { x: 0, y: 0 }, strength = game.pullStrength();
    const shot = shotProfile(game.run);
    const recoil = game.aim ? 0 : Math.sin(Math.PI * Math.min(1, game.run.cooldown / shot.cooldown)) * 8;
    const tremble = strength > 0.88 && game.aim ? Math.sin(this.time * 37) * 0.85 : 0;
    const x = s.x + aim.x / game.pullGain + tremble, y = s.y + aim.y / game.pullGain - recoil;
    const left = s.x - v.forkWidth / 2 + strength * 5, right = s.x + v.forkWidth / 2 - strength * 5;
    const tip = s.y - v.forkRise + recoil * 0.3, joint = s.y + v.jointDrop;
    // 握柄延伸到屏幕外，省去远景底座；两侧叉头占据前景。
    this.line([[s.x, bottom + 35], [s.x - 2, joint + 12], [left + 7, tip + 8]], theme.ink, v.gripWidth + 5);
    this.line([[s.x - 2, joint + 12], [right - 5, tip + 6]], theme.ink, 34);
    this.line([[s.x, bottom + 35], [s.x - 2, joint + 12], [left + 7, tip + 8]], '#A97744', v.gripWidth);
    this.line([[s.x - 2, joint + 12], [right - 5, tip + 6]], '#BE8D50', 29);
    this.line([[s.x - 7, bottom + 24], [s.x - 8, joint + 12], [left + 4, tip + 5]], '#D9A560', 17);
    this.line([[s.x + 2, joint + 9], [right - 8, tip + 6]], '#E4B56F', 12);
    this.line([[s.x - 12, joint + 8], [left + 6, tip + 16]], '#F1D197', 3);
    this.line([[s.x + 7, joint - 4], [right - 10, tip + 17]], '#6F4C2D', 1.2);
    for (let i = 0; i < 3; i++) {
      const gx = left + 22 + i * 9, gy = tip + 24 + i * 15;
      this.line([[gx - 4, gy], [gx + 2, gy + 3], [gx + 5, gy + 10]], '#6F4C2D', 0.9);
    }
    for (let i = 0; i < 5; i++) this.line([[s.x - 18, bottom - 38 + i * 9], [s.x + 17, bottom - 44 + i * 9]], '#7F4939', 7);
    // 双层皮筋的亮边随拉力收细。
    this.line([[left, tip], [x, y], [right, tip]], theme.ink, 9 - strength * 2);
    this.line([[left, tip - 1], [x, y - 1], [right, tip - 1]], '#A75A3D', 4 - strength);
    for (const fork of [left, right]) {
      this.box(fork - 13, tip - 10, 26, 21, 5, theme.paper);
      this.line([[fork - 10, tip - 3], [fork + 10, tip - 1]], theme.ink, 1);
      this.line([[fork - 10, tip + 3], [fork + 10, tip + 5]], theme.ink, 1);
    }
    if (game.aim) {
      const pullGain = Math.min(difficulty(game).pullPower, s.maxPull / (Math.hypot(aim.x, aim.y) || 1));
      const vx = -aim.x * s.speed * shot.speed * pullGain, vy = -aim.y * s.speed * shot.speed * pullGain;
      const assist = game.world.query('boss').some(([, e]) => bossGeometry.inhaling(e.boss));
      for (let i = 1; i <= 28; i++) {
        const t = i * 0.034, ty = s.y + vy * t + (game.run.build.speed ? 0 : s.gravity * t * t / 2);
        let tx = s.x + vx * t, left = game.run.stats.bounce + (assist ? 1 : 0), reflected = false;
        while ((tx < 6 || tx > 384) && left > 0) { tx = tx < 6 ? 12 - tx : 768 - tx; left--; reflected = true; }
        if (tx < 6 || tx > 384 || ty < config.stream.top) break;
        c.globalAlpha = (game.run.build.focus && strength < 0.88 ? 0.38 : 0.76) * (1 - i / 36); this.circle(tx, ty, Math.max(1.5, 3 - i * 0.055), reflected ? '#357493' : '#793C28');
      }
      c.globalAlpha = 1;
    }
    const ready = Math.max(0, 1 - game.run.cooldown / shot.cooldown);
    const radius = visual.projectile.loadedRadius * (game.aim ? 1 + strength * 0.1 : 0.8 + ready * 0.2);
    // 白手套从屏幕底缘握住握柄，强化第一人称的近景感。
    const handShift = recoil * 0.2;
    retro.oval(c, s.x - 7, bottom + 5 + handShift, 31, 31, theme.paper, theme.ink, 2.6);
    for (let i = 0; i < 3; i++) this.box(s.x - 18, bottom - 25 + i * 10 + handShift, 42 - i * 2, 13, 6, theme.paper);
    c.save(); c.translate(s.x + 25, bottom - 25 + handShift); c.rotate(-0.38); retro.oval(c, 0, 0, 10, 20, theme.paper, theme.ink, 2.4); c.restore();
    for (let i = 0; i < 3; i++) this.line([[s.x - 19 + i * 6, bottom - 3], [s.x - 20 + i * 6, bottom + 4]], '#7A6E57', 0.9);
    this.box(x - radius - 4, y - 8, radius * 2 + 8, 18, 6, '#82513B');
    drawProjectile(this, x, y, radius, game.run.build, this.time, { loaded: true, strength, alpha: game.aim ? 1 : 0.35 + ready * 0.65 });
  }
  icon(kind, x, y, color) {
    this.box(x - 20, y - 20, 40, 40, 8, theme.paper);
    drawUpgradeIcon(this, kind, x, y, color, 0.58);
  }
  poster(x, y, w, h) {
    this.box(x + 5, y + 6, w, h, 12, theme.ink);
    this.box(x, y, w, h, 12, theme.paper);
    this.box(x + 7, y + 7, w - 14, h - 14, 7, null, '#BDA270');
    for (const px of [x + 15, x + w - 15]) {
      retro.star(this.ctx, px, y + 17, 3, theme.yellow);
      retro.star(this.ctx, px, y + h - 17, 3, theme.yellow);
    }
  }
  film() {
    const c = this.ctx, h = this.height;
    c.save();
    if (this.paperPattern) {
      const phase = Math.floor(this.time * 12) % 4;
      c.globalAlpha = this.art.state === 'disabled' ? 0.75 : 0.12; c.translate(phase * 37, phase * 19); c.fillStyle = this.paperPattern;
      c.fillRect(-phase * 37, -phase * 19, 390, h);
    } else {
      c.fillStyle = '#6E532C12';
      for (let i = 0; i < 80; i++) c.fillRect((i * 73 + 19) % 390, (i * 137 + 11) % h, 1, 0.8);
    }
    c.restore();
    c.save(); c.fillStyle = '#5E452B0A'; c.fillRect(0, 0, 3, h); c.fillRect(387, 0, 3, h);
    c.globalAlpha = (Math.floor(this.time * 12) % 3) * 0.006;
    c.fillStyle = '#FFF4CF'; c.fillRect(0, 0, 390, h); c.restore();
  }
  overlay(game) {
    const c = this.ctx, r = game.run;
    if(!['ready','won','lost'].includes(game.mode)||game.homePanel){c.fillStyle = 'rgba(41,34,23,0.43)'; c.fillRect(0, 0, 390, this.height);}
    this.actions = [];
    // 面板在可用高度内居中，操作热区使用同一个位移。
    const shift = (this.height - config.height) / 2;
    c.save(); c.translate(0, shift);
    if(['paused','upgrade'].includes(game.mode)&&require('./build-inspector').draw(this,game)){this.actions.forEach(a=>a.y+=shift);c.restore();return;}
    if(game.mode==='paused'){require('./pause-ui').draw(this,game);this.actions.forEach(a=>a.y+=shift);c.restore();return;}
    if(['ready','won','lost'].includes(game.mode)){require('./home-ui').draw(this,game);this.actions.forEach(a=>a.y+=shift);c.restore();return;}
    if (game.mode === 'upgrade') {
      drawCards(this, game);
      this.actions.forEach(a => { a.y += shift; }); c.restore(); return;
    }
    this.poster(30, game.mode === 'ready' ? 291 : game.mode === 'paused' ? 194 : 230, 330, game.mode === 'ready' ? 316 : game.mode === 'paused' ? 492 : 354);
    if (game.mode === 'ready') {
      this.text('气球游园会', 195, 334, 25, theme.ink, 'center', true);
      this.line([[80, 357], [310, 357]], theme.ink, 1);
      retro.star(c, 70, 357, 4, theme.yellow); retro.star(c, 320, 357, 4, theme.yellow);
      drawProjectile(this, 195, 411, 21, {}, this.time, { loaded: true });
      if (this.art.state === 'loading') {
        const p=this.art.progress();c.save();c.lineWidth=3;c.strokeStyle='#C6B18B';c.beginPath();c.arc(195,411,29,0,Math.PI*2);c.stroke();c.strokeStyle=theme.yellow;c.beginPath();c.arc(195,411,29,-Math.PI/2,-Math.PI/2+Math.PI*2*p);c.stroke();c.restore();
        this.box(80, 494, 230, 8, 4, '#C6B18B');
        this.box(80, 494, Math.max(2, 230 * this.art.progress()), 8, 4, theme.yellow);
        this.text(Math.floor(p*100)+'%',195,411,16,theme.ink,'center',true);
        this.text('加载中',195,471,12,theme.muted,'center');
      } else if (this.art.state === 'error') {
        this.text('美术加载失败', 195, 461, 13, theme.primary, 'center');
        this.button('art-retry', '重试', 63, 479, 264, 52);
      } else this.button('start', '开始', 63, 479, 264, 52);
      const keeps=require('../game/run-profile').available(game.profile);keeps.forEach((k,i)=>{const x=195+(i-(keeps.length-1)/2)*49;this.box(x-22,536,44,33,8,game.profile.keepsake===k.id?'#EACB8A':'#F5E7C8');drawUpgradeIcon(this,k.icon,x,551,'#9B835F',.43);this.actions.push({action:'keepsake:'+k.id,x:x-22,y:532,w:44,h:44});});
      const chosen=keeps.find(k=>k.id===game.profile.keepsake)||keeps[0];this.text(chosen.name+' · '+chosen.detail,195,581,10,theme.muted,'center');
    } else {
      this.text(game.mode==='won'?'游园通关':'结束', 195, 279, 24, theme.ink, 'center', true);
      retro.star(c, 98, 341, 13, theme.yellow); retro.star(c, 292, 341, 13, theme.yellow);
      this.text(r.score, 195, 340, 54, theme.primary, 'center', true);
      this.text('最高 ' + game.record, 195, 383, 12, theme.muted, 'center');
      this.text('击破 ' + r.popped + '    等级 ' + r.level + '    Boss ' + r.bosses, 195, 425, 13, theme.ink, 'center');
      if(game.mode==='won'){this.button('endless','继续无尽',63,469,264,46);this.button('restart','新的一局',63,532,264,40,false);}else this.button('restart', '再来一次', 63, 480, 264, 52);
    }
    this.actions.forEach(a => { a.y += shift; }); c.restore();
  }
  draw(game, dt = 0) {
    this.sceneGame=game;
    this.priority=[];
    this.art.drawCalls=0;
    if (!game.suspended && ['running','ready','won','lost'].includes(game.mode)) this.time += Math.max(0, Math.min(0.05, num(dt, 0)));
    const c = this.ctx, dpr = this.info.dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1;
    // DPR can be fractional under the pixel budget. Cover the rounded backing
    // store as well, so the final row stays opaque instead of partly transparent.
    c.fillStyle = '#000000'; c.fillRect(0, 0, this.canvas.width/dpr, this.canvas.height/dpr);
    const home=['ready','won','lost'].includes(game.mode);
    c.translate(this.offsetX, this.offsetY); c.scale(this.scale, this.scale);
    c.save();
    c.beginPath();c.rect(0,this.viewport.backgroundY,390,this.viewport.backgroundHeight);c.clip();
    c.translate(0,this.viewport.backgroundY);c.scale(1,this.viewport.backgroundHeight/this.height);
    this.background(game);if(home)require('./home-material').soften(this);c.restore();
    // The painted wrist continues below the interaction area to the window
    // edge. Buttons and the pouch still use the unchanged safe-world layout.
    c.save(); c.beginPath(); c.rect(0, 0, 390, this.height+this.viewport.safe.bottom/this.scale); c.clip();
    if(home){
      // Display the actual resting playfield without advancing simulation or
      // rendering a second poster. Menu controls stay in their own input layer.
      this.actions=[];
      c.save();c.globalAlpha=.26;
      for(const[,entity]of game.world.query('balloon'))this.balloon(entity);
      for(const[,entity]of game.world.query('boss'))drawBoss(this,entity);
      c.restore();
      if(this.art.state==='disabled')foreground(this,game);else movingStage.foreground(this,game);
      c.save();c.globalAlpha=.72;this.sling(game);c.restore();this.film();this.overlay(game);this.complianceLayer(game);c.restore();return;
    }
    if(this.art.state==='loading'||this.art.state==='error'){
      this.overlay(game.mode==='ready'?game:{...game,mode:'ready'});this.complianceLayer(game);c.restore();return;
    }
    this.actions = []; c.save(); const shake = hurtArt.shake(game); c.translate(shake.x, shake.y);
    drawBossRails(this, game);
    const ranks = Object.values(game.run.build).reduce((sum, rank) => sum + rank, 0);
    this.vfxTier = ranks === 0 ? 0 : ranks < 3 ? 1 : ranks < 6 ? 2 : 3;
    this.vfxDense = game.world.query('pulse').length >= 14 || game.world.query('projectile').length > 28;
    require('./energy-material').begin(this);
    require('./vfx-materials').begin(this);
    c.save(); c.beginPath(); c.rect(0, compactHud.worldTop, 390, this.height - compactHud.worldTop); c.clip();
    require('./bat-art').hazards(this,game);
    require('./festival-art').hazards(this,game,'back');
    require('./boss-encounter-art').scenery(this,game);
    require('./boss-summons').lanes(this,game);
    require('./special-relics').back(this,game);
    require('./terminal-skills').draw(this,game,'back');
    for (const [, entity] of game.world.query('field')) spells.field(this, entity, 'back');
      require('./rogue-fx').under(this,game);
    require('./active-cards').effects(this,game,'back');
    const holes=game.world.query('activeEffect').filter(([,e])=>['black-hole','tidal-mouth'].includes(e.activeEffect.kind));
    const emerging=[];for (const [, entity] of game.world.query('balloon')) { if(require('./boss-summons').emerging(entity)){emerging.push(entity);continue;}require('./active-card-fx').target(this,game,entity,()=>{ this.balloon(entity); spells.status(this, entity); },holes); }
    for (const [, entity] of game.world.query('boss')) { drawBoss(this, entity); require('./festival-art').legacy(this,entity); spells.status(this, entity); }
    for(const entity of emerging)require('./active-card-fx').target(this,game,entity,()=>{ this.balloon(entity); spells.status(this,entity); },holes);
    require('./boss-outro').draw(this,game);
    for (const [, entity] of game.world.query('field')) spells.field(this, entity, 'front');
    require('./active-cards').effects(this,game,'front');
    require('./terminal-skills').draw(this,game,'front');
    require('./depth-art').guards(this,game);
    require('./festival-art').props(this,game);
    c.restore();
    const flying = game.world.query('projectile').sort((a, b) => b[1].position.y - a[1].position.y);
    const featuredLimit = this.vfxDense ? vfxConfig.projectile.featuredDense : vfxConfig.projectile.featuredNormal;
    for (let i = 0; i < flying.length; i++) {
      const entity = flying[i][1];
      require('./sling-skins').projectile(this,entity);
      if(require('./special-relics').projectile(this,entity))continue;
      if(require('./card-expansion-fx').projectile(this,entity))continue;
      const appearance = entity.appearance || {};
      const capture = entity.projectile.capture, absorbed = capture ? Math.min(1, capture.age / capture.total) : 0;
      if (entity.projectile.suctionTrail) vfxShapes.ribbon(c, entity.projectile.suctionTrail.map((p,j)=>({...p,width:j/10*1.3})), '#B7DCCF', 1.3, 0.5);
      drawProjectile(this, entity.position.x, entity.position.y, (appearance.meteor ? 10 : visual.projectile.flyingRadius) * (1 - absorbed * 0.75), appearance.build || {}, entity.projectile.age + (appearance.phase || 0), { velocity: entity.velocity, meteor: appearance.meteor,fusion:appearance.fusion, alpha: 1 - absorbed * 0.55, featured: i < featuredLimit || !!appearance.meteor });
    }
    for (const [, e] of game.world.query('pulse')) {
      if (spells.impact(this, e)) continue;
      const p = e.pulse, progress = 1 - p.life / p.total;
      const grown = Object.values(game.run.build).reduce((sum, n) => sum + n, 0) >= 3;
      if (p.kind === 'pop' && grown && this.fx.draw(c, 'balloon_pop', p.total - p.life, e.position.x, e.position.y, p.radius * 2.65)) continue;
      if (p.kind === 'pop' && !grown) {
        c.save(); c.globalAlpha = (1 - progress) * 0.6;
        const radius = 6 + progress * 16;
        c.beginPath(); c.arc(e.position.x, e.position.y, radius, 0.2, 2.4); c.arc(e.position.x, e.position.y, radius, 3.4, 5.6);
        c.strokeStyle = theme.paper; c.lineWidth = 2.2 * (1 - progress); c.stroke(); c.restore(); continue;
      }
      c.save(); c.globalAlpha = (1 - progress) * 0.8;
      retro.star(c, e.position.x, e.position.y, p.radius * (0.35 + progress * 0.65), progress < 0.3 ? theme.paper : p.color, 9, 0.67 + progress * 0.2, 1.5 * (1 - progress));
      c.restore();
    }
    for (const [id, e] of game.world.query('particle')) {
      c.globalAlpha = e.particle.life / e.particle.total;
      if (id % 3 === 0) retro.star(c, e.position.x, e.position.y, e.particle.radius * 1.3, theme.paper, 4, 0.4, 0.8);
      else retro.oval(c, e.position.x, e.position.y, e.particle.radius, e.particle.radius * 0.8, e.particle.color, theme.ink, 0.7);
    }
    c.globalAlpha = 1;
    for (const f of game.feedback) {
      const progress = Math.max(0, Math.min(1, 1 - f.life / 0.8)), t = progress * progress;
      c.globalAlpha = Math.min(1, f.life * 4);
      retro.star(c, f.x + (195 - f.x) * t, f.y + (56 - f.y) * t, 3 * (1 - progress * 0.5), theme.yellow, 4, 0.4, 0.7);
    }
    c.globalAlpha = 1; hurtArt.drawEscape(this, game); if(this.art.state === 'disabled')foreground(this, game);else movingStage.foreground(this,game); this.sling(game);require('./depth-art').readiness(this,game); c.restore();
    this.hud(game);require('./festival-art').rules(this,game);require('./upgrade-cards').fusionNotice(this,game); hurtArt.drawHurt(this, game);
    require('./active-cards').hand(this,game);
    require('./special-relics').front(this,game);
    require('./economy').draw(this,game);
    require('./companion-guide').draw(this,game);
    if (game.mode !== 'running') this.overlay(game);
    this.film();
    if(this.resourceBlocked&&game.mode!=='paused'){
      c.fillStyle='#292217AA';c.fillRect(0,0,390,this.height);this.actions=[];
      const y=this.height*.48,ids=this.resourceDemand;
      this.box(53,y-38,284,118,15,theme.paper);
      this.text('准备资源',195,y-10,17,theme.ink,'center',true);
      if(this.art.failed(ids))this.button('art-retry','重试',86,y+14,218,44);
      else{const p=this.art.progress(ids);this.box(80,y+22,230,8,4,'#C6B18B');this.box(80,y+22,Math.max(2,230*p),8,4,theme.yellow);this.text(Math.floor(p*100)+'%',195,y+51,12,theme.muted,'center');}
    }
    this.complianceLayer(game);
    c.restore();
  }
  // 合规层：右上角适龄标 + 底部勾选同意，条款面板永远在最上层。
  complianceLayer(game) {
    const home = ['ready','won','lost'].includes(game.mode);
    const settled = this.art.state === 'ready' || this.art.state === 'disabled';
    const ui = require('./compliance-ui');
    if (home && settled && !game.resultOpen && !game.homePanel && !game.compliance) {
      ui.badge(this, game);
      ui.consentLine(this, game);
    }
    ui.modal(this, game);
  }
}
module.exports = { Renderer };


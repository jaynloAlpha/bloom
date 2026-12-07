const retro = require('./retro');
const theme = require('../config/theme');
const S = require('./vfx-shapes');
const { drawGiraffe } = require('./giraffe-art');
const geometry = require('../game/boss-geometry');

function hex(c, x, y, radius) {
  c.beginPath();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; const px = x + Math.cos(a) * radius, py = y + Math.sin(a) * radius; if (!i) c.moveTo(px, py); else c.lineTo(px, py); }
  c.closePath();
}
function ovalPath(c, rx, ry, start = 0, end = Math.PI * 2) {
  c.save(); c.translate(0, 3); c.scale(1, ry / rx);
  c.beginPath(); c.arc(0, 0, rx, start, end); c.restore();
}
function shield(r, b) {
  const c = r.ctx, hits = b.shieldHits || 0;
  c.save();
  const shell = S.linear(c, -55, -60, 60, 65, [[0, '#D1F6FF45'], [0.3, '#76BFEA16'], [0.7, '#5086B80B'], [1, '#65AAD74A']], '#5BAFE126');
  retro.oval(c, 0, 3, 61, 65, shell, '#72BBDF', 2.2);
  ovalPath(c, 60, 64); c.clip();
  for (let row = -4; row <= 4; row++) for (let col = -4; col <= 4; col++) {
    const x = col * 18, y = row * 20.8 + (col % 2) * 10.4;
    hex(c, x, y, 12);
    const shimmer = Math.sin(r.time * 2.3 + x * 0.025 - y * 0.018) > 0.88;
    c.fillStyle = b.flash > 0 ? '#C8F1FF68' : shimmer ? '#BCECF54A' : '#83CFEA0C'; c.fill();
    c.strokeStyle = '#6ABCE082'; c.lineWidth = 0.85; c.stroke();
  }
  // 裂纹随真实受击数增加，第三阶段掉落缺口。
  for (let i = 0; i < Math.min(5, hits); i++) {
    c.save(); c.rotate(i * 2.4);
    r.line([[3, 59], [10, 44], [3, 32], [12, 19]], '#F1FCFF', 2.3);
    r.line([[10, 44], [23, 41], [29, 30]], '#F1FCFF', 1.2);
    if (hits >= 4) { c.fillStyle = '#D7EFF7A0'; hex(c, 9, 51, 10); c.fill(); }
    c.restore();
  }
  c.restore();
  if (b.flash > 0) S.glow(c, 0, 24, 43, 35, '#B6E9F7', b.flash * 2);
  c.save(); c.strokeStyle = '#DCF7FF'; c.lineWidth = 2.5;
  ovalPath(c, 63, 67, -2.65, -1.75); c.stroke(); c.restore();
}
function heroMask(r, x, y, scale, angle, hits, time) {
  const c = r.ctx; c.save(); c.translate(x, y); c.rotate(angle); c.scale(scale, scale);
  // 银色长脸、红色中线、脊冠与杏仁眼，像旧游园会售卖的搪瓷英雄面具。
  c.beginPath(); c.moveTo(0, -41); c.bezierCurveTo(-20, -40, -33, -22, -30, 3); c.quadraticCurveTo(-27, 27, 0, 38); c.quadraticCurveTo(27, 27, 30, 3); c.bezierCurveTo(33, -22, 20, -40, 0, -41); retro.ink(c, '#CAD0C3', 2.3);
  c.beginPath(); c.moveTo(-8, -38); c.lineTo(-5, -13); c.lineTo(-10, 8); c.lineTo(0, 23); c.lineTo(10, 8); c.lineTo(5, -13); c.lineTo(8, -38); c.closePath(); retro.ink(c, '#B75D50', 1.3);
  c.beginPath(); c.moveTo(-5, -35); c.quadraticCurveTo(0, -52, 5, -35); c.lineTo(3, -5); c.lineTo(-3, -5); c.closePath(); retro.ink(c, '#E6E8CF', 1.2);
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(s * 7, -11); c.bezierCurveTo(s * 13, -29, s * 29, -21, s * 27, -5); c.quadraticCurveTo(s * 18, 9, s * 7, -11); retro.ink(c, '#EDDB94', 1.5, '#666F6B');
    c.beginPath(); c.moveTo(s * 12, -15); c.quadraticCurveTo(s * 18, -20, s * 23, -15); c.strokeStyle = '#FFF2C6'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.moveTo(s * 28, -12); c.lineTo(s * 34, -7); c.lineTo(s * 31, 9); c.lineTo(s * 27, 10); c.closePath(); retro.ink(c, '#B96052', 1);
    r.line([[s * 20, 12], [s * 13, 21]], '#8A9790', 1.3);
  }
  r.box(-10, 20, 20, 8, 3, '#737F7B', '#4E5955');
  for (const x of [-5, 0, 5]) r.line([[x, 22], [x, 26]], '#D8DECF', 1);
  for (let i = 0; i < Math.min(5, hits || 0); i++) {
    c.save(); c.rotate(i * 2.2); r.line([[12, 30], [7, 19], [14, 12], [9, 4]], '#4A6268', 1.15); r.line([[12, 29], [8, 19], [15, 12]], '#E9FFFF', 0.6); c.restore();
  }
  r.line([[-22, -24], [-24, -13]], '#F4EDCF', 2); c.restore();
}
function floatPose(b, time) {
  const springTime = b.springTime === undefined ? 1 : b.springTime;
  const rebound = springTime < 0.65 ? Math.exp(-springTime * 7) * Math.sin(springTime * 28) * 0.15 : 0;
  const breath = Math.sin(time * 2.6) * 0.025;
  const cast = b.phase === 'blow' ? Math.sin(time * 10) * 0.035 : 0;
  const sx = 1 + breath + rebound + cast;
  return { angle: Math.PI * 0.46 + Math.sin(time * 1.25) * 0.075 + (b.phase === 'stunned' ? Math.sin(time * 7) * 0.08 : 0), sx, sy: 1 / sx };
}
function paw(r, x, y, angle = 0, color = '#A68153') {
  const c = r.ctx; c.save(); c.translate(x, y); c.rotate(angle);
  retro.oval(c, 0, 0, 8, 11, color, '#4F4736', 1.6);
  for (const xx of [-3, 2]) r.line([[xx, 5], [xx + 1, 8]], '#705D40', 0.8); c.restore();
}
function duck(r, x, y, angle, time) {
  const c = r.ctx; c.save(); c.translate(x, y + Math.sin(time * 3.2) * 2); c.rotate(angle);
  retro.oval(c, -1, 4, 13, 9, '#EBC957', '#756338', 1.5);
  c.beginPath(); c.moveTo(-11, 4); c.quadraticCurveTo(-22, -5, -13, -7); c.quadraticCurveTo(-13, -1, -7, 0); retro.ink(c, '#F1D86D', 1.2, '#756338');
  retro.oval(c, 6, -7, 9, 10, '#F0D260', '#756338', 1.4);
  c.beginPath(); c.moveTo(12, -7); c.quadraticCurveTo(25, -5, 15, 0); c.lineTo(10, -3); c.closePath(); retro.ink(c, '#DB8C35', 1.1, '#87643B');
  retro.oval(c, 8, -10, 2.3, 3.1, '#343F32', null); r.circle(8.7, -11, 0.8, '#FFF8D6');
  c.beginPath(); c.moveTo(-8, 5); c.quadraticCurveTo(-1, 13, 5, 4); c.strokeStyle = '#C6993D'; c.lineWidth = 1; c.stroke();
  r.line([[-3, -15], [-1, -17]], '#FFF1AA', 1.4); c.restore();
}
function capybara(r, b, state) {
  const c = r.ctx, t = r.time, { blowing, inhaling, guarded } = state, stunned = b.phase === 'stunned';
  const pose = floatPose(b, t), lift = b.maskLift === undefined ? (blowing || inhaling || guarded || stunned ? 1 : 0) : b.maskLift;
  c.save(); c.rotate(pose.angle); c.scale(pose.sx, pose.sy);
  // 四足小兽头朝下悬浮：无落地影子，肚子保持一整块饱满弧线。
  for (const [i, x] of [-31, -16, 10, 23].entries()) {
    const bob = Math.sin(t * 2.5 + i * 1.5) * 2.8;
    paw(r, x, 28 + bob, -0.18 + Math.sin(t * 2 + i) * 0.12, i % 2 ? '#B08D5E' : '#937449');
  }
  c.beginPath(); c.moveTo(-51, 7); c.bezierCurveTo(-63, -23, -42, -42, -12, -39); c.bezierCurveTo(21, -39, 36, -19, 30, 7); c.bezierCurveTo(24, 36, -32, 44, -49, 21); c.quadraticCurveTo(-53, 14, -51, 7);
  retro.ink(c, b.flash > 0 ? '#E9CAA0' : '#B38A54', 2.5, '#4F4635');
  c.save(); c.globalAlpha = 0.48;
  c.beginPath(); c.moveTo(-47, -18); c.bezierCurveTo(-35, -36, -15, -35, 0, -28); c.bezierCurveTo(-23, -29, -31, -3, -42, 5); c.quadraticCurveTo(-54, 4, -47, -18); retro.ink(c, '#D2AF78', 0, null);
  c.beginPath(); c.moveTo(-47, 14); c.bezierCurveTo(-29, 35, 12, 24, 29, 7); c.bezierCurveTo(19, 41, -33, 43, -47, 14); retro.ink(c, '#7C6241', 0, null); c.restore();
  // 参考形象的浅色卷纹与小花章，不与受伤裂纹混淆。
  c.save(); c.globalAlpha = 0.58; c.beginPath(); c.moveTo(-37, -18); c.bezierCurveTo(-51, -22, -53, -4, -42, 0); c.bezierCurveTo(-29, 7, -22, -9, -33, -12); c.lineTo(-36, -7); c.strokeStyle = '#E0BC82'; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
  retro.star(c, -25, 11, 4.2, '#E5C58A', 6, 0.63, 0.7); retro.star(c, -13, 18, 2.5, '#DBC28C', 5, 0.55, 0.5); c.restore();
  // 黄领巾绕在颈部，两端按不同相位慢慢摆动。
  c.beginPath(); c.moveTo(5, -31); c.quadraticCurveTo(7, 2, 30, 18); c.lineTo(20, 25); c.quadraticCurveTo(-1, 5, -2, -22); c.closePath(); retro.ink(c, '#EDCA62', 1.5, '#655635');
  const ribbon = Math.sin(t * 2.1) * 4;
  c.beginPath(); c.moveTo(24, 16); c.quadraticCurveTo(34, 24, 27 + ribbon, 43); c.quadraticCurveTo(19, 41, 17, 32); c.closePath(); retro.ink(c, '#F3D774', 1.4, '#655635');
  c.beginPath(); c.moveTo(25, 17); c.quadraticCurveTo(45, 18, 45 + ribbon, 31); c.quadraticCurveTo(35, 39, 27, 25); c.closePath(); retro.ink(c, '#F6DE85', 1.4, '#655635');
  retro.oval(c, 25, 19, 5, 4, '#DAB34F', '#655635', 1);
  // 大额头和向前伸的钝鼻，采用侧身3/4轮廓，避免直立熊形。
  retro.oval(c, 25, -17, 27, 29, b.flash > 0 ? '#E9CAA0' : '#B79260', '#4F4635', 2.3);
  retro.oval(c, 41, -5, 16, 18, '#8D6E4B', '#544734', 1.6);
  c.beginPath(); c.moveTo(49, -19); c.quadraticCurveTo(63, -12, 55, 1); c.strokeStyle = '#6F593E'; c.lineWidth = 1; c.stroke();
  retro.oval(c, 53, -11, 2.3, 2.7, '#3F3E30', null);
  if (inhaling) {
    retro.oval(c, 51, 7, 22, 18, '#866243', '#554532', 1.6);
    retro.oval(c, 52, 8, 18, 15, '#342F29', '#644631', 1.4);
    retro.oval(c, 51, 14, 10, 4, '#A76F5D', null);
    for(const x of[43,52,60]) {c.beginPath();c.moveTo(x-2,-4);c.lineTo(x+2,-4);c.lineTo(x,1);c.closePath();retro.ink(c,'#EDE0B2',.5);}
    S.arc(c,51,7,20,17,3.5,5.2,'#CAA176',1.3);
  } else if (blowing) {
    retro.oval(c, 54, 5, 5, 6, '#785339', '#554532', 1.3);
    const size = 5 + t * 3 % 1 * 7;
    retro.oval(c, 63 + size * 0.4, 4, size, size, '#C8DCB35A', '#91A287', 1); r.line([[65, -1], [67, -3]], '#FFF3CA', 1.3);
  } else { r.line([[51, 0], [51, 8], [46, 11]], '#4C412F', 1.3); }
  retro.oval(c, 15, -40, 7, 8, '#A67F54', '#554632', 1.7); retro.oval(c, 15, -40, 3.5, 4.5, '#D99579', null);
  if (stunned) { r.line([[27, -29], [34, -23]], '#3F3D2E', 1.7); r.line([[34, -29], [27, -23]], '#3F3D2E', 1.7); }
  else {
    retro.oval(c, 31, -25, 4.2, 5.5, '#F7E7BD', '#665237', 1); retro.oval(c, 32, -25, 2.5, 3.5, '#3E4431', null); r.circle(32.6, -26.4, 1.1, '#FFF9DA');
    r.line([[27, -31], [32, -33], [35, -31]], '#785D3C', 1);
  }
  retro.oval(c, 31, -16, 3.2, 4.3, '#D98E71', null); r.line([[29, -18], [32, -15]], '#C9705C', 0.7);
  // 小黄鸭随身体弹性略滞后摆动。
  duck(r, 15, -54, -pose.angle * 0.3 + Math.sin(t * 2.2) * 0.09, t);
  if (lift < 0.98 && !guarded) heroMask(r, 39 + lift * 4, -10, 0.62 * (1 - lift * 0.3), -Math.PI / 2, 0, t);
  c.restore();
  // 面具作为技能道具在世界坐标下举起，保持防御正面朝向玩家。
  if (guarded) {
    heroMask(r, 0, 16, 1.08, Math.sin(t * 2) * 0.025, b.shieldHits, t);
    paw(r, -27, 40, -0.4); paw(r, 27, 40, 0.4);
  } else if (lift > 0.02) {
    const mx = (stunned ? -51 : -62) * lift, my = stunned ? 48 : -14;
    r.line([[-15, 4], [-37, 12], [mx, my + 25]], '#4F4736', 11); r.line([[-15, 4], [-37, 12], [mx, my + 25]], '#A68050', 7);
    heroMask(r, mx, my, 0.77 * lift, stunned ? 1.05 : 0.27, stunned ? b.shieldHits : 0, t); paw(r, mx - 2, my + 25, 0.3);
  }
  if (stunned) for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; retro.star(c, Math.cos(a) * 35, -55 + Math.sin(a) * 7, 5, theme.yellow, 5, 0.45, 0.8); }
  if (guarded && b.retaliate > 0.35) for (const side of [-1, 1]) r.line([[side * 40, 11], [side * 67, 19]], '#A9CFCE', 2);
}
function drawBaseBoss(r, e) {
  if(require('./festival-art').boss(r,e))return;
  if(e.boss.kind==='carousel'){require('./carousel-art').draw(r,e);return;}
  if(e.boss.kind==='bat'){require('./bat-art').drawBat(r,e);return;}
  if(e.boss.kind==='swimming-bear'){require('./bear-art').drawBear(r,e);return;}
  if(e.boss.kind==='giraffe'){drawGiraffe(r,e);return;}
  if(r.art&&r.art.state!=='disabled'){
    const b=e.boss,c=r.ctx,t=b.age||0,pose=geometry.capybaraPose(b),{tell,inhale,guard,index}=pose;
    if(inhale){const mouth=geometry.mouth(e);c.save();c.translate(mouth.x,mouth.y+62);c.scale(1,-1);c.globalAlpha*=tell?.16:.26;r.art.sequence(c,'fields',0,8,t,12,0,0,97,155);c.restore();}
    c.save();c.translate(e.position.x,e.position.y);c.rotate(pose.angle);
    c.scale(pose.sx,pose.sy);if(b.flash>0)c.globalAlpha*=.72;r.art.frame(c,'capybara',index,0,0,150,150);c.restore();
    if(guard){c.save();c.globalAlpha*=b.shield?1:.3;r.art.frame(c,'status',4+Math.min(3,Math.floor((b.shieldHits||0)*4/6)),e.position.x,e.position.y+3,151,161);c.restore();}
    if(b.shieldBurst>0){const u=1-b.shieldBurst/.65;c.save();c.globalAlpha*=1-u;r.art.frame(c,'utility',12+Math.min(3,Math.floor(u*4)),e.position.x,e.position.y,170);c.restore();}
    return;
  }
  const c = r.ctx, b = e.boss, t = r.time, tell = b.phase === 'tell';
  const next = b.turn % 3, blowing = b.phase === 'blow' || tell && next === 1;
  const inhaling = b.phase === 'inhale' || tell && next === 0 || b.suctionTail > 0;
  const guarded = b.shield || tell && next === 2;
  c.save(); c.translate(e.position.x, e.position.y);
  if (inhaling) {
    c.save(); c.globalAlpha = tell ? 0.18 : 0.45;
    // 气流由下往嘴部收拢，空隙保留给弹道与目标。
    for (let i = 0; i < 6; i++) {
      const travel = ((i / 6 + t * 0.65) % 1), y = 45 + (1 - travel) * 150, spread = 12 + (1 - travel) * 42;
      for (const s of [-1, 1]) {
        const points = Array.from({ length: 12 }, (_, j) => { const u = j / 11; return { x: s * (spread + 8 - u * 14), y: y + 20 - u * 35, width: Math.sin(u * Math.PI) * (1 + travel * 1.1) }; });
        S.ribbon(c, points, '#79B2B6', 2, 1 - Math.abs(travel - 0.5));
        S.ribbon(c, points.map(p => ({ ...p, width: p.width * 0.23 })), '#D4EFE0', 1);
      }
    }
    c.restore();
    const mouth=geometry.mouth(e);
    c.save();c.translate(mouth.x-e.position.x,mouth.y-e.position.y);c.globalAlpha=tell?.14:.4;
    for(let i=0;i<4;i++){const points=Array.from({length:22},(_,j)=>{const u=j/21,a=t*4+i*Math.PI/2+u*Math.PI*2.2,w=8+(1-u)*56;return{x:Math.cos(a)*w,y:(1-u)*132+Math.sin(a)*w*.3,width:Math.sin(u*Math.PI)*1.8};});S.ribbon(c,points,'#9DCAC5',2);}
    c.restore();
  }
  if (b.shieldBurst > 0) {
    const progress = 1 - b.shieldBurst / 0.65;
    c.save(); c.globalAlpha = 1 - progress;
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, reach = 59 + progress * 48;
      c.save(); c.translate(Math.cos(a) * reach, Math.sin(a) * reach + progress * progress * 20); c.rotate(a + progress * 2);
      hex(c, 0, 0, 7 - progress * 4); c.fillStyle = '#AFE8FA'; c.fill(); c.strokeStyle = '#558CA7'; c.lineWidth = 1; c.stroke(); c.restore();
    }
    S.arc(c, 0, 3, 60 + progress * 35, 64 + progress * 25, 0.2, 2.7, '#DBF7FF', 1.8 * (1 - progress));
    c.restore();
  }
  capybara(r, b, { tell, blowing, inhaling, guarded });
  if (b.shield) shield(r, b);
  if (tell && next === 2) { c.save(); c.globalAlpha = 0.3 + Math.sin(t * 9) * 0.1; shield(r, b); c.restore(); }
  c.restore();
}
function drawBoss(r,e){
  if(e.boss.encounter){require('./boss-encounter-art').boss(r,e,()=>drawBaseBoss(r,e));return;}
  drawBaseBoss(r,e);
}
function drawBossRails(r, game) {
  const active = game.world.query('boss').some(([, e]) => geometry.inhaling(e.boss));
  if (!active) return;
  const c = r.ctx; c.save(); c.globalAlpha = 0.45 + Math.sin(r.time * 4) * 0.08;
  for (const x of [6, 384]) {
    r.line([[x, 115], [x, game.layout.dangerY]], '#85C2D0', 4);
    const s = x < 195 ? 1 : -1;
    for (let y = 170; y < game.layout.dangerY - 30; y += 100) r.line([[x + s * 17, y + 12], [x + s * 3, y], [x + s * 17, y - 12]], '#5D9DB3', 1.6);
  }
  c.restore();
}
module.exports = { drawBoss, drawBossRails, floatPose };

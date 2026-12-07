const retro = require('./retro');
const { pacing } = require('../game/director');
function cloud(r, x, y, scale, fill) {
  const c = r.ctx; c.save(); c.translate(x, y); c.scale(scale, scale);
  c.beginPath(); c.moveTo(-60, 12); c.bezierCurveTo(-75, 7, -61, -13, -44, -7); c.bezierCurveTo(-51, -29, -18, -37, -8, -17); c.bezierCurveTo(8, -38, 39, -24, 33, -7); c.bezierCurveTo(59, -14, 78, 9, 57, 17); c.quadraticCurveTo(5, 26, -60, 12); retro.ink(c, fill, 0.7, '#859A92');
  r.line([[-44, 13], [-17, 16], [8, 13]], '#F2E2BD70', 1); c.restore();
}
function tent(r, x, y, w, height, color) {
  const c = r.ctx; c.save();
  c.beginPath(); c.moveTo(x - w / 2, y); c.bezierCurveTo(x - w * 0.27, y - height * 0.23, x - w * 0.12, y - height * 0.48, x, y - height); c.bezierCurveTo(x + w * 0.18, y - height * 0.43, x + w * 0.19, y - height * 0.2, x + w / 2, y); c.closePath(); retro.ink(c, color, 1.3, '#645C59');
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(x, y - height); c.quadraticCurveTo(x + s * w * 0.16, y - height * 0.25, x + s * w * 0.35, y); c.lineTo(x + s * w * 0.17, y); c.quadraticCurveTo(x + s * w * 0.03, y - height * 0.5, x, y - height); retro.ink(c, '#DEC69B', 0.7, '#8E7F69');
  }
  c.fillStyle = '#BEAB89'; c.fillRect(x - w / 2 + 4, y, w - 8, height * 0.5);
  for (let i = 0; i < 6; i++) { const dx = x - w / 2 + (i + 0.5) * w / 6; retro.oval(c, dx, y, w / 12, 5, i % 2 ? '#DEC69B' : color, '#73675C', 0.8); }
  c.beginPath(); c.moveTo(x - w * 0.13, y + height * 0.5); c.bezierCurveTo(x - w * 0.16, y + 2, x + w * 0.16, y + 2, x + w * 0.13, y + height * 0.5); c.closePath(); retro.ink(c, '#655F60', 0.8);
  r.line([[x, y - height], [x, y - height - 16]], '#71665A', 1);
  c.beginPath(); c.moveTo(x, y - height - 16); c.quadraticCurveTo(x + 10, y - height - 20, x + 15, y - height - 11); c.quadraticCurveTo(x + 8, y - height - 15, x, y - height - 7); retro.ink(c, color, 0.7); c.restore();
}
function scenery(r, game) {
  const c = r.ctx, h = r.height, t = r.time, boss = game.world.query('boss').length > 0, phase = pacing(game.run.time).name;
  c.save(); c.fillStyle = '#C4C9B7'; c.fillRect(0, 0, 390, h);
  // 远景冷色天幕、水彩云团与悬月。暖色战斗区域保持低频细节。
  c.fillStyle = '#99ADA6'; c.fillRect(0, 98, 390, h * 0.52);
  for (let i = 0; i < 6; i++) {
    c.globalAlpha = 0.12; c.fillStyle = ['#748E89', '#DAD7B4', '#B4B99D'][i % 3];
    c.beginPath(); c.moveTo(0, 112 + i * 51); c.bezierCurveTo(115, 75 + i * 63, 228, 164 + i * 45, 390, 115 + i * 61); c.lineTo(390, 193 + i * 57); c.bezierCurveTo(240, 180 + i * 51, 130, 142 + i * 60, 0, 199 + i * 47); c.closePath(); c.fill();
  }
  c.globalAlpha = 0.5;
  retro.oval(c, 324, 157, 30, 34, '#E9D8A0', '#A1A389', 0.8); retro.oval(c, 334, 148, 26, 29, '#A5B5A7', null);
  cloud(r, 25 + Math.sin(t * 0.12) * 9, h * 0.31, 0.8, '#D0D0B5'); cloud(r, 362 - Math.sin(t * 0.13) * 8, h * 0.42, 0.65, '#D0D0B5');
  // 大弧线形成舞台纵深；中心亮、边缘冷，目标轮廓仍清楚。
  c.globalAlpha = 1;
  c.beginPath(); c.moveTo(73, 101); c.bezierCurveTo(52, h * 0.3, 32, h * 0.5, 56, h - 173); c.quadraticCurveTo(195, h - 110, 334, h - 173); c.bezierCurveTo(359, h * 0.5, 338, h * 0.3, 317, 101); c.closePath(); retro.ink(c, '#E3D9B6', 0.6, '#C1C3A7');
  c.save(); c.globalAlpha = 0.38; c.beginPath(); c.moveTo(109, 101); c.bezierCurveTo(67, h * 0.35, 96, h * 0.6, 112, h - 161); c.quadraticCurveTo(195, h - 128, 279, h - 161); c.bezierCurveTo(303, h * 0.58, 321, h * 0.37, 281, 101); c.closePath(); c.fillStyle = '#FAEAC5'; c.fill(); c.restore();
  // 中景：弯曲过山车轨道、摩天轮、帐篷和灯串。
  c.globalAlpha = 0.38;
  for (const side of [-1, 1]) {
    c.save(); if (side === 1) { c.translate(390, 0); c.scale(-1, 1); }
    for (let rail = 0; rail < 2; rail++) {
      c.beginPath(); c.moveTo(-25, h - 290 + rail * 6); c.bezierCurveTo(48, h - 391 + rail * 6, 93, h - 198 + rail * 6, 149, h - 205 + rail * 6); c.strokeStyle = '#6D8177'; c.lineWidth = 1.5; c.stroke();
    }
    for (let i = 0; i < 6; i++) { const x = i * 18; r.line([[x, h - 306 + i * 14], [x - 7, h - 153]], '#79887B', 1); }
    c.restore();
  }
  const wx = 382, wy = h - 280, radius = 77;
  c.beginPath(); c.arc(wx, wy, radius, 0, Math.PI * 2); c.arc(wx, wy, radius - 4, 0, Math.PI * 2); c.strokeStyle = '#707F75'; c.lineWidth = 1; c.stroke();
  for (let i = 0; i < 10; i++) {
    const a = t * 0.035 + i * Math.PI / 5, x = wx + Math.cos(a) * radius, y = wy + Math.sin(a) * radius;
    r.line([[wx, wy], [x, y]], '#707F75', 0.8); retro.oval(c, x, y + 5, 5, 5, '#B6A28A', '#677A72', 0.8);
  }
  c.globalAlpha = 0.7;
  c.beginPath(); c.moveTo(0, h - 180); c.bezierCurveTo(91, h - 217, 110, h - 151, 198, h - 175); c.bezierCurveTo(281, h - 205, 322, h - 206, 390, h - 181); c.lineTo(390, h); c.lineTo(0, h); c.closePath(); retro.ink(c, '#9CA68C', 1, '#7B907C');
  tent(r, 17, h - 157, 100, 83, '#A7786E'); tent(r, 367, h - 164, 90, 95, '#7D9490');
  // 彩旗沿垂下的弧绳摆动；压力段略增强。
  c.globalAlpha = 0.62;
  for (const side of [-1, 1]) {
    c.save(); if (side === 1) { c.translate(390, 0); c.scale(-1, 1); }
    c.beginPath(); c.moveTo(0, 104); c.quadraticCurveTo(36, 161, 110, 133); c.strokeStyle = '#7C7970'; c.lineWidth = 0.8; c.stroke();
    for (let i = 0; i < 6; i++) {
      const x = 6 + i * 17, y = 116 + Math.sin(i / 6 * Math.PI) * 25, sway = Math.sin(t * 1.6 + i) * (phase === 'pressure' ? 3 : 1.2);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10, y + 3); c.quadraticCurveTo(x + 8 + sway, y + 15, x + 4 + sway, y + 21); c.closePath(); retro.ink(c, ['#A56E68', '#BAA069', '#6B8D83'][i % 3], 0.7, '#887C68');
    }
    for (let i = 0; i < 5; i++) {
      const x = 7 + i * 15, y = h - 128 + Math.sin(i * 0.6) * 12;
      r.line([[x, y - 8], [x, y]], '#6D7567', 0.6);
      retro.oval(c, x, y + 2, 2, 3, boss || game.run.bossWarning ? '#D48D68' : '#EFCA7A', '#85775C', 0.5);
    }
    c.restore();
  }
  // 暖色舞台地板以弧形木纹收束到手中的弹弓。
  c.globalAlpha = 1; c.beginPath(); c.moveTo(0, h - 76); c.quadraticCurveTo(198, h - 115, 390, h - 76); c.lineTo(390, h); c.lineTo(0, h); c.closePath(); retro.ink(c, '#C0A274', 1.4, '#8A775D');
  for (let i = 0; i < 8; i++) {
    const x = i * 59 - 20; c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + 25, h - 55, 195 + (x - 195) * 0.8, h - 90); c.strokeStyle = '#8E77584A'; c.lineWidth = 1.1; c.stroke();
    r.line([[x + 10, h - 21], [x + 31, h - 24]], '#D7BB8A', 1);
  }
  c.restore();
}
function foreground(r, game) {
  const c = r.ctx, h = r.height, t = r.time, boss = game.world.query('boss').length || game.run.bossWarning;
  c.save();
  for (const side of [-1, 1]) {
    c.save(); if (side === 1) { c.translate(390, 0); c.scale(-1, 1); }
    // 前景只占边缘约18px：暗红天鹅绒、冷色卷叶、铜制灯座。
    c.beginPath(); c.moveTo(0, 100); c.lineTo(20, 100); c.bezierCurveTo(37, 145, 7, 184, 11, 232); c.quadraticCurveTo(1, 295, 0, 340); c.closePath(); retro.ink(c, '#754E51', 1.4, '#4F4549');
    c.beginPath(); c.moveTo(9, 105); c.bezierCurveTo(23, 146, 2, 185, 4, 226); c.strokeStyle = '#A37467'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 4; i++) {
      const y = h - 19 - i * 19, bend = Math.sin(t * 0.8 + i) * 1.4;
      c.beginPath(); c.moveTo(0, y + 22); c.bezierCurveTo(30, y + 5, 40 + bend, y - 27, 13, y - 18); c.bezierCurveTo(23, y - 4, 9, y + 2, 0, y + 9); retro.ink(c, i % 2 ? '#4D6762' : '#3F5856', 1.1, '#344D4B');
      r.line([[5, y + 9], [16, y - 3]], '#8E9A73', 0.7);
    }
    c.save(); c.globalAlpha = 0.75; r.line([[8, h - 135], [8, h - 221]], '#6F6653', 2);
    retro.oval(c, 8, h - 224, 6, 9, '#C6A875', '#655E51', 1);
    c.globalAlpha = 0.18 + (boss ? (1 + Math.sin(t * 3)) * 0.08 : 0.02); r.circle(8, h - 224, 15, boss ? '#D97454' : '#FFD98C'); c.restore();
    c.restore();
  }
  c.restore();
}
module.exports = { scenery, foreground };

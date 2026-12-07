const art = require('../config/vfx');
const S = require('./vfx-shapes');
const retro = require('./retro');
const kinds = ['pop', 'shock', 'fire', 'ice', 'wind', 'electric', 'arcane', 'steam', 'meteor', 'slash', 'growth', 'ward'];
function impact(r, e) {
  if(e.pulse.kind==='slash')return require('./thrust-energy').impact(r,e);
  if(require('./painted-art').impact(r,e))return true;
  const p = e.pulse, kind = p.kind || 'shock', t = S.clamp(1 - p.life / p.total), c = r.ctx;
  if (kind.indexOf('link:') === 0) {
    const element = kind.slice(5), from = e.position, to = p.to;
    c.save(); c.globalAlpha *= S.smooth((1 - t) / 0.7);
    if (element === 'electric') S.bolt(c, from, to, t, art.colors.electric.body, 1.6 * (1 - t) + 0.4, !r.vfxDense);
    else {
      const dx = to.x - from.x, dy = to.y - from.y, length = Math.hypot(dx, dy) || 1, color = p.color || '#B8D8CC';
      const points = Array.from({ length: 17 }, (_, i) => { const u = i / 16, bend = Math.sin(u * Math.PI) * 18; return { x: from.x + dx * u + dy / length * bend, y: from.y + dy * u - dx / length * bend, width: Math.sin(u * Math.PI) * (1.5 + (1 - t) * 1.5) }; });
      S.ribbon(c, points, color, 2, 0.7); S.ribbon(c, points.map(v => ({ ...v, width: v.width * 0.22 })), '#FFF4D9', 1);
    }
    retro.star(c, to.x, to.y, 4 * (1 - t), '#FFF3CC', 4, 0.25, 0); c.restore(); return true;
  }
  if (!kinds.includes(kind)) return false;
  const wind = kind === 'wind', flame = kind === 'fire' || kind === 'meteor';
  const palette = art.colors[flame ? 'fire' : wind ? 'wind' : kind === 'ice' ? 'ice' : kind === 'electric' ? 'electric' : 'arcane'];
  const ease = 1 - Math.pow(1 - t, 3), radius = p.radius * (0.2 + ease * 0.8), fade = S.smooth((1 - t) / 0.7);
  const count = r.vfxDense ? art.impact.denseFragments : art.impact.normalFragments;
  c.save(); c.translate(e.position.x, e.position.y); c.globalAlpha *= fade;
  // 小面积、短促亮核；不做全屏曝光，不让持续特效与命中抢同一亮度。
  if (t < art.impact.flashEnd && kind !== 'growth' && kind !== 'steam') {
    c.save(); c.globalAlpha *= (1 - t / art.impact.flashEnd) * 0.8;
    retro.star(c, 0, 0, Math.min(15, p.radius * 0.35), '#FFF6D9', kind === 'electric' ? 4 : 6, 0.28, 0); c.restore();
  }
  if (kind === 'pop') {
    const mature = (r.vfxTier || 0) > 0, fragments = mature ? count : 3;
    for (let i = 0; i < fragments; i++) {
      const a = i * S.TAU / fragments + e.position.x * 0.017, x = Math.cos(a) * radius * 0.7, y = Math.sin(a) * radius * 0.7 + t * t * 12;
      c.save(); c.translate(x, y); c.rotate(a + t * 3); c.beginPath(); c.moveTo(-4 * (1 - t), -2); c.quadraticCurveTo(0, 3, 5 * (1 - t), -2); c.quadraticCurveTo(0, -1, -4 * (1 - t), -2); c.fillStyle = p.color; c.fill(); c.strokeStyle = '#826E59'; c.lineWidth = 0.6; c.stroke(); c.restore();
    }
    if (mature) for (let i = 0; i < 3; i++) { const a = i * 2.1; S.oval(c, Math.cos(a) * radius * 0.4, Math.sin(a) * radius * 0.4, radius * 0.25, radius * 0.19, '#F5EACF', 0.3 * t); }
    S.arc(c, 0, 0, radius * 0.8, radius * 0.7, 0.2, 2.3, '#F5EACF', 1.2 * (1 - t));
  } else if (wind) {
    c.rotate(-0.6 + e.position.y * 0.01);
    for (let i = 0; i < 3; i++) { c.save(); c.translate(0, (i - 1) * 6); S.crescent(c, radius * (0.8 + i * 0.07), -2.7 + t * 0.4, 3.8, 4 * (1 - t), i === 0 ? palette.core : palette.body, 0.55); c.restore(); }
  } else if (kind === 'ice') {
    for (let i = 0; i < count; i++) { const a = i * S.TAU / count + 0.25, length = (5 + i % 3 * 2) * (1 - t * 0.7); S.shard(c, Math.cos(a) * radius * 0.8, Math.sin(a) * radius * 0.8 + t * t * 12, length, a + Math.PI / 2 + t * 0.7, palette.body, palette.core); }
    c.save(); c.globalAlpha *= 0.4; S.arc(c, 0, 0, radius * 0.52, radius * 0.42, 0.3, 5.9, palette.light, 1); c.restore();
  } else if (flame) {
    for (let i = 0; i < count; i++) {
      const a = i * S.TAU / count + 0.2, x = Math.cos(a) * radius * 0.66, y = Math.sin(a) * radius * 0.6 - t * 8;
      S.petal(c, x, y, (11 + i % 3 * 3) * (1 - t), 4 * (1 - t), a + Math.PI / 2, palette.body, palette.light);
      S.oval(c, Math.cos(a) * radius, Math.sin(a) * radius - t * 9, 0.9, 1.6, palette.light);
    }
    if (kind === 'meteor') { S.crescent(c, radius, 0.1, 5.3, 4 * (1 - t), palette.light, 0.5); S.glow(c, 0, 0, radius * 0.7, radius * 0.5, palette.light, 0.22 * (1 - t)); }
  } else if (kind === 'electric') {
    for (let i = 0; i < (r.vfxDense ? 3 : 5); i++) { const a = i * S.TAU / 5; S.bolt(c, { x: Math.cos(a) * radius * 0.2, y: Math.sin(a) * radius * 0.2 }, { x: Math.cos(a) * radius, y: Math.sin(a) * radius }, t, palette.body, 1.2 * (1 - t) + 0.2, false); }
  } else if (kind === 'steam') {
    for (let i = 0; i < (r.vfxDense ? 4 : 6); i++) {
      const a = i * S.TAU / 6, x = Math.cos(a) * radius * 0.6, y = Math.sin(a) * radius * 0.4 - t * 13;
      S.oval(c, x, y, radius * 0.31, radius * 0.23, i % 2 ? '#B7CED1' : '#DEC9B8', 0.38);
      S.arc(c, x, y - 1, radius * 0.25, radius * 0.18, 3.3, 5.4, '#F7EAD5', 1.1);
    }
  } else if (kind === 'growth') {
    for (let i = 0; i < 5; i++) { const a = i * S.TAU / 5; S.petal(c, Math.cos(a) * radius * 0.7, Math.sin(a) * radius * 0.5 - t * 12, 7 * (1 - t * 0.5), 3, a, '#8FAF68', '#CEE0A1'); }
  } else if (kind === 'ward') {
    c.save(); c.rotate(t * 0.3); S.arc(c, 0, 0, radius, radius, 0.1, 2.8, '#DCC99E', 3 * (1 - t)); S.arc(c, 0, 0, radius, radius, 3.2, 5.9, '#FFF1CE', 2 * (1 - t)); c.restore();
  } else if (kind === 'arcane') {
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t; retro.star(c, Math.cos(a) * radius * 0.65, Math.sin(a) * radius * 0.65, 6 * (1 - t), i % 2 ? palette.body : palette.light, 4, 0.23, 0); }
    S.crescent(c, radius * 0.65, -t * 2, 5, 2 * (1 - t), palette.body, 0.4);
  } else { // 冲击与破盾：亮度集中在窄冲击环，碎片有位移而非放大图标。
    S.arc(c, 0, 0, radius, radius * 0.62, 0.1, 2.8, p.color || '#EBD59C', Math.max(0.4, 2 * (1 - t)));
    S.arc(c, 0, 0, radius * 0.91, radius * 0.58, 3.2, 5.9, '#FFF0CF', 1.2 * (1 - t));
    for (let i = 0; i < count; i++) { const a = i * S.TAU / count; S.shard(c, Math.cos(a) * radius * 0.8, Math.sin(a) * radius * 0.6 + t * t * 10, 4 * (1 - t), a + t, p.color || '#B5DCE5', '#FFF7DD'); }
  }
  c.restore(); return true;
}
module.exports = { impact, kinds };

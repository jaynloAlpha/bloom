const art = require('../config/vfx');
const S = require('./vfx-shapes');
// 密集弹幕保留可命中主体与四元素色标，只有重点弹丸绘完整装饰。
function compact(r, b, radius, time, velocity) {
  const c = r.ctx, elements = ['fire', 'ice', 'wind', 'electric'].filter(id => b[id]), color = art.colors[elements[0] || 'arcane'].body;
  c.save(); c.rotate(velocity ? Math.atan2(velocity.y, velocity.x) : 0);
  c.beginPath(); c.moveTo(radius, 0); c.lineTo(-radius * 2.6, -radius * 0.32); c.lineTo(-radius * 1.8, radius * 0.25); c.closePath(); c.fillStyle = color; c.fill();
  if (b.ninja) {
    c.rotate(time * 7); c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, length = radius * (i % 2 ? 0.3 : 1.2); i ? c.lineTo(Math.cos(a) * length, Math.sin(a) * length) : c.moveTo(Math.cos(a) * length, Math.sin(a) * length); }
    c.closePath(); c.fillStyle = '#718BA2'; c.fill(); c.strokeStyle = '#354C5A'; c.lineWidth = 0.7; c.stroke();
  } else { c.beginPath(); c.arc(0, 0, radius * 0.8, 0, S.TAU); c.fillStyle = b.mage ? '#AD91C7' : color; c.fill(); }
  for (let i = 0; i < elements.length; i++) { c.beginPath(); c.arc((i - 1.5) * 2.2, -radius * 0.7, 1.25, 0, S.TAU); c.fillStyle = art.colors[elements[i]].light; c.fill(); }
  c.beginPath(); c.arc(-1, -1, 1.2, 0, S.TAU); c.fillStyle = '#FFF4D8'; c.fill(); c.restore();
}
function aura(r, b, radius, time, velocity) {
  const c = r.ctx, elements = ['fire', 'ice', 'wind', 'electric'].filter(id => b[id]);
  if (!elements.length && !b.mage && !b.ninja) return;
  const angle = velocity ? Math.atan2(velocity.y, velocity.x) : time * 0.25;
  c.save(); c.rotate(angle);
  if (velocity) {
    const length = radius * (b.meteor ? 7 : 5);
    const palette = art.colors[elements[0] || (b.mage ? 'arcane' : 'wind')];
    const tail = [];
    for (let i = 0; i <= 18; i++) { const u = i / 18; tail.push({ x: radius * 0.3 - u * length, y: Math.sin(u * 7 - time * 15) * radius * u * 0.4, width: radius * 0.8 * Math.pow(1 - u, 1.5) }); }
    S.ribbon(c, tail, palette.shadow, radius, 0.23); S.ribbon(c, tail.map(p => ({ ...p, y: p.y - 0.4, width: p.width * 0.65 })), palette.body, radius, 0.5);
    S.ribbon(c, tail.map(p => ({ ...p, width: p.width * 0.17 })), palette.core, 1, 0.7);
  }
  for (const element of elements) {
    const p = art.colors[element];
    if (element === 'fire') {
      for (const side of [-1, 1]) { c.save(); c.translate(-radius * 0.35, radius * side * 0.75); c.rotate(-Math.PI / 2 + Math.sin(time * 8 + side) * 0.14); S.petal(c, 0, 0, radius * (2.4 + Math.sin(time * 9 + side) * 0.4), radius * 0.48, 0, p.body, p.light); c.restore(); }
      for (let i = 0; i < (b.inferno ? 3 : 1); i++) { const t = (time * 1.4 + i * 0.33) % 1; S.oval(c, -radius * (1 + t * 3), Math.sin(time * 5 + i) * radius, 0.8 * (1 - t), 1.3 * (1 - t), p.light); }
    } else if (element === 'ice') {
      for (let i = 0; i < (b.freeze ? 4 : 2); i++) { const a = time * 1.7 + i * Math.PI / (b.freeze ? 2 : 1), x = Math.cos(a) * radius * 1.55, y = Math.sin(a) * radius * 1.55; S.shard(c, x, y, radius * 0.55, a + Math.PI / 2, '#C3F4F4', p.core); }
    } else if (element === 'wind') {
      for (let i = 0; i < 2; i++) { c.save(); c.translate(-radius * 0.45, 0); S.crescent(c, radius * (2.1 + i * 0.3), time * 3 + i * Math.PI, 2.2, b.tornado ? 1.8 : 1, p.body, 0.57); S.crescent(c, radius * (2.12 + i * 0.3), time * 3 + i * Math.PI + 0.08, 1.6, 0.38, p.core, 0.57); c.restore(); }
    } else {
      const a = Math.floor(time * 12) * 0.72, rr = radius * 1.7;
      S.bolt(c, { x: Math.cos(a) * rr, y: Math.sin(a) * rr }, { x: -Math.cos(a) * rr, y: -Math.sin(a) * rr }, time, '#F9E492', b.conduit ? 1.3 : 0.7, false);
    }
  }
  if (b.mage) { c.save(); c.rotate(-0.4); S.arc(c, 0, 0, radius * 1.5, radius * 0.7, time * 2, time * 2 + 2.3, '#D9C3EC', 1); c.restore(); }
  c.restore();
}
function charge(r, radius, strength, time) {
  if (!(strength > 0)) return;
  const c = r.ctx, ready = strength >= 0.88, color = ready ? '#F1CE78' : '#C9AD79';
  c.save(); c.globalAlpha *= 0.2 + strength * 0.65;
  const rr = radius + 5 + strength * 4;
  S.arc(c, 0, 0, rr, rr, -Math.PI / 2, -Math.PI / 2 + S.TAU * strength, '#695843', ready ? 2.2 : 1.2);
  if (strength > 0.5) {
    for (let i = 0; i < (ready ? 3 : 1); i++) {
      const phase = (time * (ready ? 1.3 : 0.8) + i / 3) % 1, a = i * S.TAU / 3 + time * 0.5, dist = rr + (1 - phase) * (ready ? 13 : 8);
      c.save(); c.globalAlpha *= Math.sin(phase * Math.PI) * strength; S.shard(c, Math.cos(a) * dist, Math.sin(a) * dist, 3.5, a - Math.PI / 2, color, '#FFF4CE'); c.restore();
    }
    if (ready) { S.glow(c, 0, 0, radius * 1.6, radius * 1.6, '#F0D999', 0.14); S.arc(c, 0, 0, rr + 2, rr + 2, time * 0.7, time * 0.7 + 1.4, '#FFF0C2', 1.6); }
  }
  c.restore();
}
function status(r, e) {
  if(require('./painted-art').status(r,e))return;
  const s = e.status; if (!s) return;
  const c = r.ctx, radius = e.collider.radius, time = r.time, p = art.colors.ice;
  c.save(); c.translate(e.position.x, e.position.y);
  if (s.frozen > 0) {
    const rr = radius + 7, fade = S.clamp(s.frozen / 0.18), points = Array.from({ length: 6 }, (_, i) => ({ x: Math.cos(i * Math.PI / 3 - Math.PI / 6) * rr, y: Math.sin(i * Math.PI / 3 - Math.PI / 6) * (rr + 3) }));
    c.save(); c.globalAlpha *= fade;
    c.beginPath(); points.forEach((v, i) => i ? c.lineTo(v.x, v.y) : c.moveTo(v.x, v.y)); c.closePath();
    c.fillStyle = S.linear(c, -rr, -rr, rr, rr, [[0, '#CDF9FC60'], [0.5, '#82BACD15'], [1, '#5B92B777']], '#A8E4EB44'); c.fill(); c.strokeStyle = '#71ADC8'; c.lineWidth = 1.4; c.stroke();
    for (const i of [2, 3, 4]) { const a = points[i], b = points[(i + 1) % 6]; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x * 0.66, a.y * 0.66); c.lineTo(b.x * 0.76, b.y * 0.76); c.lineTo(b.x, b.y); c.closePath(); c.fillStyle = '#D6FAFF40'; c.fill(); }
    c.beginPath(); c.moveTo(-rr * 0.65, -rr * 0.5); c.lineTo(-rr * 0.25, -rr * 0.8); c.lineTo(rr * 0.28, -rr * 0.8); c.strokeStyle = '#F0FFFF'; c.lineWidth = 2; c.stroke();
    const hp = e.balloon ? e.balloon.hp / e.balloon.maxHp : 1;
    if (hp < 0.75) { c.beginPath(); c.moveTo(rr * 0.75, -rr * 0.3); c.lineTo(rr * 0.32, -rr * 0.14); c.lineTo(rr * 0.5, rr * 0.16); c.lineTo(rr * 0.2, rr * 0.55); c.strokeStyle = '#EFFFFF'; c.lineWidth = 1.1; c.stroke(); }
    c.restore();
  } else if (s.frost > 0) {
    c.save(); c.globalAlpha *= S.clamp(s.frost / 0.25) * 0.7;
    S.arc(c, 0, 0, radius + 2, radius + 2, 0.25, 2.8, p.body, 1.3);
    for (let i = 0; i < 3; i++) { const a = 0.4 + i * 1.03; S.shard(c, Math.cos(a) * radius, Math.sin(a) * radius, 3.5, a + 1.5, p.body, p.core); } c.restore();
  }
  if (s.burn > 0) {
    c.save(); c.globalAlpha *= S.clamp(s.burn / 0.25) * 0.9;
    for (let i = 0; i < 3; i++) { const x = (i - 1) * radius * 0.58, y = radius * 0.6; S.petal(c, x, y, 10 + Math.sin(time * 12 + i * 2) * 3, 3.8, Math.sin(time * 6 + i) * 0.2, '#DA783C', '#F4BA59'); }
    if (!r.vfxDense) { const t = (time * 0.7 + e.position.x * 0.01) % 1; S.oval(c, Math.sin(time * 3) * radius, -t * radius * 1.8, 0.8, 1.6, '#F4BA59', 1 - t); } c.restore();
  }
  c.restore();
}
module.exports = { aura, compact, charge, status };

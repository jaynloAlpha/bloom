const art = require('../config/vfx');
const S = require('./vfx-shapes');
const painted = require('./painted-art');
function envelope(f) {
  const age = f.age === undefined ? f.total - f.life : f.age;
  return { age, enter: S.smooth(age / art.field.enter), fade: S.smooth(f.life / art.field.exit) };
}
function funnelPoint(u, phase, radius) {
  const w = radius * (0.055 + 0.72 * Math.pow(u, 1.17)), angle = phase + u * S.TAU * 2.35;
  const axis = Math.sin(u * 4.2 + phase * 0.14) * radius * 0.13 * (1 - u);
  return { x: axis + Math.cos(angle) * w, y: radius * (0.7 - u * 1.48) + Math.sin(angle) * w * 0.23, front: Math.sin(angle) >= 0, width: 0.5 + u * 2.1 };
}
function spiral(c, phase, radius, front, p) {
  let segment = [];
  const paint = points => {
    const band = points.map((v, i) => ({ ...v, width: v.width * (0.08 + S.smooth(i / 2) * S.smooth((points.length - 1 - i) / 2) * 0.92) }));
    S.ribbon(c, band, front ? p.body : p.shadow, 2, front ? 0.85 : 0.48);
    S.ribbon(c, band.map(v => ({ ...v, x: v.x - 0.8, y: v.y - 1.2, width: v.width * 0.32 })), p.core, 1, front ? 0.86 : 0.25);
  };
  for (let i = 0; i <= art.field.spiralSteps; i++) {
    const point = funnelPoint(i / art.field.spiralSteps, phase, radius);
    if (point.front === front) segment.push(point);
    else if (segment.length) { segment.push(point); paint(segment); segment = []; }
  }
  paint(segment);
}
function tornado(r, e, layer) {
  const c = r.ctx, f = e.field, { age, enter, fade } = envelope(f), fire = f.kind === 'firestorm', p = art.colors[f.kind === 'black-vortex' ? 'dark' : fire ? 'fire' : 'wind'];
  if (enter <= 0 || fade <= 0) return;
  const radius = Math.min(76, f.radius), phase = age * 10.4 + (e.position.x + e.position.y) * 0.017;
  c.save(); c.translate(e.position.x, e.position.y); c.scale(0.65 + enter * 0.35, 0.35 + enter * 0.65); c.globalAlpha *= fade;
  if (layer === 'back') {
    S.glow(c, 0, 0, radius * 0.95, radius * 0.94, p.body, 0.2);
    // 连续 S 型漏斗：顶部空腔、收腰与底部尖端共用一条体积轮廓。
    c.save(); c.globalAlpha *= art.field.backAlpha;
    c.beginPath(); c.moveTo(-radius * 0.75, -radius * 0.72);
    c.bezierCurveTo(-radius * 0.65, -radius * 0.1, radius * 0.1, radius * 0.12, -radius * 0.02, radius * 0.76);
    c.bezierCurveTo(radius * 0.23, radius * 0.33, radius * 0.19, radius * 0.07, radius * 0.5, -radius * 0.32);
    c.quadraticCurveTo(radius * 0.66, -radius * 0.52, radius * 0.75, -radius * 0.72);
    c.bezierCurveTo(radius * 0.25, -radius * 0.97, -radius * 0.4, -radius * 0.95, -radius * 0.75, -radius * 0.72);
    c.fillStyle = S.linear(c, -radius, 0, radius, 0, [[0, p.shadow], [0.35, p.body], [0.62, p.core], [1, p.shadow]], p.body); c.fill(); c.restore();
    S.oval(c, 0, -radius * 0.73, radius * 0.73, radius * 0.18, p.shadow, 0.16);
    S.arc(c, 0, -radius * 0.73, radius * 0.76, radius * 0.2, Math.PI, S.TAU, p.light, 2.2);
    for (let i = 0; i < 3; i++) {
      c.save(); c.globalAlpha *= 0.38; c.translate((i - 1) * radius * 0.44, -radius * (0.79 + Math.sin(age * 3 + i) * 0.04));
      S.crescent(c, radius * (0.13 + i % 2 * 0.06), phase * 0.15 + i, 4.8, 1.7, p.light, 0.5); c.restore();
    }
    spiral(c, phase, radius, false, p); spiral(c, phase + 2.9, radius * 0.91, false, p);
  } else {
    c.globalAlpha *= art.field.frontAlpha;
    spiral(c, phase, radius, true, p); spiral(c, phase + 2.9, radius * 0.91, true, p);
    S.arc(c, 0, -radius * 0.73, radius * 0.76, radius * 0.2, 0.07, Math.PI - 0.1, p.body, 4.8);
    S.arc(c, -1, -radius * 0.745, radius * 0.75, radius * 0.18, 0.15, Math.PI - 0.2, p.core, 1.5);
    // 接触涡与尘雾给底尖一个锚点，不投出实体阴影。
    S.oval(c, 0, radius * 0.77, radius * 0.27, radius * 0.075, p.shadow, 0.2);
    c.save(); c.translate(0, radius * 0.72); S.crescent(c, radius * 0.32, -phase * 0.8, 4.5, 1.6, p.light, 0.27); c.restore();
    for (let i = 0; i < (r.vfxDense ? 4 : art.field.motes); i++) {
      const t = (age * 0.58 + i * 0.137) % 1, angle = phase * 0.65 + i * 2.4, w = radius * (0.17 + t * 0.64);
      const x = Math.cos(angle) * w, y = radius * (0.79 - t * 1.6) + Math.sin(angle) * w * 0.17;
      c.save(); c.globalAlpha *= Math.sin(t * Math.PI) * 0.8;
      if (fire) S.petal(c, x, y, 5 + t * 6, 2, Math.sin(angle) * 0.3, p.light, p.core);
      else S.shard(c, x, y, 2.5 + t, angle, p.body, p.core);
      c.restore();
    }
    if (fire) for (let i = 0; i < 3; i++) S.petal(c, (i - 1) * 9, radius * 0.54, 17 + Math.sin(age * 13 + i) * 5, 7, (i - 1) * 0.25, p.body, p.light);
  }
  c.restore();
}
function inferno(r, e, layer) {
  const c = r.ctx, f = e.field, { age, enter, fade } = envelope(f), p = art.colors.fire, radius = f.radius;
  if (enter <= 0 || fade <= 0) return;
  c.save(); c.translate(e.position.x, e.position.y); c.scale(0.7 + enter * 0.3, 0.7 + enter * 0.3); c.globalAlpha *= fade;
  if (layer === 'back') {
    S.glow(c, 0, 10, radius * 1.1, radius * 0.65, p.body, 0.3);
    S.oval(c, 0, 12, radius * 0.8, radius * 0.37, p.shadow, 0.17);
    for (let i = 0; i < 3; i++) { c.save(); c.globalAlpha *= 0.3; c.translate(Math.sin(i * 4) * radius * 0.3, 9 + i * 3); S.crescent(c, radius * (0.52 + i * 0.17), age + i, 3.7, 1.1, i % 2 ? p.shadow : p.body, 0.43); c.restore(); }
  }
  const start = layer === 'back' ? 0 : 4, end = layer === 'back' ? 4 : 9;
  for (let i = start; i < end; i++) {
    const a = i * 2.399, x = Math.cos(a) * radius * (0.3 + i % 3 * 0.22), y = Math.sin(a) * radius * 0.35 + 13;
    const cycle = (age * 1.3 + i * 0.19) % 1, height = (17 + (i % 3) * 8) * (0.65 + Math.sin(cycle * Math.PI) * 0.35);
    S.petal(c, x + Math.sin(age * 7 + i) * 2, y, height, 7 + i % 3, Math.sin(age * 4 + i) * 0.22, p.shadow, p.body);
    S.petal(c, x, y - 1, height * 0.84, 5, Math.sin(age * 4 + i) * 0.17, p.body, p.light);
    if (i % 2) S.petal(c, x, y - 1, height * 0.5, 3, 0, p.light, p.core);
  }
  if (layer === 'front') for (let i = 0; i < (r.vfxDense ? 4 : 8); i++) {
    const t = (age * 0.55 + i * 0.137) % 1; c.save(); c.globalAlpha *= Math.sin(t * Math.PI) * 0.8;
    S.oval(c, Math.sin(i * 5) * radius * 0.7 + Math.sin(age * 3 + i) * t * 9, 12 - t * 62, 1.1, 2.2, p.light); c.restore();
  }
  c.restore();
}
function field(r, e, layer = 'back') { if(painted.field(r,e,layer))return; if (e.field.kind === 'inferno') inferno(r, e, layer); else tornado(r, e, layer); }
module.exports = { field, envelope, funnelPoint };

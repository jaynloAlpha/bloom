const TAU = Math.PI * 2;
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const smooth = n => { const t = clamp(n); return t * t * (3 - 2 * t); };
function linear(c, x0, y0, x1, y1, stops, fallback) {
  const g = typeof c.createLinearGradient === 'function' && c.createLinearGradient(x0, y0, x1, y1);
  if (!g || typeof g.addColorStop !== 'function') return fallback;
  stops.forEach(([t, color]) => g.addColorStop(t, color)); return g;
}
function glow(c, x, y, rx, ry, color, alpha = 0.2) {
  if (!(rx > 0 && ry > 0)) return;
  c.save(); c.translate(x, y); c.scale(1, ry / rx); c.globalAlpha *= alpha;
  const g = typeof c.createRadialGradient === 'function' && c.createRadialGradient(0, 0, 0, 0, 0, rx);
  if (g && typeof g.addColorStop === 'function') { g.addColorStop(0, color); g.addColorStop(0.5, color + '90'); g.addColorStop(1, color + '00'); c.fillStyle = g; }
  else c.fillStyle = color;
  c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
}
function oval(c, x, y, rx, ry, color, alpha = 1) {
  c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.scale(1, ry / rx); c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fillStyle = color; c.fill(); c.restore();
}
function arc(c, x, y, rx, ry, a, end, color, width = 1) {
  c.save(); c.translate(x, y); c.scale(1, ry / rx); c.beginPath(); c.arc(0, 0, rx, a, end); c.restore(); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.stroke();
}
// 带宽沿切线法线展开；气流是真正有头尾和厚度的带，而非等宽折线。
function ribbon(c, points, color, width, alpha = 1) {
  if (points.length < 2) return;
  const edges = points.map((p, i) => {
    const before = points[Math.max(0, i - 1)], after = points[Math.min(points.length - 1, i + 1)];
    const dx = after.x - before.x, dy = after.y - before.y, length = Math.hypot(dx, dy) || 1;
    const w = p.width === undefined ? width : p.width;
    return { x: p.x, y: p.y, nx: -dy / length * w, ny: dx / length * w };
  });
  c.save(); c.globalAlpha *= alpha; c.beginPath();
  edges.forEach((p, i) => { const x = p.x + p.nx, y = p.y + p.ny; i ? c.lineTo(x, y) : c.moveTo(x, y); });
  for (let i = edges.length - 1; i >= 0; i--) { const p = edges[i]; c.lineTo(p.x - p.nx, p.y - p.ny); }
  c.closePath(); c.fillStyle = color; c.fill(); c.restore();
}
function crescent(c, radius, angle, sweep, width, color, flatten = 0.45) {
  const points = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20, a = angle + t * sweep; points.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius * flatten, width: width * Math.sin(t * Math.PI) }); }
  ribbon(c, points, color, width);
}
function bolt(c, from, to, time, color, width = 2, branch = true) {
  const dx = to.x - from.x, dy = to.y - from.y, length = Math.hypot(dx, dy) || 1, phase = Math.floor(time * 18);
  const points = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8, off = i === 0 || i === 8 ? 0 : Math.sin(i * 7.13 + phase * 2.2) * Math.min(9, length * 0.13); points.push({ x: from.x + dx * t - dy / length * off, y: from.y + dy * t + dx / length * off }); }
  const stroke = (ink, w) => { c.beginPath(); points.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.strokeStyle = ink; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); };
  stroke(color, width + 2); stroke('#FFF8D5', Math.max(0.6, width * 0.4));
  if (branch && length > 35) { const p = points[4]; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + dx * 0.08 - dy * 0.12, p.y + dy * 0.08 + dx * 0.12); c.lineTo(p.x + dx * 0.25 - dy * 0.17, p.y + dy * 0.25 + dx * 0.17); c.strokeStyle = color; c.lineWidth = width * 0.65; c.stroke(); }
}
function petal(c, x, y, length, width, angle, color, core) {
  c.save(); c.translate(x, y); c.rotate(angle); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-width, -length * 0.25, width * 0.25, -length * 0.7, 0, -length); c.bezierCurveTo(width, -length * 0.52, width, -length * 0.12, 0, 0); c.fillStyle = color; c.fill();
  if (core) { c.beginPath(); c.moveTo(0, -length * 0.08); c.quadraticCurveTo(-width * 0.18, -length * 0.35, width * 0.12, -length * 0.64); c.quadraticCurveTo(width * 0.52, -length * 0.3, 0, -length * 0.08); c.fillStyle = core; c.fill(); } c.restore();
}
function shard(c, x, y, length, angle, color, core = '#EDFFFF') {
  c.save(); c.translate(x, y); c.rotate(angle); c.beginPath(); c.moveTo(0, -length); c.lineTo(length * 0.34, -length * 0.18); c.lineTo(0, length * 0.3); c.lineTo(-length * 0.23, -length * 0.1); c.closePath(); c.fillStyle = color; c.fill();
  c.beginPath(); c.moveTo(0, -length); c.lineTo(length * 0.34, -length * 0.18); c.lineTo(0, length * 0.3); c.closePath(); c.fillStyle = core; c.fill(); c.restore();
}
module.exports = { TAU, clamp, smooth, linear, glow, oval, arc, ribbon, crescent, bolt, petal, shard };

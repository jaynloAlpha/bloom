function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
function weighted(items, rng) {
  let n = rng() * items.reduce((sum, item) => sum + item.weight, 0);
  for (const item of items) { n -= item.weight; if (n < 0) return item; }
  return items[items.length - 1];
}
// 连续线段与圆相交，返回首次相交比例，避免高速弹丸穿过气球。
function segmentCircle(a, b, center, r) {
  const dx = b.x - a.x, dy = b.y - a.y, fx = a.x - center.x, fy = a.y - center.y;
  const c = fx * fx + fy * fy - r * r;
  if (c <= 0) return 0;
  const aa = dx * dx + dy * dy;
  if (!aa) return null;
  const bb = 2 * (fx * dx + fy * dy), d = bb * bb - 4 * aa * c;
  if (d < 0) return null;
  const t = (-bb - Math.sqrt(d)) / (2 * aa);
  return t >= 0 && t <= 1 ? t : null;
}
module.exports = { clamp, weighted, segmentCircle };

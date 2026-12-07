const theme = require('../config/theme');
const TAU = Math.PI * 2;
function ink(c, fill, width = theme.outline, stroke = theme.ink) {
  c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
}
function oval(c, x, y, rx, ry, fill, stroke = theme.ink, width = theme.outline) {
  c.save(); c.translate(x, y); c.scale(1, ry / rx);
  c.beginPath(); c.arc(0, 0, rx, 0, TAU); ink(c, fill, width, stroke); c.restore();
}
function star(c, x, y, r, fill, points = 4, inner = 0.42, width = 1.2) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = i * Math.PI / points - Math.PI / 2, radius = i % 2 ? r * inner : r;
    const px = x + Math.cos(a) * radius, py = y + Math.sin(a) * radius;
    if (!i) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath(); ink(c, fill, width);
}
function pieEye(c, x, y, rx, ry, blink = false) {
  if (blink) { c.beginPath(); c.moveTo(x - rx, y); c.quadraticCurveTo(x, y + 1, x + rx, y); c.strokeStyle = theme.ink; c.lineWidth = 1.6; c.stroke(); return; }
  oval(c, x, y, rx, ry, theme.ink, null);
  c.fillStyle = theme.paper; c.beginPath(); c.moveTo(x, y - 0.5); c.lineTo(x + rx, y - ry * 0.7); c.lineTo(x + rx, y + ry * 0.2); c.closePath(); c.fill();
}
function face(c, x, y, size = 1, options = {}) {
  c.save(); c.translate(x, y); c.scale(size, size);
  const blink = options.blink || false;
  pieEye(c, -5.5, -4, 3.3, 5.3, blink); pieEye(c, 5.5, -4, 3.3, 5.3, blink);
  oval(c, 0, 1, 2.8, 1.7, theme.ink, null);
  c.beginPath(); c.moveTo(-9, 5); c.quadraticCurveTo(0, 16, 9, 5); c.quadraticCurveTo(0, 10, -9, 5); ink(c, theme.ink, 0.8);
  c.fillStyle = theme.paper; c.beginPath(); c.moveTo(-5, 7); c.quadraticCurveTo(0, 9, 5, 7); c.lineTo(4, 9); c.quadraticCurveTo(0, 11, -4, 9); c.closePath(); c.fill();
  if (options.grumpy) {
    c.strokeStyle = theme.ink; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-10, -11); c.lineTo(-2, -8); c.moveTo(2, -8); c.lineTo(10, -11); c.stroke();
  }
  c.restore();
}

// 离屏纸纹只初始化一次；自有固定种子，不使用玩法 RNG。
function makePaper(createLayer) {
  if (!createLayer) return null;
  try {
    const layer = createLayer(); layer.width = 256; layer.height = 256;
    const c = layer.getContext('2d'); let seed = 1930;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 1700; i++) {
      c.fillStyle = i % 3 ? 'rgba(73,53,28,0.055)' : 'rgba(255,249,222,0.16)';
      c.fillRect(rand() * 256, rand() * 256, 0.4 + rand() * 1.2, 0.4 + rand());
    }
    for (let i = 0; i < 20; i++) {
      c.strokeStyle = 'rgba(91,68,35,0.035)'; c.lineWidth = 0.5;
      const x = rand() * 256, y = rand() * 256; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + rand() * 20, y + 1); c.stroke();
    }
    return layer;
  } catch (_) { return null; }
}
module.exports = { ink, oval, star, pieEye, face, makePaper };

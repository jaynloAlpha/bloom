const retro = require('./retro');
const theme = require('../config/theme');
const palette = { fire: '#E68A46', ice: '#80CEDA', wind: '#8BC6AA', electric: '#E9CF69', mage: '#B397D3', ninja: '#718BA2', tornado: '#8BC6AA', inferno: '#E68A46', freeze: '#80CEDA', conduit: '#E9CF69', firestorm: '#E38D54', blizzard: '#87D4DB', steam: '#D2B4D4', meteor: '#E4A45A', thousand: '#89C4AE' };
function dominant(b) { return ['firestorm', 'blizzard', 'steam', 'thousand', 'fire', 'ice', 'electric', 'wind', 'mage', 'ninja'].find(id => b[id]); }
function layers(b) { return ['fire', 'ice', 'wind', 'electric'].filter(id => b[id]); }
function flame(c, color, time = 0) {
  c.beginPath(); c.moveTo(0, 24); c.bezierCurveTo(-28, 15, -21, -3, -11, -13); c.quadraticCurveTo(-12, 2, -4, 3);
  c.bezierCurveTo(5, -5, -2, -18, 8 + Math.sin(time * 9) * 2, -27); c.bezierCurveTo(8, -8, 28, 0, 17, 17); c.quadraticCurveTo(11, 26, 0, 24);
  retro.ink(c, color, 1.5); c.beginPath(); c.moveTo(0, 20); c.quadraticCurveTo(-10, 12, 2, -3); c.quadraticCurveTo(17, 17, 0, 20); retro.ink(c, '#FFF0BB', 0.5);
}
function sigil(r, kind, x, y, size = 24, color, time = 0) {
  const c = r.ctx; c.save(); c.translate(x, y); c.scale(size / 24, size / 24); color = color || palette[kind] || '#A57C62';
  if (kind === 'electric' || kind === 'conduit') {
    const bolt = (x, y, scale) => { c.save(); c.translate(x, y); c.scale(scale, scale); c.beginPath(); c.moveTo(5, -27); c.lineTo(-15, 3); c.lineTo(-2, 3); c.lineTo(-6, 26); c.lineTo(17, -7); c.lineTo(3, -7); c.closePath(); retro.ink(c, color, 1.6); c.restore(); };
    bolt(0, 0, kind === 'conduit' ? 0.7 : 1);
    if (kind === 'conduit') for (const side of [-1, 1]) { r.line([[side * 4, 0], [side * 21, side * 12]], '#9F893C', 1.5); retro.oval(c, side * 22, side * 13, 6, 6, '#FFF2B4', theme.ink, 1); bolt(side * 22, side * 13, 0.25); }
  } else if (kind === 'inferno') {
    retro.oval(c, 0, 19, 26, 8, '#9F5D42', theme.ink, 1);
    for (let i = -1; i <= 1; i++) { c.save(); c.translate(i * 16, i ? 5 : -3); c.scale(0.56, 0.67); flame(c, color, time + i); c.restore(); }
  } else if (kind === 'fire' || kind === 'meteor') {
    flame(c, color, time);
    if (kind === 'meteor') { retro.oval(c, 0, 13, 12, 11, '#845C52', theme.ink, 1.5); retro.oval(c, -3, 9, 3, 3, '#513F46', null); }
  } else if (kind === 'freeze') {
    r.box(-22, -24, 44, 48, 8, '#B8E7EC', '#5F98B3');
    retro.oval(c, 0, -2, 11, 15, '#83AFBC', theme.ink, 1);
    r.line([[0, 13], [-2, 23]], theme.ink, 1);
    retro.oval(c, -4, -5, 1.5, 2, theme.ink, null); retro.oval(c, 4, -5, 1.5, 2, theme.ink, null);
    r.line([[-18, -18], [-3, -5], [-8, 1], [17, 17]], '#ECFFFF', 2.3);
    for (const side of [-1, 1]) retro.star(c, side * 22, side * 18, 6, '#F1FFFF', 6, 0.24, 0.6);
  } else if (kind === 'ice' || kind === 'blizzard') {
    for (const [dx, dy, a] of [[-13, 5, -0.42], [12, 6, 0.4], [0, -5, 0]]) {
      c.save(); c.translate(dx, dy); c.rotate(a); c.beginPath(); c.moveTo(0, -23); c.lineTo(9, -6); c.lineTo(6, 18); c.lineTo(0, 24); c.lineTo(-7, 15); c.lineTo(-9, -6); c.closePath(); retro.ink(c, color, 1.2);
      r.line([[0, -20], [0, 20]], '#E6FFFF', 2); r.line([[-7, -5], [0, 1], [7, -5]], '#477D95', 0.8); c.restore();
    }
  } else if (kind === 'tornado' || kind === 'firestorm') {
    const preview = { position: { x: 0, y: 0 }, field: { kind, age: 0.7 + time, life: 1.2, total: 2, radius: 29 } };
    require('./vfx-fields').field(r, preview, 'back'); require('./vfx-fields').field(r, preview, 'front');
  } else if (kind === 'wind' || kind === 'steam') {
    for (let i = 0; i < 3; i++) {
      c.save(); c.rotate(time * 0.5 + i * 2.1);
      c.beginPath(); c.moveTo(-22, -8); c.bezierCurveTo(-6, -29, 27, -13, 22, 7); c.bezierCurveTo(21, -4, 4, -14, -13, -7); c.quadraticCurveTo(-20, -2, -22, -8);
      retro.ink(c, kind === 'firestorm' && i === 1 ? '#EBC979' : color, 1); c.restore();
    }
    if (kind === 'steam') retro.oval(c, 0, 0, 9, 11, '#F2E2D7', theme.ink, 1);
  } else if (kind === 'ninja' || kind === 'thousand') {
    c.rotate(time * 7); c.beginPath();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const points = [[Math.cos(a) * 26, Math.sin(a) * 26], [Math.cos(a + 0.6) * 9, Math.sin(a + 0.6) * 9]]; points.forEach(([px, py], j) => !i && !j ? c.moveTo(px, py) : c.lineTo(px, py)); }
    c.closePath(); retro.ink(c, color, 2); retro.oval(c, 0, 0, 5, 5, '#2F3C4B', '#D4E4DF', 1.3);
    r.line([[1, -22], [4, -8]], '#DDEDE7', 1.7);
  } else if (kind === 'mage') {
    retro.oval(c, 0, 2, 20, 20, '#73628E', theme.ink, 1.5); retro.star(c, 0, 0, 14, '#F3D99D', 4, 0.3, 1);
    c.save(); c.rotate(-0.4); c.scale(1, 0.5); c.beginPath(); c.arc(0, 0, 28, 0.2, 5.7); c.strokeStyle = color; c.lineWidth = 3; c.stroke(); c.restore();
  } else if (kind === 'seed') {
    r.line([[0, 22], [0, -4]], '#65774D', 3);
    for (const side of [-1, 1]) { c.beginPath(); c.moveTo(0, 3); c.quadraticCurveTo(side * 22, 2, side * 21, -17); c.quadraticCurveTo(side * 2, -17, 0, 3); retro.ink(c, color, 1.3); }
    retro.oval(c, 0, 21, 10, 4, '#A17D55', theme.ink, 1);
  } else if (kind === 'glass') {
    c.beginPath(); c.moveTo(0, 24); c.bezierCurveTo(-38, -3, -11, -30, 0, -13); c.bezierCurveTo(15, -32, 36, -3, 0, 24); retro.ink(c, color, 1.5);
    r.line([[2, -12], [-4, -2], [4, 4], [-3, 18]], theme.paper, 2.4);
  } else if (kind === 'focus') {
    c.beginPath(); c.arc(0, 0, 21, 0, Math.PI * 2); c.strokeStyle = color; c.lineWidth = 2; c.stroke();
    for (const s of [-1, 1]) { r.line([[s * 12, 0], [s * 28, 0]], theme.ink, 1.8); r.line([[0, s * 12], [0, s * 28]], theme.ink, 1.8); }
    retro.star(c, 0, 0, 9, color, 4, 0.4, 1);
  } else if (kind === 'ward') {
    c.save(); c.rotate(-0.5); r.box(-24, -10, 48, 20, 7, '#E1C89C'); r.box(-8, -10, 16, 20, 3, '#BD9E74');
    for (const dx of [-17, 17]) for (const dy of [-4, 4]) r.circle(dx, dy, 1.1, '#8B7458'); c.restore();
  }
  c.restore();
}
const projectileArt = require('./vfx-projectile');
const { field } = require('./vfx-fields');
const { impact } = require('./vfx-impact');
module.exports = { sigil, dominant, layers, palette, projectileAura: projectileArt.aura, compactProjectile: projectileArt.compact, charge: projectileArt.charge, impact, field, status: projectileArt.status };

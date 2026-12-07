const upgrades = require('../config/upgrades');
const visual = require('../config/visuals');
const theme = require('../config/theme');
const retro = require('./retro');
const spells = require('./spell-art');
const TAU = Math.PI * 2;

function fxProfile(build = {}) {
  const total = Object.values(build).reduce((sum, value) => sum + Math.max(0, value), 0);
  const tier = total === 0 ? 0 : total < 3 ? 1 : total < 6 ? 2 : 3;
  return { total, tier, limit: [0, 3, 6, 10][tier], ribbon: tier >= 2, trail: tier >= 1 };
}

// 以固定配置顺序生成轨道，不依赖随机数，也不消耗玩法 RNG。
function orbiters(build = {}) {
  const nodes = [];
  const ordered = upgrades.slice().sort((a, b) => Number(!!spells.palette[b.id]) - Number(!!spells.palette[a.id]));
  for (const upgrade of ordered) {
    const level = build[upgrade.id] || 0, style = visual.orbits[upgrade.id] || (spells.palette[upgrade.id]||require('./painted-art').hasSigil(upgrade.id) ? { shape: upgrade.id === 'ice' ? 'needle' : upgrade.id === 'ninja' ? 'star' : 'comet', speed: 2.1, tilt: -0.35 } : null);
    if (level <= 0 || !style) continue;
    const count = upgrade.id === 'multi' ? Math.min(3, level + 1) : 1;
    for (let i = 0; i < count; i++) {
      nodes.push({ ...style, id: upgrade.id, color: upgrade.color, level: Math.min(4, level), phase: upgrades.indexOf(upgrade) * 2.39996 + i * TAU / count });
    }
  }
  return nodes.slice(0, Math.min(visual.projectile.maxSatellites, fxProfile(build).limit));
}

function star(c, radius, points, inner) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const angle = i * Math.PI / points - Math.PI / 2, r = i % 2 ? radius * inner : radius;
    if (i === 0) c.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else c.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  c.closePath(); c.fill();
}

function satellite(c, node, x, y, size, angle) {
  c.save(); c.translate(x, y); c.rotate(angle); c.fillStyle = node.color;
  c.shadowBlur = 0;
  if (node.shape === 'pearl') { c.beginPath(); c.arc(0, 0, size, 0, TAU); c.fill(); }
  else if (node.shape === 'star') star(c, size * 1.5, 4, 0.36);
  else if (node.shape === 'spark') star(c, size * 1.5, 6, 0.55);
  else if (node.shape === 'square') { c.rotate(Math.PI / 4); c.beginPath(); c.rect(-size * 0.8, -size * 0.8, size * 1.6, size * 1.6); c.fill(); }
  else if (node.shape === 'needle') { c.beginPath(); c.moveTo(-size * 1.7, 0); c.lineTo(0, -size * 0.65); c.lineTo(size * 1.7, 0); c.lineTo(0, size * 0.65); c.closePath(); c.fill(); }
  else if (node.shape === 'leaf') { c.beginPath(); c.moveTo(-size, 0); c.quadraticCurveTo(0, -size * 2, size, 0); c.quadraticCurveTo(0, size * 2, -size, 0); c.fill(); }
  else if (node.shape === 'comet') { c.beginPath(); c.moveTo(-size * 3, 0); c.lineTo(size, -size); c.lineTo(size, size); c.fill(); }
  else star(c, size * 1.4, 3, 0.55);
  c.strokeStyle = theme.ink; c.lineWidth = Math.max(0.8, size * 0.25); c.lineJoin = 'round'; c.stroke();
  c.globalAlpha *= 0.8; c.fillStyle = theme.paper;
  c.beginPath(); c.arc(-size * 0.18, -size * 0.2, Math.max(0.8, size * 0.3), 0, TAU); c.fill(); c.restore();
}

function drawProjectile(renderer, x, y, radius, build, time, options = {}) {
  if(require('./painted-art').projectile(renderer,x,y,radius,build,time,options,orbiters(build)))return;
  const c = renderer.ctx, loaded = !!options.loaded;
  const strength = options.strength || 0, alpha = options.alpha === undefined ? 1 : options.alpha;
  c.save(); c.translate(x, y); c.globalAlpha *= alpha;
  if (!loaded && options.featured === false) { spells.compactProjectile(renderer, build, radius, time, options.velocity); c.restore(); return; }
  const profile = fxProfile(build), nodes = orbiters(build).slice(0, loaded ? 10 : renderer.vfxDense ? 3 : 6);
  const kind = spells.dominant(build), color = kind ? spells.palette[kind] : nodes.length ? nodes[0].color : theme.yellow;
  spells.projectileAura(renderer, build, radius, time, options.velocity);
  if (options.velocity) {
    const v = options.velocity, length = Math.hypot(v.x, v.y) || 1;
    const dx = -v.x / length, dy = -v.y / length;
    const tail = visual.projectile.trailLength * Math.min(1.5, length / 800);
    c.save(); c.rotate(Math.atan2(v.y, v.x));
    c.globalAlpha *= profile.tier > 1 ? 0.9 : 0.58;
    const drawn = kind || profile.trail && renderer.fx && renderer.fx.draw(c, 'golden_trail', time, -radius - tail * 0.42, 0, tail * (profile.tier > 1 ? 1.7 : 1.15), radius * (2 + profile.tier * 0.6));
    c.restore();
    if (!drawn) for (let i = -1; i <= 1; i++) {
      c.save(); c.globalAlpha *= i === 0 ? 0.65 : 0.35;
      const start = radius + 2, end = start + tail * (i === 0 ? 1 : 0.65), side = i * radius * 0.6;
      renderer.line([[dx * start - dy * side, dy * start + dx * side], [dx * end - dy * side, dy * end + dx * side]], theme.ink, i === 0 ? 1.7 : 1); c.restore();
    }
  }
  const positions = nodes.map((node, i) => {
    const angle = time * node.speed + node.phase;
    const rx = radius * (loaded ? 2.15 : 2.4) + (i % 3) * (loaded ? 4 : 1.5);
    const ry = rx * (0.42 + (i % 2) * 0.13);
    const px = Math.cos(angle) * rx, py = Math.sin(angle) * ry;
    return { node, angle, rx, ry, x: px * Math.cos(node.tilt) - py * Math.sin(node.tilt), y: px * Math.sin(node.tilt) + py * Math.cos(node.tilt), depth: Math.sin(angle), size: (loaded ? 3.4 : 1.8) + node.level * (loaded ? 0.35 : 0.14) };
  });
  // Krita 的前后能量带分开绘制，弹丸始终处在两层之间。
  const hasRibbon = !kind && profile.ribbon && renderer.fx && renderer.fx.ready('golden_orbit_back') && renderer.fx.ready('golden_orbit_front');
  const drawRibbon = side => {
    if (!hasRibbon) return;
    c.save(); c.globalAlpha *= (loaded ? 0.88 : 0.72) * (profile.tier === 2 ? 0.62 : 1);
    renderer.fx.draw(c, 'golden_orbit_' + side, time, 0, 0, radius * 6.2);
    c.restore();
  };
  const drawNode = p => {
    const { node } = p;
    // Build 色彩沿运动方向拉出逐渐收尖的带状尾迹，避免只旋转图标。
    c.save(); c.globalAlpha *= p.depth < 0 ? 0.72 : 1;
    const path = [];
    const steps = renderer.vfxDense && !loaded ? 6 : 10;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, a = p.angle - 0.82 + u * 0.82;
      const px = Math.cos(a) * p.rx, py = Math.sin(a) * p.ry;
      path.push({ x: px * Math.cos(node.tilt) - py * Math.sin(node.tilt), y: px * Math.sin(node.tilt) + py * Math.cos(node.tilt), width: p.size * 0.6 * u });
    }
    c.beginPath();
    path.forEach((v, i) => i ? c.lineTo(v.x, v.y - v.width) : c.moveTo(v.x, v.y));
    path.slice().reverse().forEach(v => c.lineTo(v.x, v.y + v.width));
    c.closePath(); c.fillStyle = node.color; c.fill();
    satellite(c, node, p.x, p.y, p.size, p.angle + node.tilt + Math.PI / 2);
    c.restore();
  };
  drawRibbon('back'); positions.filter(p => p.depth < 0).forEach(drawNode);
  if (kind && !loaded) {
    const body = options.meteor ? 'meteor' : build.ninja ? 'ninja' : build.mage ? 'mage' : build.fire ? 'fire' : build.ice ? 'ice' : build.electric ? 'electric' : 'wind';
    spells.sigil(renderer, body, 0, 0, radius * 1.5, spells.palette[body] || color, time);
    drawRibbon('front'); positions.filter(p => p.depth >= 0).forEach(drawNode); c.restore(); return;
  }
  renderer.circle(2, 3, radius, '#29251F24');
  retro.oval(c, 0, 0, radius, radius * (loaded ? 1.02 : 1), theme.paper, theme.ink, loaded ? 2.4 : 1.2);
  renderer.circle(0, 0, radius * 0.81, color);
  if (loaded) retro.face(c, 0, -1, radius / 20, { blink: Math.sin(Math.floor(time * 12) / 12 * 1.7) > 0.997, grumpy: !!build.power });
  else {
    retro.oval(c, -radius * 0.28, -1, radius * 0.13, radius * 0.24, theme.ink, null);
    retro.oval(c, radius * 0.28, -1, radius * 0.13, radius * 0.24, theme.ink, null);
  }
  drawRibbon('front'); positions.filter(p => p.depth >= 0).forEach(drawNode);
  if (loaded) spells.charge(renderer, radius, strength, time);
  c.restore();
}
module.exports = { orbiters, drawProjectile, fxProfile };

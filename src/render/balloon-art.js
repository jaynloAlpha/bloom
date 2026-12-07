const retro = require('./retro');
const S = require('./vfx-shapes');
const rules = require('../game/balloon-rules');
const types = require('../config/balloons');
const { field } = require('./vfx-fields');
function drawBalloon(r, e) {
  if(e.balloon.cashier||e.balloon.coinSurprise)return require('./special-relics').balloon(r,e);
  if(e.balloon.summon)return require('./boss-summons').balloon(r,e);
  if(require('./painted-art').balloon(r,e))return;
  const c = r.ctx, b = e.balloon, radius = e.collider.radius;
  const type = b.layered ? rules.presentation(b) : types.find(t => t.id === b.type) || rules.rankSpec(Math.ceil(b.hp || 1));
  const size = radius / 21, time = r.time, frame = Math.floor(time * 12) / 12;
  c.save(); c.translate(e.position.x, e.position.y); c.scale(size, size);
  if (b.launch && b.launch.life > 0) { const u = 1 - b.launch.life / b.launch.total; c.scale(0.5 + u * 0.5, 0.5 + u * 0.5); }
  c.rotate(Math.sin(frame * 2 + (b.phase || 0)) * (type.id === 'leaf' ? 0.24 : 0.035));
  if (b.ghost && b.ghost.state === 'tell') { S.arc(c, 0, 0, 27, 29, time * 4, time * 4 + 2, '#D8F0DA', 2); c.globalAlpha *= 0.86 + Math.sin(time * 12) * 0.08; }
  const color = b.shellFlash > 0 ? '#EAD9B5' : type.color;
  if (type.id === 'black-vortex') {
    const preview = { position: { x: 0, y: 0 }, field: { kind: 'black-vortex', age: (b.age || time) + 0.3, life: 1, total: 2, radius: 30 } };
    field(r, preview, 'back'); field(r, preview, 'front');
    retro.oval(c, -6, -4, 3, 2, '#F0D495', '#272E2D', 0.8); retro.oval(c, 6, -4, 3, 2, '#F0D495', '#272E2D', 0.8);
    r.line([[-10, -9], [-3, -6]], '#242B29', 2); r.line([[3, -6], [10, -9]], '#242B29', 2); c.restore(); return;
  }
  // 绳结与尾端是气球的共同语言，特殊飞行壳体仍保留短绳。
  c.beginPath(); c.moveTo(0, 24); c.bezierCurveTo(-6, 30, 7, 40, 0, type.id === 'saucer' ? 37 : 48); c.strokeStyle = '#77694F'; c.lineWidth = 0.8; c.stroke();
  if (type.id === 'stone') {
    const points = [[-12, -23], [9, -24], [23, -11], [20, 12], [6, 24], [-13, 20], [-24, 2]];
    c.beginPath(); points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y)); c.closePath(); retro.ink(c, color, 2.5, '#565A53');
    c.beginPath(); c.moveTo(-12,-23); c.lineTo(-17,0); c.lineTo(-6,17); c.lineTo(-13,20); c.lineTo(-24,2); c.closePath(); retro.ink(c,'#B8B7A4',0,null);
    r.line([[12,-19],[8,-11],[13,-6]],'#646A61',1.4); r.line([[-16,10],[-8,6],[-3,10]],'#686C62',1.2);
  } else if (type.id === 'rocket' || type.id === 'bullet') {
    const rocket = type.id === 'rocket';
    if (rocket && b.boost) for (let i=0;i<2;i++) S.petal(c,(i?1:-1)*3,-19,14+Math.sin(time*18+i)*4,4,0,'#DC8B45','#F9D886');
    for (const side of [-1,1]) { c.beginPath(); c.moveTo(side*10,-12); c.lineTo(side*23,-2); c.lineTo(side*20,11); c.lineTo(side*10,7); c.closePath(); retro.ink(c,rocket?'#B85845':'#68617F',1.5); }
    c.beginPath(); c.moveTo(-11,-21); c.quadraticCurveTo(-17,1,0,27); c.quadraticCurveTo(17,1,11,-21); c.closePath(); retro.ink(c,color,2.2);
    r.line([[-8,-15],[-9,-3],[-5,8]],'#F0DAB4',1.8);
    if (b.abilityTell > 0) { c.save(); c.globalAlpha=0.45; S.arc(c,0,0,26,28,-time*4,-time*4+1.5,'#E6B45E',2); c.restore(); }
  } else if (type.id === 'saucer') {
    retro.oval(c,0,-8,16,18,'#A0C5BD','#485D5D',2);
    retro.oval(c,-4,-13,5,8,'#D4EBDD80',null);
    retro.oval(c,0,6,28,10,color,'#565267',2.2); retro.oval(c,0,12,18,5,'#666B76','#53545D',1);
    for (let i=-1;i<=1;i++) retro.oval(c,i*16,7,3.4,2.3,i===Math.floor(time*3)%3-1?'#F4D98E':'#C8D9B6','#666B66',0.7);
    c.save(); c.translate(0,-8); retro.face(c,0,0,0.52,{grumpy:true}); c.restore(); c.restore(); return;
  } else if (type.id === 'leaf') {
    c.beginPath(); c.moveTo(0,24); c.bezierCurveTo(-28,9,-26,-20,12,-26); c.bezierCurveTo(26,-4,17,15,0,24); c.closePath(); retro.ink(c,color,2,'#536744');
    r.line([[0,21],[3,0],[12,-23]],'#D0DCA0',1.5);
    for (const side of [-1,1]) r.line([[3,3],[side*14,-7]],'#6F8D51',1);
  } else {
    const blue = type.rank === 3, w = type.rank === 2 ? 23 : 21, h = blue ? 26 : 23;
    c.beginPath(); c.moveTo(0,h); c.bezierCurveTo(-w*1.22,h*0.3,-w*1.08,-h*1.08,0,-h); c.bezierCurveTo(w*1.12,-h*1.1,w*1.25,h*0.35,0,h); c.closePath(); retro.ink(c,color,2.4);
    if (type.rank === 2) { S.arc(c,0,-1,19,21,0.2,1.5,'#4E805A',1); }
    if (blue) { c.beginPath(); c.moveTo(-17,6); c.lineTo(-24,15); c.lineTo(-11,18); retro.ink(c,'#4F80A6',1); c.beginPath(); c.moveTo(17,6); c.lineTo(24,15); c.lineTo(11,18); retro.ink(c,'#4F80A6',1); }
    r.line([[-12,-11],[-15,-4],[-13,1]],'#FFF3D9A0',2);
  }
  c.beginPath(); c.moveTo(0,23); c.lineTo(-4,29); c.lineTo(4,29); c.closePath(); retro.ink(c,color,1.1);
  if (b.ghost) r.line([[-2,30],[2,32],[-1,34]],'#584D44',0.8);
  retro.face(c,0,type.id==='rocket'||type.id==='bullet'?-2:0,type.id==='leaf'?0.64:0.84,{blink:Math.sin(frame*1.3+(b.phase||0)*3)>0.995,grumpy:type.rank>=4});
  if (type.rank>=4) { r.line([[-4,9],[0,12],[4,9]],'#694F46',0.8); }
  c.restore();
}
module.exports = { drawBalloon };

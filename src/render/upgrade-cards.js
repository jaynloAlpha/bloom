const theme = require('../config/theme');
const upgrades = require('../config/upgrades');
const retro = require('./retro');

const spells = require('./spell-art');
const S = require('./vfx-shapes');
const recipes=require('../game/recipes');
const ranks=require('../game/build-ranks'),loadout=require('../game/loadout');
function fit(text,size,width){return Math.min(size,width/[...text].reduce((n,ch)=>n+(/[\x00-\x7f]/.test(ch)?.55:1),0));}
function icon(r, kind, x, y, color, size = 1) {
  if(require('./painted-art').sigil(r,kind,x,y,52*size))return;
  if (spells.palette[kind] || ['seed', 'glass', 'ward', 'focus'].includes(kind)) { spells.sigil(r, kind, x, y, 23 * size, color); return; }
  const depth=require('./depth-art');if(depth.has(kind)){const pair=depth.pairs[kind];if(pair){icon(r,pair[0],x-5*size,y-3*size,color,size*.8);icon(r,pair[1],x+13*size,y+13*size,color,size*.45);return;}kind=({corrode:'wind',stone:'power',cleric:'ward',alchemist:'steam'})[kind]||(/acid|miasma|corrosion/.test(kind)?'wind':'power');}
  const c = r.ctx; c.save(); c.translate(x, y); c.scale(size, size);
  const line = (pts, ink = theme.ink, w = 2) => r.line(pts, ink, w);
  const ball = (bx, by, rad = 5) => { retro.oval(c, bx, by, rad, rad, color, theme.ink, 1.5); r.circle(bx - 1.5, by - 1.5, 1.5, theme.paper); };
  const arrow = (ax, ay) => line([[ax - 4, ay + 5], [ax, ay], [ax + 4, ay + 5]], color, 2.8);
  if (kind === 'multi') {
    for (const bx of [-14, 0, 14]) { line([[0, 19], [bx, -5]], '#9B8A68', 1.4); ball(bx, -11, 5.5); }
    ball(0, 19, 4);
  } else if (kind === 'pierce') {
    for (const by of [-12, 2, 16]) { retro.oval(c, 0, by, 10, 6, color, theme.ink, 1.3); }
    line([[0, 24], [0, -23]], theme.paper, 5); line([[0, 24], [0, -23]], theme.ink, 2); arrow(0, -23);
  } else if (kind === 'bounce') {
    line([[20, -23], [20, 23]], '#887894', 4);
    for (let i = 0; i < 5; i++) line([[21, -19 + i * 9], [26, -24 + i * 9]], '#887894', 1);
    line([[-18, 19], [16, 0], [-15, -18]], color, 3); ball(-18, 19, 4);
    line([[-6, -18], [-15, -18], [-13, -10]], theme.ink, 2);
    retro.star(c, 16, 0, 5, theme.yellow, 4, 0.4, 1);
  } else if (kind === 'blast') {
    retro.oval(c, 0, 0, 23, 23, '#E6C97950', '#B39757', 1);
    retro.star(c, 0, 0, 20, color, 8, 0.45, 1.7); ball(0, 0, 6);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; line([[Math.cos(a) * 25, Math.sin(a) * 25], [Math.cos(a) * 29, Math.sin(a) * 29]], color, 2); }
  } else if (kind === 'crit') {
    for (let i = 0; i < 3; i++) ball(-18 + i * 18, 14, 3.5);
    line([[0, 6], [0, -13]], color, 2); retro.star(c, -10, -14, 10, color, 4, 0.32, 1); retro.star(c, 11, -14, 10, theme.yellow, 4, 0.32, 1);
  } else if (kind === 'learn') {
    c.beginPath(); c.moveTo(0, 20); c.quadraticCurveTo(-14, 10, -24, 16); c.lineTo(-24, -9); c.quadraticCurveTo(-13, -15, 0, -6); c.quadraticCurveTo(13, -15, 24, -9); c.lineTo(24, 16); c.quadraticCurveTo(13, 10, 0, 20); retro.ink(c, theme.paper, 1.8);
    line([[0, -6], [0, 20]], color, 2);
    for (const side of [-1, 1]) for (const by of [0, 6, 12]) line([[side * 6, by], [side * 18, by - 3]], color, 1.2);
    retro.star(c, 0, -20, 8, theme.yellow, 4, 0.4, 1);
  } else if (kind === 'speed') {
    for (let i = 0; i < 3; i++) line([[-25, i * 8 - 14], [2 - i * 4, i * 8 - 14]], color, 2.4);
    ball(12, 0, 10); line([[-20, 14], [0, 14]], theme.ink, 1.5);
  } else {
    line([[0, 23], [0, 5], [-15, -14]], theme.ink, 7); line([[0, 5], [15, -14]], theme.ink, 7);
    line([[0, 23], [0, 5], [-15, -14]], color, 4); line([[0, 5], [15, -14]], color, 4);
    line([[-15, -14], [0, -3], [15, -14]], '#9B6444', 2); arrow(0, -26);
  }
  c.restore();
}
function recipe(r,u,build,x,y,width=96){
 const parts=recipes.ingredients(u,build);if(!parts.length)return;
 const size=parts.length>2?13:16,gap=8,total=parts.length*size+(parts.length-1)*gap+gap+16;
 let at=x+(width-total)/2;
 for(const [i,id]of parts.entries()){
  r.ctx.save();r.ctx.globalAlpha*=build[id]?1:.38;icon(r,id,at+size/2,y,u.color,size/52);r.ctx.restore();
  at+=size;if(i<parts.length-1){r.text('+',at+gap/2,y,9,'#7E6A4C','center',true);at+=gap;}
 }
 r.text('→',at+gap/2,y,11,'#8B6540','center',true);at+=gap;icon(r,u.icon,at+8,y,u.color,16/52);
}
function detail(r, game, u) {
  u=ranks.view(u,game.run);
  r.poster(33, 247, 324, 350);
  const cfg=require('../config/rogue'),slots=loadout.groups(game.run),position=cfg.slots[u.role]?cfg.labels[u.role]+' '+slots[u.role].length+'/'+loadout.capacity(game.run)[u.role]:u.role==='mutation'?'本局限一种':u.kind;
  r.text((u.fusion?'融合':u.kind)+' · '+position,195,276,12,u.color,'center',true);
  r.text(u.name+(game.run.build[u.id]?' · '+game.run.build[u.id]+'→'+(game.run.build[u.id]+1):''), 195, 307, 23, theme.ink, 'center', true);
  icon(r, u.icon, 195, 361, u.color, 1.12);
  const hasRecipe=recipes.ingredients(u,game.run.build).length>0;
  if(hasRecipe)recipe(r,u,game.run.build,130,397,130);
  u.short.forEach((text, i) => r.text(text, 195, (hasRecipe?424:408) + i * 22, 16, u.color, 'center', true));
  const details=u.details.flatMap(text=>[...text].reduce((lines,ch)=>{if(lines[lines.length-1].length>=25)lines.push('');lines[lines.length-1]+=ch;return lines;},['']));
  details.forEach((text, i) => r.text(text, 195, (hasRecipe?465:456) + i * (game.run.draft?.meta[u.id]?.replace?14:18), fit(text,11.5,290), theme.ink, 'center'));
  const swap=game.run.draft?.meta[u.id]?.replace;if(swap)r.text('替换 '+require('../game/loadout').byId(swap.root).name+' 及其分支',195,525,10,'#A15E48','center',true);
  r.button('detail-close', '返回卡牌', 94, 539, 202, 43, false);
}
function drawCard(r, game, id, i, selected) {
  const run = game.run, u = ranks.view(upgrades.find(item => item.id === id),run), x = 15+(3-run.choices.length)*61+i*122, y = 332, w = 116, c = r.ctx,rank=run.build[id]||0;
  const anim = game.upgradeSelection, progress = anim ? Math.min(1, anim.time / anim.total) : 0;
  c.save();
  if (anim && !selected) c.globalAlpha = 0.35;
  if (selected) {
    const scale = 1 + Math.sin(progress * Math.PI) * 0.085;
    c.translate(x + w / 2, y + 115); c.scale(scale, scale); c.translate(-x - w / 2, -y - 115);
    c.save(); c.globalAlpha = Math.sin(progress * Math.PI) * 0.35;
    S.glow(c, x + w / 2, y + 90, 170, 200, '#F5D78F', 0.4);
    for (let ray = 0; ray < 9; ray++) {
      const a = ray * Math.PI * 2 / 9 + progress * 0.2;
      c.beginPath(); c.moveTo(x + w / 2, y + 100); c.lineTo(x + w / 2 + Math.cos(a) * 185, y + 100 + Math.sin(a) * 185); c.lineTo(x + w / 2 + Math.cos(a + 0.14) * 185, y + 100 + Math.sin(a + 0.14) * 185); c.closePath(); c.fillStyle = '#FFE5A0'; c.fill();
    }
    c.restore();
  }
  r.box(x + 2, y + 5, w, 232, 12, '#332B28'); r.box(x, y, w, 232, 12, '#F8EBCF');
  r.box(x + 5, y + 5, w - 10, 222, 8, null, selected ? '#E4AB43' : '#CEB88D');
  r.box(x + 26, y - 9, 64, 24, 8, u.color);
  r.text(rank?rank+' → '+(rank+1):u.fusion?'融合':['分支','异变','交易','流派','元素','质变'].includes(u.kind)?u.kind:'Lv.1',x+w/2,y+3,12,theme.paper,'center',true);
  // 厚边、投影和高光边让图标像可按下的搪瓷徽章。
  retro.oval(c, x + w / 2 + 1, y + 75, 36, 35, '#514638', '#514638', 1.8);
  retro.oval(c, x + w / 2, y + 69, 36, 35, '#E8D6AD', '#9F855B', 1.5);
  retro.oval(c, x + w / 2, y + 67, 31, 30, '#FFF2CF', '#D6BE8F', 1);
  icon(r, u.icon, x + w / 2, y + 66, u.color, 0.88);
  if(rank){for(let j=0;j<rank+1;j++){const a=-Math.PI/2+j*Math.PI*2/3;c.beginPath();c.arc(x+w/2,y+67,38,a+.12,a+Math.PI*2/3-.12);c.strokeStyle=u.color;c.lineWidth=j<rank?1.5:3;c.stroke();}}
  if(selected&&u.fusion){
    const parts=recipes.ingredients(u,run.build);c.save();c.globalAlpha*=1-progress;
    parts.forEach((id,j)=>icon(r,id,x+w/2+(j-(parts.length-1)/2)*40*(1-progress),y+66-progress*4,u.color,.4*(1-progress*.5)));c.restore();
  }
  if(u.requires||u.requiresAny){r.box(x+9,y+96,w-18,19,5,'#F3E2BE',null);recipe(r,u,run.build,x+9,y+105,w-18);}
  r.text(u.name, x + w / 2, y + 125, 15, theme.ink, 'center', true);
  u.short.forEach((text, index) => r.text(text, x + w / 2, y + 153 + index * 20, fit(text,11.5,100), index ? '#976F58' : u.color, 'center', true));
  r.line([[x + 18, y + 194], [x + w - 18, y + 194]], '#D2B98F', 1);
  const future=recipes.upcoming(id,run.build),swap=run.draft?.meta[id]?.replace;
  if(swap)r.text('替换 '+require('../game/loadout').byId(swap.root).name,x+w/2,y+212,fit('替换 '+require('../game/loadout').byId(swap.root).name,10,100),'#A15E48','center',true);
  else if(rank)r.text(rank===2?'精修 · 本局最多三项':'升阶 · 沿用原位置',x+w/2,y+212,10,'#897451','center');
  else if(future.length&&!u.fusion){r.text('可合成',x+15,y+212,8,'#897451','left');future.forEach((next,j)=>icon(r,next.icon,x+66+j*21,y+212,next.color,15/52));}
  else r.text(u.fusion?'融合 · '+u.tags.join(' / '):u.kind === u.tags[0] ? u.kind : u.kind + ' · ' + u.tags[0], x + w / 2, y + 212, 10, '#897451', 'center');
  if (selected) {
    // 裁剪在卡片内的扫光蒙版，不覆盖其他卡或战场。
    c.save(); r.box(x, y, w, 232, 12); c.clip(); c.globalAlpha = Math.sin(progress * Math.PI) * 0.45;
    const sweep = x - 85 + progress * 270;
    c.beginPath(); c.moveTo(sweep, y - 20); c.lineTo(sweep + 50, y - 20); c.lineTo(sweep - 45, y + 255); c.lineTo(sweep - 95, y + 255); c.closePath(); c.fillStyle = '#FFFDF0'; c.fill(); c.restore();
  }
  if (!anim) {
    r.actions.push({ action: 'detail:' + id, x: x + 22, y: y + 33, w: 72, h: 74 });
    r.actions.push({ action: 'upgrade:' + id, x, y, w, h: 232 });
  }
  c.restore();
}
function drawCards(r, game) {
  const chosen = upgrades.find(u => u.id === game.upgradeDetail);
  if (chosen) { detail(r, game, chosen); return; }
  const merging=game.upgradeSelection&&upgrades.find(u=>u.id===game.upgradeSelection.id&&u.fusion);
  r.text(merging?'融合 · '+merging.name:'选择一项强化',195,253,22,theme.paper,'center',true);
  r.text('三阶精修 '+ranks.mastered(game.run)+' / '+require('../config/rogue').masteryLimit+' · 精修券 '+(game.run.draft.ascensions||0),195,269,9,'#EADBB8','center');
  require('./loadout-ui').row(r,game);
  const selected = game.upgradeSelection && game.upgradeSelection.id;
  game.run.choices.forEach((id, i) => { if (id !== selected) drawCard(r, game, id, i, false); });
  if (selected) drawCard(r, game, selected, game.run.choices.indexOf(selected), true);
  if(!game.upgradeSelection){const d=game.run.draft;if(d?.rerolls)r.button('upgrade-reroll','重抽 ×'+d.rerolls,65,587,120,43,false);if(d?.skips)r.button('upgrade-skip','换取手牌 ×'+d.skips,205,587,120,43,false);}
}
function fusionNotice(r,game){
 const n=game.fusionNotice;if(!n)return;const u=upgrades.find(u=>u.id===n.id);if(!u)return;
 require('./fusion-art').preview(r,n.id,game.slingX,game.layout.slingY-62,n.left);
 r.ctx.save();r.ctx.globalAlpha*=Math.min(1,n.left/.3);r.box(113,64,164,31,12,'#FFF0CF','#B99A65');
 recipe(r,u,game.run.build,119,75,78);r.text(u.name,235,79,10,u.color,'center',true);r.ctx.restore();
}
module.exports = { drawCards, icon,recipe,fusionNotice };

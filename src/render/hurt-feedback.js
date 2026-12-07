const S=require('./vfx-shapes');
const {drawBalloon}=require('./balloon-art');
const {hearts}=require('./compact-hud');
const config=require('../config/game');
function drawEscape(r,game) {
  const h=game.hurt;if(!h||!h.escaped)return;const c=r.ctx,u=Math.min(1,h.age/h.total);
  c.save();c.globalAlpha*=.8*(1-u);c.translate(h.x,h.y+u*95);c.rotate(u*.45);c.scale(1-u*.3,1-u*.65);
  drawBalloon(r,{position:{x:0,y:0},collider:{radius:h.escaped.radius},balloon:{type:h.escaped.type,color:h.escaped.color,hp:1,maxHp:1,phase:0,age:1}});c.restore();
}
function shake(game) {
  const h=game.hurt;if(!h||h.age>.2)return{x:0,y:0};
  const strength=(game.difficultyId==='companion'?1.4:3.4)*Math.exp(-h.age*15);
  return{x:Math.sin(h.age*95)*strength,y:Math.sin(h.age*73)*strength*.6};
}
function drawHurt(r,game) {
  const h=game.hurt;if(!h)return;const c=r.ctx,u=Math.min(1,h.age/h.total),fade=1-u,danger=game.layout.dangerY;
  c.save();c.globalAlpha*=fade;
  c.fillStyle=S.linear(c,0,danger-90,0,r.height,[[0,'#A9474100'],[.5,'#A947410B'],[1,'#A9474155']],'#A9474118');c.fillRect(0,danger-90,390,r.height-danger+90);
  S.arc(c,h.x,danger,18+u*40,5+u*9,.12,3.1,'#B95C4C',2*fade);
  r.line([[20,danger],[370,danger]],'#B65A49',1.5*fade);
  const visibleFrom=Math.min(game.run.maxLives??config.run.lives,h.from);
  for(let n=0;n<Math.min(visibleFrom,h.hearts);n++) {const x=hearts.x+(visibleFrom-1-n)*hearts.step;
    for(const side of[-1,1]) {c.save();c.translate(x+side*u*12,hearts.y+u*u*30);c.rotate(side*u*.8);c.beginPath();c.moveTo(0,3);c.bezierCurveTo(side*13,-3,side*5,-12,0,-4);c.lineTo(side*2,0);c.closePath();c.fillStyle='#BC5F50';c.fill();c.strokeStyle='#634B3B';c.lineWidth=1;c.stroke();c.restore();}
  }
  c.restore();
}
module.exports={shake,drawHurt,drawEscape};

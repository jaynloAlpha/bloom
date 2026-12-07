const {drawBoss}=require('./boss-art'),retro=require('./retro');
function draw(r,game){
 if(game.run.defeat&&require('./festival-art').outro(r,game.run.defeat))return;
 const d=game.run.defeat;if(!d)return;const c=r.ctx,u=Math.min(1,d.age/d.total),e=d.entity,kind=d.kind;
 c.save();
 if(kind==='masked-capybara'){
  const shrink=Math.max(.001,Math.pow(1-u,1.65)),flutter=Math.sin(u*55)*.17*(1-u);
  const x=e.position.x+Math.sin(u*23)*47*(1-u),y=e.position.y+(82-e.position.y)*Math.pow(u,.6);
  c.translate(x,y);c.rotate(Math.sin(u*20)*.5*(1-u));c.scale(shrink*(1+flutter),shrink/(1+flutter));c.translate(-e.position.x,-e.position.y);
 }else if(kind==='giraffe'){
  c.translate(e.position.x,e.position.y-u*u*145);c.rotate(u*Math.PI*2);const shrink=Math.max(.001,1-u);c.scale(shrink,shrink);c.translate(-e.position.x,-e.position.y);
 }else if(kind==='swimming-bear'){
  c.translate(e.position.x,e.position.y+Math.sin(u*Math.PI)*34);c.rotate(u*9);c.scale(Math.max(.001,1-u),Math.max(.001,(1-u)*.8));c.translate(-e.position.x,-e.position.y);
 }else if(kind==='carousel'){
  c.translate(e.position.x,e.position.y-u*u*135);c.rotate(Math.sin(u*13)*u*.65);c.scale(Math.max(.001,1-u),Math.max(.001,(1-u)*(1-u*.5)));c.translate(-e.position.x,-e.position.y);
 }else{c.translate(e.position.x,e.position.y-u*90);c.rotate(-u*5);c.scale(Math.max(.001,1-u),Math.max(.001,(1-u)*(1-.7*u)));c.translate(-e.position.x,-e.position.y);}
 c.globalAlpha*=Math.min(1,(1-u)*3);drawBoss(r,e);c.restore();
 if(kind==='masked-capybara'&&u>.72){const t=(u-.72)/.28,alpha=Math.sin(t*Math.PI);c.save();c.globalAlpha*=alpha;retro.star(c,e.position.x,82,4+Math.sin(t*Math.PI)*9,'#FFF0BA',4,.2,1);c.restore();}
 if(d.age<.17){c.save();c.globalAlpha*=Math.sin(d.age/.17*Math.PI)*.1;c.fillStyle='#FFF0BF';c.fillRect(0,54,390,game.layout.dangerY-54);c.restore();}
}
module.exports={draw};

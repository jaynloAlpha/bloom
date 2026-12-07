const logic=require('../game/economy');
function coin(r,x,y,size,angle=0){const c=r.ctx;c.save();c.translate(x,y);c.scale(.52+.48*Math.abs(Math.cos(angle)),1);if(!r.art.ready('skin_art')||!r.art.frame(c,'skin_art',11,0,0,size,size)){r.circle(0,0,size/2,'#DAB65A');r.circle(0,0,size*.35,'#F0D17D');}c.restore();}
function bag(r,x,y,size){if(r.art.ready('skin_art')&&r.art.frame(r.ctx,'skin_art',10,x,y,size,size))return;r.box(x-size*.3,y-size*.25,size*.6,size*.65,9,'#9A6F3E','#453428');r.line([[x-size*.22,y-size*.23],[x+size*.22,y-size*.23]],'#F0CB77',3);}
function outlined(r,text,x,y,size,align='center'){
 const c=r.ctx;c.save();c.font='bold '+size+'px '+require('../config/theme').font;c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';c.lineWidth=3;c.strokeStyle='#50371F';c.strokeText(String(text),x,y);r.text(text,x,y,size,'#FFE9A1',align,true);c.restore();
}
function draw(r,g){
 const p=logic.target,hud=g.coinHud,pulse=hud?Math.max(0,1-hud.age/.36):0;bag(r,p.x,p.y,33+Math.sin(pulse*Math.PI)*9);
 outlined(r,g.profile.coins||0,p.x-22,p.y+1,12,'right');
 if(hud?.amount&&hud.age<.65){const c=r.ctx;c.save();c.globalAlpha*=Math.min(1,(.65-hud.age)*5);outlined(r,'+'+hud.amount,p.x-9,p.y+25-hud.age*13,15);c.restore();}
 for(const f of g.coinFlights||[]){const v=logic.point(f),c=r.ctx;
  if(f.age<0)continue;
  if(!f.burst&&f.age<.38){c.save();c.globalAlpha*=Math.min(1,(.38-f.age)*6);outlined(r,'+'+f.value,f.x,f.y-20-f.age*38,16);c.restore();}
  c.save();c.globalAlpha*=Math.max(0,1-f.age/.18);for(let i=0;i<3;i++){const a=-Math.PI*.9+i*.9,rx=f.x+Math.cos(a)*19,ry=f.y+Math.sin(a)*19;r.line([[rx,ry],[rx+Math.cos(a)*6,ry+Math.sin(a)*6]],'#FFE7A0',2);}c.restore();
  coin(r,v.x,v.y,v.size,f.age*11);
 }
 if(g.coinBurst){const b=g.coinBurst,c=r.ctx;c.save();c.globalAlpha*=Math.min(1,(1.2-b.age)*3);if(b.age<.5&&r.art.ready('relic_stage'))r.art.frame(c,'relic_stage',31,b.x,b.y,100,100);outlined(r,'+'+b.amount,b.x,b.y-45-b.age*20,24);c.restore();}
}
module.exports={draw,coin,bag};

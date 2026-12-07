// Card illustrations belong in the hand. Combat samples authored raster cels.
const S=require('./vfx-shapes'),cfg=require('../config/active-cards'),thrust=require('./thrust-energy');
const clamp=S.clamp,enter=f=>S.smooth(f.age/.13),exit=f=>S.smooth(f.life/.26);
function cel(r,sheet,index,x,y,w,h=w,angle=0,alpha=1,pivot){
 if(alpha<=0||w<=0||h<=0)return;
 const c=r.ctx;c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;r.art.frame(c,sheet,index,0,0,w,h,pivot);c.restore();
}
function burst(r,start,age,x,y,size,duration=.35,sheet='impacts',count=8){
 if(age<0||age>=duration)return;
 const u=age/duration;cel(r,sheet,start+Math.min(count-1,Math.floor(u*count)),x,y,size*(.8+u*.2),size,0,u>.7?(1-u)/.3:1);
}
function lowerCel(r,sheet,index,x,y,w,h,alpha=.24){
 const c=r.ctx;c.save();c.beginPath();c.rect(x-w/2,y+h*.12,w,h*.4);c.clip();cel(r,sheet,index,x,y,w,h,0,alpha);c.restore();
}
function wisps(r,f,x,y,rx,ry,budget,kind='wind'){
 const n=Math.min(budget.left,r.vfxDense?2:5);budget.left-=n;
 for(let i=0;i<n;i++){
  const u=(f.age*.8+i*.217)%1,a=i*2.4+f.age*2.2,size=(kind==='ice'?12:17)*(1-u);
  cel(r,'impacts',(kind==='ice'?16:0)+6,x+Math.cos(a)*rx*(1-u*.5),y+Math.sin(a)*ry-u*18,size,size,a,(1-u)*.65);
 }
}
function marks(r,f,budget){
 for(const m of f.marks||[]){if(budget.left<=0)break;budget.left--;if(m.kind==='slash')thrust.impact(r,{position:m,pulse:{radius:(m.size||32)/2,total:.32,life:.32-m.age,angle:m.angle||0}});else if(m.kind==='arcane')burst(r,4,m.age,m.x,m.y,m.size||24,.32,'utility',4);else burst(r,m.kind==='ice'?16:m.kind==='fire'?8:m.kind==='electric'?24:0,m.age,m.x,m.y,m.size||36,.32);}
}
function vortex(r,e,layer,budget){
 const f=e.activeEffect,x=e.position.x,y=e.position.y,age=f.age;
 const size=174*(.55+.45*enter(f)),index=Math.floor(age*14)%8;
 if(layer==='back'){
  cel(r,r.art.ready('rift')?'rift':'card_fx',index,x,y,size*1.12,size,Math.sin(age*.8)*.025);
  // The inbound painted curls spiral toward the hollow rather than orbiting
  // forever at a fixed radius. Balloon bodies shrink only inside this rim.
  const n=Math.min(budget.left,r.vfxDense?2:5);budget.left-=n;
  for(let i=0;i<n;i++){const u=(age*.72+i*.21)%1,a=i*2.3-age*3,radius=144*(1-u*u)+22;
   cel(r,'impacts',5,x+Math.cos(a)*radius,y+Math.sin(a)*radius*.66,43*(1-u)+8,28*(1-u)+7,a+1.5,Math.sin(u*Math.PI)*.58);
  }
 }else if(!r.art.ready('rift'))lowerCel(r,'card_fx',index,x,y,size,size,.35);
}
function hurricane(r,e,layer,budget){
 const f=e.activeEffect,x=e.position.x,y=e.position.y+59,index=Math.floor(f.age*14)%8,w=224*(.7+.3*enter(f)),h=238;
 if(layer==='back'){
  cel(r,'fields',index,x,y,w,h,Math.sin(f.age*7)*.018,.92);
  // Small trailing curls convey upward speed; the full funnel is one cel.
  wisps(r,f,x,y+78,78,20,budget);
 }else lowerCel(r,'fields',index,x,y,w,h,.28);
}
function slash(r,e,game,layer,budget){
 const f=e.activeEffect;
 if(f.kind==='sword-rain'){
  if(layer!=='front')return;
  const height=game.layout.dangerY-78;
  for(let i=0;i<3;i++){
   const age=f.age-i*.16,u=age/.38;if(u<0||u>=1)continue;
   const drive=1-Math.pow(1-clamp(age/.055),3),length=height*1.08*(.25+.75*drive);
   thrust.draw(r,65+i*130,game.layout.dangerY+12-length/2,110,length,0,Math.min(1,age/.018,(1-u)*4));
  }
 }else if(layer==='front'){
  const x=e.position.x,y=e.position.y;
  // Needle-point sword energy thrusts upward. The tip follows the hit front;
  // translucent straight tails stay behind it. No hilt, swing or angular cycle.
  thrust.draw(r,x,y-22,65,150,0,Math.min(1,f.age/.045),{x:.5,y:0});
 }
}
function root(r,e,game,layer,budget){
 const f=e.activeEffect,grow=clamp(f.age/.55),height=game.layout.slingY-75,x=e.position.x,y=game.layout.slingY-6;
 const index=grow<1?Math.min(7,Math.floor(grow*8)):6+Math.floor(f.age*8)%2;
 const c=r.ctx;c.save();c.translate(x,y);c.scale(1+Math.sin(f.age*5)*.012,1);
 // Preserve the authored bottom anchor throughout all eight growth cels.
 const draw=()=>cel(r,'card_tall_fx',index,0,0,148,height*1.04,0,1,{x:.5,y:.98});
 if(layer==='front'){c.beginPath();c.rect(-74,-height,148,36);c.rect(-74,-90,148,90);c.clip();c.globalAlpha*=.32;draw();}
 else draw();c.restore();
 if(layer==='front'&&f.age<.4)burst(r,8,f.age,x,y-8,100,.4,'utility',4);
 if(layer==='back'&&grow>=1)wisps(r,f,x,y-height*.6,54,height*.28,budget);
}
function car(r,e,layer){
 const f=e.activeEffect,x=e.position.x,y=e.position.y;
 if(layer==='back'){
  for(let i=0;i<3;i++){const age=(f.age+i*.12)%.45;burst(r,8,age,x+Math.sin(i*3+f.age)*6,y+45+i*15,32+age*30,.45,'utility',4);}
 }else if(r.art.ready('rush_car')){
  if(!r.vfxDense)for(let i=2;i>=1;i--){if(!require('./energy-material').extra(r))break;cel(r,'rush_car',Math.floor(f.age*15)%8,x,y+58+i*14,140,167,0,.08/i);}
  cel(r,'rush_car',Math.floor(f.age*15)%8,x,y+58,148,174,Math.sin(f.age*24)*.008);
 }else cel(r,'card_fx',16+Math.floor(f.age*16)%8,x,y+19,100,129,Math.sin(f.age*28)*.012);
}
function ice(r,e,layer,budget){
 const f=e.activeEffect,x=195,y=e.position.y+18,index=8+Math.floor(f.age*13)%8,w=158,h=122;
 // Overlapping crests retain the painted aspect ratio across a full-width
 // wall. Stretching one square cel to 390px would flatten the ice volume.
 const wave=alpha=>{for(let i=0;i<3;i++)cel(r,'card_fx',8+(index-8+i*2)%8,65+i*130,y+(i===1?-3:3),w,h,0,alpha);};
 if(layer==='back'){
  wave(.88);
  for(let i=0;i<(r.vfxDense?2:4);i++)cel(r,'impacts',22,43+i*100+Math.sin(i*4+f.age*4)*8,y+35+(f.age*55+i*17)%30,19,30,Math.sin(i),.38);
 }else{
  const c=r.ctx;c.save();c.beginPath();c.rect(0,y-48,390,31);c.clip();wave(.65);c.restore();
  wisps(r,f,x,y-30,170,10,budget,'ice');
 }
}
function ninja(r,e,layer){
 if(layer!=='front')return;
 const f=e.activeEffect,age=f.age,throwTime=f.lastThrow===undefined?10:age-f.lastThrow,recoil=Math.max(0,1-throwTime/.16);
 const x=e.position.x+(f.side?-1:1)*recoil*4,y=e.position.y+Math.sin(age*4)*2;
 if(age<.4)burst(r,8,age,x,y,75,.4,'utility',4);
 const c=r.ctx;c.save();c.translate(x,y);c.scale((.85+.15*enter(f))*(1-recoil*.09),(.85+.15*enter(f))*(1+recoil*.07));c.rotate((f.side?1:-1)*recoil*.11);
 cel(r,'card_art',20+(f.side||0),0,0,47,61);c.restore();
 if(throwTime<.14)burst(r,0,throwTime,x+Math.cos(f.throwAngle||0)*23,y+Math.sin(f.throwAngle||0)*23,25,.14);
 if(f.life<.32)burst(r,8,.32-f.life,x,y,74,.32,'utility',4);
}
function bomb(r,e,layer,budget){
 const f=e.activeEffect,x=e.position.x,y=e.position.y;
 if(f.exploded){
  const age=f.age-1.5;
  if(layer==='back'){
   burst(r,8,age,x,y,f.radius*2.2,.64);
   if(age>.12)burst(r,8,age-.12,x,y+10,f.radius*2.35,.65,'utility',4);
  }else if(age<.3)burst(r,24,age,x,y,f.radius*1.45,.3);
  return;
 }
 if(layer==='back'){
  const size=24+Math.min(4,f.hit.size)*3;
  const p=f.motion;S.oval(r.ctx,x,p?p.baseY+18:y+25,size*(p?1-p.lift/220:1),4,'#4D493D',.18);
  const trail=f.trail||[];for(let i=Math.max(0,trail.length-4);i<trail.length;i++){const p=trail[i];cel(r,'impacts',14,p.x,p.y,7+i*1.4,7+i*1.4,0,.24*(i+1)/trail.length);}
 }else{
  const p=f.motion||{sx:1,sy:1,local:0,hop:0,angle:0},size=43+Math.min(5,f.hit.size)*1.5;
  cel(r,'card_fx',24+Math.floor(f.age*15)%4,x,y,size*p.sx,size*p.sy,p.angle);
  if(p.hop>0&&p.local<.16)burst(r,8,p.local,x,y+17,48,.16,'utility',4);
 }
}
function thunder(r,e,game,layer,budget){
 const f=e.activeEffect,x=e.position.x,age=f.age,strokeAge=age>=1?age-1:age,active=strokeAge<.22;
 if(layer==='back'){
  const alpha=active?.14:.055,c=r.ctx;c.save();c.fillStyle='#E8C87A';c.globalAlpha*=alpha;c.fillRect(x-34,65,68,game.layout.slingY-65);c.restore();
  if(!active){for(let i=0;i<8;i++)cel(r,'impacts',31,x+Math.sin(i*3.7)*8,90+i*(game.layout.slingY-105)/8,9,13,0,.45+.2*Math.sin(age*6+i));}
  return;
 }
 const c=r.ctx,height=game.layout.slingY-65,offsets=[0,-13,18,-7,23,-20,9,-16,17,0];
 const points=offsets.map((off,i)=>({x:x+off,y:65+i*height/(offsets.length-1)}));
 function stroke(color,width){c.beginPath();for(let i=0;i<points.length;i++){const p=points[i];i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);}c.lineWidth=width;c.lineJoin='round';c.strokeStyle=color;c.stroke();}
 c.save();c.globalAlpha*=active?1-strokeAge/.25:.15;
 // A single connected beam, with the SAME path retained for the second hit.
 stroke('#685166',active?10:2.4);stroke('#E0B553',active?6:1.2);stroke('#FFF3CC',active?2.3:.5);
 for(const i of[2,4,6]){
  const p=points[i],side=i===4?-1:1;
  c.beginPath();c.moveTo(p.x,p.y);c.lineTo(x+side*32,p.y+height*.032);c.lineTo(x+side*21,p.y+height*.065);
  c.lineWidth=active?2.3:.65;c.strokeStyle=active?'#F7D98D':'#98734D';c.stroke();
 }
 c.restore();
 if(active){
  burst(r,24,strokeAge,x,game.layout.slingY-14,90,.25);
  const count=Math.min(budget.left,r.vfxDense?1:3);budget.left-=count;
  for(let i=0;i<count;i++){const p=points[2+i*2];burst(r,24,strokeAge,p.x,p.y,19,.25);}
 }
}
function wake(r,e,layer,budget){
 const f=e.activeEffect,points=f.points;if(points.length<2)return;
 const c=r.ctx;
 if(layer==='back')S.ribbon(c,points.map((p,i)=>({...p,width:(9+Math.sin(i*.8+f.age*5))*Math.sin(Math.PI*(i+1)/(points.length+1))})),'#789A8B',9,.24);
 else{
  S.ribbon(c,points.map((p,i)=>({...p,width:(1.2+Math.sin(i*.7-f.age*8)*.5)*Math.sin(Math.PI*(i+1)/(points.length+1))})),'#F5DDA4',2,.9);
  const count=Math.min(budget.left,r.vfxDense?2:6);budget.left-=count;
  for(let i=0;i<count;i++){
   const u=(f.age*.7+i/count)%1,index=Math.min(points.length-1,Math.floor(u*points.length)),p=points[index],before=points[Math.max(0,index-1)],after=points[Math.min(points.length-1,index+1)];
   cel(r,'impacts',1+Math.floor((f.age*10+i)%3),p.x,p.y,43,34,Math.atan2(after.y-before.y,after.x-before.x)+Math.PI/2,.67);
  }
 }
}
function winter(r,e,game,layer,budget){
 const f=e.activeEffect;
 if(layer==='back'){
  const c=r.ctx;c.save();c.globalAlpha*=Math.sin(Math.PI*clamp(f.age/f.total))*.065;c.fillStyle='#B6DFEB';c.fillRect(0,54,390,game.layout.dangerY-54);c.restore();
 }else{
  const count=Math.min(budget.left,r.vfxDense?5:10);budget.left-=count;
  for(let i=0;i<count;i++){const age=f.age-i*.025;burst(r,16,age,32+(i*113)%330,92+(i*97)%(game.layout.dangerY-120),32,.4);}
 }
}
function effects(r,game,layer='front'){
 const c=r.ctx,budget={left:r.vfxDense?12:28};
 for(const[,e]of game.world.query('activeEffect')){
  const f=e.activeEffect;c.save();c.globalAlpha*=exit(f);
  require('./card-expansion-fx').draw(r,game,e,layer,cel,burst);
  if(f.kind==='black-hole')vortex(r,e,layer,budget);
  else if(f.kind==='hurricane')hurricane(r,e,layer,budget);
  else if(['wind-cut','sword-rain'].includes(f.kind))slash(r,e,game,layer,budget);
  else if(f.kind==='thorn-root')root(r,e,game,layer,budget);
  else if(f.kind==='spike-car')car(r,e,layer);
  else if(f.kind==='ice-plow')ice(r,e,layer,budget);
  else if(f.kind==='ninja-pair')ninja(r,e,layer);
  else if(f.kind==='bounce-bomb')bomb(r,e,layer,budget);
  else if(f.kind==='echo-thunder')thunder(r,e,game,layer,budget);
  else if(f.kind==='shock-trail')wake(r,e,layer,budget);
  else if(f.kind==='winter')winter(r,e,game,layer,budget);
  const under=require('../game/card-expansion').formations.has(f.kind);
  if(layer===(under?'back':'front'))marks(r,f,budget);
  c.restore();
 }
}
function target(r,game,e,draw,holes){
 holes=holes||game.world.query('activeEffect').filter(([,t])=>['black-hole','tidal-mouth'].includes(t.activeEffect.kind));
 let nearest=null,dist=Infinity;for(const[,t]of holes){const d=Math.hypot(e.position.x-t.position.x,e.position.y-t.position.y-(t.activeEffect.kind==='black-hole'?32:0));if(d<dist){dist=d;nearest=t;}}
 if(!nearest||dist>=88){draw();return;}
 const u=clamp((88-dist)/66),c=r.ctx;c.save();c.translate(e.position.x,e.position.y);c.rotate(u*.65);c.scale(1-u*.65,1-u*.4);c.globalAlpha*=1-u*.25;c.translate(-e.position.x,-e.position.y);draw();c.restore();
}
function notice(r,game){
 const n=game.run.active.notice;if(!n)return;
 const spec=cfg.byId(n.id),u=clamp(n.age/n.total),x=n.x,y=n.y,c=r.ctx;c.save();c.globalAlpha*=1-u;
 if(spec.heal){
  for(let i=0;i<spec.heal;i++){const t=S.smooth(clamp((u-i*.08)/.8)),tx=86+i*14,ty=25;
   cel(r,'card_art',3,x+(tx-x)*t+Math.sin(t*Math.PI)*(i-1)*28,y+(ty-y)*t-Math.sin(t*Math.PI)*36,27,27,Math.sin(t*Math.PI)*.15);
  }
 }else if(spec.risk){
  cel(r,'card_fx',30+Math.floor(u*2),game.slingX,game.layout.slingY-8,105*(.65+u*.5),100*(.65+u*.5));
  for(const[i,id]of(n.removed||[]).entries())require('./upgrade-cards').icon(r,id,x+(i-2)*(12+u*25),y+u*40,'#997D79',.3*(1-u));
 }else if(n.id==='shock-trail')burst(r,4,n.age,game.slingX,game.layout.slingY,95,.48,'utility',4);
 else if(n.id==='aegis'){const size=27+u*35;require('./retro').star(c,game.slingX,game.layout.slingY-40,size,'#F1D17B',8,.38,2);}
 else if(!['shatter-sword','hammer-fall','butterfly-circle'].includes(n.id))burst(r,n.id==='absolute-winter'?16:0,n.age,x,y,43,.24);
 c.restore();
}
module.exports={effects,target,notice,cel};

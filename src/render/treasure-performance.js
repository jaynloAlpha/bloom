// Painted cels lead the comedy: impact hold, squash, swallowed shot, nervous
// rattle, springing lid and a belch of prizes. No full-screen light-beam layer.
const show=require('../game/treasure-show'),retro=require('./retro'),C=require('../config/collection');
const art=require('./collection-art'),coins=require('./economy');
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3;
function layout(t,n,cy){const spread=ease((t-.78)/.32),size=160+(n===1?0:n===2?-38:-78)*spread,spacing=Math.min(80,260/n)*spread;return{size,spacing,boxes:Array.from({length:n},(_,i)=>({x:195+(i-(n-1)/2)*spacing+(1-spread)*i*7,y:cy-(1-spread)*i*7}))};}
function pose(t,i,idleTime=0){
 const u=t-show.hitAt(i),p={u,frame:0,x:0,y:0,sx:1,sy:1,angle:0,lid:0};
 if(t===0){p.frame=Math.floor(idleTime*.7+i)%5===3?2:0;p.y=Math.sin(idleTime*1.7+i*.6)*2;return p;}
 if(u<0){p.frame=t>.55?1:0;p.angle=-Math.sin(clamp((t-.55)/.5)*Math.PI)*.07;return p;}
 if(u<.07){p.frame=3;p.sx=1.23;p.sy=.68;p.y=19;p.angle=.045;}
 else if(u<.22){const v=ease((u-.07)/.15);p.frame=3;p.sx=1.23-v*.45;p.sy=.68+v*.56;p.y=19-v*35;p.angle=.045-v*.12;}
 else if(u<.63){const v=(u-.22)/.41;p.frame=Math.floor(v*7)%2?1:2;p.sx=1+Math.sin(v*Math.PI)*.13;p.sy=1-Math.sin(v*Math.PI)*.09;p.x=Math.sin(v*40)*(2+v*2);p.angle=Math.sin(v*31)*.045;p.y=-16*(1-v);}
 else if(u<.88){const v=ease((u-.63)/.25);p.frame=4;p.sx=1-v*.12;p.sy=1+v*.16;p.y=-v*11;p.angle=-v*.08;}
 else{const v=u-.88,kick=Math.exp(-v*7);p.frame=v<.11?5:6;p.sx=1+Math.sin(v*20)*kick*.16;p.sy=1-Math.sin(v*20)*kick*.13;p.y=-Math.sin(clamp(v/.55)*Math.PI)*24;p.angle=Math.sin(v*17)*kick*.12;p.lid=Math.sin(v*15)*kick*.16;}
 return p;
}
function cel(r,id,index,x,y,w,h=w,alpha=1,angle=0){const c=r.ctx;c.save();c.globalAlpha*=Math.max(0,alpha);c.translate(x,y);c.rotate(angle);r.art.frame(c,id,index,0,0,w,h);c.restore();}
function body(r,p,size,front=false){
 const c=r.ctx;c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.scale(p.sx,p.sy);
 if(front){c.beginPath();c.rect(-size/2,size*.075,size,size*.5);c.clip();r.art.frame(c,'treasure_chest',6,0,0,size,size);}
 else if(p.frame>=5){
  c.save();c.beginPath();c.rect(-size,-size*.01,size*2,size);c.clip();r.art.frame(c,'treasure_chest',p.frame,0,0,size,size);c.restore();
  c.save();c.translate(-size*.37,0);c.rotate(p.lid);c.translate(size*.37,0);c.beginPath();c.rect(-size,-size,size*2,size*.99);c.clip();r.art.frame(c,'treasure_chest',p.frame,0,0,size,size);c.restore();
 }else r.art.frame(c,'treasure_chest',p.frame,0,0,size,size);
 c.restore();
}
function hit(r,x,y,size,u){
 const c=r.ctx;
 if(u<0||u>.85)return;
 if(u<.2){c.save();c.globalAlpha*=1-u/.2;retro.star(c,x+size*.12,y+size*.08,size*.2*(1+u), '#FFF0BA',8,.28,2);c.restore();}
 if(u>.22&&u<.63){const v=(u-.22)/.41;for(const side of[-1,1]){const px=x+side*size*.47,py=y-size*.13-Math.sin(v*Math.PI)*size*.1;c.save();c.translate(px,py);c.rotate(side*.5);c.beginPath();c.moveTo(0,-5);c.quadraticCurveTo(9,8,0,9);c.quadraticCurveTo(-8,8,0,-5);retro.ink(c,'#8BC3B7',1.5);c.restore();}}
}
function prizes(r,g,boxes,size,t,total,tier){
 const c=r.ctx,fade=1-ease((t-total+.55)/.55),items=g.profile.pendingLottery.items;
 for(let i=0;i<boxes.length;i++){
  const b=boxes[i],u=t-show.burstAt(i);if(u<0)continue;
  const origin={x:b.x,y:b.y+size*.045};
  // Paper snakes leave the mouth, stretch, then curl back into the open box.
  if(u<1.6)for(const side of[-1,1]){const length=Math.sin(clamp(u/1.6)*Math.PI)*(tier>=2?145:110),points=[];for(let j=0;j<10;j++){const v=j/9;points.push([origin.x+side*v*size*.36+Math.sin(v*11-u*9)*v*10,origin.y-v*length]);}c.save();c.globalAlpha*=fade*(1-u/1.6);r.line(points,'#2D2726',6);r.line(points,side<0?'#D6A75A':tier>=2?'#D89494':'#87B7AD',3.4);c.restore();}
  for(let j=0;j<8;j++){
   const elapsed=u-j*.07;if(elapsed<0||elapsed>1.45)continue;const v=elapsed/1.45,angle=-Math.PI*.9+j*Math.PI*.11,dx=Math.cos(angle)*(80+j%3*16)*elapsed,dy=-125*elapsed+72*elapsed*elapsed;
   c.save();c.globalAlpha*=fade*(1-v*v);const s=16+Math.sin(v*Math.PI)*14,x=origin.x+dx,y=origin.y+dy;
   if(j%3||items[i].type==='coins')coins.coin(r,x,y,s,elapsed*9+j);else art.item(r,items[i],x,y,s*1.5,{frame:false});c.restore();
  }
  if(u<1.15)for(let j=0;j<3;j++){const a=u*4+j*Math.PI*2/3,rad=size*.3+u*17;c.save();c.globalAlpha*=fade*(1-u/1.15);retro.star(c,b.x+Math.cos(a)*rad,b.y-size*.36+Math.sin(a)*rad*.35,4+j,'#F6DB91',4,.35,1);c.restore();}
  if(tier===3&&u>.14&&u<1.35)cel(r,'treasure_fx',14,b.x,b.y-size*.48,size*1.7,size*.9,Math.sin((u-.14)/1.21*Math.PI)*.23);
 }
 // Painted front walls occlude every emitter; nothing originates on the lid.
 boxes.forEach((b,i)=>{if(t>=show.burstAt(i))body(r,{...pose(t,i),x:b.x+pose(t,i).x,y:b.y+pose(t,i).y},size,true);});
}
function sling(r,g,top,bottom,cy,n,t){
 if(t>=1.6)return;
 const c=r.ctx,pull=ease(t/.78),released=t>=.86,kick=released?Math.sin((t-.86)*52)*Math.exp(-(t-.86)*16)*12:0,fade=1-ease((t-1.12)/.4),rig=require('../config/sling-rigs').get(g.profile.skin),place=uv=>({x:88+uv[0]*214,y:bottom-215+kick+uv[1]*238}),left=place(rig.left),right=place(rig.right),rest={x:(left.x+right.x)/2,y:(left.y+right.y)/2},pouch={x:rest.x+(released?0:pull*7),y:rest.y+(released?0:pull*100)-kick*1.5};
 c.save();c.globalAlpha*=fade;
 if(!released){for(let i=0;i<13;i++){const u=i/13;r.circle(pouch.x+(195-pouch.x)*u,pouch.y+(cy-pouch.y)*u,1.8,'#C9AC75');}}
 r.art.frame(c,'skin_art',C.skins.find(s=>s.id===g.profile.skin)?.art||0,195,bottom-96+kick,214,238);
 require('./sling-bands').band(r,[[left.x,left.y],[pouch.x,pouch.y],[right.x,right.y]],g.profile.skin,pull,r.time);
 c.save();c.translate(195,bottom+23+kick);c.scale(214/210,238/220);require('./sling-character').ties(r,g.profile.skin);c.restore();r.box(pouch.x-21,pouch.y-10,42,23,7,'#83513B','#38281F');
 if(!released)cel(r,'treasure_fx',15,pouch.x,pouch.y-2,26+54*pull);c.restore();
 if(t>=.86&&t<1.08){const u=clamp((t-.86)/.22),v=u*u,target=layout(1.08,n,cy).boxes[0],start={x:rest.x+7,y:rest.y-kick+98},x=start.x+(target.x-start.x)*v,y=start.y+(cy-start.y)*v;r.line([[x-(target.x-start.x)*.07,y-(cy-start.y)*.07],[x,y]],'#F7D78E',3);cel(r,'treasure_fx',15,x,y,80*(1-v)+12*v);}
}
function draw(r,g,{top,bottom,cy,n,t,tier,act}){
 const c=r.ctx,l=layout(t,n,cy);c.save();c.beginPath();c.rect(23,top+76,344,bottom-top-88);c.clip();
 for(let i=n-1;i>=0;i--){const p=pose(act?t:0,i,r.time),b=l.boxes[i];p.x+=b.x;p.y+=b.y;body(r,p,l.size);if(act)hit(r,p.x,p.y,l.size,p.u);
  // The shot sticks in the lock while the box tries, unsuccessfully, to swallow.
  if(act&&p.u>=.07&&p.u<.7)cel(r,'treasure_fx',15,p.x+l.size*.02,p.y+l.size*.13,13+Math.sin(p.u*32)*2);
 }
 if(!act){r.text('×'+n,269,cy-69,23,'#F5DC9D','center',true);r.text('点宝箱，看看它能嘴硬多久',195,cy+104,14,'#F4D9A0','center',true);}
 if(act){
  sling(r,g,top,bottom,cy,n,t);
  if(n>1&&t>=show.hitAt(0)&&t<show.hitAt(n-1)){const leg=(t-show.hitAt(0))/.18,k=Math.floor(leg),u=leg-k,a=l.boxes[k],b=l.boxes[k+1];cel(r,'treasure_fx',15,a.x+(b.x-a.x)*ease(u),cy-Math.sin(u*Math.PI)*30,16);}
  prizes(r,g,l.boxes,l.size,t,g.lotteryShow.total,tier);
 }
 c.restore();
}
module.exports={draw,pose,layout};

const S=require('./vfx-shapes'),logic=require('../game/card-expansion'),energy=require('./energy-material');
function swords(r,f,radius){
 const {angle,phase}=require('../game/sword-formation').pose(f.age,radius),drive=1-Math.pow(1-Math.min(1,phase/.24),3);
 const length=radius*1.08*(.35+.65*drive),alpha=.28+.64*Math.pow(1-phase,1.2);
 for(const a of[angle,angle+Math.PI])require('./thrust-energy').draw(r,Math.cos(a)*length*.48,Math.sin(a)*length*.48,28,length,a+Math.PI/2,alpha);
}
function draw(r,game,e,layer,cel,burst){
 const f=e.activeEffect,id=f.kind,x=e.position.x,y=e.position.y,c=r.ctx,enter=S.smooth(f.age/.18);
 if(id==='hammer-fall'){require('./ritual-v15').hammer(r,e,layer,cel);return;}
 if(id==='butterfly-circle'){require('./ritual-v15').butterfly(r,e,layer,cel);return;}
 if(logic.formations.has(id)){
  if(layer!=='back')return;
  const radius=f.radius||118,diameter=radius*2.2;
  c.save();c.translate(x,y);c.scale(.8+.2*enter,.8+.2*enter);
  if(id==='shatter-sword'){
   require('./screen-fracture').draw(r,e);
  }else if(require('./ritual-v15').circle(r,id,diameter,f.age,cel)){
   if(id==='ancient-swords')swords(r,f,radius);
   if(id==='leech-circle')for(let i=0;i<3;i++){const u=(f.age*.8+i/3)%1,a=i*2.1-f.age,d=radius*(1-u*u);cel(r,'card_art',3,Math.cos(a)*d,Math.sin(a)*d,9*(1-u)+3,11*(1-u)+3,a,.32);}
  }
  c.restore();return;
 }
 if(id==='ice-lane'||id==='lava-lane'){
  if(layer!=='back')return;const points=f.points;if(points.length<2)return;
  const width=id==='ice-lane'?f.width/2:19;
  if(id==='ice-lane')S.ribbon(c,points.map(p=>({...p,width})),'#A8D9DC',width,.16);
  else{
   const flow=[];
   for(let i=0;i<16;i++){
    const t=i/15,at=t*(points.length-1),a=points[Math.floor(at)],b=points[Math.min(points.length-1,Math.floor(at)+1)],u=at-Math.floor(at);
    flow.push({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,width:19*Math.pow(Math.sin(t*Math.PI),.6)*(.7+.3*Math.sin(i*2.4+f.age*5))});
   }
   S.ribbon(c,flow,'#BA4B2A',19,.36);
   S.ribbon(c,flow.map(p=>({...p,width:p.width*.28})),'#F2B65E',5,.6);
  }
  const length=points.reduce((n,p,i)=>i?n+Math.hypot(p.x-points[i-1].x,p.y-points[i-1].y):0,0);
  const count=Math.min(r.vfxDense?5:9,Math.max(2,Math.ceil(length/32)));
  for(let i=0;i<count;i++){
   const at=i*(points.length-1)/(count-1),index=Math.floor(at),a=points[index],b=points[Math.min(points.length-1,index+1)],u=at-index,p={x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u},before=points[Math.max(0,index-1)],after=points[Math.min(points.length-1,index+1)],angle=Math.atan2(after.y-before.y,after.x-before.x)+Math.PI/2;
   if(id==='lava-lane'){
    energy.draw(r,7,p.x,p.y,40,84,{angle,alpha:.64,flow:f.age*2+i,fallback:['rituals',7]});
    if(i%2===0){const rise=(f.age*1.8+i*.31)%1;energy.flame(r,p.x+Math.sin(f.age*3+i)*4,p.y-rise*25,20*(1-rise*.5),38,f.age+i,(1-rise)*.65);}
   }
   else cel(r,'impacts',20+Math.floor(f.age*9+i)%3,p.x,p.y,136,62,angle,.28);
  }return;
 }
 if(id==='frost-haven'){
  if(layer!=='back')return;c.save();c.translate(x,y);c.scale(.8+.2*enter,.8+.2*enter);require('./formation-seals').circle(r,id,206,f.age);c.restore();
  if(f.lastHeal!==undefined&&f.age-f.lastHeal<.4){const t=(f.age-f.lastHeal)/.4;cel(r,'card_art',3,x,y-45-t*35,23,23,0,1-t);}return;
 }
 if(id==='thorn-twins'){
  if(layer!=='front')return;const t=f.lastThrow===undefined?10:f.age-f.lastThrow,index=t<.2?17+Math.min(2,Math.floor(t/.2*3)):16;
  cel(r,'rituals',index,x,y,70,79,Math.sin(f.age*3)*.025,enter);
  if(f.age<.3)burst(r,8,f.age,x,y+17,62,.3,'utility',4);return;
 }
 if(id==='trick-clown'){
  if(layer!=='front')return;
  const hits=e.decoy?.hits||0,recoil=f.lastHit===undefined?0:Math.max(0,1-(f.age-f.lastHit)/.2);
  cel(r,'rituals',20+Math.min(2,hits),x,y+Math.sin(f.age*5)*3,51*(1+recoil*.12),65*(1-recoil*.12),Math.sin(f.age*3)*.08,enter);
  for(let i=0;i<3;i++)r.circle(x+(i-1)*9,y+31,2.3,i<hits?'#D1A25C':'#776163');
  if(f.life<.25)burst(r,8,.25-f.life,x,y,64,.25,'utility',4);return;
 }
 if(id==='clown-boxes'){
  if(layer!=='front')return;
  if(f.age<.35){cel(r,'rituals',23,x,y,98,98,0,1-f.age/.35);burst(r,24,f.age,x,y,80,.3);}
  for(const p of require('../game/clown-formation').poses(game,e)){
   const t=f.age-(f.lastThrow||0),open=t<.22,pop=.6+.4*enter;
   cel(r,'rituals',open?14:13,p.x,p.y,48*pop,58*pop,p.angle);
  }
 }
}
function projectile(r,e){
 const kind=e.appearance?.spell;if(!kind)return false;
 const p=e.position,v=e.velocity,c=r.ctx,angle=Math.atan2(v.y,v.x)+Math.PI/2;
 c.save();c.translate(p.x,p.y);c.rotate(angle);
 if(kind==='frost-volley'||kind==='glacial-arrow'){
  const giant=kind==='glacial-arrow',w=giant?202:24,h=giant?244:68;
  for(let i=2;i>=1;i--){c.save();c.globalAlpha*=.12/i;r.art.frame(c,'ice_arrow',0,0,i*(giant?30:12),w*(1-i*.06),h);c.restore();}
  r.art.frame(c,'ice_arrow',0,0,0,w,h);
 }else if(kind==='magma-trail')require('./painted-art').sigil(r,'meteor',0,0,35,e.projectile.age*2);
 else if(kind==='thorn-seed')r.art.frame(c,'rituals',15,0,0,18,29);
 else require('./painted-art').sigil(r,'ninja',0,0,25,e.projectile.age*14);
 c.restore();return true;
}
function frozenSling(r,game){
 const e=game.world.query('activeEffect').find(([,e])=>e.activeEffect.kind==='frost-haven')?.[1];if(!e)return;
 const c=r.ctx;c.save();c.globalAlpha*=.72;
 r.art.frame(c,'status',1,game.slingX,game.layout.slingY-1,80,91);
 for(const side of[-1,1])r.art.frame(c,'status',2,game.slingX+side*74,game.layout.slingY-13,47,62);
 c.restore();
 r.text(Math.ceil(e.activeEffect.life)+'s',game.slingX+43,game.layout.slingY-67,10,'#739BAA','center',true);
}
module.exports={draw,projectile,frozenSling};

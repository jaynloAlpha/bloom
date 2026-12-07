// Hand-painted silhouettes, offline ink removal/alpha gradients, small cached
// light stamps. Canvas2D only: no per-frame readback, blur or full-screen pass.
const palette={fire:'#F7A84F',ice:'#81CDDF',blood:'#DF607D',arcane:'#B79BDE',water:'#76C9DC',gold:'#E2C384'};
function begin(r){r.energyBudget=r.vfxDense?6:18;}
function extra(r){if(r.energyBudget===undefined)begin(r);if(r.energyBudget<=0)return false;r.energyBudget--;return true;}
function glow(r,x,y,rx,ry,color,alpha){
 if(alpha<=.002||!r.createLayer||!extra(r))return;
 const cache=r.energyLights||(r.energyLights=new Map());let stamp=cache.get(color);
 if(stamp===undefined){
  if(cache.size>=6)return;
  stamp=null;
  try{const layer=r.createLayer();layer.width=layer.height=48;const c=layer.getContext('2d'),g=c.createRadialGradient(24,24,0,24,24,24);g.addColorStop(0,color+'BC');g.addColorStop(.35,color+'60');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(0,0,48,48);stamp=layer;}catch(_){/* Alpha cels remain sufficient on older clients. */}
  // Fixed palette bounds retained decoded light memory to six 48x48 stamps.
  if(cache.size<6)cache.set(color,stamp);
 }
 if(!stamp)return;
 const c=r.ctx;c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='screen';c.drawImage(stamp,x-rx,y-ry,rx*2,ry*2);c.restore();
}
function draw(r,index,x,y,w,h=w,options={}){
 const c=r.ctx,ready=r.art.ready('energy'),sheet=ready?'energy':options.fallback?.[0],frame=ready?index:options.fallback?.[1];
 if(!sheet)return false;
 c.save();c.translate(x,y);c.rotate(options.angle||0);c.globalAlpha*=options.alpha===undefined?.8:options.alpha;
 r.art.frame(c,sheet,frame,0,0,w,h);
 // A travelling sector illuminates authored marks, never a new solid ring.
 if(ready&&options.flow!==undefined&&extra(r)){
  c.save();const a=options.flow;c.beginPath();c.moveTo(0,0);c.arc(0,0,Math.max(w,h),a,a+1.05);c.closePath();c.clip();
  c.globalCompositeOperation='lighter';c.globalAlpha*=.42;r.art.frame(c,sheet,frame,0,0,w,h);c.restore();
 }
 c.restore();return true;
}
function ring(r,index,x,y,size,age,options={}){
 const color=palette[options.color||'arcane'];
 if(!r.vfxDense)glow(r,x,y,size*.49,size*.49,color,.1*(options.alpha||1));
 return draw(r,index,x,y,size,size,{angle:options.angle||0,alpha:options.alpha===undefined?.78:options.alpha,flow:age*1.8,fallback:['rituals',index]});
}
function flame(r,x,y,w,h,age,alpha=1){
 return draw(r,24+Math.floor(Math.max(0,age)*12)%8,x,y,w,h,{alpha:alpha*.88,angle:Math.sin(age*6)*.05,fallback:['sigils',0]});
}
module.exports={begin,extra,draw,ring,flame,glow,palette};

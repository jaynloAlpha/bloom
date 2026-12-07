const scene=require('../game/scenery-director'),cfg=require('../config/scenery');
const themes=require('../config/boss-scenes');
const clamp=x=>Math.max(0,Math.min(1,x));
function frame(r,c,chapter,h,zoom=1){
 const x=390*(1-zoom)/2,y=h*(1-zoom)*.42;
 const sheet=themes.at(chapter).sheet;
 if(r.art.ready(sheet))return r.art.frame(c,sheet,0,x,y,390*zoom,h*zoom,{x:0,y:0});
 return r.art.frame(c,'stage',0,x,y,390*zoom,h*zoom,{x:0,y:0});
}
function maskAlpha(m,y){
 const sky=1-scene.smooth((y-.24)/.38),hint=m.initial*sky;
 if(m.preview)return hint;
 const front=-.45+1.9*m.progress;
 return clamp(hint+(1-hint)*scene.smooth((front-y)/cfg.journey.feather));
}
function background(r,game,s){
 const c=r.ctx,h=r.height,m=scene.mix(s),zoom=1+.018*(1-m.progress);frame(r,c,m.from,h);
 if(!r.art.ready(themes.at(m.to).sheet)||m.preview&&m.initial<.001)return;
 // Reuse a small mask surface. No blur, readback, new surfaces per frame,
 // gameplay mutation or RNG. Distant sky arrives before architecture and floor.
 let layer=r.sceneBlendLayer;
 if(layer===undefined){layer=null;try{layer=r.createLayer?.()||null;}catch(_){}r.sceneBlendLayer=layer;}
 const lc=layer?.getContext('2d');
 if(lc&&typeof lc.createLinearGradient==='function'){
  const ratio=Math.min(.65,768/h),w=Math.ceil(390*ratio),height=Math.ceil(h*ratio);
  if(layer.width!==w||layer.height!==height){layer.width=w;layer.height=height;}
  const key=m.preview?[m.from,m.to,Math.round(m.initial*256),w,height,h,r.art.revision||0].join(':'):null;
  if(!m.preview||key!==r.sceneBlendKey){
   lc.setTransform(1,0,0,1,0,0);lc.clearRect(0,0,w,height);lc.save();lc.scale(ratio,ratio);
   frame(r,lc,m.to,h,zoom);lc.globalCompositeOperation='destination-in';
   const mask=lc.createLinearGradient(0,0,0,h);
   for(let i=0;i<=16;i++)mask.addColorStop(i/16,'rgba(0,0,0,'+maskAlpha(m,i/16)+')');
   lc.fillStyle=mask;lc.fillRect(0,0,390,h);lc.restore();r.sceneBlendKey=key;
  }
  c.drawImage(layer,0,0,390,h);
  const solid=m.preview?0:clamp(-.45+1.9*m.progress-cfg.journey.feather);
  if(solid>0){c.save();c.beginPath();c.rect(0,0,390,h*solid);c.clip();frame(r,c,m.to,h,zoom);c.restore();}
 }else{
  c.save();c.globalAlpha*=m.preview?m.initial*.4:m.progress;frame(r,c,m.to,h,zoom);c.restore();
 }
}
function color(a,b,t){return'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');}
module.exports={background,maskAlpha,color};

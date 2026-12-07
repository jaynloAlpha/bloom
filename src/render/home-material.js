// The old poster's teal / cream / aged-gold print palette, applied to the
// existing transparent mascot. All compositing is cached, with no pixel readback.
const palette={teal:'#284B43',cream:'#FFF0CD',gold:'#B58D48'};
function soften(r){
 const c=r.ctx;c.save();c.fillStyle='#F5E7CF';c.globalAlpha=.10;c.fillRect(0,0,390,r.height);c.restore();
}
function halo(r,x,y){
 if(r.homeHalo===undefined){
  r.homeHalo=null;
  try{const layer=r.createLayer?.();if(layer){layer.width=layer.height=128;const c=layer.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#FFF0D478');g.addColorStop(.46,'#FFF0D44A');g.addColorStop(1,'#FFF0D400');c.fillStyle=g;c.fillRect(0,0,128,128);r.homeHalo=layer;}}catch(_){/* Core art and cream wash remain available on older clients. */}
 }
 if(r.homeHalo)r.ctx.drawImage(r.homeHalo,x-173,y-185,346,370);
}
function mascot(r,x,y,size,sheet='lobby_mascot',index=0){
 // Motion cels already contain the print outline; no per-frame offscreen cache.
 if(sheet==='lobby_motion')return r.art.frame(r.ctx,sheet,index,x,y,size,size);
 const source=r.art.entries?.[sheet]?.image;
 if(!source||!r.createLayer)return r.art.frame(r.ctx,sheet,index,x,y,size,size);
 const key=sheet+':'+index;
 if(!r.homeMascotFrames)r.homeMascotFrames=new Map();
 if(r.homeMascotFrames.get(key)?.source!==source){
  const entry={source,layer:null};r.homeMascotFrames.set(key,entry);
  try{
   const layer=r.createLayer(),mask=r.createLayer();layer.width=layer.height=mask.width=mask.height=256;
   const c=layer.getContext('2d'),m=mask.getContext('2d');
   for(const[radius,color]of [[4.5,palette.teal],[3,palette.cream],[1.25,palette.gold]]){
    m.clearRect(0,0,256,256);m.globalCompositeOperation='source-over';
    for(let i=0;i<8;i++){const a=i*Math.PI/4;r.art.frame(m,sheet,index,128+Math.cos(a)*radius,128+Math.sin(a)*radius,236,236);}
    m.globalCompositeOperation='source-in';m.fillStyle=color;m.fillRect(0,0,256,256);m.globalCompositeOperation='source-over';c.drawImage(mask,0,0);
   }
   r.art.frame(c,sheet,index,128,128,236,236);entry.layer=layer;
  }catch(_){/* Keep the authored cel when offscreen compositing is unavailable. */}
 }
 const layer=r.homeMascotFrames.get(key).layer;
 if(layer){const w=size*256/236;r.ctx.drawImage(layer,x-w/2,y-w/2,w,w);return true;}
 return r.art.frame(r.ctx,sheet,index,x,y,size,size);
}
function corners(r){
 // Short, open print corners echo the removed poster without a solid panel.
 for(const [x,y,sx,sy]of [[88,196,1,1],[302,196,-1,1],[88,454,1,-1],[302,454,-1,-1]]){
  const points=[[x+16*sx,y],[x+5*sx,y],[x,y+5*sy],[x,y+20*sy]];
  r.line(points,palette.cream,3.7);r.line(points,palette.teal,1.4);
  r.line([[x+7*sx,y+7*sy],[x+19*sx,y+7*sy]],palette.gold,.8);
 }
}
module.exports={palette,soften,halo,mascot,corners};

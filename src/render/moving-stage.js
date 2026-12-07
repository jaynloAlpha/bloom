const cfg=require('../config/scenery'),scene=require('../game/scenery-director');
const S=require('./vfx-shapes');
const journey=require('./scene-journey');
const TAU=Math.PI*2;
function glow(r,x,y,size,color,alpha){
 if(alpha<.002)return;
 const c=r.ctx,cache=r.stageGlowCache||(r.stageGlowCache={});
 if(cache[color]===undefined){
  cache[color]=null;
  try{
   const layer=r.createLayer?.();if(layer){layer.width=layer.height=48;const lc=layer.getContext('2d'),g=lc.createRadialGradient(24,24,0,24,24,24);g.addColorStop(0,color);g.addColorStop(.3,color+'85');g.addColorStop(1,color+'00');lc.fillStyle=g;lc.fillRect(0,0,48,48);cache[color]=layer;}
  }catch(_){/* Old clients retain a direct-gradient fallback. */}
 }
 if(cache[color]){c.save();c.globalAlpha*=alpha;c.drawImage(cache[color],x-size,y-size,size*2,size*2);c.restore();}
 else S.glow(c,x,y,size,size,color,alpha);
}
function wheel(r,s){
 const c=r.ctx,w=cfg.wheel,x=w.x*390,y=w.y*r.height,ry=w.ry*r.height;
 c.save();c.globalAlpha*=.45+s.dusk*.1;c.translate(x,y);c.scale(1,ry/w.rx);c.rotate(s.wheelAngle);
 r.art.frame(c,'stage_motion',4,0,0,w.rx*2,w.rx*2);c.restore();
 // Gondolas hang upright while only the rim and spokes turn.
 for(let i=0;i<w.cabins;i++){
  const angle=s.wheelAngle+i*TAU/w.cabins;
  c.save();c.globalAlpha*=.5+s.dusk*.1;
  r.art.frame(c,'stage_motion',5,x+Math.cos(angle)*w.rx,y+Math.sin(angle)*ry,7.5,10);c.restore();
 }
}
function tint(r,s){
 const c=r.ctx,h=r.height;
 if(s.dusk+s.threat>.001){
  const viewport=[h,r.scale,r.offsetX,r.offsetY,r.info?.dpr].join(':');
  if(r.stageWashHeight!==viewport){
   r.stageWashHeight=viewport;
   r.stageWash=S.linear(c,0,0,0,h*.78,[[0,'#4D5272'],[.56,'#4D5272'],[1,'#4D527200']],'#4D52720A');
   r.stageWaterWash=S.linear(c,0,0,0,h*.78,[[0,'#477C88'],[.56,'#477C88'],[1,'#477C8800']],'#477C880A');
  }
  const alpha=s.dusk*.08+s.threat*.12;
  for(const [fill,weight]of [[r.stageWash,1-s.water],[r.stageWaterWash,s.water]]){c.save();c.globalAlpha*=alpha*weight;c.fillStyle=fill;c.fillRect(0,0,390,h*.78);c.restore();}
  const key='night:'+viewport;
  if(r.stageSkyKey!==key){r.stageSkyKey=key;r.stageSky=S.linear(c,0,0,0,h*.64,[[0,'#283E64'],[.6,'#45566E10'],[1,'#45566E00']],'#45566E18');}
  c.save();c.globalAlpha*=s.dusk*.1+s.threat*.14;c.fillStyle=r.stageSky;c.fillRect(0,0,390,h*.64);c.restore();
 }
}
function background(r,game){
 const c=r.ctx,h=r.height,s=scene.view(game,r.time);
 journey.background(r,game,s);
 tint(r,s);
 // Each painting has deliberate cel color planes. Do not veil every scene in
 // the previous watercolor cloud/mist stamps or a blanket cream wash.
 require('./boss-scene-ambience').draw(r,s);
 if(s.threat>.05){
  for(const side of[-1,1]){c.save();c.globalAlpha*=s.threat*(.035+.025*Math.sin(s.beatPhase));c.translate(side<0?18:372,54);c.rotate(side*.12);r.art.frame(c,'stage_motion',11,0,0,100,h*.68,{x:.5,y:0});c.restore();}
 }
 const mix=scene.mix(s),p=mix.preview?mix.initial:mix.progress,weight=id=>(mix.from===id?1-p:0)+(mix.to===id?p:0);
 if(weight(3)>.001)for(let i=0;i<8;i++){const x=65+(i*59)%266,y=h*(.09+(i%3)*.065),alpha=(.15+.15*Math.sin(s.age*1.4+i))*weight(3);glow(r,x,y,3,'#C7B6E0',alpha);}
 // Only the post-Boss breath adds a small warm pool of light.
 if(s.warm>.01){c.save();c.translate(195,h*.55);c.scale(175,h*.65);glow(r,0,0,1,'#F5E6C1',s.warm*.035);c.restore();}
}
function foreground(r,game){
 // Every environment owns its edge props, painted with the full-bleed layer.
}
module.exports={background,foreground,wheel};

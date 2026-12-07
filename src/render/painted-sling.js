const config=require('../config/game');
const visual=require('../config/visuals');
const {shotProfile}=require('../game/build');
const {difficulty}=require('../config/difficulties');
const geometry=require('../game/boss-geometry');
const {drawProjectile}=require('./projectile-fx');
function skinImage(r,id){
 const spec=require('../game/run-profile').skins.find(s=>s.id===id),source=r.art.entries?.sling?.image;
 if(!spec||id==='classic'||!source||!r.createLayer)return null;
 if(r.skinCache?.id===id&&r.skinCache.source===source)return r.skinCache.image;
 try{const layer=r.createLayer();layer.width=256;layer.height=384;const c=layer.getContext('2d');
  r.art.frame(c,'sling',0,128,384*.093,256,384,{x:.5,y:.093});
  c.globalCompositeOperation='source-atop';c.globalAlpha=.45;c.fillStyle=spec.color;c.fillRect(0,0,256,290);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  r.skinCache={id,source,image:layer};return layer;
 }catch(_){return null;}
}
const {slingPose}=require('../game/sling-pose');
function sling(r,game){
 const c=r.ctx,s={...config.sling,x:game.slingX,y:game.layout.slingY},aim=game.aim||{x:0,y:0},strength=game.pullStrength(),shot=shotProfile(game.run),active=require('../game/build-seal').effective(game.run);
 const pose=slingPose(game,r.time,(r.viewport?.safe.bottom||0)/(r.scale||1));
 const character=require('./sling-character'),hasSkin=r.art.ready('skin_art');
 if(!hasSkin){const apply=(x,y)=>({x:pose.grip.x+x*pose.sx*Math.cos(pose.angle)-y*pose.sy*Math.sin(pose.angle),y:pose.grip.y+x*pose.sx*Math.sin(pose.angle)+y*pose.sy*Math.cos(pose.angle)});pose.left=apply(-74,-177);pose.right=apply(74,-177);pose.rest={x:(pose.left.x+pose.right.x)/2,y:(pose.left.y+pose.right.y)/2};pose.pouch={x:pose.rest.x+aim.x/game.pullGain,y:pose.rest.y+aim.y/game.pullGain-pose.kick*1.5};}
 const {x,y}=pose.pouch;
 require('./sling-skins').sling(r,game);
 // Elastic bands are dynamic interaction geometry. Wood, cloth and hand are painted.
 const points=[[pose.left.x,pose.left.y],[x,y],[pose.right.x,pose.right.y]];
 require('./sling-bands').band(r,points,game.run.skin,strength,r.time);
 if(Math.abs(pose.kick)>1){c.save();c.globalAlpha*=.16;r.line([points[0],[x,y+pose.kick*1.1],points[2]],'#8C5D3A',2);c.restore();}
 c.save();c.translate(pose.grip.x,pose.grip.y);c.rotate(pose.angle);c.scale(pose.sx,pose.sy);
 const spec=require('../config/collection').skins.find(s=>s.id===game.run.skin);
 if(spec&&hasSkin){const rect=require('../config/sling-rigs').rect;r.art.frame(c,'skin_art',spec.art,rect.x,rect.y,rect.w,rect.h,{x:0,y:0});character.ties(r,game.run.skin);character.hand(r);}
 else{const image=skinImage(r,game.run.skin);if(image)c.drawImage(image,-105,-177-315*.093,210,315);else r.art.frame(c,'sling',0,0,-177,210,315,{x:.5,y:.093});}c.restore();
 if(game.aim){
  const gain=Math.min(difficulty(game).pullPower,s.maxPull/(Math.hypot(aim.x,aim.y)||1));
  const vx=-aim.x*s.speed*shot.speed*gain,vy=-aim.y*s.speed*shot.speed*gain;
  const assist=game.world.query('boss').some(([,e])=>geometry.inhaling(e.boss));
  for(let i=1;i<=28;i++){
   const t=i*.034,ty=s.y+vy*t+(active.build.speed?0:s.gravity*t*t/2);let tx=s.x+vx*t,bounces=active.stats.bounce+(assist?1:0),reflected=false;
   while((tx<6||tx>384)&&bounces>0){tx=tx<6?12-tx:768-tx;bounces--;reflected=true;}
   if(tx<6||tx>384||ty<config.stream.top)break;
   c.save();c.globalAlpha=(active.build.focus&&strength<.88?.38:.76)*(1-i/36);r.circle(tx,ty,Math.max(1.5,3-i*.055),reflected?'#357493':'#793C28');c.restore();
  }
 }
 const ready=Math.max(0,1-game.run.cooldown/shot.cooldown),radius=visual.projectile.loadedRadius*(game.aim?1+strength*.1:.8+ready*.2);
 // Ball rests above the leather pouch; the elastic joins the pouch, not its face.
 const ballY=y-radius*.60;
 r.box(x-radius-4,y-3,radius*2+8,11,5,'#52382A','#30251E');
 if(!require('./special-relics').loaded(r,game,x,ballY,radius,strength))drawProjectile(r,x,ballY,radius,active.build,r.time,{loaded:true,strength,alpha:game.aim?1:.75+ready*.25});
 const c2=r.ctx;c2.save();c2.beginPath();c2.moveTo(x-radius-3,y-2);c2.quadraticCurveTo(x,y+radius*.46,x+radius+3,y-2);c2.lineTo(x+radius+2,y+5);c2.quadraticCurveTo(x,y+radius*.67,x-radius-2,y+5);c2.closePath();c2.fillStyle='#9A6846';c2.fill();c2.strokeStyle='#39291F';c2.lineWidth=1.3;c2.stroke();r.line([[x-radius+2,y+4],[x-radius+7,y+5]],'#D5B27B',1);c2.restore();
 if(active.build.starvault)for(let i=0;i<3;i++){
  const a=-Math.PI*.85+i*Math.PI*.35,stored=i<(game.run.stars||0);
  require('./painted-art').sigil(r,'mage',x+Math.cos(a)*35,y+Math.sin(a)*29,stored?10:5,r.time*.5,stored?1:.2);
 }
}
module.exports={sling,slingPose,skinImage};

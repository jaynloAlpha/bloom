// Authored watercolor cels supply the silhouettes. Runtime transforms only
// place, crossfade and animate them; render code never changes combat state.
const energy=require('./energy-material');
const frames={corrode:0,stone:1,cleric:2,alchemist:3,'corrosion-cloud':4,'stone-well':5,'miasma-spread':11,'acid-rain':6,'gravity-well':7,'shatter-ring':8,acidfire:9,cryocorrode:10,miasma:11,electrolysis:12,shatterstone:13,lavastone:14,icewall:15};
const pairs={sandstorm:['stone-well','wind'],igniter:['fire','bounce'],condenser:['ice','pierce'],blower:['wind','bounce'],coil:['electric','bounce'],'ember-jar':['alchemist','fire'],'ice-cellar':['alchemist','ice'],'wind-bag':['alchemist','wind'],capacitor:['alchemist','electric'],'string-box':['alchemist','pierce'],'momentum-pool':['alchemist','crit'],'quick-string':['pierce','boomerang'],'fixed-string':['pierce','ward'],'combo-talisman':['crit','multi'],'momentum-hammer':['stone','crit'],'burn-to-gust':['fire','wind'],'frost-to-charge':['ice','electric'],'gust-to-string':['wind','pierce'],'string-to-momentum':['pierce','crit'],'charge-to-burn':['electric','fire'],'momentum-to-frost':['crit','ice']};
const fallback={corrode:2,stone:15,cleric:7,alchemist:9};
const painted=()=>require('./painted-art');
function has(id){return frames[id]!==undefined||!!pairs[id];}
function frame(r,index,x,y,w,h=w,alpha=1,angle=0){
 const c=r.ctx;c.save();c.globalAlpha*=alpha;c.translate(x,y);c.rotate(angle);
 if(r.art?.ready('depth_icons'))r.art.frame(c,'depth_icons',index,0,0,w,h);
 else if(r.art?.ready('sigils'))r.art.frame(c,'sigils',[2,15,7,9,9,15,2,15,13,0,1,2,3,15,0,1][index],0,0,w,h);
 c.restore();
}
function sigil(r,id,x,y,size,angle=0,alpha=1){
 if(require('./fusion-art').sigil(r,id,x,y,size,angle,alpha))return true;
 if(!has(id)||!r.art||r.art.state==='disabled')return false;
 const c=r.ctx;c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;
 if(frames[id]!==undefined)frame(r,frames[id],0,0,size);
 else {const [a,b]=pairs[id];painted().sigil(r,a,-size*.08,-size*.04,size*.84);painted().sigil(r,b,size*.26,size*.25,size*.48);}
 c.restore();return true;
}
function cloud(r,x,y,w,h,age,alpha=1){
 const c=r.ctx;if(!r.art?.ready('depth_fx'))return frame(r,4,x,y,w,h,alpha);
 const t=Math.max(0,age)*9,i=Math.floor(t)%8,mix=t%1;
 // Interpolated opacity softens deliberately low cel-rate ink animation.
 c.save();c.globalAlpha*=alpha;r.art.frame(c,'depth_fx',i,x,y,w,h);
 c.globalAlpha*=mix*.65;r.art.frame(c,'depth_fx',(i+1)%8,x,y,w,h);c.restore();
}
function field(r,e,layer){
 const f=e.field;if(!f.depth)return false;
 if(require('./fusion-art').field(r,e,layer))return true;
 if(!r.art||r.art.state==='disabled')return true;
 const c=r.ctx,b=f.build||{},age=f.age||0,enter=1-Math.pow(1-Math.min(1,age/.18),3),fade=Math.min(1,f.life/.28),rad=f.radius;
 if(enter<=0||fade<=0)return true;
 c.save();c.translate(e.position.x,e.position.y);c.scale(.72+enter*.28,.72+enter*.28);c.globalAlpha*=fade;
 if(layer==='front'){c.beginPath();c.rect(-rad*1.3,rad*.32,rad*2.6,rad*.65);c.clip();c.globalAlpha*=.16;}
 if(f.root==='corrosion'){
  if(layer!=='front')energy.glow(r,0,7,rad*1.7,rad*.8,'#9ACD63',.17);
  if(b['acid-rain']){
   cloud(r,0,-rad*1.05,rad*2.05,rad*.85,age,.65);
   for(let i=0;i<3;i++){const t=(age*1.65+i*.31)%1,drop=t*t;frame(r,0,(i-1)*rad*.47,-rad*.55+drop*rad*1.65,8,14,Math.sin(t*Math.PI)*.8,Math.PI*.1);}
  }else cloud(r,0,rad*.04,rad*2.5,rad*1.8,age,b['miasma-spread']?.7:.58);
  if(f.acidTrail&&layer!=='front'){
   const a=f.acidTrail[0],z=f.acidTrail[1];for(let i=0;i<3;i++){const u=i/3;cloud(r,a.x+(z.x-a.x)*u-e.position.x,a.y+(z.y-a.y)*u-e.position.y,rad*.9,rad*.65,age+i*.1,.15);}
  }
 }else if(f.kind==='icewall'){
  c.save();c.scale(1,.45);energy.ring(r,4,0,8,rad*2.1,age,{color:'ice',alpha:.5});c.restore();
  frame(r,15,0,-6,rad*1.8,rad*1.15,.7);
 }else if(f.kind==='lava'){
  frame(r,14,0,4,rad*2.25,rad*1.35,.82);
  if(layer!=='front')for(const side of [-1,1])energy.flame(r,side*rad*.5,-rad*.1,rad*.45,rad*.9,age+side*.1,.55);
 }else{
  const swelling=b['shatter-ring']?1+Math.pow(Math.min(1,age/.8),3)*.15:1;
  c.save();c.scale(1,.5);energy.ring(r,4,0,8,rad*2.2*swelling,age,{color:'gold',alpha:.35});c.restore();
  frame(r,b['gravity-well']?7:5,0,0,rad*1.9,rad*1.35,.62);
  if(layer!=='front')for(let i=0;i<3;i++){
   const a=(b.sandstorm?.6*(1-Math.cos(age*Math.PI/.35)):age*1.7)+i*Math.PI*2/3;
   frame(r,1,Math.cos(a)*rad*.83,Math.sin(a)*rad*.33,11,11,.68,a*.3);
  }
 }
 c.restore();return true;
}
function status(r,e){
 const s=e.status||{},p=e.position,rad=e.collider?.radius||20;
 const fused=require('./fusion-art').status(r,e);
 if(s.corrodeStacks>0&&!fused)for(let i=0;i<Math.min(3,s.corrodeStacks);i++){
  const side=i===0?-1:1,x=p.x+side*rad*.8+(i===2?-rad*.8:0),y=p.y+rad*(i===2?.8:i===0?.1:-.2);
  const flash=Math.min(1,(s.corrodeFlash||0)/.22);
  cloud(r,x,y+Math.sin(r.time*4+i)*1.4,rad*(.8+flash*.16),rad*.65,r.time+i*.19,.58+flash*.3);
 }
 if(s.massMark>0){
  frame(r,1,p.x,p.y+rad*.8,rad*.75,rad*.51,.8);
  if(s.rockMotion)frame(r,8,p.x,p.y+rad*.8,rad*1.1,rad*.6,.55);
 }
 if(s.alchemyMark>0)frame(r,3,p.x+rad*.76,p.y-rad*.55,9,11,.7);
}
function impact(r,e){
 if(require('./fusion-art').impact(r,e))return true;
 const p=e.pulse,k=p.kind||'',stone=k==='stone'||k==='link:stone',acid=k==='acid'||k==='link:acid';
 if(!stone&&!acid)return false;
 const t=Math.max(0,Math.min(.99999,1-p.life/p.total)),c=r.ctx;
 c.save();
 if(k.startsWith('link:')&&p.to){
  const u=1-Math.pow(1-Math.min(1,t/.6),3),dx=p.to.x-e.position.x,dy=p.to.y-e.position.y;
  for(let i=2;i>=0;i--){const v=Math.max(0,u-i*.13);frame(r,stone?1:0,e.position.x+dx*v,e.position.y+dy*v,stone?7:8,stone?7:11,(1-t)*(1-i*.24),Math.atan2(dy,dx));}
  if(t>.35){if(stone&&r.art.ready('depth_fx'))r.art.frame(c,'depth_fx',8+Math.min(7,Math.floor((t-.35)/.65*8)),p.to.x,p.to.y,28,28);else cloud(r,p.to.x,p.to.y,24,18,t,.45*(1-t));}
 }else if(stone&&r.art.ready('depth_fx'))r.art.frame(c,'depth_fx',8+Math.floor(t*8),e.position.x,e.position.y,p.radius*2.3,p.radius*2.3);
 else cloud(r,e.position.x,e.position.y,p.radius*2,p.radius*1.6,t,(1-t)*.7);
 c.restore();return true;
}
function projectile(r,radius,build,time,options){
 const fused=require('./fusion-art').projectile(r,radius,build,time,options);
 if(fused&&!build.alchemist&&!build.cleric)return true;
 const body=build.alchemist?3:build.cleric?2:build.corrode?0:build.stone?1:null;
 if(body===null)return false;
 // Profession is the body; elements stay in smaller satellites and the wake.
 const size=radius*(options.loaded?3.2:2.9);frame(r,body,0,0,size,size,1,build.stone&&!build.alchemist&&!build.cleric?time*1.8:Math.sin(time*4)*.08);
 return true;
}
function guards(r,game){
 for(const[,e]of game.world.query('depthGuard')){
  const f=e.depthGuard,fade=Math.min(1,f.life/.25,f.age/.12),bob=Math.sin(f.age*4)*3;
  const c=r.ctx;c.save();c.globalAlpha*=fade;
  energy.glow(r,e.position.x,e.position.y+bob,34,30,'#E8D4A0',.22);
  frame(r,2,e.position.x,e.position.y+bob,43,49);
  if(f.build){const id=Object.keys(f.build)[0];if(id)painted().sigil(r,id,e.position.x,e.position.y+bob+17,11);}
  c.restore();
 }
}
function readiness(r,game){
 const s=game.run.depth;if(!s)return;
 const build=require('../game/build-seal').effective(game.run).build,x=game.slingX,y=game.layout.slingY-42;
 if(build.alchemist)for(const[i,v]of s.vials.entries()){
  const px=x+24+i*13;frame(r,3,px,y-8,15,19,.95);if(v.kind!=='neutral')painted().sigil(r,v.kind,px,y-9,8);
 }
 if(build.cleric&&s.clericReady)frame(r,2,x+27,y-8,17,20,.85);
 if(s.store&&build[s.store.id])painted().sigil(r,s.store.id,x-25,y-6,18,Math.sin(r.time*3)*.07);
 if(s.stringCredit&&build['gust-to-string'])painted().sigil(r,'pierce',x-23,y-26,12);
 if(s.momentum&&build[s.momentumSource])painted().sigil(r,'crit',x+23,y-26,12,0,.8);
}
module.exports={frames,pairs,fallback,has,sigil,field,status,impact,projectile,guards,readiness};

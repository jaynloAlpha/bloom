const { envelope } = require('./vfx-fields-envelope');
const shapes=require('./vfx-shapes');
const energy=require('./energy-material');
const composites={firestorm:['tornado','fire'],blizzard:['wind','ice'],thunderstorm:['tornado','electric'],frostshock:['ice','electric'],rekindle:['inferno','seed'],starvault:['mage','seed'],mirror:['bounce','ice'],boomerang:['ninja','bounce'],clutch:['ninja','ward'],conduit:['electric','multi'],thousand:['ninja','wind']};
Object.assign(composites,{'wind-anchor':['tornado','ward'],'wind-hunter':['tornado','speed'],'fire-spread':['inferno','seed'],'fire-nova':['inferno','blast'],'ice-shards':['freeze','multi'],'ice-thaw':['freeze','power'],'chain-relay':['electric','pierce'],'chain-loop':['electric','bounce'],'relay-nail':['electric','seed'],'reverse-flame':['inferno','bounce'],'borrowed-eye':['tornado','glass'],'afterimage':['ninja','mage']});
const icons = {fire:0,ice:1,wind:2,electric:3,mage:4,ninja:5,seed:6,growth:6,ward:7,meteor:8,steam:9,multi:10,pierce:11,bounce:12,blast:13,crit:14,power:15,tornado:2,inferno:0,freeze:1,conduit:3,firestorm:8,blizzard:1,thousand:5,focus:11,speed:12,learn:6,glass:13};
const balloons = {red:0,green:1,blue:2,stone:3,rocket:4,saucer:5,ghost:6,leaf:7,bullet:8};
function active(r) { return r.art && r.art.state !== 'disabled'; }
function hasSigil(id){return require('./depth-art').has(id)||icons[id]!==undefined||!!composites[id];}
function sigil(r,id,x,y,size,angle=0,alpha=1) {
  if(require('./depth-art').sigil(r,id,x,y,size,angle,alpha))return true;
  if (!r.art || !r.art.ready('sigils') || !hasSigil(id)) return false;
  const c=r.ctx;c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;
  if(id==='tornado'&&r.art.ready('fields'))r.art.frame(c,'fields',2,0,0,size,size);
  else if(id==='inferno'&&r.art.ready('fields'))r.art.frame(c,'fields',10,0,0,size*1.12,size*.85);
  else if(id==='freeze'&&r.art.ready('status'))r.art.frame(c,'status',1,0,0,size,size);
  else if(composites[id]){sigil(r,composites[id][0],-size*.08,-size*.03,size*.88);sigil(r,composites[id][1],size*.25,size*.25,size*.48);}
  else r.art.frame(c,'sigils',icons[id],0,0,size,size);c.restore();return true;
}
function ghostPose(b,time){
  const g=b.ghost,phase=b.phase||0,t=time*8+phase;
  if(!g)return{sx:1,sy:1,angle:0,x:0,blend:0};
  if(g.state==='tell'){
    const u=Math.max(0,Math.min(1,1-g.timer/(g.tellTotal||.7)));
    return{sx:1+.12*Math.sin(u*Math.PI),sy:1-.14*Math.sin(u*Math.PI),angle:Math.sin(t*1.5)*.04*u,x:Math.sin(t*1.8)*1.3*u,blend:Math.max(0,(u-.55)/.45)};
  }
  const launch=Math.max(0,1-(g.rushAge===undefined?1:g.rushAge)/.2);
  return{sx:.94+Math.sin(t)*.045-launch*.1,sy:1.08+Math.cos(t)*.065+launch*.18,angle:Math.sin(t*.65)*.065,x:Math.sin(t*.8)*1.8,blend:1};
}
function balloon(r,e) {
  if(require('./festival-art').balloon(r,e))return true;
  if(!active(r))return false;
  const b=e.balloon,c=r.ctx,rad=e.collider.radius,ghost=b.ghost&&b.ghost.state==='rush';
  const id=ghost?'ghost':b.type, index=balloons[id]===undefined?Math.max(0,Math.min(3,Math.ceil(b.hp||1)-1)):balloons[id];
  const ghostTime=b.ghost&&b.ghost.motionAge!==undefined?b.ghost.motionAge:r.time;
  const pose=b.ghost&&b.ghost.state!=='disguised'?ghostPose(b,ghostTime):null;
  c.save();c.translate(e.position.x+(pose?pose.x:0),e.position.y);c.rotate(pose?pose.angle:Math.sin(r.time*1.8+(b.phase||0))*.04);
  if(pose)c.scale(pose.sx,pose.sy);
  if(b.launch&&b.launch.life>0){const u=1-b.launch.life/b.launch.total;c.scale(.65+u*.35,.65+u*.35);}
  if(b.shellFlash>0){const squash=.045*Math.sin(Math.PI*Math.min(1,b.shellFlash/.16));c.scale(1+squash,1-squash);}
  if(ghost){
    // Small translucent silhouettes lag above the downward motion. They share
    // the raster silhouette, rather than reintroducing flat procedural wisps.
    for(let i=2;i>=1;i--){c.save();c.globalAlpha*=i===1?.12:.055;r.art.frame(c,'balloons',6,Math.sin(ghostTime*7-i)*i*1.8,-i*rad*.5,rad*3.05*(1-i*.05),rad*3.05);c.restore();}
  }
  const variants={pirate:0,longcat:4,chick:8,apple:12,vulture:16,splash:20};
  const newVariants={kabutack:0,monkey:4,'thunder-fighter':8,dolphin:12};
  if(newVariants[id]!==undefined){
    const index=newVariants[id]+[0,1,2,3,2,1][Math.floor((b.age||0)*6)%6];
    const w=rad*(id==='thunder-fighter'?3.1:2.9),h=rad*(id==='thunder-fighter'?2.4:2.9);
    if(id==='dolphin')c.rotate(Math.sin((b.age||0)*2)*.08);
    r.art.frame(c,'menagerie',index,0,0,w,h);
    if(b.abilityTell>0)sigil(r,id==='thunder-fighter'?'electric':'crit',0,-rad*.82,10,0,.5+Math.sin(r.time*12)*.2);
    if(b.type==='dolphin'&&(b.auraFlash||0)>0){c.save();c.globalAlpha*=b.auraFlash*.25;r.art.frame(c,'impacts',Math.floor(r.time*10)%8,0,0,rad*4.5,rad*3.8);c.restore();}
  }
  else if(variants[id]!==undefined){
    const index=variants[id]+Math.floor((b.age||0)*7)%4;
    const h=rad*(id==='longcat'?3.7:2.7),w=id==='longcat'?rad*2.05:rad*(id==='pirate'?3.2:id==='vulture'?3.05:2.7);
    if(id==='apple')c.rotate(Math.sin((b.age||0)*1.5)*.18);
    if(id==='longcat')c.rotate(Math.sin((b.age||0)*2+(b.phase||0))*.07);
    r.art.frame(c,'enemies',index,0,0,w,h);
    if(b.converted>0){c.save();c.globalAlpha*=b.converted/.45;r.art.frame(c,'impacts',26,0,0,rad*3.2);c.restore();}
  }
  else if(id==='black-vortex')r.art.sequence(c,'fields',24,8,b.age||r.time,12,0,0,rad*3.2);
  else {
    const blend=pose&&!ghost?pose.blend:0;
    c.save();c.globalAlpha*=1-blend;r.art.frame(c,'balloons',index,0,0,rad*3.05,rad*3.05,{x:.5,y:.43});c.restore();
    if(blend>0){c.save();c.globalAlpha*=blend;r.art.frame(c,'balloons',6,0,0,rad*3.05,rad*3.05);c.restore();}
  }
  if(b.ghost&&!ghost){
    // The disguise has one tiny extra string fold, never a different body colour.
    c.beginPath();c.moveTo(-2,rad*1.13);c.lineTo(2,rad*1.23);c.lineTo(-2,rad*1.33);c.strokeStyle='#3E3028';c.lineWidth=1;c.stroke();
  }
  c.restore();return true;
}
function impact(r,e) {
  if(e.pulse.kind==='slash')return require('./thrust-energy').impact(r,e);
  if(!active(r))return false;
  if(require('./depth-art').impact(r,e))return true;
  const p=e.pulse,kind=p.kind||'shock',t=Math.max(0,Math.min(.999999,1-p.life/p.total)),c=r.ctx;
  if(kind.startsWith('link:')){
    const end=p.to;if(!end)return true;
    const dx=end.x-e.position.x,dy=end.y-e.position.y,length=Math.hypot(dx,dy);
    if(['link:electric','link:frostshock'].includes(kind)){
      const elapsed=p.total-p.life-(p.delay||0),duration=p.duration||.24;if(elapsed<0)return true;
      const u=Math.min(1,elapsed/duration),travel=Math.min(1,u/.22),from=e.position,to={x:from.x+dx*travel,y:from.y+dy*travel},color=kind==='link:frostshock'?'#91C9D4':'#E8BE40';
      c.save();c.globalAlpha*=u>.65?(1-u)/.35:1;
      // The path is live geometry; painted impact cels finish both terminals.
      shapes.bolt(c,from,to,r.time+(p.hop||0)*.19,'#725734',1.4,false);
      shapes.bolt(c,from,to,r.time+(p.hop||0)*.19,color,.5,true);
      r.art.frame(c,'impacts',24+Math.min(7,Math.floor(u*8)),to.x,to.y,19,19);
      sigil(r,'electric',from.x,from.y,8,0,.7);c.restore();return true;
    }
    c.save();c.translate(e.position.x,e.position.y);c.rotate(Math.atan2(dy,dx));c.globalAlpha*=1-t;
    if(kind==='link:electric')r.art.sequence(c,'status',12,4,r.time,12,length/2,0,length,14);
    else r.art.frame(c,'sigils',kind.includes('growth')?6:2,length/2,0,length,14);
    c.restore();return true;
  }
  let sheet='impacts',start=0,count=8;
  if(['fire','meteor'].includes(kind))start=8;
  else if(kind==='ice')start=16;
  else if(['electric','shock'].includes(kind))start=24;
  else if(kind==='wind')start=0;
  else {sheet='utility';count=4;start=kind==='arcane'?4:kind==='steam'?8:kind==='ward'?12:0;}
  if(kind==='growth'){sigil(r,'seed',e.position.x,e.position.y-t*12,p.radius*(.8+t*.6),t*.25,1-t);return true;}
  const small=kind==='pop'&&(r.vfxTier||0)===0,width=small?25:Math.max(26,p.radius*(kind==='pop'?1.65:2.35));
  c.save();c.globalAlpha*=t>.65?(1-t)/.35:1;
  r.art.frame(c,sheet,start+Math.floor(t*count),e.position.x,e.position.y,width,width);c.restore();return true;
}
function field(r,e,layer) {
  if(require('./fusion-art').field(r,e,layer))return true;
  if(require('./depth-art').field(r,e,layer))return true;
  if(!active(r))return false;
  const f=e.field,c=r.ctx,{age,enter,fade}=envelope(f),row=f.kind==='inferno'?1:f.kind==='firestorm'?2:f.kind==='black-vortex'?3:0;
  if(enter<=0||fade<=0)return true;
  const radius=Math.min(76,f.radius),width=radius*2.15,height=radius*(row===1?1.45:2.35);
  c.save();c.translate(e.position.x,e.position.y);c.scale(.8+enter*.2,.8+enter*.2);c.globalAlpha*=fade;
  if(layer==='front'){
    // Only the lower curls cross the targets; the full silhouette stays behind.
    c.beginPath();c.rect(-width/2,height*.12,width,height*.38);c.clip();c.globalAlpha*=.2;
  } else c.globalAlpha*=f.fuel===undefined||f.fuel>0?.84:.42;
  if(row===1||row===2){
    if(layer!=='front'&&!r.vfxDense)energy.glow(r,0,height*.25,width*.6,height*.4,energy.palette.fire,.22);
    energy.draw(r,(row===1?8:16)+Math.floor(age*12)%8,0,0,width,height,{alpha:1,fallback:['fields',row*8+Math.floor(age*12)%8]});
  }else r.art.sequence(c,'fields',row*8,8,age,12,0,0,width,height);
  if(f.kind==='thunderstorm'&&layer!=='front')sigil(r,'electric',0,-radius*.15,radius*.55,Math.sin(age*3)*.1,.85);
  if(f.reborn&&layer!=='front')sigil(r,'seed',0,radius*.35,11,0,.7);
  c.restore();return true;
}
function status(r,e) {
  if(!active(r))return false;const s=e.status;if(!s)return true;
  const c=r.ctx,rad=e.collider.radius,p=e.position;
  c.save();
  if(s.frozen>0){c.globalAlpha*=Math.min(1,s.frozen/.18);r.art.frame(c,'status',Math.min(3,Math.floor((1-Math.min(1,s.frozen/1.2))*4)),p.x,p.y,(rad+10)*2);}
  else if(s.frost>0)sigil(r,'ice',p.x,p.y+rad*.7,rad*.9,0,.75);
  c.restore();
  if(s.burn>0){
    const phase=r.time*9+(e.balloon?.phase||0),count=r.vfxDense?1:3;
    c.save();c.globalAlpha*=Math.min(.95,s.burn/.3);
    // Stable attachment roots, animated alpha cels and rising tips; no icon stickers.
    if(!r.vfxDense)energy.glow(r,p.x,p.y+rad*.2,rad*1.4,rad,energy.palette.fire,.22);
    for(let i=0;i<count;i++){
      const side=i===0?-1:1,xx=p.x+(i===2?-.12:side*.83)*rad,yy=p.y+rad*(i===2?-.74:i===1?.35:.1),flicker=1+Math.sin(phase+i*2.1)*.16;
      c.save();c.translate(xx,yy);c.rotate(Math.sin(phase*.6+i)*.15);c.scale(.72,flicker);
      energy.flame(r,0,-rad*.3,rad*(i===2?.7:.9),rad*(i===2?1.1:1.45),r.time+i*.21,.98);c.restore();
    }
    for(let i=0;i<(r.vfxDense?1:2);i++){const rise=((r.time*1.2+i*.47)%1);sigil(r,'crit',p.x+Math.sin(phase*.4+i)*rad*.85,p.y-rad*.7-rise*rad,3*(1-rise),0,(1-rise)*.75);}
    c.restore();
  }
  require('./depth-art').status(r,e);
  return true;
}
function projectile(r,x,y,radius,build,time,options,nodes) {
  if(!active(r))return false;
  const c=r.ctx,loaded=!!options.loaded,strength=options.strength||0,dense=!loaded&&options.featured===false;
  c.save();c.translate(x,y);c.globalAlpha*=options.alpha===undefined?1:options.alpha;
  const elements=['fire','ice','wind','electric'].filter(id=>build[id]);
  if(options.velocity&&elements.length&&!dense){
    c.save();c.rotate(Math.atan2(options.velocity.y,options.velocity.x));c.globalAlpha*=.5;
    for(const [i,id]of elements.slice(0,r.vfxDense?1:2).entries())r.art.frame(c,'impacts',(id==='fire'?8:id==='ice'?16:id==='electric'?24:0)+1,-radius*2.2,(i-.5)*radius*.6,radius*7,radius*2.1);
    c.restore();
  }
  const count=loaded?10:dense?0:r.vfxDense?3:6,visible=nodes.slice(0,count);
  function orbit(front){for(const [i,n]of visible.entries()){
    const a=time*n.speed+n.phase,back=Math.sin(a)<0;if(back===front)continue;
    const rx=radius*(loaded?2.15:2.4)+(i%3)*(loaded?4:1.5),ry=rx*.48,px=Math.cos(a)*rx,py=Math.sin(a)*ry;
    const xx=px*Math.cos(n.tilt)-py*Math.sin(n.tilt),yy=px*Math.sin(n.tilt)+py*Math.cos(n.tilt),size=(loaded?10:6)+Math.min(3,n.level);
    sigil(r,n.id,xx,yy,size,a,back?.68:1);
  }}
  orbit(false);
  const body=options.meteor?'meteor':build.ninja?'ninja':build.mage?'mage':null;
  if(require('./depth-art').projectile(r,radius,build,time,options)){}
  else if(body)sigil(r,body,0,0,radius*(body==='meteor'?4.8:3),body==='ninja'?time*7:0);
  else require('./pellet').draw(r,0,0,radius,time,{loaded});
  if(dense)for(const [i,id]of elements.entries())sigil(r,id,(i-(elements.length-1)/2)*3,-radius*.7,4);
  orbit(true);
  if(loaded&&strength>.88){c.save();c.globalAlpha*=.3;r.line([[-radius-5,-5],[-radius-8,-8]],'#B66D3E',1.5);r.line([[radius+5,-5],[radius+8,-8]],'#B66D3E',1.5);c.restore();}
  c.restore();return true;
}
module.exports={active,sigil,balloon,impact,field,status,projectile,ghostPose,hasSigil};

const defs=require('../config/terminal-skills').entries;
function stamp(r,f,x,y,w,h=w,angle=0,alpha=1){const d=defs[f.id];if(!r.art?.ready(d.sheet))return;const c=r.ctx;c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;const frame=(d.row+(Math.floor(f.age*7)%2))*3+d.col;if(!require('./vfx-materials').draw(r,d.sheet,frame,0,0,w,h,{kind:'ultimate',time:f.age,progress:f.age/f.total,color:f.fusion==='firestorm'?'#ED8F43':require('../config/fusion-visuals')[f.fusion]?.color||d.color,strength:1}))r.art.frame(c,d.sheet,frame,0,0,w,h);c.restore();}
function draw(r,g,layer){for(const[,e]of g.world.query('terminalEffect')){const f=e.terminalEffect,d=defs[f.id],enter=Math.min(1,f.age/.3),fade=Math.min(1,f.life/.35),alpha=fade*(.6+.2*enter),radius=d.radius;
 if(layer==='back'){
  const projectile=['volley','lance','ricochet','comets','shadow','shards'].includes(d.mode),size=projectile?112:Math.min(300,radius*2.45);
  const angle=d.mode==='rings'?f.age*.4:d.mode==='loop'?-f.age*.5:Math.sin(f.age*3)*.025;
  stamp(r,f,e.position.x,e.position.y,size*(.65+.35*enter),size,angle,projectile?.3*fade:alpha);
  if(f.fusion==='firestorm'&&r.art.ready('fields'))r.art.frame(r.ctx,'fields',16+Math.floor(f.age*12)%8,e.position.x,e.position.y,120,170);
  else if(f.fusion)require('./fusion-art').sigil(r,f.fusion,e.position.x,e.position.y+radius*.5,52,f.age*.4,.65*fade);
 }else{
  for(const p of f.shots){const angle=Math.atan2(p.vy,p.vx)+(d.mode==='lance'?Math.PI/4:0),size=d.mode==='lance'?110:d.mode==='comets'?88:48;stamp(r,f,p.x,p.y,size,size,angle,.96*fade);}
  for(const l of f.links){const angle=Math.atan2(l.to.y-l.from.y,l.to.x-l.from.x),length=Math.hypot(l.to.x-l.from.x,l.to.y-l.from.y);stamp(r,f,(l.from.x+l.to.x)/2,(l.from.y+l.to.y)/2,Math.max(40,length),45,angle,Math.min(1,l.life/.15));}
  if(f.age<.9)r.text(d.name,195,90,16,'#F7E8BB','center',true);
 }
}}
module.exports={draw,stamp};



const motion=require('../game/home-performance'),fracture=require('../game/screen-fracture');
const layout={x:195,y:345,size:230};
function character(r,g){
 const c=r.ctx,p=motion.pose(r.time,g.homePerformance);
 c.save();
 // The aligned in-between cels carry all motion; do not float the whole picture.
 const sheet=r.art.ready('lobby_motion')?'lobby_motion':'lobby_mascot';
 require('./home-material').mascot(r,layout.x,layout.y,layout.size,sheet,p.attack||sheet==='lobby_motion'?p.index:0);
 c.restore();
 if(r.art.ready('lobby_motion')||r.art.state==='disabled')r.actions.push({action:'home-mascot',x:layout.x-98,y:layout.y-112,w:196,h:224});
}
function effects(r,g){
 const act=g.homePerformance;if(!act)return;
 const age=act.age,c=r.ctx,x=205,y=341;
 if(age>=motion.releaseAt&&age<motion.impactAt){
  const u=(age-motion.releaseAt)/(motion.impactAt-motion.releaseAt),perspective=1/(1-.95*u),size=Math.min(260,12*perspective);
  const sx=layout.x,sy=layout.y+8,px=sx+(x-sx)*u,py=sy+(y-sy)*u;
  c.save();c.translate(px,py);c.rotate(-.25+u*.65);
  if(u>.22){c.save();c.globalAlpha*=.16*(1-u);r.art.frame(c,'balloons',12,-size*.12,-size*.20,size*.76,size*.76);c.restore();}
  r.art.frame(c,'balloons',12,0,0,size,size);c.restore();
 }
 if(age<motion.impactAt)return;
 const hit=age-motion.impactAt,fade=Math.max(0,Math.min(1,(motion.endAt-age)/.65));
 c.save();c.translate(x,y);
 require('./screen-fracture').glass(r,fracture.contact+hit*1.7,fade*.95);
 if(hit<.22){
  c.save();c.globalAlpha*=1-hit/.22;
  r.art.frame(c,'impacts',Math.min(7,Math.floor(hit/.22*8)),0,0,52+hit*130,52+hit*130);c.restore();
 }
 c.restore();
 if(hit<.065){c.save();c.globalAlpha*=.075*(1-hit/.065);c.fillStyle='#FFF3D8';c.fillRect(0,-(r.height-844)/2,390,r.height);c.restore();}
}
module.exports={character,effects,layout};

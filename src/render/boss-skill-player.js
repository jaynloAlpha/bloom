// Boss skill art is sampled from image_gen cels. Paths below are UI only:
// health, wind-up countdowns and collision warnings, never skill illustrations.
const specs=require('../config/boss-skill-art');
const clamp=v=>Math.max(0,Math.min(1,v));
function cel(r,kind,index,x,y,w,h=w,alpha=1,angle=0){const spec=specs[kind];if(!spec||!r.art?.ready(spec.id))return false;const c=r.ctx;c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;if(!require('./vfx-materials').draw(r,spec.id,index,0,0,w,h,{kind:'boss',time:r.time||0,color:require('../config/boss-designs').designs[kind]?.color}))r.art.frame(c,spec.id,index,0,0,w,h);c.restore();return true;}
function row(e){return specs[e.boss.kind]?.moves[e.boss.encounter.move]??0;}
function keyframe(e){return require('../game/boss-acting').sample(e).frame;}
function propFrame(kind,p){const s=specs[kind];let n=s.parts[p.mechanic];
 if(kind==='trick-board'&&p.mechanic==='stone')n=(p.index||0)%2;
 if(kind==='carousel'&&p.mechanic==='horse')n=p.index===1?2:1;
 if(kind==='masked-capybara'&&p.mechanic==='mask'&&p.side)n=1;
 if(n===undefined)n=({lamb:2,coin:3,soldier:3,black:0,white:1,note:2,noteShield:2,stamp:1,coffee:1,mirror:3,steam:3,foam:3,record:1})[p.kind]??3;
 return 12+n;
}
function health(r,e,p,color='#E8C987'){const y=e.position.y+e.collider.radius+9,w=Math.max(24,e.collider.radius*1.5);r.line([[e.position.x-w/2,y],[e.position.x+w/2,y]],'#38322B',4);r.line([[e.position.x-w/2,y],[e.position.x-w/2+w*clamp(p.hp/p.maxHp),y]],color,2);}
function part(r,e,g){const p=e.stageProp;if(!p?.encounter)return false;const owner=g.world.get(p.source);if(!owner?.boss?.encounter)return true;if(p.threatFront)return front(r,e,g);
 const kind=owner.boss.kind,size=e.collider.radius*2.6;cel(r,kind,propFrame(kind,p),e.position.x,e.position.y,size,size,p.telegraph?.55:1,p.role==='mechanism'?0:Math.sin(p.age*3)*.08);
 if(p.flash>0)cel(r,kind,propFrame(kind,p),e.position.x,e.position.y,size,size,clamp(p.flash/.13)*.6);
 if(p.role==='mechanism')health(r,e,p);
 return true;
}
function front(r,e,g){const p=e.stageProp,h=g.world.get(p.hazard)?.stageHazard,owner=g.world.get(p.source);if(!h||h.cancelled||!owner)return true;const live=h.age>=h.warning,spread=clamp((h.age-h.warning)/.22),w=live?Math.max(42,Math.min(310,h.width)*(.3+.7*spread)):34+clamp(h.age/h.warning)*12,spec=specs[owner.boss.kind],n=spec.waveTiles?Math.max(1,Math.ceil(w/95)):1,size=w/n+20;
 if(owner.boss.kind==='giraffe'&&h.kind==='neck-thrust'){const c=r.ctx;c.save();c.globalAlpha*=live?1:.6;r.art.frame(c,'impacts',Math.floor(p.age*12)%8,e.position.x,e.position.y,w+18,live?75:42);c.restore();health(r,e,p);return true;}
 // The moving, destructible wave body is in the actual hazard position. Each
 // tile is a painted release/overshoot cel, with a central target HP cue.
 for(let i=0;i<n;i++)cel(r,owner.boss.kind,spec.wave+(owner.boss.kind==='trick-board'?i%2:0),e.position.x+(i-(n-1)/2)*w/n,e.position.y,size,Math.min(110,size),live?1:.43);
 health(r,e,p);return true;
}
function response(r,e,a){const u=clamp(a.age/a.total);if(u>=1)return;const c=r.ctx;c.save();c.globalAlpha*=1-u;r.art.frame(c,'utility',4+Math.min(3,Math.floor(u*4)),a.position.x,a.position.y,34+u*30,34+u*30);c.restore();}
function hazard(r,a,g){const h=a.stageHazard;if(!h.encounter)return false;const f=g.world.get(h.front);if(!f)return true;const w=Math.min(310,h.width),y=g.layout.dangerY-4;r.ctx.save();r.ctx.globalAlpha*=h.age<h.warning?.4:.6;r.line([[Math.max(25,f.position.x-w/2),y],[Math.min(365,f.position.x+w/2),y]],h.color,3);r.ctx.restore();return true;}
function scenery(r,g){for(const[,e]of g.world.query('boss')){const s=e.boss.encounter;if(!s||s.version===37)continue;if(['loofah-granny','masked-capybara','barista','zipper-bun'].includes(e.boss.kind)&&s.stage==='active'){const x=e.position.x,y=e.position.y-78;r.line([[x-34,y],[x+34,y]],'#38322B',7);r.line([[x-33,y-1],[x-33+66*clamp(s.gauge||0),y-1]],'#D6AE68',4);}}}
module.exports={cel,row,keyframe,propFrame,part,front,response,hazard,scenery};



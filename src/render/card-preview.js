// Read-only visual fixtures. Never insert an entity, sample RNG, consume a
// card, emit sounds or call gameplay step/cast before the release threshold.
const kinds=require('../config/card-presentations'),fx=require('./active-card-fx');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function entity(kind,x,y,data={}){return{position:{x,y},activeEffect:{kind,age:.7,life:3,total:4,hit:new Set(),visits:new Map(),marks:[],radius:118,swarm:[],...data}};}
function plan(g,id,x,y){const mode=kinds[id]?.mode;if(!mode)return null;const cy=(64+g.layout.dangerY)/2,ground=g.layout.dangerY-30;
 const result={mode,anchor:{x,y},effects:[]};if(mode!=='effect')return result;
 if(require('../game/card-expansion').formations.has(id)){result.anchor={x:195,y:cy};result.effects=[entity(id,195,cy,{radius:id==='stone-prison'?106:118})];}
 else if(id==='black-hole'){result.anchor={x:195,y:cy};result.effects=[entity(id,195,cy,{age:.5})];}
 else if(id==='ninja-pair'){result.anchor={x:195,y:ground};result.effects=[entity(id,125,ground),entity(id,265,ground,{side:1})];}
 else if(id==='thorn-twins'){result.anchor={x:195,y:ground};result.effects=[entity(id,103,ground-2),entity(id,287,ground-2,{side:1})];}
 else if(id==='frost-haven'){result.anchor={x:g.slingX,y:g.layout.slingY};result.effects=[entity(id,result.anchor.x,result.anchor.y,{radius:92})];}
 else if(id==='hammer-fall'){result.anchor={x:clamp(x,86,304),y:clamp(y,140,g.layout.dangerY-84)};result.effects=[entity(id,result.anchor.x,result.anchor.y,{age:.22,width:156,height:136})];}
 else if(id==='absolute-winter'){result.anchor={x:195,y:cy};result.effects=[entity('winter',195,cy,{age:.12,total:.6,life:.5})];}
 else if(id==='sword-rain'){result.anchor={x:195,y:cy};result.effects=[entity(id,195,cy,{age:.23,total:.72})];}
 else if(id==='thorn-root'){result.anchor={x:clamp(x,65,325),y:g.layout.slingY};result.effects=[entity(id,result.anchor.x,result.anchor.y,{width:130})];}
 else if(id==='trick-clown'){result.anchor={x:clamp(x,52,338),y:clamp(y,100,g.layout.dangerY-70)};result.effects=[{...entity(id,result.anchor.x,result.anchor.y),decoy:{hits:0}}];}
 else {const low=id==='hurricane'?97.5:id==='wind-cut'?33:id==='echo-thunder'?30:39,xx=id==='ice-plow'?195:clamp(x,low,390-low),yy=clamp(y-40,160,g.layout.dangerY-50);result.anchor={x:xx,y:yy};result.effects=[entity(id,xx,yy,{width:id==='hurricane'?195:id==='ice-plow'?390:78,...(id==='bounce-bomb'?{motion:{sx:1,sy:1,hop:0,local:0,angle:0,baseY:yy,lift:0}}:{}),...(id==='echo-thunder'?{age:.08}: {})})];}
 return result;
}
function ammunition(r,g,id,pouch){const c=r.ctx;
 if(id==='bomb-volley'){for(let i=0;i<5;i++)r.art.frame(c,'card_fx',24+(i%4),pouch.x+(i-2)*27,pouch.y-20-Math.sin(i/4*Math.PI)*18,34,34);return;}
 if(['frost-volley','glacial-arrow','magma-trail'].includes(id)){const count=id==='frost-volley'?5:1;for(let i=0;i<count;i++){const angle=(i-(count-1)/2)*.17;require('./card-expansion-fx').projectile(r,{position:{x:pouch.x+(i-(count-1)/2)*17,y:pouch.y-(id==='glacial-arrow'?99:30)},velocity:{x:Math.sin(angle),y:-Math.cos(angle)},appearance:{spell:id},projectile:{age:.5}});}return;}
 // The loaded shot acquires a visible wake, without arming the actual attack.
 require('./pellet').draw(r,pouch.x,pouch.y,13);const e=entity('shock-trail',pouch.x,pouch.y,{points:Array.from({length:12},(_,i)=>({x:pouch.x+Math.sin(i*.6)*7,y:pouch.y-i*9}))});
 const fake=Object.create(g);fake.world={query:t=>t==='activeEffect'?[[0,e]]:[]};fx.effects(r,fake,'back');fx.effects(r,fake,'front');
}
function draw(r,g,id,x,y,morph){const p=plan(g,id,x,y);if(!p||morph<=0)return false;const c=r.ctx;
 const fake=Object.create(g);fake.world={query:type=>type==='activeEffect'?p.effects.map((e,i)=>[i,e]):g.world.query(type),get:key=>g.world.get(key)};
 c.save();c.globalAlpha*=morph*.78;const isLocal=p.mode==='effect'&&id!=='absolute-winter'&&id!=='sword-rain';
 if(isLocal){c.translate((x-p.anchor.x)*(1-morph),(y-p.anchor.y)*(1-morph));c.translate(p.anchor.x,p.anchor.y);c.scale(.55+.45*morph,.55+.45*morph);c.translate(-p.anchor.x,-p.anchor.y);}
 const old=r.cardPreview;r.cardPreview=true;
 try{if(p.mode==='buff'){fake.run={...g.run,active:{...g.run.active,invulnerable:5}};fake.aim=null;require('./invincible').draw(r,fake);}
 else if(p.mode==='next'){const pouch=require('./painted-sling').slingPose(g,r.time,(r.viewport?.safe.bottom||0)/(r.scale||1)).pouch;ammunition(r,g,id,pouch);}
 else{fx.effects(r,fake,'back');fx.effects(r,fake,'front');}}
 finally{r.cardPreview=old;c.restore();}
 return true;
}
module.exports={has:id=>!!kinds[id],plan,draw};

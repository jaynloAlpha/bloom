// All relic props, projectiles, rails and gold-balloon silhouettes are generated
// complete raster cels. Code supplies transforms and ordinary numeric HUD only.
const K=require('../game/special-relics');
function cel(r,n,x,y,w,h=w,angle=0,alpha=1,pivot){if(!r.art?.ready('relic_stage'))return false;const c=r.ctx;c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;r.art.frame(c,'relic_stage',n,0,0,w,h,pivot);c.restore();return true;}
function balloon(r,e){const b=e.balloon;if(b.cashier){const a=b.cashier,n=a.accepted?8+Math.min(3,1+Math.floor(a.age*4)%3):8;cel(r,n,e.position.x,e.position.y,82);if(!a.accepted){require('./economy').coin(r,e.position.x-15,e.position.y+48,15);r.text('+'+require('../config/special-relics').reward(r.sceneGame.run,'cashier'),e.position.x+5,e.position.y+48,12,'#F7D68B','left',true);}return true;}
 if(!b.coinSurprise)return false;const n=b.shellFlash>0||b.hp<b.maxHp*.55?29:e.position.y<150?30:28;cel(r,n,e.position.x,e.position.y,95,95,Math.sin(b.age*2)*.045,1,{x:.5,y:.37});const y=e.position.y+33;r.line([[e.position.x-24,y],[e.position.x+24,y]],'#342D24',5);r.line([[e.position.x-24,y],[e.position.x-24+48*Math.max(0,b.hp/b.maxHp),y]],'#EFC958',2.6);return true;
}
function projectile(r,e){const form=e.appearance?.relicForm;if(!form||!r.art?.ready('relic_stage'))return false;const p=e.projectile,a=Math.atan2(e.velocity.y,e.velocity.x)+Math.PI/2,n=form==='needle'?14:form==='return'?20:12;cel(r,n,e.position.x,e.position.y,form==='needle'?31:34,form==='needle'?54:34,a);if(form==='note')cel(r,27,e.position.x,e.position.y,39,39,p.age*2,.75);return true;}
function loaded(r,g,x,y,radius,strength){if(!r.art?.ready('relic_stage'))return false;const k=K.kind(g),s=g.run.specialRelic;if(k==='pouch'){const n=strength>=.85?14:12;cel(r,n,x,y,radius*3,radius*(n===14?4:3));return true;}if(k==='orbit'&&g.relicGesture?.circle&&g.run.time>=(s?.orbitAt||0)){cel(r,18,x,y,66,52,Math.atan2(-g.aim.y,-g.aim.x)+Math.PI/2,1,{x:.5,y:.78});return true;}if(k==='glove'&&s?.readyCatch){cel(r,20,x,y,radius*3);return true;}return false;}
function orbitGuide(r,g){const a=g.relicGesture,q=a?.guide;if(!g.aim||!q||a.circle)return;const c=r.ctx,ready=g.run.time>=(g.run.specialRelic?.orbitAt||0);c.save();c.globalAlpha*=ready?.8:.3;
 for(let i=0;i<q.points.length;i++){const p=q.points[i],done=i<q.visited.length;r.circle(p.x,p.y,5,'#352D26');r.circle(p.x,p.y,3.5,done?'#EAB846':'#D2C3A3');}
 const points=q.samples.filter((_,i)=>i%Math.max(1,Math.ceil(q.samples.length/40))===0).map(p=>[p.x,p.y]);if(points.length>1){r.line(points,'#352D2666',4);r.line(points,'#F1D49BAA',1.5);}r.circle(q.last.x,q.last.y,4,'#F5DE95');c.restore();}
function back(r,g){const groups=new Map();for(const[,e]of g.world.query('balloon'))if(e.balloon.relicTrain){const t=e.balloon.relicTrain,list=groups.get(t.group)||[];list.push(e);groups.set(t.group,list);}for(const list of groups.values()){list.sort((a,b)=>a.position.y-b.position.y);for(let i=1;i<list.length;i++){const a=list[i-1].position,b=list[i].position,dx=b.x-a.x,dy=b.y-a.y;cel(r,5,(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(dx,dy)+8,17,Math.atan2(dy,dx));}for(const e of list)cel(r,4,e.position.x+e.collider.radius*.6,e.position.y-8,24);}}
function front(r,g){for(const[,e]of g.world.query('relicReturn')){const a=e.relicReturn,u=Math.min(1,a.age/a.flight),q=u*u*(3-2*u),pose=require('./painted-sling').slingPose(g,r.time,(r.viewport?.safe.bottom||0)/(r.scale||1)),x=a.from.x+(pose.rest.x-a.from.x)*q+Math.sin(u*Math.PI)*45,y=a.from.y+(pose.rest.y-8-a.from.y)*q;cel(r,a.age<a.flight?20:21,x,y,a.age<a.flight?38:51,38);}
 const s=g.run.specialRelic,k=K.kind(g);if(!k)return;const x=335,y=Math.min(g.layout.slingY-85,r.height-135);let frame=k==='gramophone'?(s?.show>g.run.time?2:s?.record?1:0):k==='train'?4:k==='cashier'?8:k==='pouch'?g.pullStrength()>=.85?14:12:k==='orbit'?16+Math.floor(g.run.time*5)%2:k==='glove'?s?.gloveThrowUntil>g.run.time?23:s?.readyCatch?22:21:24+Math.min(2,Math.floor(((g.run.fullChargeTime||0)%1.1)/1.1*3));
 cel(r,frame,x,y,58,58,k==='orbit'?Math.sin(g.run.time)*.06:0);
 if(k==='gramophone'&&s?.record)r.text(Math.min(3,Math.floor(s.record.progress/2))+'/3',x,y+35,11,'#EED39C','center',true);
 if(k==='orbit'&&s?.orbitAt>g.run.time)r.text(Math.ceil(s.orbitAt-g.run.time),x,y+35,11,'#EED39C','center',true);
 if(k==='metronome'&&g.aim&&g.pullStrength()>=.85){const phase=(g.run.fullChargeTime||0)%1.1;if(phase>=.08&&phase<=.46)cel(r,27,x,y,75,75,g.run.time*.8);}
 if(s?.note?.until>g.run.time)cel(r,27,s.note.x,s.note.y,110,110,g.run.time,.6);
 if(k==='orbit')orbitGuide(r,g);
}
module.exports={cel,balloon,projectile,loaded,back,front};


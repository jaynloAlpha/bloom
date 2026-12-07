const cfg=require('../config/active-cards'),theme=require('../config/theme'),fx=require('./active-card-fx');
function poses(game,bottomInset=0){
 const hand=game.run.active.hand,n=hand.length,w=96,h=156,edge=game.layout.height+bottomInset;
 return hand.map((card,i)=>{const u=require('./vfx-shapes').smooth(Math.min(1,card.age/.42)),origin=card.origin||{x:355,y:game.layout.height-170},a=(i-(n-1)/2)*.25,tx=195+(i-(n-1)/2)*43,ty=edge+h/6+Math.abs(a)*4;
 return{card,x:origin.x+(tx-origin.x)*u,y:origin.y+(ty-origin.y)*u-Math.sin(u*Math.PI)*24,angle:a*u,w:w*(.55+.45*u),h:h*(.55+.45*u)};});
}
function visiblePolygon(x,y,w,h,angle,bottom){const co=Math.cos(angle),si=Math.sin(angle),p=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([a,b])=>({x:x+a*co-b*si,y:y+a*si+b*co})),out=[];
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],ai=a.y<=bottom,bi=b.y<=bottom;if(ai)out.push(a);if(ai!==bi){const u=(bottom-a.y)/(b.y-a.y);out.push({x:a.x+(b.x-a.x)*u,y:bottom});}}return out;}
function hot(r,uid,x,y,w,h,angle=0){const bottom=r.height+(r.viewport?.safe.bottom||0)/(r.scale||1),polygon=visiblePolygon(x,y,w,h,angle,bottom);if(polygon.length<3)return;const xs=polygon.map(p=>p.x),ys=polygon.map(p=>p.y),left=Math.min(...xs),top=Math.min(...ys);r.actions.unshift({action:'active:'+uid,x:left,y:top,w:Math.max(...xs)-left,h:Math.max(...ys)-top,polygon});}
function paint(r,card,x,y,w,h,angle=0,selected=false){
 const c=r.ctx,spec=cfg.byId(card.id);c.save();c.translate(x,y);c.rotate(angle);
 r.box(-w/2+3,-h/2+5,w,h,7,'#3B302CBB',null);
 if(selected){c.save();c.globalAlpha*=.22;r.box(-w/2-5,-h/2-5,w+10,h+10,10,spec.color,null);c.restore();}
 r.box(-w/2,-h/2,w,h,7,'#F4E5C3','#544032');
 r.box(-w/2+4,-h/2+4,w-8,h-8,4,null,spec.color);
 c.save();c.translate(0,-h*.09);c.rotate(spec.iconAngle||0);r.art.frame(c,spec.sheet||'card_art',spec.icon,0,0,w*.9*(spec.iconAspect||1),w*.9);c.restore();
 r.text(spec.name,0,h*.27,w>100?16:9,'#493A30','center',true);
 if(w>100){
  const lines=spec.description.split(' · ').flatMap(line=>line.match(/.{1,12}/g)||[]);lines.forEach((line,i)=>r.text(line,0,h*.34+i*14,10,'#65523D','center'));
  // Card color and art communicate quality without printed rarity labels.
 }
 c.restore();
}
function hand(r,game){
 const a=game.run.active;if(!a.hand.length&&!a.notice&&!a.invulnerable&&!a.nextWake&&!a.nextShot&&!a.queue?.length&&!a.fervor)return;
 const c=r.ctx,layout=poses(game,(r.viewport?.safe.bottom||0)/(r.scale||1));
 for(const p of layout){
  const selected=a.selection===p.card.uid;
  if(selected)continue;
  const y=p.y;
  c.save();c.globalAlpha*=.72;if(require('../game/active-cards').reason(game,cfg.byId(p.card.id)))c.globalAlpha*=.68;paint(r,p.card,p.x,y,p.w,p.h,p.angle);c.restore();
  if(game.mode==='running')hot(r,p.card.uid,p.x,p.y,p.w,p.h,p.angle);
 }
 const selected=a.hand.find(card=>card.uid===a.selection);
 if(selected){
  const d=a.drag,up=d?Math.max(0,d.startY-d.y):0,valid=up>=96,held=(a.pickAge||0)>=.32,origin=layout.find(p=>p.card.uid===selected.uid)||{x:195,y:r.height-72};
  const lift=1-Math.pow(1-Math.min(1,Math.max(0,(a.pickAge-.32)/.16)),3),x=d?.moved?d.x:origin.x+(195-origin.x)*lift,y=d?.moved?d.y-38:origin.y+((game.layout.slingY-135)-origin.y)*lift;
  const preview=require('./card-preview'),tangible=preview.has(selected.id),morph=tangible?Math.max(0,Math.min(1,(up-55)/35)):0;
  if(held||d?.moved){
   c.save();c.globalAlpha*=.12;r.circle(x,y,76,'#E5CC85');c.restore();
   if(valid){c.save();c.setLineDash([4,7]);r.line([[d.x,80],[d.x,game.layout.dangerY]],'#C5A65F',1.6);c.setLineDash([]);c.restore();}
  }
  c.save();c.globalAlpha*=1-morph;paint(r,selected,x,y,(origin.w||96)+(150-(origin.w||96))*lift,(origin.h||156)+(224-(origin.h||156))*lift,d?.moved?0:(origin.angle||0)*(1-lift),held);c.restore();
  if(morph>0)preview.draw(r,game,selected.id,x,y,morph);
  if(held||d?.moved){const reason=require('../game/active-cards').reason(game,cfg.byId(selected.id)),next=require('../config/card-presentations')[selected.id]?.mode==='next';r.text(reason?reason+' · 下拉收回':valid?(next?'松手装填':tangible?'松手召唤':'松手释放')+' · 下拉收回':'向上推出 · 下拉收回',195,Math.min(r.height-155,y+126),11,theme.paper,'center',true);}
 }
 const reserve=a.reserve.reduce((n,card)=>n+card.count,0);

 if(reserve){r.box(356,r.height-126,28,20,7,'#D5BA78');r.text('+'+reserve,370,r.height-116,10,'#47382D','center',true);}
 if(a.invulnerable>0){require('./invincible').draw(r,game);const p=require('./painted-sling').slingPose(game,r.time,(r.viewport?.safe.bottom||0)/(r.scale||1));r.text('不败 · '+a.invulnerable.toFixed(1)+'s',game.slingX,p.pouch.y-119,13,'#765126','center',true);}
 if(a.fervor>0)r.text('×2  '+a.fervor.toFixed(1)+'s',game.slingX,game.layout.slingY-91,11,'#C56F39','center',true);
 for(const[i,q]of (a.queue||[]).slice(0,5).entries()){const y=game.layout.height-166-i*25;r.box(345,y,33,23,5,'#F3DFB3','#705534');const spec=cfg.byId(q.item.id);r.art.frame(c,spec.sheet||'card_art',spec.icon,361,y+11,20,20);r.text(i+1,342,y+12,9,theme.paper,'right',true);}
 if(a.nextWake){r.art.frame(c,'card_art',2,game.slingX-27,game.layout.slingY-35,29,29);}
 if(a.nextShot){const spec=cfg.byId(a.nextShot);r.art.frame(c,spec.sheet||'card_art',spec.icon,game.slingX+30,game.layout.slingY-35,31,31);}
 fx.notice(r,game);
}
module.exports={poses,hand,effects:fx.effects,paint,visiblePolygon};

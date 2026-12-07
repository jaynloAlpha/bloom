const { segmentCircle } = require('../core/math');
const illustrations = require('../config/illustrations');
function capy(b) { return !b.kind || b.kind === 'masked-capybara'; }
function inhaling(b) { return capy(b) && (b.phase === 'inhale' || b.phase === 'tell' && b.turn % 3 === 0); }
function capybaraPose(b){
  const t=b.age||0,tell=b.phase==='tell',next=b.turn%3,inhale=b.phase==='inhale'||b.suctionTail>0||tell&&next===0;
  const guard=b.shield||b.encounter&&b.phase==='guard'||tell&&next===2,blow=b.phase==='blow'||tell&&next===1,cycle=Math.floor(t*10);
  let index=inhale?13+cycle%2:guard?8+cycle%4:blow?4+cycle%4:[0,1,2,3,2,1][cycle%6];
  if(b.encounter?.move){const s=b.encounter,a=require('./boss-acting').sample({boss:b}),f=a.frame,settled=a.settled||s.stage==='recover'&&s.clock/(s.phaseTotal||1)>.82;index=settled?[0,1,2,3,2,1][Math.floor(t*6)%6]:({inhale:12,guard:8,blow:4}[s.move]||0)+f;}
  const spring=b.springTime<.65?Math.exp(-b.springTime*7)*Math.sin(b.springTime*28)*.08:0;
  const breath=1+Math.sin(t*2.6)*.018+spring;
  return{index,inhale,guard,blow,tell,angle:.9+Math.sin(t*1.25)*.04,sx:breath,sy:1/breath};
}
let giraffeExtents;
function giraffePlacement(layout) {
  // Use the painted extents of both atlases, including the upward spin. A fixed
  // old radius lets the new head enter the HUD even when the body is smaller.
  const top=88,reserve=160,width=require('./giraffe-performance').width;
  if(!giraffeExtents){let up=0,down=0;for(const spec of[illustrations.giraffe_acting,illustrations.giraffe_spin])for(const f of spec.frames){const factor=width/spec.frameWidth;up=Math.max(up,f.rect.h*f.pivot.y*factor);down=Math.max(down,f.rect.h*(1-f.pivot.y)*factor);}giraffeExtents={up,down};}
  const {up,down}=giraffeExtents;
  const scale=Math.min(.68,Math.max(.24,(layout.dangerY-top-reserve)/(up+down)));
  return {scale,y:top+up*scale};
}
function giraffeFrame(b) {
  const acting=require('./giraffe-performance').frame(b);if(acting!==null)return{sheet:'giraffe_acting',index:acting};
  const age = b.age || 0;
  if (b.phase === 'neck-spin') {
    const angle = b.encounter?.version===37?Math.PI/2+b.encounter.clock*3.2:b.neckAngle??Math.PI/2;
    return { sheet: 'giraffe_spin', index: Math.floor(((angle - Math.PI / 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) * 16) };
  }
  if (b.neckRelax > 0) return { sheet: 'giraffe_spin', index: 0 };
  if (b.phase === 'leaf-breath') return { sheet: 'giraffe_acting', index: 12+[0,1,2,3,2,1][Math.floor(age*10)%6] };
  if (b.phase === 'juggle') return { sheet: 'giraffe_acting', index: 8+Math.floor(age*10)%4 };
  return { sheet: 'giraffe_acting', index: Math.floor(age * 6) % 4 };
}
function giraffePose(e) {
  const f = giraffeFrame(e.boss), m = illustrations[f.sheet] || illustrations.giraffe_idle;
  const data = m.frames[f.index], width=require('./giraffe-performance').width*(e.boss.artScale||1),scale=width/m.frameWidth;
  return { ...f, width, scale, head: { x: data.head.x * scale, y: data.head.y * scale }, neck:data.neck, mouth:data.mouth?{x:data.mouth.x*scale,y:data.mouth.y*scale}:null };
}
function neckPoints(e) {
  const p = giraffePose(e);
  return p.neck.map(n=>({x:e.position.x+n.x*p.scale,y:e.position.y+n.y*p.scale}));
}
function head(e) { const points = neckPoints(e); return points[points.length - 1]; }
function headAngle(e) {
  const p = giraffePose(e); return Math.atan2(p.head.y, p.head.x) - Math.PI / 2;
}
function headOffset(e, x, y) { const h = head(e), a = headAngle(e); return { x: h.x + x * Math.cos(a) - y * Math.sin(a), y: h.y + x * Math.sin(a) + y * Math.cos(a) }; }
function mouth(e) {
  if(e.boss.kind==='giraffe'){const p=giraffePose(e);if(p.mouth)return{x:e.position.x+p.mouth.x,y:e.position.y+p.mouth.y};}
  if(require('./festival-director').spec(e.boss.kind))return{x:e.position.x,y:e.position.y+52};
  if(capy(e.boss)){
    const p=capybaraPose(e.boss),data=illustrations.capybara.frames[p.index].mouth||{x:31,y:4},x=data.x*p.sx,y=data.y*p.sy;
    return{x:e.position.x+x*Math.cos(p.angle)-y*Math.sin(p.angle),y:e.position.y+x*Math.sin(p.angle)+y*Math.cos(p.angle)};
  }
  if(e.boss.kind==='swimming-bear')return{x:e.position.x+30*(e.boss.artScale||1),y:e.position.y+55*(e.boss.artScale||1)};
  if(e.boss.kind==='bat')return{x:e.position.x,y:e.position.y+48};
  if(e.boss.kind==='carousel')return{x:e.position.x,y:e.position.y+50};
  const h = head(e), s = e.boss.artScale || 1; return { x: h.x + 8 * s, y: h.y + 4 * s };
}
const contactCache=new WeakMap();
function contactZones(e) {
  const key=e.boss?[e.position.x,e.position.y,e.boss.kind,e.boss.phase,e.boss.neckAngle,e.boss.spinPreviousAngle,e.boss.artScale,e.boss.skillAge,e.boss.age,e.boss.shield,e.boss.neckRelax,e.boss.encounter?.stage,e.boss.encounter?.clock].join('|'):null;
  const cached=e.boss&&contactCache.get(e);if(cached?.key===key)return cached.zones;
  const giraffe = e.boss && e.boss.kind==='giraffe';
  const scale = e.boss && e.boss.artScale || 1;
  let zones = [{ position: e.position, radius: giraffe ? 16 * scale : e.boss && e.boss.shield ? 61 : e.collider.radius, part: 'body' }];
  if(e.balloon)zones=require('./enemy-shapes').shape(e).zones.map(([x,y,r])=>({position:{x:e.position.x+x*e.collider.radius,y:e.position.y+y*e.collider.radius},radius:r*e.collider.radius,part:'body'}));
  if (giraffe) {
    const neck = neckPoints(e);
    neck.forEach(p => zones.push({ position: p, radius: 6 * scale, part: 'neck' }));
    zones.push({ position: neck[neck.length - 1], radius: 23 * scale, part: 'head' });
    if(e.boss.phase==='neck-spin'&&Number.isFinite(e.boss.spinPreviousAngle)){
      const delta=(e.boss.neckAngle||0)-e.boss.spinPreviousAngle,steps=Math.min(32,Math.ceil(Math.abs(delta)/.1));
      for(let i=0;i<steps;i++){
        const angle=e.boss.spinPreviousAngle+delta*i/steps;
        const swept=neckPoints({...e,boss:{...e.boss,neckAngle:angle}});
        swept.slice(3).forEach((p,j)=>zones.push({position:p,radius:(j===13?23:7)*scale,part:j===13?'head':'neck'}));
      }
    }
  }
  if(e.boss?.kind==='swimming-bear'){
    const pose=require('./bear-director').bearPose(e);
    zones=[{position:e.position,radius:53*scale,part:'body'},{position:pose.head,radius:29*scale,part:'body'}];
    if(pose.active)zones.unshift({position:pose.paw,radius:pose.paw.radius,part:'paw'});
  }
  if(e.boss?.kind==='bat')zones=[{position:{x:e.position.x,y:e.position.y-8},radius:35,part:'body'},{position:{x:e.position.x,y:e.position.y+40},radius:28,part:'head'}];
  if(e.boss?.kind==='carousel')zones=[{position:e.position,radius:54,part:'body'},...[-1,1].map(side=>({position:{x:e.position.x+side*68,y:e.position.y+10},radius:25,part:'horse'}))];
  if(e.boss)contactCache.set(e,{key,zones});
  return zones;
}
function contact(e,from,to,projectileRadius){
  const zones=contactZones(e);
  let nearest = null;
  for (const zone of zones) { const t = segmentCircle(from, to, zone.position, zone.radius + projectileRadius);if(t!==null&&zone.part==='paw')return{t,part:'paw'}; if (t !== null && (!nearest || t < nearest.t)) nearest = { t, part: zone.part }; }
  return nearest;
}
module.exports = { capy, inhaling, neckPoints, head, headAngle, mouth, contact, giraffeFrame, giraffePose, giraffePlacement, capybaraPose };


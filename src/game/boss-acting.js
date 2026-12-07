// One actor performance, sampled by both rendering and projectile launch.
// Cues are written only by the simulation. Sampling never changes the encounter.
const clamp=v=>Math.max(0,Math.min(1,v));
function cue(e,delay=0){const s=e.boss.encounter;if(!s)return;const at=e.boss.age+delay,a=s.actingCues||(s.actingCues=[]);if(!a.some(c=>c.move===s.move&&Math.abs(c.at-at)<.005))a.push({at,move:s.move});a.sort((a,b)=>a.at-b.at);while(a.length>12)a.shift();}
function sample(e){const b=e.boss,s=b.encounter;if(!s)return{frame:0,anticipation:0,recoil:0};const matched=require('../config/boss-action-timing').sample(b,s);if(matched)return matched;const u=clamp(s.clock/(s.phaseTotal||1));let past=null,future=null,hasCue=false;for(const c of s.actingCues||[]){if(c.move!==s.move)continue;hasCue=true;if(c.at<=b.age+.00001)past=c;else if(!future)future=c;}
 const age=past?b.age-past.at:hasCue||!Number.isFinite(s.lastAttack)?Infinity:b.age-s.lastAttack;let frame=0,anticipation=0,recoil=0;
 if(s.stage==='tell'){anticipation=u;frame=u<.35?0:1;}
 else if(s.stage==='transform')frame=Math.min(3,Math.floor(u*4));
 else if(s.stage==='recover'){frame=u<.55?3:u<.82?1:0;recoil=(1-u)*.18;}
 else if(s.stage==='active'){
  const until=Math.min(future?future.at-b.age:Infinity,s.nextBeat!=null?Math.max(0,s.nextBeat-s.clock):Infinity);
  if(age>=0&&age<.18){frame=2;recoil=1-clamp(age/.35);}
  else if(age>=.18&&age<.5){frame=3;recoil=1-clamp(age/.5);}
  else if(until<.35){frame=1;anticipation=1-clamp(until/.35);}
  else frame=Number.isFinite(age)?3:0;
 }
 else frame=[0,1,2,3,2,1][Math.floor((b.age||0)*6)%6];
 return{frame,anticipation,recoil,beatAge:age};
}
function transform(e){const b=e.boss,s=b.encounter,a=sample(e),pre=a.anticipation,kick=a.recoil;let sx=1-pre*.09+kick*.12,sy=1+pre*.07-kick*.09,angle=0;
 if(b.kind==='barista')angle=s.stage==='tell'?-.1*pre:s.move==='turn'&&!s.flags?.filter?-.09:.025;
 if(b.kind==='loofah-granny'){sx+=(s.pressure||0)*.07;sy-=(s.pressure||0)*.04;angle=Math.sin(b.age*18)*(s.pressure||0)*.018;}
 if(b.kind==='elegant-penguin')angle=s.move==='stagefall'?.18*Math.sin(s.clock*4):Math.sin(s.clock*4.5)*.09;
 if(b.kind==='roaring-sword'){sy+=pre*.06+kick*.08;angle=s.move==='cable'?Math.sin(s.clock*4)*.08:0;}
 if(b.kind==='vintage-car')angle=Math.max(-1,Math.min(1,(s.carVx||0)/160))*.13+(s.stall>0?Math.sin(b.age*22)*.02:0);
 if(b.kind==='city-bus')angle=Math.sin(s.clock*3)*.035;
 if(s.stage==='transform'){const u=clamp(s.clock/(s.phaseTotal||1)),q=Math.sin(u*Math.PI);sx+=q*.13;sy-=q*.10;angle+=Math.sin(u*12)*.045;}
 return{sx,sy,angle};
}
function actor(e){
 const b=e.boss,kind=b.kind,s=b.encounter,G=require('./boss-geometry');
 if(kind==='masked-capybara'){const p=G.capybaraPose(b);return{sheet:'capybara',index:p.index,width:150,angle:p.angle,sx:p.sx,sy:p.sy};}
 if(kind==='giraffe'){const p=G.giraffePose(e);return{sheet:p.sheet,index:p.index,width:p.width,angle:0,sx:1,sy:1};}
 if(kind==='swimming-bear'){const p=require('./bear-director').bearPose(e);return{sheet:'bear',index:p.index,width:p.width,angle:p.angle,sx:1,sy:1};}
 if(kind==='bat'){const p=require('./bat-director').batPose(b),breath=Math.sin((b.age||0)*2.5)*.018;return{sheet:'bat',index:p.index,width:p.width,angle:p.angle,sx:1+breath,sy:1-breath};}
 if(kind==='carousel'){const p=require('./carousel-director').pose(b),enter=b.phase==='enter'?Math.min(1,(b.age||0)/1.4):1;return{sheet:'carousel',index:p.index,width:238,angle:p.angle,sx:.82+.18*enter,sy:.82+.18*enter,dy:-(1-enter)*80};}
 const c=require('../config/festival-bosses').find(c=>c.id===kind);if(!c||!s)return null;
 const index=c.skills.findIndex(a=>a.id===s.move),authored=kind==='loofah-granny'?{ladle:1,steam:5}[s.move]:null,row=s.stage==='transform'||s.phaseTwo&&kind!=='barista'?5:authored??(index<0?0:index+1),settled=sample(e).settled||s.stage==='recover'&&s.clock/(s.phaseTotal||1)>.82;
 return{sheet:c.sheet,index:(settled&&!s.phaseTwo?0:row)*4+sample(e).frame,width:c.artSize*1.18,...transform(e)};
}
function localPoint(e,x,y,p){const xx=x*(p.sx??1),yy=y*(p.sy??1),a=p.angle||0;return{x:e.position.x+xx*Math.cos(a)-yy*Math.sin(a),y:e.position.y+(p.dy||0)+xx*Math.sin(a)+yy*Math.cos(a)};}
function emission(e,options={}){
 const b=e.boss,s=b.encounter,kind=b.kind,G=require('./boss-geometry'),p=actor(e),slot=options.slot||0;
 if(!p)return{...G.mouth(e),dx:0,dy:1};
 let point,direction=[0,1];
 if(kind==='masked-capybara'){
  const f=require('../config/illustrations').capybara.frames[p.index],m=f.mouth;
  // The mask gesture emits from its eye openings, not an invisible covered mouth.
  const x=m.x+(s?.move==='guard'?(slot%2?7:-7):0),y=m.y+(s?.move==='guard'?-11:0);
  point=localPoint(e,x,y,p);direction=[1,0];
 }else if(kind==='giraffe'){
  point=G.mouth(e);const h=G.head(e);direction=[point.x-h.x,point.y-h.y];
  return{...point,...normal(direction),sheet:p.sheet,index:p.index};
 }else if(kind==='swimming-bear'){
  const pose=require('./bear-director').bearPose(e);point=s?.move==='paw'?pose.paw:pose.head;
  direction=s?.move==='paw'?[(point.x-e.position.x)*.01,.9]:[.2,1];
  return{ x:point.x,y:point.y,...normal(direction),sheet:p.sheet,index:p.index};
 }else if(kind==='bat'){point=localPoint(e,0,s?.move==='seal'?46:48,p);}
 else if(kind==='carousel'){
  const port=options.port??(s?.move==='gallop'?slot%3:1),x=port===0?-65:port===2?65:0;
  point=localPoint(e,x,s?.move==='encore'?37:-11,p);direction=[x*.006,1];
 }else{
  const c=require('../config/boss-emissions')[kind],raw=s?.phaseTwo&&c?.phaseTwo||c?.[s?.move],v=Array.isArray(raw)?raw[slot%raw.length]:raw?.frames?raw.frames[sample(e).frame]:raw;
  if(!v)return{...G.mouth(e),dx:0,dy:1,sheet:p.sheet,index:p.index};
  const spec=require('../config/illustrations')[p.sheet],frame=spec.frames?.[p.index],rect=frame?.rect||{w:spec.width/spec.cols,h:spec.height/spec.rows},pivot=frame?.pivot||{x:.5,y:.5},w=p.width*(frame?.sourceScale?rect.w/(spec.frameWidth||spec.width/spec.cols):1),h=p.width*(frame?.sourceScale?rect.h/(spec.frameHeight||spec.height/spec.rows):1);
  point=localPoint(e,(v.uv[0]-pivot.x)*w,(v.uv[1]-pivot.y)*h,p);direction=v.direction;
 }
 const a=p.angle||0;return{...point,...normal([direction[0]*Math.cos(a)-direction[1]*Math.sin(a),direction[0]*Math.sin(a)+direction[1]*Math.cos(a)]),sheet:p.sheet,index:p.index};
}
function normal(v){const length=Math.hypot(...v)||1;return{dx:v[0]/length,dy:v[1]/length};}
function origin(e,options){const p=emission(e,options);return{x:p.x,y:p.y};}
module.exports={cue,sample,transform,origin,emission,actor};



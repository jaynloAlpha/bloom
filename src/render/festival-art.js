const creatures=require('../config/festival-balloons');
const bosses=require('../config/festival-bosses');
const creatureMap=new Map(creatures.map(b=>[b.id,b]));
const bossMap=new Map(bosses.map(b=>[b.id,b]));
const cycle=[0,1,2,3,2,1];
function cel(r,sheet,index,x,y,w,h=w,alpha=1,angle=0){
 if(!r.art?.ready(sheet))return false;
 const c=r.ctx;c.save();c.globalAlpha*=Math.max(0,Math.min(1,alpha));c.translate(x,y);c.rotate(angle);r.art.frame(c,sheet,index,0,0,w,h);c.restore();return true;
}
function ring(r,x,y,radius,color,alpha=1,progress=1){
 const c=r.ctx;c.save();c.globalAlpha*=alpha;c.strokeStyle=color;c.lineWidth=1.5;c.beginPath();c.arc(x,y,Math.max(1,radius),-.5*Math.PI,(-.5+Math.max(.01,progress)*2)*Math.PI);c.stroke();c.restore();
}
function balloon(r,e){
 const b=e.balloon,s=creatureMap.get(b.type);if(!s||b.ghost?.state==='rush')return false;
 if(!r.art?.ready(s.sheet))return false;
 const c=r.ctx,t=b.age||0,rad=e.collider.radius,phase=b.phase||0;
 let lean=Math.sin(t*1.8+phase)*.055;
 if(s.behavior==='tumble'&&t>1.1)lean+=(t-1.1)*2.7;
 c.save();c.translate(e.position.x,e.position.y);c.rotate(lean);
 const squash=b.shellFlash>0?Math.sin(Math.min(1,b.shellFlash/.16)*Math.PI)*.07:0;c.scale(1+squash,1-squash);
 if(s.behavior==='spirit')cel(r,s.sheet,s.row*4,0,-12,rad*2.8,rad*3.25,.16);
 cel(r,s.sheet,s.row*4+cycle[Math.floor(t*6)%6],0,0,rad*(s.rx>1?3.25:2.9),rad*(s.ry>1?3.55:3.05));
 if(b.festivalGuard)cel(r,'status',4,0,0,rad*3.5,rad*3.2,.38);
 if(b.abilityTell>0)cel(r,'sigils',s.behavior==='roar'?13:14,0,-rad*1.3,11,11,.65);
 c.restore();return true;
}
function pose(e){
 const b=e.boss,s=bossMap.get(b.kind);if(!s)return null;
 const skill=s.skills.findIndex(a=>a.id===b.phase);
 const row=b.phase==='tell'?1+(b.nextSkill||0):b.phase==='transform'?5:skill>=0?skill+1:b.phase==='enter'&&b.kind==='barista'?1:b.phaseTwo&&['loofah-granny','zipper-bun','elegant-penguin','city-bus','affirmation-sheep','emperor-seal'].includes(b.kind)?5:0;
 return {sheet:s.sheet,index:row*4+cycle[Math.floor((b.skillAge||0)*9)%6],size:s.artSize,spec:s};
}
function boss(r,e){
 const p=pose(e);if(!p)return false;
 const b=e.boss,c=r.ctx,t=b.skillAge||0;
 const entry=b.phase==='enter'?require('../game/festival-director').entrance(b.kind,t):{angle:0,scale:1};
 if(b.phase==='enter'){
  const a=Math.sin(Math.min(1,t/1.4)*Math.PI);
  if(['loofah-granny','zipper-bun'].includes(b.kind))for(let i=0;i<3;i++)cel(r,'festival_props',1,e.position.x+(i-1)*30,e.position.y+30-t*14,65,48,a*.22);
  if(['affirmation-sheep','emperor-seal'].includes(b.kind))cel(r,'festival_props',15,e.position.x,e.position.y,180,180,a*.35);
  if(b.kind==='trick-board')for(let i=0;i<4;i++)cel(r,'festival_props',i%2?4:5,e.position.x+(i-1.5)*30,e.position.y+60,16,16,a*.7,t+i);
  if(b.kind==='barista'){c.save();c.globalAlpha*=a;c.fillStyle='#363D36';c.fillRect(295,100,64,45);r.text('×  /',327,121,20,'#E6DFC5','center');c.restore();}
  if(b.kind==='vintage-car')cel(r,'festival_props',1,e.position.x+65,e.position.y+15,30+t*15,25,a*.3);
 }
 c.save();c.translate(e.position.x,e.position.y+Math.sin(r.time*1.8)*3);c.rotate(Math.PI+Math.sin(r.time*1.3)*.035+entry.angle);c.scale(entry.scale,entry.scale);
 const squash=b.flash>0?.045:0;c.scale(1+squash,1-squash);
 cel(r,p.sheet,p.index,0,0,p.size,p.size);
 if(b.phaseTwo){c.globalAlpha*=.16;cel(r,p.sheet,p.index,Math.sin(t*4)*2,0,p.size*1.02,p.size*1.02);}
 c.restore();
 if(b.noteShields>0){for(let i=0;i<b.noteShields;i++)cel(r,'festival_props',13,e.position.x+(i-1)*24,e.position.y-55,23);}
 if(b.phase==='stunned')for(let i=0;i<3;i++)cel(r,'sigils',14,e.position.x+Math.cos(r.time*3+i*2.1)*42,e.position.y-58+Math.sin(r.time*3+i*2.1)*7,12);
 if(b.phase==='tell')ring(r,e.position.x,e.position.y,84,'#E6C66B',.5,Math.min(1,t/p.spec.warning));
 if(b.phase==='confirm'&&t%2.4<=.5)cel(r,'sigils',13,e.position.x,e.position.y+38,28,28,.85);
 if(b.phase==='camera'&&b.cameraFlash>0)ring(r,e.position.x,e.position.y,84,'#FFF2BF',b.cameraFlash*2);
 return true;
}
function propCel(r,p,x,y,size,alpha=1,angle=0){
 if(p.kind==='lamb')return cel(r,'boss_affirmation_sheep',0,x,y,size,size,alpha,Math.PI+angle);
 if(cel(r,'festival_props',p.frame,x,y,size,size,alpha,angle))return true;
 return cel(r,'sigils',p.role==='counter'?14:13,x,y,size,size,alpha,angle);
}
function props(r,game){
 for(const[,e]of game.world.query('stageProp')){
  if(require('./boss-encounter-art').part(r,e,game))continue;
  const p=e.stageProp,rad=e.collider.radius,t=p.age,alpha=Math.min(1,p.life/.3)*(t<p.warning?.35:1),size=rad*2.7;
  if(p.role==='attack')for(let i=0;i<p.trail.length;i+=2){const at=p.trail[i];propCel(r,p,at.x,at.y,size*(.7+i*.04),.035+i*.012,t*.5);}
  propCel(r,p,e.position.x,e.position.y,size,alpha,p.pattern==='stationary'?Math.sin(t*2)*.04:t*.6);
  if(p.role==='counter'){ring(r,e.position.x,e.position.y,rad+6,'#F3A2BE',.7,Math.min(1,p.life/4));cel(r,'sigils',14,e.position.x+rad*.65,e.position.y-rad*.75,9,9,.8);}
  if(p.flash>0)cel(r,'impacts',24,e.position.x,e.position.y,size*1.2,size*1.2,p.flash*3);
 }
}
function hazards(r,game,layer){
 if(layer!=='back')return;
 for(const[,e]of game.world.query('stageHazard')){
  if(require('./boss-encounter-art').hazard(r,e,game))continue;
  const h=e.stageHazard,p=e.position,t=h.age,rad=h.radius,live=t>=h.warning;
  const enter=Math.min(1,t/.25),fade=Math.min(1,h.life/.35),a=enter*fade,c=r.ctx;
  c.save();c.globalAlpha*=a;
  if(h.from&&h.to){
   const col=h.kind==='steam'?'#E4E1C5':h.kind==='spotlight'?'#D97971':'#E8C977';
   r.line([[h.from.x,h.from.y],[h.to.x,h.to.y]],col+'30',live?15:2);
   r.line([[h.from.x,h.from.y],[h.to.x,h.to.y]],col,live?2:1);
   for(let i=1;i<5;i++){const u=((t*.65+i/5)%1);cel(r,'festival_props',h.kind==='steam'?1:7,h.from.x+(h.to.x-h.from.x)*u,h.from.y+(h.to.y-h.from.y)*u,18,18,.28);}
  }else if(h.kind==='vortex'){
   cel(r,'energy',Math.floor(t*10)%8,p.x,p.y,rad*1.8,rad*1.15,.3,-t*.6);ring(r,p.x,p.y,rad*.8,'#B99BD4',.22);
   for(let i=0;i<6;i++){const q=1-(t*.5+i/6)%1,angle=t*1.3+i*2.4;cel(r,'festival_props',8,p.x+Math.cos(angle)*rad*q,p.y+Math.sin(angle)*rad*q*.7,10,10,.3);}
  }else if(h.kind==='foam'){
   for(let i=0;i<4;i++)cel(r,'festival_props',3,p.x+Math.sin(i*4+t)*35,p.y+Math.cos(i*3+t*.6)*18,65,50,.17);
  }else if(h.kind==='frame'){
   c.strokeStyle=live?'#D6BA73':'#D6BA7360';c.lineWidth=1.4;c.setLineDash([8,5]);c.strokeRect(p.x-rad,p.y-rad*.65,rad*2,rad*1.3);c.setLineDash([]);cel(r,'festival_props',10,p.x,p.y-rad*.65,22,22,.65);
  }else if(h.kind==='edict'){
   const gap=35+Math.sin(t*2)*10;for(const side of[-1,1])cel(r,'festival_props',8,p.x,p.y+side*gap,rad*1.8,23,.32);cel(r,'festival_props',7,p.x,p.y,25,25,.8);
  }else if(h.kind==='stage-cracks')cel(r,'rift',Math.min(7,Math.floor(t*4)),p.x,p.y,rad*2,rad*1.4,.55);
  else if(['camera','clock','transform','mirror-aura'].includes(h.kind)){
   ring(r,p.x,p.y,rad*(h.kind==='camera'?Math.max(.15,1-t/h.total):.8+.12*Math.sin(t*3)),h.kind==='camera'?'#EBC77A':'#9CC8D5',.4);
   cel(r,'festival_props',h.kind==='clock'?2:h.kind==='mirror-aura'?15:7,p.x,p.y,rad*.65,rad*.65,.3,-t*.5);
  }else{
   const ice=h.kind==='ice',frame=ice?5:h.kind==='coin-crater'?9:h.kind==='landmark'?14:0;
   ring(r,p.x,p.y,rad,ice?'#A1CBD8':'#CDAD69',live?.2:.45,live?1:Math.min(1,t/Math.max(.01,h.warning)));
   cel(r,'festival_props',frame,p.x,p.y,rad*1.65,rad*.65,live?.26:.13,Math.sin(t)*.06);
  }
  c.restore();
 }
}
function rules(r,game){
 const icons={stasis:1,mirror:12,full:11,reverse:12,'gather-left':2,slow:1,ban:7};let i=0;
 for(const[k,v]of Object.entries(game.run.stageRules||{})){if(v.life<=0)continue;const x=162+i++*28;cel(r,'sigils',icons[k]??14,x,72,17,17,.85);r.text(Math.ceil(v.life),x,87,9,'#ECDDAD','center');}
}
function legacy(r,e){
 const b=e.boss;if(b.encounter||!b.legacyPhaseTwo)return;
 if(b.legacyFlash>0){ring(r,e.position.x,e.position.y,62+(1.1-b.legacyFlash)*24,'#E7B96B',b.legacyFlash*.5);}
 cel(r,'festival_props',13,e.position.x+39,e.position.y-52,13,13,.55,-.2);
}
function outro(r,d){
 const s=bossMap.get(d.kind);if(!s)return false;
 const u=Math.max(0,Math.min(1,d.age/d.total)),p=d.entity.position,c=r.ctx;
 let x=p.x+Math.sin(u*18)*12*(1-u),y=p.y-u*u*110,angle=d.entity.boss.encounter?0:Math.PI;
 if(d.kind==='city-bus'){x+=u*u*260;y+=Math.sin(u*12)*60;angle+=u*10;}
 if(d.kind==='loofah-granny'||d.kind==='trick-board')angle+=u*6;
 if(d.kind==='affirmation-sheep'){y=p.y+u*55;angle+=Math.sin(u*3)*.15;}
 if(d.kind==='barista'){x-=u*u*90;y=p.y+u*100;angle+=u*3;}
 if(d.kind==='roaring-sword'){y=p.y+u*u*220;angle+=Math.sin(u*10)*u*.3;}
 if(d.kind==='zipper-bun'){y=p.y+u*70;angle+=Math.sin(u*22)*u*.2;}
 if(d.kind==='vintage-car'){x+=Math.sin(u*Math.PI)*100;y=p.y+u*50;angle+=Math.sin(u*6)*.1;}
 if(d.kind==='elegant-penguin'){y=p.y+u*55;angle+=Math.sin(u*Math.PI)*.65;}
 if(d.kind==='emperor-seal'){angle+=Math.sin(u*17)*u*.4;y=p.y+u*80;}
 const squash=1+.12*Math.sin(u*24)*(1-u),scale=Math.max(.01,Math.pow(1-u,1.1));
 c.save();c.translate(x,y);c.rotate(angle);c.scale(scale*squash,scale/squash);c.globalAlpha*=Math.min(1,(1-u)*4);cel(r,s.sheet,24+Math.min(3,Math.floor(u*4)),0,0,s.artSize,s.artSize);c.restore();
 for(let i=0;i<4;i++){const q=Math.max(0,u-i*.07);cel(r,'festival_props',s.id==='barista'?0:s.id==='emperor-seal'?9:13,p.x+Math.sin(i*3)*q*65,p.y+q*q*170,12*(1-q),12*(1-q),Math.sin(q*Math.PI)*.65,q*4);}
 return true;
}
module.exports={balloon,boss,pose,props,hazards,rules,legacy,outro};


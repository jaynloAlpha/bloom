// Authored raster props with small deterministic motion. No gameplay RNG,
// particles, filters, per-frame canvases or changes to balloon speed.
const themes=require('../config/boss-scenes'),scene=require('../game/scenery-director'),journey=require('./scene-journey');
function draw(r,s){
 if(!r.art.ready('scene_ambience'))return;
 const m=scene.mix(s),t=s.age,h=r.height,c=r.ctx;
 const motion=1+s.threat*.45;
 function prop(index,x,y,w,angle=0,alpha=.65,height=w,pivot){
  const blend=journey.maskAlpha(m,y),weight=current===m.to?blend:1-blend;
  if(alpha*weight<.002)return;
  c.save();c.globalAlpha*=alpha*weight;c.translate(x*390,y*h);c.rotate(angle);
  r.art.frame(c,'scene_ambience',index,0,0,w,height,pivot);c.restore();
 }
 let current;
 for(current of [...new Set([m.from,m.to])]){
  const theme=themes.at(current),i=themes.themes.indexOf(theme),p=t*motion;
  for(let side=0;side<2;side++){
   const x=side?.9:.1,y=i===0?(side?.56:.65):side?.33:.45,phase=p*.65+side*2.7;
   if(theme.motion==='steam'){
    const u=(t*.23+side*.5)%1,index=i===0?0:i===10?10:5;
    const rise=1-(1-u)*(1-u);
    prop(index,x,y-rise*.075,48+rise*25,Math.sin(phase)*.07,Math.sin(u*Math.PI)*.62,74+rise*18);
    if(i===6)prop(6,x,.22,51,Math.sin(phase)*.055,.7,66,{x:.5,y:0});
   }else if(theme.motion==='wind')prop(1,x,.23+side*.1,44,p*(1.6+s.threat),.62);
   else if(theme.motion==='water'){
    const u=(t*.16+side*.5)%1;prop(2,x,.64+side*.045,65+u*65,0,Math.sin(u*Math.PI)*.5,24+u*8);
   }else if(theme.motion==='stars')prop(3,x+Math.sin(phase)*.025,.18+side*.12+Math.sin(phase*.7)*.012,45,Math.sin(phase)*.08,.5+.14*Math.sin(phase));
   else if(theme.motion==='wheel')prop(4,x,.29+side*.1+Math.sin(phase)*.013+Math.sin(phase*2)*.003,59,Math.sin(phase)*.06,.78,85);
   else if(theme.motion==='stones')prop(7,x+Math.sin(phase)*.018,.39+side*.1+Math.cos(phase)*.014,45,Math.sin(phase)*.13,.67);
   else if(theme.motion==='spotlight')prop(8,side?.84:.16,.16,98,(side?1:-1)*(.25+Math.sin(phase*.4)*.15),.19,220,{x:.5,y:0});
   else if(theme.motion==='signal')prop(9,x,.28+side*.1,28,0,.48+.18*Math.sin(phase*2));
   else if(theme.motion==='headlights')prop(11,side?.83:.17,.63,110,(side?0:Math.PI)+Math.sin(phase*.4)*.06,.25,45);
   else if(theme.motion==='city')prop(12,x,.3+side*.17+Math.sin(phase)*.009,43,Math.sin(phase)*.05,.55);
   else if(theme.motion==='notes'||theme.motion==='embers'){
    const u=(t*.075+side*.5)%1;prop(theme.motion==='notes'?13:14,x+Math.sin(phase)*.02,.58-u*.4,43,Math.sin(phase)*.12,Math.sin(u*Math.PI)*.62);
   }
  }
 }
}
module.exports={draw};

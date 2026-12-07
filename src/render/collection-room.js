const P=require('../game/run-profile'),icons=require('./upgrade-cards'),art=require('./collection-art');
const ink='#382B27',cream='#EFDBAF',gold='#BB8C4E';
function label(r,s,x,y,size=12,color=ink){r.text(s,x,y,size,color,'center',true);}
function wrap(r,s,x,y,width=24,color=ink){(String(s).match(new RegExp('.{1,'+width+'}','g'))||[]).slice(0,4).forEach((line,i)=>r.text(line,x,y+i*17,11,color,'center'));}
function stamp(r,action,text,x,y,w=120){const c=r.ctx;c.save();c.translate(x,y);c.rotate(-.025);r.box(-w/2+2,-17+4,w,34,5,'#382B2766',null);r.box(-w/2,-17,w,34,5,'#D8AE61',ink);r.line([[-w/2+8,-12],[w/2-8,-12]],'#F8E6B8',1);label(r,text,0,0,13);c.restore();r.actions.push({action,x:x-w/2,y:y-19,w,h:38});}
function seal(r,x,y,size,color=gold){const c=r.ctx;c.save();c.translate(x,y);c.beginPath();for(let i=0;i<32;i++){const a=i*Math.PI/16,v=size*(i%2?.88:1);i?c.lineTo(Math.cos(a)*v,Math.sin(a)*v):c.moveTo(Math.cos(a)*v,Math.sin(a)*v);}c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();c.restore();}
function draw(r,g){const c=r.ctx,v=g.homePanel,kind=v.kind,top=(844-r.height)/2+20,bottom=top+r.height-40,height=bottom-top;
 const items=kind==='skins'?P.skins:kind==='builds'?require('../config/upgrades'):P.relics,owned=kind==='skins'?g.profile.skins:kind==='builds'?g.profile.discoveries:P.available(g.profile).map(i=>i.id),selected=kind==='skins'?g.profile.skin:g.profile.keepsake,page=v.page||0,rows=items.slice(page*4,page*4+4),focus=rows.find(i=>i.id===v.focus)||rows.find(i=>i.id===selected)||rows[0];
 c.save();c.fillStyle='#14252BC7';c.fillRect(0,top-20,390,height+40);
 if(kind==='skins'){
  // Crooked theatrical wardrobe, brass hinges and individual hanging hooks.
  r.box(23,top+30,344,height-47,22,'#573A2C',ink);r.box(34,top+45,322,height-70,17,'#A87543','#D7AD66');
  for(let i=0;i<13;i++)r.line([[42+i*25,top+58],[39+i*25,bottom-44]],i%2?'#593D2D35':'#E1B66D33',2);
  r.box(45,top+95,300,Math.max(170,height-295),50,'#29443E','#372B27');
  for(const y of[top+110,bottom-90]){r.box(21,y,14,29,3,gold,ink);r.circle(28,y+8,2,ink);r.circle(28,y+21,2,ink);}
 }else if(kind==='traits'){
  // Relic shrine: scalloped arch, engraved orbit and four small plinths.
  r.box(29,top+34,332,height-48,90,'#243F47','#C8A56A');r.box(39,top+45,312,height-70,80,null,'#668077');
  c.strokeStyle='#CDB27155';c.lineWidth=1;c.beginPath();c.ellipse(195,top+height*.43,131,Math.min(155,height*.24),0,0,Math.PI*2);c.stroke();
  for(let i=0;i<12;i++){const a=i*Math.PI/6;r.circle(195+Math.cos(a)*132,top+height*.43+Math.sin(a)*Math.min(155,height*.24),2,'#D6BC7C');}
 }else{
  // Field guide is an open stitched book, with ink diagrams and wax seals.
  const y=top+73,h=height-107;r.box(24,y+7,342,h,12,'#55382D',ink);r.box(30,y,330,h,8,cream,ink);r.line([[195,y+6],[195,bottom-40]],'#B19A72',3);
  for(let i=0;i<7;i++)r.line([[190,y+25+i*31],[200,y+29+i*31]],'#765B3B',1.4);
 }
 const title=kind==='skins'?'怪弓衣橱':kind==='traits'?'遗物秘藏':'游园异闻录';
 r.box(76,top+12,238,51,14,kind==='traits'?'#C6A35D':'#E8C78B',ink);label(r,title,195,top+37,23);label(r,kind==='skins'?'每把怪弓，都有自己的脾气':kind==='traits'?'挑一件旧物，带进下一场好戏':'翻翻旧纸页，记下你的奇遇',195,top+79,10,kind==='traits'?'#DEC691':ink);
 const gridY=top+Math.min(151,height*.27),step=Math.min(kind==='builds'?210:154,(height-278)/2),size=kind==='builds'?65:88;
 rows.forEach((item,i)=>{const x=i%2?273:117,y=gridY+Math.floor(i/2)*step,unlocked=owned.includes(item.id),active=item.id===focus?.id;
  if(kind==='skins'){r.line([[x-39,y-48],[x+39,y-48]],gold,4);r.line([[x,y-48],[x,y-37]],'#D7BD84',2);c.save();c.globalAlpha*=unlocked?1:.3;r.art.frame(c,'skin_art',item.art,x,y,91,100);c.restore();r.line([[x-47,y+61],[x+47,y+61]],'#D4AB6A',5);}
  else if(kind==='traits'){r.circle(x,y,51,active?'#BAA15B33':'#6D9B8A15');art.item(r,item,x,y,size,{alpha:unlocked?1:.28});r.box(x-36,y+48,72,10,3,'#9C865A','#382E28');}
  else{seal(r,x,y,36,unlocked?'#B48651':'#B9AD8C');c.save();c.globalAlpha*=unlocked?1:.3;icons.icon(r,item.icon,x,y,item.color||ink,.8);c.restore();}
  label(r,item.name,x,y+(kind==='builds'?49:77),12,kind==='traits'?'#F4DEB3':kind==='skins'?'#F3DCAC':ink);
  if(kind==='builds')wrap(r,item.short?.join(' · ')||'',x,y+84,10,'#7B654A');
  if(!unlocked){label(r,'待发现',x,y+(kind==='builds'?66:93),9,kind==='builds'?'#8A775C':'#BBA779');r.box(x+28,y-35,13,13,3,'#A99672',ink);r.line([[x+30,y-35],[x+30,y-40],[x+38,y-40],[x+38,y-35]],ink,2);}
  if(active){c.save();c.strokeStyle=gold;c.lineWidth=1.5;c.setLineDash([3,5]);c.beginPath();c.ellipse(x,y,58,59,0,0,Math.PI*2);c.stroke();c.setLineDash([]);c.restore();}
  r.actions.push({action:'collection-focus:'+item.id,x:x-61,y:y-57,w:122,h:155});
 });
 const detailY=bottom-155;wrap(r,focus?.detail||focus?.description||focus?.short?.join(' · ')||'',195,detailY,25,kind==='builds'?ink:'#F1D6A6');
 if(focus&&kind!=='builds'){const has=owned.includes(focus.id);if(has)stamp(r,(kind==='skins'?'skin:':'keepsake:')+focus.id,selected===focus.id?'已带上':'就选它！',195,bottom-61,132);else label(r,'宝箱中寻觅 · 尚未入藏',195,bottom-61,12,'#C5AF83');}
 stamp(r,'home-close','收起来',195,bottom-21,112);
 if(items.length>4){stamp(r,'home-prev','‹',58,bottom-58,42);stamp(r,'home-next','›',332,bottom-58,42);label(r,(page+1)+' / '+Math.ceil(items.length/4),195,bottom-92,10,kind==='builds'?ink:'#DEC99A');}
 c.restore();
}
module.exports={draw,stamp,seal};

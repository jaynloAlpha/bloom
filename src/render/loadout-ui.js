const cfg=require('../config/rogue'),L=require('../game/loadout');
function row(r,game,y=304){
 const groups=L.groups(game.run),slots=L.capacity(game.run),icons=require('./upgrade-cards').icon,total=Object.values(slots).reduce((a,b)=>a+b,0),step=Math.min(31,(340-24)/total),width=total*step+24;let x=195-width/2+step/2;
 for(const role of['style','element','core','support']){
  const middle=x+(slots[role]-1)*step/2;r.text(cfg.labels[role]+' '+groups[role].length+'/'+slots[role],middle,y-23,9,'#EADBB8','center');r.actions.push({action:'build-open:'+role,x:middle-Math.max(25,slots[role]*step/2),y:y-36,w:Math.max(50,slots[role]*step),h:25});
  for(let i=0;i<slots[role];i++){
   const root=groups[role][i],members=root?L.members(game.run,root):[],u=L.byId(members[members.length-1]);
   const size=Math.min(26,step-2);r.box(x-size/2,y-size/2,size,size,7,u?'#F8EBCF':'#B3A17D44',u?u.color:'#CDBB97');
   if(u){icons(r,u.icon,x,y,u.color,size/62);const rank=Math.max(...members.map(id=>game.run.build[id]||0));if(rank>1)r.text(rank===3?'III':'II',x,y+8,7,'#70513D','center',true);}else r.circle(x,y,2,'#CDBB97');
   if(members.length>1)r.line([[x-7,y+size/2-1],[x+7,y+size/2-1]],u.color,2);x+=step;
   r.actions.push({action:root?(game.mode==='upgrade'?'build-removal:'+root:'build-inspect:'+u.id):'build-open:'+role,x:x-step-size/2,y:y-size/2,w:size,h:size});
   if(root&&game.mode==='upgrade'&&game.buildRemoval?.root===root){const xx=x-step+size/2,yy=y-size/2;r.circle(xx,yy,10,'#A75C48');r.line([[xx-3,yy-3],[xx+3,yy+3]],'#FFF0CE',2);r.line([[xx+3,yy-3],[xx-3,yy+3]],'#FFF0CE',2);r.actions.unshift({action:'build-remove-confirm',x:xx-14,y:yy-14,w:28,h:28});}
  }x+=8;
 }
}
module.exports={row};

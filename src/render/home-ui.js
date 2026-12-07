const profile=require('../game/run-profile'),icons=require('./upgrade-cards'),theme=require('../config/theme'),material=require('./home-material');
function locked(r,x,y){r.box(x-7,y-2,14,13,3,'#665B4A');r.ctx.save();r.ctx.strokeStyle='#665B4A';r.ctx.lineWidth=3;r.ctx.beginPath();r.ctx.arc(x,y-3,5,Math.PI,0);r.ctx.stroke();r.ctx.restore();}
function floatingText(r,text,x,y,size,color='#433426',bold=false){
 const c=r.ctx;c.save();c.font=`${bold?'bold ':''}${Math.max(10,size)}px ${size>=20?theme.titleFont:theme.font}`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';if(bold&&size>20){c.lineWidth=5;c.strokeStyle=material.palette.gold;c.strokeText(String(text),x,y);}c.lineWidth=size>20?3.5:1.4;c.strokeStyle='#FFF2D9';c.strokeText(String(text),x,y);r.text(text,x,y,size,color,'center',bold);c.restore();
}
function emblem(r,index,x,y,size,action,label){
 const c=r.ctx,ox=x,oy=y,pressed=action&&r.homePressed===action;c.save();c.translate(x,y);if(pressed){c.translate(0,2);c.scale(.93,.93);}x=y=0;
 r.circle(1.5,pressed?1:4,size*.51,'#211C1970');r.circle(0,0,size*.51,material.palette.cream);
 if(index===6){if(r.art.ready('training_badge'))r.art.frame(c,'training_badge',0,0,0,size,size);else require('./relic-doodles').draw(r,'training',0,0,size*.73);}
 else if(r.art.ready('lobby_icons')){c.save();c.beginPath();c.arc(x,y,size*.44,0,Math.PI*2);c.clip();r.art.frame(c,'lobby_icons',index,x,y,size,size);c.restore();}
 else{r.circle(x,y,size*.44,'#F0DCB4');icons.icon(r,['seed','power','seed','mage','pierce','bounce'][index],x,y,'#916D43',size/80);}
 c.strokeStyle=material.palette.teal;c.lineWidth=1.4;c.beginPath();c.arc(0,0,size*.50,0,Math.PI*2);c.stroke();c.strokeStyle=material.palette.gold;c.lineWidth=.85;c.beginPath();c.arc(0,0,size*.465,0,Math.PI*2);c.stroke();
 if(label)floatingText(r,label,0,size*.59,10,'#332B29',true);
 c.restore();
 if(action)r.actions.push({action,x:ox-27,y:oy-27,w:54,h:66});
}
function landing(r,g){
 const p=g.profile;
 const cx=195;
 material.halo(r,cx,325);material.corners(r);
 floatingText(r,'最高 '+g.record+' · 金币 '+(p.coins||0),cx,212,11,'#795B37');
 if(r.art.ready('lobby_mascot')||r.art.ready('lobby_motion')||r.art.state==='disabled')require('./home-performance').character(r,g);
 else r.art.frame(r.ctx,'balloons',12,cx,345,53,53);
 const railTop=88-(r.height-844)/2;
 [[0,'home-lottery','抽奖'],[1,'home-skins','弹弓衣橱'],[2,'home-traits','开局遗物'],[3,'home-builds','构筑图鉴'],[6,'home-training','后台加练']].forEach(([i,action,label],n)=>emblem(r,i,39,railTop+n*70,49,action,label));
 const y=526+Math.sin(r.time*1.9)*2;
 const pressed=r.homePressed===(g.pausedRun?'resume-run':'start'),dy=pressed?3:0;
 r.box(cx-109,y-20,224,51,10,'#211C1970',null);r.box(cx-112,y-25+dy,224,51,10,pressed?'#E8C88B':'#F7EACD',material.palette.teal);r.line([[cx-98,y-20+dy],[cx+98,y-20+dy]],material.palette.gold,.8);r.line([[cx-98,y+21+dy],[cx+98,y+21+dy]],material.palette.gold,.8);emblem(r,4,cx-77,y+dy,36,null);
 if(r.art.state==='loading'){const t=r.art.progress();r.text('准备舞台 '+Math.floor(t*100)+'%',cx+18,y-4,14,'#493626','center');r.box(cx-42,y+14,124,4,2,'#C6B18B');r.box(cx-42,y+14,Math.max(2,124*t),4,2,'#AD8254');}
 else{r.text(r.art.state==='error'?'重试加载':g.pausedRun?'继续本局':'开始游戏',cx+18,y+dy,21,'#493626','center',true);r.actions.push({action:r.art.state==='error'?'art-retry':g.pausedRun?'resume-run':'start',x:cx-112,y:y-25,w:224,h:51});}
 const k=profile.available(p).find(k=>k.id===p.keepsake)||profile.keepsakes[0];floatingText(r,k.name+' · '+(k.special?'手动伤害 +35%':k.detail),cx,579,10,'#795B37');
 if(g.pausedRun)floatingText(r,'本局暂停保留 · 换装与遗物下局生效',cx,606,10,'#795B37');
 else if(g.lastRun)floatingText(r,(g.lastRun.result==='won'?'本局通关':'幕间休息')+' · '+g.lastRun.bosses+' Boss · +'+(g.lastRun.coins||0)+'金币',cx,606,10,'#795B37');
 if(g.mode==='won')r.button('endless','继续无尽',cx-58,Math.min(645,(r.height+844)/2-43),116,30,false);
 require('./home-performance').effects(r,g);
}
function draw(r,g){
 const p=g.profile,v=g.homePanel,c=r.ctx;
 if(g.resultOpen)return require('./result-ui').draw(r,g);
 if(v){
  if(v.kind==='lottery')return require('./treasure-ui').draw(r,g);
  if(v.kind==='training')return require('./training-ui').draw(r,g);
  return require('./collection-room').draw(r,g);
 }
 landing(r,g);
}
module.exports={draw,emblem};

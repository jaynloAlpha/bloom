const cfg=require('../config/training'),T=require('../game/training');
const ink='#3D3027',cream='#F7E8C4',teal='#315B53',gold='#C69A4D',muted='#79684F';
function plate(r,x,y,w,h,fill,stroke='#C9AE78',radius=10,width=1.2){const c=r.ctx;c.save();c.lineWidth=width;c.beginPath();c.moveTo(x+radius,y);c.arcTo(x+w,y,x+w,y+h,radius);c.arcTo(x+w,y+h,x,y+h,radius);c.arcTo(x,y+h,x,y,radius);c.arcTo(x,y,x+w,y,radius);c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}c.restore();}
function layout(height){const h=Math.min(644,height-28),top=422-h/2,gap=10,tileH=(h-283)/3;return{top,bottom:top+h,h,tileH,tiles:cfg.stats.map((s,i)=>({id:s.id,x:43+(i%2)*157,y:top+155+Math.floor(i/2)*(tileH+gap),w:147,h:tileH}))};}
function adjust(r,action,x,y,plus,enabled){const c=r.ctx;c.save();
 if(enabled){r.circle(x+1,y+2,14,'#3D30272B');r.circle(x,y,14,plus?'#DFB65A':cream);c.beginPath();c.arc(x,y,14,0,Math.PI*2);c.strokeStyle=plus?'#76582E':teal;c.lineWidth=1.3;c.stroke();}
 else{c.beginPath();c.arc(x,y,13,0,Math.PI*2);c.strokeStyle='#D7C6A3';c.lineWidth=1;c.stroke();}
 const color=enabled?ink:'#B6A78B';r.line([[x-4,y],[x+4,y]],color,1.8);if(plus)r.line([[x,y-4],[x,y+4]],color,1.8);c.restore();
 if(enabled)r.actions.push({action,x:x-21,y:y-21,w:42,h:42});
}
function icon(r,id,x,y){
 if(id==='damage')require('./pellet').draw(r,x,y,10);
 else if(id==='hearts')r.heart(x,y,true,1.25);
 else if(id==='coins')require('./economy').coin(r,x,y,26);
 else if(id==='xp'&&r.art.ready('lobby_icons'))r.art.frame(r.ctx,'lobby_icons',3,x,y,28,28);
 else if(id==='rerolls'&&r.art.ready('lobby_icons'))r.art.frame(r.ctx,'lobby_icons',5,x,y,28,28);
 else if(id==='haste'){const c=r.ctx;c.save();r.circle(x,y,10,cream);c.strokeStyle=teal;c.lineWidth=1.6;c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.stroke();r.line([[x,y-5],[x,y],[x+4,y+2]],teal,1.8);r.line([[x-3,y-13],[x+3,y-13]],gold,2.2);c.restore();}
 else require('./upgrade-cards').icon(r,id==='xp'?'learn':'bounce',x,y,teal,.42);
}
function detail(s,n){return{damage:'伤害 +'+n*3+'%',haste:'冷却缩减 '+n*2+'%',hearts:'生命上限 +'+n,xp:'经验获取 +'+n*2+'%',coins:'掉率 +'+n+'% · 上限 +'+n*10,rerolls:'免费重抽 +'+n+'次'}[s.id];}
function tile(r,s,p,n,free){const max=n===s.cap;
 plate(r,p.x+1,p.y+3,p.w,p.h,'#3B2D2018',null);
 plate(r,p.x,p.y,p.w,p.h,n?'#FAEED2':'#F0E1BC',n?'#88A093':'#D5BF94',9);
 icon(r,s.id,p.x+20,p.y+22);r.text(s.name,p.x+39,p.y+22,14,ink,'left',true);r.text(n+'/'+s.cap,p.x+p.w-10,p.y+22,10,max?'#9B6D27':muted,'right');
 r.text(detail(s,n),p.x+12,p.y+47,s.id==='coins'?10:12,n?teal:muted);
 const cy=p.y+p.h-23,span=52,slot=span/s.cap;
 for(let i=0;i<s.cap;i++){const w=Math.min(6,slot-3);plate(r,p.x+p.w/2-span/2+i*slot+(slot-w)/2,cy-3,w,6,i<n?'#A57939':'#D6C6A3',null,2);}
 adjust(r,'train-minus:'+s.id,p.x+23,cy,false,n>0);adjust(r,'train-plus:'+s.id,p.x+p.w-23,cy,true,free>0&&!max);
}
function draw(r,g){const c=r.ctx,p=layout(r.height),t=T.clean(g.profile.training),spent=T.spent(t),free=t.points-spent,cost=cfg.price(t.points),full=t.points===cfg.maxPoints,buy=!full&&g.profile.coins>=cost;
 c.save();c.fillStyle='#172F2BD9';c.fillRect(0,(844-r.height)/2,390,r.height);
 plate(r,23,p.top+5,348,p.h,'#18282266',null,18);plate(r,20,p.top,350,p.h,'#805838',ink,18,2);plate(r,27,p.top+7,336,p.h-14,cream,gold,14,1.7);
 if(r.art.ready('training_badge'))r.art.frame(c,'training_badge',0,65,p.top+39,48,48);else require('./relic-doodles').draw(r,'training',65,p.top+39,40);
 r.text('后台加练',101,p.top+30,25,ink,'left',true);r.text('攒点本事，再去惹事',101,p.top+56,11,muted);
 r.circle(336,p.top+31,13,'#E8D6AD');r.line([[332,p.top+27],[340,p.top+35]],teal,1.7);r.line([[340,p.top+27],[332,p.top+35]],teal,1.7);r.actions.push({action:'home-close',x:314,y:p.top+9,w:44,h:44});
 plate(r,43,p.top+80,304,61,teal,null,9);
 for(const [i,label,value]of [[0,'金币',g.profile.coins],[1,'可用点数',free],[2,'已购点数',t.points]]){const x=94+i*101;r.text(label,x,p.top+96,11,'#DFD5B9','center');r.text(value,x,p.top+121,i===0&&String(value).length>7?14:23,i===1&&free?'#FFDA79':'#FFF0D0','center',true);}
 for(const x of[144,245])r.line([[x,p.top+93],[x,p.top+128]],'#638477',.8);
 cfg.stats.forEach((s,i)=>tile(r,s,p.tiles[i],t.allocation[s.id],free));
 const y=p.bottom-91;plate(r,45,y+3,304,44,'#80603E55',null,9);plate(r,43,y,304,44,buy?'#E5B74E':'#E7D7B3',buy?'#78572B':'#C8B087',9,1.5);
 if(buy)r.line([[57,y+6],[333,y+6]],'#FFDEA0',1);
 r.text(full?'加练点已全部购齐':'购买1点 · '+cost+'金币',195,y+22,17,buy?ink:'#887552','center',true);if(buy)r.actions.push({action:'train-buy',x:43,y,w:304,h:44});
 r.text('免费重置点数',43,p.bottom-25,12,spent?teal:'#AA997D','left',spent>0);if(spent)r.actions.push({action:'train-reset',x:39,y:p.bottom-44,w:106,h:34});
 r.text(g.pausedRun?'本局保持，下局生效':'下局生效 · 自动保存',347,p.bottom-25,11,muted,'right');c.restore();
}
module.exports={draw,layout};

const {modes,difficulty}=require('../config/difficulties');
const ink='#443A2E',muted='#89775F',teal='#426D68';
function plate(r,x,y,w,h,fill,stroke='#CEBB97',width=1.3,radius=10){
 const c=r.ctx;c.save();c.beginPath();c.moveTo(x+radius,y);c.arcTo(x+w,y,x+w,y+h,radius);c.arcTo(x+w,y+h,x,y+h,radius);c.arcTo(x,y+h,x,y,radius);c.arcTo(x,y,x+w,y,radius);c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}c.restore();
}
function arrow(r,x,y,left=false){const s=left?-1:1;r.line([[x-s*3,y-5],[x+s*3,y],[x-s*3,y+5]],teal,1.8);}
function icon(r,type,x,y){
 const c=r.ctx;c.save();c.translate(x,y);c.strokeStyle=teal;c.lineWidth=1.8;c.lineCap='round';c.lineJoin='round';
 if(type==='book'){
  c.beginPath();c.moveTo(0,-10);c.quadraticCurveTo(-8,-14,-15,-10);c.lineTo(-15,10);c.quadraticCurveTo(-7,6,0,11);c.quadraticCurveTo(7,6,15,10);c.lineTo(15,-10);c.quadraticCurveTo(8,-14,0,-10);c.lineTo(0,11);c.stroke();
  for(const s of[-1,1])for(const yy of[-5,0])r.line([[s*5,yy],[s*11,yy-1]],'#AE9363',1);
 }else if(type==='settings'){
  for(let i=0;i<3;i++){const yy=-8+i*8,xx=[-5,6,-1][i];r.line([[-13,yy],[13,yy]],teal,1.7);plate(r,xx-3,yy-4,6,8,'#F7EBD0',teal,1.5,2);}
 }else if(type==='home'){
  r.line([[-12,-1],[0,-11],[12,-1]],teal,1.9);r.line([[-8,-3],[-8,10],[8,10],[8,-3]],teal,1.9);r.line([[-2,10],[-2,3],[3,3],[3,10]],teal,1.5);
 }c.restore();
}
function button(r,action,label,x,y,w,h,primary=false){
 if(primary)plate(r,x+2,y+3,w,h,'#715C3D',null);
 plate(r,x,y,w,h,primary?'#E8B94F':'#F8ECCE',primary?'#68502E':teal,primary?2:1.6);
 if(primary)r.line([[x+16,y+7],[x+w-16,y+7]],'#FFF0B9',1);
 r.text(label,x+w/2,y+h/2,primary?21:16,ink,'center',true);r.actions.push({action,x,y,w,h});
}
function textAction(r,action,label,x,y,w=112){r.text(label,x+w/2,y+22,12,muted,'center');r.actions.push({action,x,y,w,h:44});}
function header(r,title,back=false){
 r.poster(28,196,334,460);r.text(title,195,235,27,ink,'center',true);
 r.line([[118,259],[272,259]],'#C8AE7D',.8);
 if(back){arrow(r,58,235,true);r.actions.push({action:'pause-menu',x:38,y:213,w:42,h:44});}
}
function row(r,action,label,detail,type,y){
 plate(r,50,y,290,62,'#F2E5C8');icon(r,type,76,y+29);r.text(label,103,y+23,16,ink,'left',true);r.text(detail,103,y+44,10,muted);arrow(r,319,y+31);r.actions.push({action,x:50,y,w:290,h:62});
}
function toggle(r,g,action,label,detail,y,on){
 plate(r,50,y,290,58,'#F2E5C8');r.text(label,67,y+21,15,ink,'left',true);r.text(detail,67,y+42,10,muted);
 plate(r,275,y+16,50,26,on?teal:'#B9AC90',null,0,13);r.circle(on?312:288,y+29,9,'#FFF4DA');r.text(on?'开':'关',263,y+29,10,muted,'right');r.actions.push({action,x:50,y,w:290,h:58});
}
function main(r,g){
 header(r,'幕间休息');const list=require('./build-inspector').entries(g),d=difficulty(g),count=list.length;
 r.text('Lv.'+g.run.level+'  ·  已击败 '+g.run.bosses+' 位首领',195,281,11,muted,'center');
 button(r,'resume','继续游戏',50,305,290,52,true);
 const names=list.slice(0,2).map(u=>u.name).join(' · '),detail=count?Array.from(names).slice(0,15).join('')+(Array.from(names).length>15?'…':'')+'  /  '+count+'项':'还没有能力，下一次选择就会出现';
 row(r,'build-open:all','本局构筑',detail,'book',378);
 row(r,'pause-settings','游玩设置',d.name+'难度 · '+(g.autoEnabled?'自动拉弓':'手动拉弓'),'settings',452);
 r.line([[62,530],[328,530]],'#CCB68F',.8);
 button(r,'pause-home','回主界面',50,546,290,42);icon(r,'home',83,567);
 r.text('本次打开内保留本局，可抽奖后继续',195,611,11,muted,'center');
}
function settings(r,g){
 header(r,'游玩设置',true);const d=difficulty(g);
 r.text('难度',54,284,13,ink,'left',true);r.text(d.name,335,284,12,teal,'right',true);
 modes.forEach((m,i)=>{const x=55+i*57,on=m.id===d.id;plate(r,x,304,52,44,on?teal:'#F7EBCF',on?teal:'#D0BC98',1.2,8);r.text(m.name,x+26,326,13,on?'#FFF3D5':ink,'center',on);r.actions.push({action:'difficulty:'+m.id,x,y:304,w:52,h:44});});
 r.text(d.caption,195,367,10,muted,'center');
 const rewards=require('../config/economy').rewards(g.run),base=require('../config/economy').difficultyRewards.companion,total=rewards.runDropCap+rewards.victoryCoins;r.text('本局基础最多 '+total+'币 · '+(total/(base.runDropCap+base.victoryCoins)).toFixed(1)+'倍',195,382,10,teal,'center');
 toggle(r,g,'auto-bow','自动拉弓','手动操作随时接管',391,g.autoEnabled);
 toggle(r,g,'sound','游戏声音','音效与背景音乐',462,!g.soundMuted);
 button(r,'pause-menu','返回暂停',50,544,290,42);
 textAction(r,'pause-restart','重新开局',67,594,114);textAction(r,'pause-performance','运行信息',211,594,114);
}
function restart(r){
 header(r,'重新开局',true);icon(r,'book',195,313);r.text('要从头开始这一局吗？',195,365,17,ink,'center',true);r.text('本局构筑与战斗进度将重新开始',195,397,12,muted,'center');r.text('已获得的金币和收藏会保留',195,420,12,muted,'center');
 button(r,'pause-menu','保留本局',50,474,290,48,true);button(r,'restart','确认重新开局',50,545,290,42);
}
function performance(r,g){
 header(r,'运行信息',true);const p=g.performance;
 if(p){for(const [i,[label,value]]of[['帧率',p.fps+' FPS'],['CPU P95',p.cpuP95+' ms'],['追踪弹',p.homing??0],['场上实体',p.entities??0]].entries()){const y=295+i*56;r.text(label,64,y,13,muted);r.text(value,325,y,18,ink,'right',true);r.line([[64,y+25],[325,y+25]],'#D7C49F',.8);}}
 else r.text('继续战斗后可查看性能样本',195,378,13,muted,'center');
 r.text('运行模式',64,512,12,muted);r.text(g.runtime?.label||'未提供',325,512,14,teal,'right',true);
 const mat=p?.materials;r.text(mat?'特效材质：'+(mat.mode==='webgl'?'GPU Shader':'原画兼容')+' · '+(mat.gpuMiB||0)+' MiB':'显示最近战斗样本，暂停期间不推进',195,545,10,muted,'center');button(r,'pause-settings','返回设置',50,579,290,42);
}
function draw(r,g){if(g.pauseView==='settings')settings(r,g);else if(g.pauseView==='restart')restart(r);else if(g.pauseView==='performance')performance(r,g);else main(r,g);}
module.exports={draw};

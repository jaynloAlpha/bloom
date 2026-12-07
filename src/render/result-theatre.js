const ink='#382C25',cream='#F6E4B9';
const durations=[.24,.18,.16,.24,.15,.15,.20,.24,.18,.18,.20,.24],intro=durations.reduce((a,b)=>a+b,0);
const clamp=v=>Math.max(0,Math.min(1,v));
function frame(age){if(age>=intro)return [12,13,14,15,14,13][Math.floor((age-intro)/.24)%6];let t=Math.max(0,age);for(let i=0;i<durations.length;i++){if(t<durations[i])return i;t-=durations[i];}return 11;}
function draw(r,g){
 const c=r.ctx,won=g.lastRun?.result==='won',age=g.resultAge||0,top=(844-r.height)/2+26,bottom=top+r.height-52,h=bottom-top;
 c.save();c.fillStyle=won?'#173B37F2':'#292C3CF2';c.fillRect(0,top-26,390,r.height);
 // Theatre frame is UI; the entire character acting is generated raster art.
 for(const side of[-1,1]){const x=195+side*178;r.line([[x,top+13],[x,bottom-13]],'#B8995B',1.4);r.line([[x-side*4,top+26],[x-side*4,bottom-26]],'#6C795E',.8);for(const yy of[top+14,bottom-14]){r.circle(x,yy,3,'#E0BC73');r.line([[x-side*13,yy],[x,yy+side*10]],'#B8995B',1.3);}}
 const titleY=top+47,banner=Math.min(1,age/.3);c.save();c.translate(195,titleY);c.scale(.92+.08*banner,1);r.box(-164,-30,328,61,10,cream,'#B89B60');r.text(won?'漂亮！这届气球服了':'啪——先漏到这里',0,0,won?23:25,ink,'center',true);c.restore();
 r.text(won?'领奖可以，奖杯未必配合。':'漏的是气，别把骨气也漏了。',195,top+100,12,'#E5CFA0','center');
 const id=won?'result_victory':'result_defeat',spec=require('../config/result-art')[id],statsY=bottom-282,heroTop=top+112,heroBottom=statsY-35,w=Math.min(306,Math.max(100,heroBottom-heroTop)*spec.width/spec.height),height=w*spec.height/spec.width;
 r.art.frame(c,id,frame(age),195,(heroTop+heroBottom)/2,w,height);
 const reveal=clamp((age-intro)/.45),rise=(1-reveal)*14;
 if(reveal>0){c.save();c.globalAlpha*=reveal;
 const yy=statsY+rise;r.box(45,yy-17,300,128,10,won?'#244940':'#3F414B','#8F825C');
 const count=clamp((age-intro)/.7),last=g.lastRun||{};
 for(const[i,[label,value]]of[['最终得分',last.score||0],['击败首领',last.bosses||0],['本局金币',last.coins||0]].entries()){r.text(label,62,yy+8+i*30,13,'#DCC89E');r.text((i===2?'+':'')+Math.floor(value*count),326,yy+8+i*30,18,cream,'right',true);}
 if(last.victoryCoins)r.text('击破 '+(last.dropCoins||0)+' + 通关 '+last.victoryCoins,195,yy+104,10,'#BCCCAB','center');c.restore();}
 if(age>=intro+.35){r.text(won?'下一场，还带不带得住？':'再试一次，别让它们笑太久。',195,bottom-121,12,'#E4CCA0','center');
 const button=(id,label,y,primary)=>{r.box(56,y+3,278,40,8,'#161E1D',null);r.box(55,y,280,40,8,primary?'#E2B552':cream,'#B59B60');r.text(label,195,y+20,16,ink,'center',true);r.actions.push({action:id,x:55,y,w:280,h:40});};
 button('result-home','收下好戏 · 回主界面',bottom-96,true);button('result-again',won?'再来一场':'再试一次，给它点颜色',bottom-45,false);
 }else if(age>.5){r.text('跳过演出 ›',195,bottom-28,12,'#D8C394','center');r.actions.push({action:'result-skip',x:120,y:bottom-51,w:150,h:46});}
 c.restore();
}
module.exports={draw,frame,intro,durations};

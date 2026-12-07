const config=require('../config/game'),theme=require('../config/theme');
const {threshold}=require('../game/progression');
const {icon}=require('./upgrade-cards');
const retro=require('./retro');
const hearts={x:86,y:20,step:14};
// Floating ink with a narrow cream keyline stays readable over moving scenery.
function label(r,value,x,y,size,color=theme.ink,align='left',bold=false){
 const c=r.ctx,text=String(value);c.save();c.font=`${bold?'bold ':''}${size}px ${theme.numberFont}`;c.textAlign=align;c.textBaseline='middle';
 c.strokeStyle='#FFF2D9D9';c.lineWidth=2.7;c.lineJoin='round';c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);c.restore();
}
function draw(r,game){
 const run=game.run,c=r.ctx;
 label(r,'Lv.'+run.level,18,19,13,theme.primary,'left',true);
 const count=run.maxLives??config.run.lives,step=Math.min(hearts.step,84/Math.max(1,count-1));
 for(let i=0;i<count;i++)r.heart(hearts.x+i*step,hearts.y,i<run.lives,Math.min(1,step/13));
 if(run.relicEffects?.lowHearts&&run.lives>0&&run.lives<run.relicEffects.lowHearts)label(r,'背水 +45%',195,76,12,'#A13D2E','center',true);
 if(run.build.ward){c.save();c.globalAlpha*=run.wardReady&&require('../game/build-seal').has(run,'ward')?1:.3;icon(r,'ward',174,20,'#A98B5F',.25);c.restore();}
 if(run.seal){label(r,'封印 '+run.seal.ids.length+' · '+Math.ceil(run.seal.left)+'s',194,19,9,'#765577');label(r,'满拉破封',194,35,8,'#765577');}
 const score=String(run.score),size=Math.min(21,112/(Math.max(1,score.length)*.66));
 label(r,score,322,18,size,theme.ink,'right',true);
 const xp=Math.max(0,Math.min(1,run.xp/threshold(run.level)));
 r.line([[18,38],[178,38]],'#6B583D66',3);
 if(xp>0)r.line([[18,38],[18+160*xp,38]],'#C99F36',3);
 label(r,Math.floor(run.time/60)+':'+String(Math.floor(run.time%60)).padStart(2,'0'),322,38,10.5,theme.primary,'right');
 if(game.mode==='running'){
  r.control('pause','pause',342,5,32);
  const target=Math.max(44,44/(r.scale||1)),action=r.actions[r.actions.length-1];
  Object.assign(action,{x:Math.min(390-target,358-target/2),y:0,w:target,h:target});
 }
 const boss=game.world.query('boss')[0];
 if(boss){
  const hp=Math.max(0,Math.min(1,boss[1].boss.hp/boss[1].boss.maxHp));
  r.line([[98,51],[292,51]],'#6F534666',4);
  if(hp>0)r.line([[98,51],[98+194*hp,51]],theme.red,4);
 }else if(run.bossWarning){c.save();c.globalAlpha*=.55+Math.sin(r.time*8)*.25;retro.star(c,195,50,6,theme.red,5,.5,1);c.restore();}
}
// Floating HUD never clips or masks actors entering behind it.
module.exports={draw,hearts,worldTop:0};

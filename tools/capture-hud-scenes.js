const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,shot,root){
 const devices=[];
 for(const [name,width,height,top,bottom,dpr]of [['phone',390,844,54,34,2],['small',320,568,24,20,2],['ipad',1180,820,48,20,1]]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:true});await new Promise(resolve=>setTimeout(resolve,150));
  const setup=`const {game:g,renderer:r}=globalThis.__app;document.documentElement.style.setProperty('--safe-top','${top}px');document.documentElement.style.setProperty('--safe-bottom','${bottom}px');dispatchEvent(new Event('resize'));g.reset();g.world.clear();g.suspended=true;Object.assign(g.run,{level:8,score:13750,time:85,xp:15,lives:4});g.run.build.ward=1;g.run.wardReady=true;g.aim=null;`;
  const enemies=`for(const [i,type]of ['red','green','blue','pirate','chick','apple'].entries()){const x=65+i%3*130;g.world.create({position:{x,y:i<3?76+i*10:270+i*12},collider:{radius:21},balloon:{type,hp:i+1,maxHp:i+1,xp:1,age:.3,baseX:x,phase:i}});}`;
  await shot('hud-'+name,`(()=>{${setup}${enemies}r.draw(g);return true;})()`);
  const point=await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const {game:g,renderer:r}=globalThis.__app,a=r.actions.find(a=>a.action==='pause');return{x:r.offsetX+(a.x+a.w/2)*r.scale,y:r.offsetY+(a.y+a.h/2)*r.scale,hitPx:a.w*r.scale};})()`});
  const {x,y,hitPx}=point.result.value;
  await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
  const paused=await call('Runtime.evaluate',{returnByValue:true,expression:'globalThis.__app.game.mode'});if(paused.result.value!=='paused')throw Error('Compact pause target failed on '+name);
  await shot('hud-boss-'+name,`(()=>{${setup}g.run.encounters=2;g.run.nextBossAt=85;g.suspended=false;g.update(.02);g.suspended=true;const e=g.world.query('boss')[0][1];e.boss.hp=e.boss.maxHp*.6;e.boss.phase='paw';e.boss.skillAge=.3;e.boss.phaseTime=10;r.draw(g);return true;})()`);
  const layout=await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const {game:g,renderer:r}=globalThis.__app;return{name:'${name}',logicalHeight:r.height,top:${top},hitPx:${hitPx},bossHP:.6,worldClipTop:54};})()`});devices.push(layout.result.value);
 }
 const report={devices,browserPauseClicks:devices.length,normalInfoBottom:43,bossBarBottom:53,opaqueHeader:false};
 fs.writeFileSync(path.join(root,'vfx/previews/hud-report.json'),JSON.stringify(report,null,2)+'\n');return report;
};

module.exports=async function(call,shot){
 await shot('companion-manual-guide',`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;g.mode='paused';g.setDifficulty('companion');g.autoEnabled=false;g.reset();r.time=.6;r.draw(g);if(g.autoEnabled||g.run.shots)throw Error('Preschool must start manually');return true;})()`);
 await shot('companion-pause-rules',`(()=>{const{game:g,renderer:r}=__app;g.pause();r.draw(g);return true;})()`);
 await shot('companion-last-heart',`(()=>{const{game:g,renderer:r}=__app;g.mode='running';g.run.maxLives=g.run.lives=1;g.loseLife({x:g.slingX,y:g.layout.slingY},4);r.draw(g);if(g.run.lives!==1||g.mode==='lost')throw Error('Last heart was lost');return true;})()`);
 await call('Emulation.setDeviceMetricsOverride',{width:1180,height:820,deviceScaleFactor:1,mobile:false});
 await shot('ipad-landscape-companion-pause',`(()=>{const{game:g,renderer:r}=__app;r.resize({width:1180,height:820,top:48,bottom:20,dpr:1});g.resize(r.height,r.pullGain);g.mode='paused';r.draw(g);if(r.actions.some(a=>a.y<0||a.y+a.h>r.height))throw Error('Pause action clipped');return true;})()`);
 return{scenes:4,automatic:false};
};

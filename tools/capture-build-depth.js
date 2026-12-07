module.exports=async function(call,shot){
 const setup=`const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.run.spawnIn=g.run.nextBossAt=9999;g.autoEnabled=false;g.suspended=true;g.run.endless=true;g.run.bosses=2;g.run.buildPicks=20;function take(id){g.run.pending=1;g.mode='upgrade';g.run.choices=[id];if(!g.choose(id))throw Error('Invalid depth fixture '+id);}`;
 const loadout=`for(const id of['mage','fire','wind','multi','multi','pierce','pierce','blast','tornado','inferno','wind-hunter','fire-nova','tornado'])take(id);`;
 await shot('build-depth-ranks',`(()=>{${setup}${loadout}g.mode='upgrade';g.run.pending=1;g.run.choices=['tornado','mage','wind-hunter'];r.draw(g,0);return true;})()`);
 await shot('build-depth-detail',`(()=>{const{game:g,renderer:r}=__app;g.upgradeDetail='wind-hunter';r.draw(g,0);return true;})()`);
 const maxed=`${setup}g.run.bosses=11;g.run.buildPicks=0;for(const id of['mage','fire','wind','seed','multi','pierce','bounce','blast','ward','ice','tornado','inferno','freeze','starvault','wind-hunter','fire-nova','ice-thaw'])take(id);g.mode='upgrade';g.run.pending=1;g.run.choices=['tornado','mage','wind-hunter'];`;
 await shot('build-depth-14-slots',`(()=>{${maxed}r.draw(g,0);return true;})()`);
 await call('Emulation.setDeviceMetricsOverride',{width:1180,height:820,deviceScaleFactor:1,mobile:false});
 await shot('ipad-landscape-build-depth',`(()=>{${maxed}r.resize({width:1180,height:820,top:48,bottom:20,dpr:1});g.resize(r.height,r.pullGain);r.draw(g,0);if(r.actions.some(a=>a.y<0||a.y+a.h>r.height))throw Error('Depth UI out of bounds');return true;})()`);
 return{scenes:4};
};

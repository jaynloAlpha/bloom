// Read-only production-renderer fixtures; gameplay triggers have separate tests.
module.exports=async function(call,shot){
 const specs=require('../src/config/fusion-visuals');
 const publicSetup=`const{game:g,renderer:r}=__app;g.reset();g.world.clear();g.suspended=true;g.mode='running';g.run.level=12;g.run.time=600;g.run.spawnIn=g.run.nextBossAt=99999;g.run.endless=true;g.autoEnabled=false;r.time=.5;`;
 const configs={
 acidfire:{corrode:1,fire:1,acidfire:1},cryocorrode:{corrode:1,ice:1,freeze:1,cryocorrode:1},
 miasma:{corrode:1,'corrosion-cloud':1,wind:1,miasma:1},electrolysis:{corrode:1,electric:1,electrolysis:1},
 shatterstone:{corrode:1,stone:1,shatterstone:1},lavastone:{stone:1,'stone-well':1,fire:1,lavastone:1},
 icewall:{stone:1,'stone-well':1,ice:1,icewall:1},sandstorm:{stone:1,'stone-well':1,wind:1,sandstorm:1},
 blizzard:{ice:1,wind:1,blizzard:1},steam:{fire:1,ice:1,steam:1},meteor:{mage:1,fire:1,meteor:1},thousand:{ninja:1,wind:1,thousand:1},
 thunderstorm:{wind:1,electric:1,tornado:1,thunderstorm:1},frostshock:{ice:1,freeze:1,electric:1,frostshock:1},rekindle:{fire:1,inferno:1,seed:1,rekindle:1},starvault:{mage:1,seed:1,starvault:1}
 };
 for(const id of Object.keys(specs)){
  const build=configs[id],kind=id==='lavastone'?'lava':id==='icewall'?'icewall':id==='miasma'?'miasma':id==='sandstorm'?'stone':id==='thunderstorm'?'thunderstorm':null;
  await shot('fusion-'+id,`(()=>{${publicSetup}g.run.build=${JSON.stringify(build)};
   for(let i=0;i<6;i++){const x=85+i%3*110,y=245+Math.floor(i/3)*130;g.world.create({position:{x,y},collider:{radius:23},balloon:{type:['blue','green','stone'][i%3],hp:100,maxHp:100,layered:false,baseX:x,phase:i,age:.5},status:${['acidfire','cryocorrode','shatterstone'].includes(id)?`{corrodeStacks:2,corrodeTime:3,corrodeSource:{build:g.run.build},corrodeFlash:.18,burn:${id==='acidfire'?1:0},frozen:${id==='cryocorrode'?.8:0},massMark:${id==='shatterstone'?1:0}}`:'{}'}});}
   ${kind?`g.world.create({position:{x:195,y:315},field:{kind:'${kind}',root:'${id==='miasma'?'corrosion':'stone'}',depth:${id!=='thunderstorm'},radius:48,age:.5,life:1,total:1.8,fuel:1,build:g.run.build}});`:''}
   g.world.create({position:{x:155,y:480},pulse:{kind:'fusion:${id}',radius:37,life:.3,total:.52,to:{x:245,y:480}}});
   g.world.create({position:{x:195,y:570},velocity:{x:0,y:-650},collider:{radius:7},projectile:{age:.3},appearance:{build:g.run.build,fusion:${JSON.stringify(id)},meteor:${id==='meteor'}}});
   g.aim={x:-10,y:80};r.draw(g,0);return true;})()`);
 }
 await shot('fusion-upgrade-cards',`(()=>{${publicSetup}g.run.build={corrode:1,fire:1,ice:1,freeze:1,electric:1};g.mode='upgrade';g.run.pending=1;g.run.choices=['acidfire','cryocorrode','electrolysis'];r.draw(g,0);return true;})()`);
 await call('Emulation.setDeviceMetricsOverride',{width:1180,height:820,deviceScaleFactor:1,mobile:false});
 await shot('ipad-fusion-lava',`(()=>{${publicSetup}r.resize({width:1180,height:820,top:48,bottom:20,dpr:1});g.resize(r.height,r.pullGain);g.run.build=${JSON.stringify(configs.lavastone)};g.world.create({position:{x:195,y:310},field:{kind:'lava',root:'stone',depth:true,radius:45,age:.5,life:1,total:2,fuel:1,build:g.run.build}});g.aim={x:-12,y:80};r.draw(g,0);return true;})()`);
 return{scenes:18,fusions:Object.keys(specs),sheets:['fusion_fx','fusion_legacy']};
};

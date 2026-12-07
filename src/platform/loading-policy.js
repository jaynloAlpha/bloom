// Old iOS keeps the same original paintings and gameplay. Only decode timing
// and optional residency change; required combat resources always take priority.
function forDevice(env={}){const match=/\biOS\s+(\d+)/i.exec(env.system||''),legacy=env.platform==='ios'&&match&&Number(match[1])<=12;return legacy?{id:'ios-legacy',decodeConcurrency:1,maxDecodedMiB:96,skipOptional:['lobby_motion']}:{id:'standard',decodeConcurrency:2};}
function demand(game,all,sheets){const policy=game.loadingPolicy;if(!policy?.maxDecodedMiB)return all;const required=[...all.required],home=['ready','won','lost'].includes(game.mode),panel=game.homePanel?.kind,packs=require('../config/art-packs');
 if(home&&panel){const ids=panel==='lottery'?packs.collection:panel==='skins'?['skin_art','sling_glove','treasure_fx']:panel==='traits'?['relic_art']:panel==='builds'?['sigils','depth_icons']:panel==='training'?['training_badge']:[];for(const id of ids)if(!required.includes(id))required.push(id);}
 let used=required.reduce((n,id)=>n+(sheets[id]?sheets[id].width*sheets[id].height*4:0),0);const prefetch=[],seen=new Set(required),skip=new Set(policy.skipOptional||[]),order=game.resultOpen?[]:home?['lobby_mascot','lobby_icons','training_badge',...all.boss,...all.prefetch]:[...all.boss,...all.prefetch];
 for(const id of order){const spec=sheets[id];if(!spec||seen.has(id)||skip.has(id)||home&&!panel&&packs.collection.includes(id))continue;seen.add(id);const bytes=spec.width*spec.height*4;if(used+bytes>policy.maxDecodedMiB*1048576)continue;used+=bytes;prefetch.push(id);}
 return{...all,required,prefetch};
}
module.exports={forDevice,demand};

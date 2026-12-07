const packs=require('../config/art-packs');
const kinds=require('../config/bosses');
const bosses=[[...packs.groups.capybara,'fields','impacts'],['giraffe_acting','giraffe_spin','fields','impacts'],['bear','enemies','fields','impacts'],['bat','menagerie','enemies','sigils','impacts','utility'],['carousel','fields','impacts']];
const festival=require('../config/festival-balloons');
const themes=require('../config/boss-scenes');
bosses.push(...require('../config/festival-bosses').map(b=>[b.sheet,'festival_props','sigils','impacts',...Array.from({length:2},(_,i)=>require('./balloon-rules').rankSpec(b.balloonRank+i).sheet).filter(Boolean)]));
for(const group of bosses)for(const id of ['festival_props','sigils','impacts'])if(!group.includes(id))group.push(id);
for(const[i,kind]of kinds.entries()){const id=require('../config/boss-skill-art')[kind].id;if(!bosses[i].includes(id))bosses[i].push(id);}
for(const[i,kind]of kinds.entries())bosses[i].push(require('../config/boss-summons').spec(kind).sheet,'boss_lanes');
// Future packages never stop play; only art already used on screen is required.
function demand(game){
 const required=[...packs.core],prefetch=[],upcoming=bosses[game.run.encounters%kinds.length];
 prefetch.push('relic_stage');if(game.run.relicEffects?.special||game.world.query('balloon').some(([,e])=>e.balloon.coinSurprise))required.push('relic_stage');
 if(game.resultOpen){const id=game.lastRun?.result==='won'?'result_victory':'result_defeat';return{required:[...required,id],prefetch:[],boss:upcoming};}
 const sceneSheets=[...themes.needed(game.run.scenery),'scene_ambience'],nextScene=themes.destination(game.run.scenery);
 // Warm exactly one future boss as soon as the core is ready: the first on
 // the title screen, each successor while fighting the current boss.
 if(['ready','won','lost'].includes(game.mode))return{required,prefetch:[...new Set(['relic_stage','lobby_mascot','lobby_motion','lobby_icons','training_badge',...packs.collection,...sceneSheets,nextScene,...packs.combat,...upcoming,...packs.depth,...packs.cards,...packs.cosmetic])],boss:upcoming};
 required.push('skin_art','sling_glove');if(game.run.skin!=='classic')required.push('treasure_fx');
 if(game.run.bosses>=13)prefetch.push('result_victory');prefetch.push('result_defeat');
 if(game.mode==='upgrade'||Object.keys(game.run.build).length)required.push(...packs.combat);
 else prefetch.push(...packs.combat);
 prefetch.push(...upcoming,'festival_props');
 prefetch.push(...sceneSheets,nextScene,...packs.depth,...packs.cards,...packs.cosmetic);
 required.push(...require('./card-art-demand').current(game));
 for(const[id,rank]of Object.entries(game.run.build)){const skill=require('../config/terminal-skills').entries[id];if(skill&&rank>=2)prefetch.push(skill.sheet);if(skill&&rank>=3)required.push(skill.sheet);}
 prefetch.push(...require('./card-art-demand').reserve(game));
 // Even a late/failed future painting must never interrupt combat. A dissolve
 // begins only once the destination is decoded; until then keep the old scene.
 for(const[,e]of game.world.query('boss'))required.push(...bosses[kinds.indexOf(e.boss.kind)]||[]);
 if(game.run.defeat)required.push(...bosses[kinds.indexOf(game.run.defeat.kind)]||[]);
 const progress=game.run.time+Math.min(3,game.run.bosses||0)*18;
 if(progress>=260)prefetch.push('enemies');
 if(progress>=280||game.world.query('balloon').some(([,e])=>['pirate','longcat','chick','apple','vulture','splash'].includes(e.balloon.type)))required.push('enemies');
 if(progress>=660)prefetch.push('menagerie');
 if(progress>=700||game.world.query('balloon').some(([,e])=>['kabutack','monkey','thunder-fighter','dolphin'].includes(e.balloon.type)))required.push('menagerie');
 // Fetch the next character sheet well before its time gate, then require only
 // sheets actually on screen. Boss-generated balloons use their own rank gate.
 for(const b of festival)if(!b.artPending&&game.run.time>=b.unlockTime-120&&game.run.bosses>=b.minBosses-1)prefetch.push(b.sheet);
 for(const[,e]of game.world.query('balloon')){const b=festival.find(b=>b.id===e.balloon.type);if(b)required.push(b.sheet);if(e.balloon.summon){const t=require('../config/boss-summons').types.find(t=>t.id===e.balloon.type);if(t)required.push(require('../config/boss-summons').spec(t.bossOwner).sheet);}}
 const next=require('../config/festival-bosses').find(b=>b.id===kinds[game.run.encounters%kinds.length]);
 if(next)for(const b of festival)if(!b.artPending&&b.rank>=next.balloonRank&&b.rank<=next.balloonRank+1)prefetch.push(b.sheet);
 if(game.world.query('stageProp').length||game.world.query('stageHazard').length)required.push('festival_props');
 return{required:[...new Set(required)],prefetch:[...new Set(prefetch)],boss:upcoming};
}
module.exports={demand};


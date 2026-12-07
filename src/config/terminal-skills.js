// One ultimate per shipped Lv.3 ability. Fusions modify the parent ultimate;
// a one-rank fusion by itself never grants a free terminal commitment.
const rows=[
 ['multi','千面分身','volley',9,24,110,2.4],['pierce','贯星巨矛','lance',1,28,34,2.1],['bounce','万象弹珠','ricochet',6,26,24,3],
 ['mage','彗星巡游','comets',3,28,90,3],['ninja','百影齐鸣','shadow',8,26,90,2.6],
 ['tornado','吞天龙卷','vortex',6,32,108,3],['inferno','开幕火山','eruption',3,34,112,2.8],['freeze','冰封谢幕','frost',1,24,145,2.5],['conduit','雷庭审判','chain',8,30,210,2.4],
 ['wind-anchor','天幕风牢','cage',5,28,100,3],['wind-hunter','追猎巨飓','hunt',5,30,96,3],['fire-spread','火种游行','wildfire',4,30,78,3],['fire-nova','爆燃大幕','nova',1,36,145,2.1],
 ['ice-shards','冰棱交响','shards',12,28,105,2.4],['ice-thaw','碎冰钟声','thaw',3,32,120,2.7],['chain-relay','闪电接力赛','relay',10,30,230,2.5],['chain-loop','闭环雷狱','loop',3,32,125,2.7],
 ['cleric','巡夜巨像','guardian',6,24,100,3.5],['alchemist','怪瓶嘉年华','brew',3,30,95,3],['corrode','巨酸蜗龙','acid-wave',6,32,100,3],['stone','地心巨拳','crusher',1,36,120,2],
 ['corrosion-cloud','大瘴气剧场','cloud',6,32,126,3],['stone-well','陨石落井','meteor-well',1,36,125,3],['miasma-spread','瘴气巡游','plague',4,30,100,3],['acid-rain','酸雨倾盆','rain',6,32,105,3],['gravity-well','黑星坍缩','singularity',1,30,130,3],['shatter-ring','碎岩大合唱','rings',3,34,140,2.8]
];
const entries=Object.fromEntries(rows.map(([id,name,mode,count,fuel,radius,life],i)=>[id,{id,name,mode,count,fuel,radius,life,chance:.065,cooldown:18,damage:mode==='nova'||mode==='crusher'?12:mode==='lance'?7:4,sheet:'terminal_'+['a','b','c'][Math.floor(i/9)],row:Math.floor(i%9/3)*2,col:i%3,color:i<9?'#88C8BE':i<18?'#D9A373':'#B2BD7E'}]));
for(const [color,ids]of Object.entries({
 '#E9C470':['multi','pierce','bounce','cleric'],
 '#BE9EE0':['mage','ninja','gravity-well'],
 '#8ECABB':['tornado','wind-anchor','wind-hunter'],
 '#EC9755':['inferno','fire-spread','fire-nova'],
 '#ADDDE7':['freeze','ice-shards','ice-thaw'],
 '#E9E49B':['conduit','chain-relay','chain-loop'],
 '#A8C975':['alchemist','corrode','corrosion-cloud','miasma-spread','acid-rain'],
 '#CDAA79':['stone','stone-well','shatter-ring']
}))for(const id of ids)entries[id].color=color;
const fusionParents={firestorm:['tornado','inferno'],'blizzard':['freeze','tornado'],steam:['inferno','freeze'],meteor:['mage'],thousand:['ninja'],thunderstorm:['tornado','conduit'],frostshock:['freeze','conduit'],rekindle:['inferno','fire-spread'],starvault:['mage'],acidfire:['corrode','inferno'],cryocorrode:['corrode','freeze'],miasma:['corrosion-cloud','miasma-spread'],electrolysis:['corrode','conduit'],shatterstone:['corrode','stone'],lavastone:['stone-well'],icewall:['stone-well'],sandstorm:['stone-well']};
function gate(run){return run.difficultyId==='companion'?{picks:11,bosses:3}:{picks:14,bosses:5};}
function ready(u,run){if((run.build[u.id]||0)!==2)return true;const g=gate(run);return (run.buildPicks||0)>=g.picks&&(run.bosses||0)>=g.bosses&&(!u.evolves?.length||u.evolves.every(id=>(run.build[id]||0)>=2));}
module.exports={entries,fusionParents,gate,ready,globalCooldown:3.5,activeLimit:2};

const rare=(id,name,icon,requires,short,details,extra={})=>({id,name,icon,max:1,weight:1.5,color:'#B58CBA',effect:{[id]:1},tags:['异变'],kind:'异变',source:'opportunity',requires,short,description:short.join(' · '),details,minPicks:5,...extra});
const trade=(id,name,icon,short,details)=>({id,name,icon,max:1,weight:3,color:'#B79961',effect:{},tags:['交易'],kind:'交易',source:'opportunity',short,description:short.join(' · '),details,transaction:true,minPicks:4});
module.exports=[
 rare('relay-nail','雷针接地','relay-nail',{conduit:1},['命中留下雷针','闪电借针转向'],['每次发射最多留一根短命雷针，全场最多三根。','后续闪电能经过雷针寻找远处目标。','仅战利品机会出现；本局只能选择一种异变。']),
 rare('reverse-flame','逆燃之芯','reverse-flame',{inferno:1},['火焰沿来路回烧','形成移动火带'],['火场沿主弹来路缓慢回烧。','寿命、伤害燃料与场数量仍有上限。','仅战利品机会出现；本局只能选择一种异变。']),
 rare('borrowed-eye','借命风眼','borrowed-eye',{tornado:1},['最大心永久−1','风眼吞弹再喷双刃'],['永久失去一颗最大心，换取风眼吞弹能力。','每个风眼最多吞一颗主弹，转为两枚短命追击刃。','不吞次级弹，不递归；本局只能选择一种异变。'],{minLives:2,minMaxLives:2}),
 rare('afterimage','影幕复射','afterimage',{},['满拉留下残影','稍后再射一枚追击'],['满拉发射后，250毫秒后伴射一枚追击弹。','只继承霜火状态，不再次产生场或复射。','暂停不推进；本局只能选择一种异变。']),
 trade('safety-net','应急保单','ward',['恢复一颗心','获得一张无敌牌'],['立即恢复一心，获得一张不败时刻。','不占能力位置；奖励保存在手牌或待补区。','消耗本次构筑选择，换取眼前安全。']),
 trade('invest-boss','下一幕的约定','seed',['交出本次Boss手牌','下次Boss获稀有候选'],['交出尚未使用的本次Boss奖励牌。','下一次打赢Boss后，提供符合条件的稀有候选。','只保证候选机会，不指定异变，不占能力位置。']),
 {...trade('field-supply','整备补给','ward',['保留全部构筑','获得一张主动牌'],['不替换已有能力，获得一张主动牌。','位置填满后仍可保持当前路线。','满手奖励进入待补区，不消耗能力位置。']),source:undefined,minPicks:8,weight:1,repeatable:true}
];

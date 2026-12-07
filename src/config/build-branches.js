const make=(id,name,root,other,short,details,extra={})=>({id,name,icon:id,color:root==='tornado'?'#69A990':root==='inferno'?'#CD7443':root==='freeze'?'#79B9D1':'#D9BE59',max:1,weight:3,effect:{[id]:1},tags:[root==='tornado'?'风':root==='inferno'?'火':root==='freeze'?'冰':'电'],short,details,description:short.join(' · '),kind:'分支',requires:{[root]:1},excludes:[other],evolves:[root],minPicks:5,...extra});
module.exports=[
 make('wind-anchor','定风之眼','tornado','wind-hunter',['驻留收拢','风心牵住邻球'],['龙卷留在落点，持续收拢附近气球。','风心内的首个目标被短暂牵住，不叠加伤害。','与追猎风眼互斥，沿用龙卷的位置。']),
 make('wind-hunter','追猎风眼','tornado','wind-anchor',['龙卷追敌','接触后寻找下一只'],['龙卷以有限速度追踪附近气球。','接触一只后转向下一只，不延长场寿命。','与定风之眼互斥，沿用龙卷的位置。']),
 make('fire-spread','逐烛传薪','inferno','fire-nova',['余火蔓延','沿燃烧目标迁移'],['火场熄灭时，移向附近仍在燃烧的气球。','只传播一次，伤害与寿命都有上限。','与焰心爆燃互斥，沿用火场的位置。']),
 make('fire-nova','焰心爆燃','inferno','fire-spread',['积蓄后爆燃','提前结束火场'],['火场先蓄积，再向周围释放一次火焰冲击。','0.9秒后提前结束，不再持续铺火。','与逐烛传薪互斥，沿用火场的位置。']),
 make('ice-shards','冰棱散射','freeze','ice-thaw',['击碎冰壳','向邻敌射出冰针'],['冻结中的气球被直接击破时，飞出两枚冰针。','冰针继承霜冻但不能再次碎裂派生。','与解冻重击互斥，沿用冻结的位置。']),
 make('ice-thaw','解冻重击','freeze','ice-shards',['冰封蓄能','解冻时震击一次'],['冰封结束时，对该气球产生一次重击。','依赖完整冻结过程，不能靠重复冻结无限触发。','与冰棱散射互斥，沿用冻结的位置。']),
 make('chain-relay','雷网远行','conduit','chain-loop',['逐级远传','闪电寻找更远目标'],['闪电传导距离扩大，沿更多不同目标前进。','仍共享次级命中预算，不往返递归。','与闭环回击互斥，沿用雷网的位置。']),
 make('chain-loop','闭环回击','conduit','chain-relay',['收束双敌','传导后回击首敌'],['雷电集中在两个邻敌之间，最后回击原目标一次。','回击消耗原有传导预算，不再次触发传导。','与雷网远行互斥，沿用雷网的位置。'])
];

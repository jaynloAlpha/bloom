// Permanent points are bought once; allocation can be changed freely at home.
const stats=[
 {id:'damage',name:'硬派弹丸',icon:'power',cap:8,step:3,unit:'% 伤害'},
 {id:'haste',name:'快手皮筋',icon:'speed',cap:8,step:2,unit:'% 冷却缩减'},
 {id:'hearts',name:'厚脸皮',icon:'ward',cap:2,step:1,unit:'颗生命上限'},
 {id:'xp',name:'开窍笔记',icon:'learn',cap:8,step:2,unit:'% 经验'},
 {id:'coins',name:'零钱嗅觉',icon:'seed',cap:8,step:1,unit:'% 金币掉率'},
 {id:'rerolls',name:'再来一签',icon:'bounce',cap:2,step:1,unit:'次重抽'}
];
// Gentle entry, then a widening gold sink as permanent power accumulates.
// Count is owned points, so allocation/reset never discounts the next purchase.
const price=count=>Math.round((100+60*count+4*count*count)/10)*10;
module.exports={stats,maxPoints:stats.reduce((n,s)=>n+s.cap,0),price};

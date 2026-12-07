const relics=[
 {id:'forgetful-gramophone',name:'健忘留声机',tier:1,icon:'mage',special:'gramophone',detail:'手动伤害+35%。记住最近的攻击/召唤牌；3次手动射击后在原处重演，自动需6次，重演不消耗手牌'},
 {id:'last-train-ticket',name:'末班车车票',tier:1,icon:'pierce',special:'train',detail:'手动伤害+35%。满拉命中将最多4颗球排成一列；手动列车停留更久，散队后短暂加速'},
 {id:'shy-register',name:'胆小收银机',tier:2,icon:'seed',special:'cashier',detail:'手动伤害+35%。第1/6/11场Boss可手动击中收银机加码，迎战讨债气球；胜利追加金币'},
 {id:'two-faced-pouch',name:'两副面孔的球托',tier:2,icon:'bounce',special:'pouch',detail:'手动伤害+35%。短拉软球额外弹墙、伤害×1.45；满拉尖弹伤害×2.15并额外穿透2次'},
 {id:'five-shot-drum',name:'五响转盘',tier:3,icon:'multi',special:'orbit',detail:'手动伤害+35%。转圈后连射5波扇形弹幕，核心伤害等效普通齐射7.5次，另有轻型侧弹；多重同步增强，最快1.2秒恢复'},
 {id:'returning-glove',name:'回头客手套',tier:2,icon:'bounce',special:'glove',detail:'手动伤害+35%。每4次手动攻击可产生回返球，接近球托时下拉接球；下一发强化，连续接住更强'},
 {id:'lazy-metronome',name:'磨蹭节拍器',tier:2,icon:'crit',special:'metronome',detail:'手动伤害+35%。蓄满后金星亮起时松手，伤害×2.5并额外穿透；命中使附近气球短暂停顿'}
];
const order=['companion','relaxed','standard','challenge','carnival'];
function reward(run,kind){const i=Math.max(0,order.indexOf(run.rewardDifficulty||run.difficultyId));return(kind==='cashier'?[120,180,300,480,720]:[120,180,300,450,600])[i];}
module.exports={relics,reward,order,manualDamage:1.35,orbitEquivalent:7.5,orbitRecoveryShots:6,orbitMinRecovery:1.2,goldChance:.004,goldLimit:2,goldGap:90};

// Tier numbers drive materials and animation only; tier names are never UI copy.
const skins=[
 ['classic','老橡木',0,'power','#BA8651','瞌睡树精 · 不情愿地营业'],
 ['ember','赤角小鬼',0,'fire','#C76D43','红角小恶魔 · 眯眼坏笑'],
 ['frost','冰牙海象',0,'ice','#82AFBD','冰牙海象 · 胡子随弓抖'],
 ['jade','呱呱乐手',0,'wind','#7DAB8B','大眼青蛙 · 笑得合不拢嘴'],
 ['violet','星眼黑猫',1,'mage','#A385C6','月镜黑猫 · 星屑轻随'],
 ['gold','鼓腮金号',1,'crit','#D5B864','鼓腮金号 · 发射闪金'],
 ['storm','电台怪客',1,'electric','#6CAABD','坏脾气电台 · 电光闪烁'],
 ['solar','烈日国王',2,'inferno','#EAA153','烈日国王 · 炽金焰冠'],
 ['lunar','瞌睡月蛾',2,'ice','#A7DDE4','打盹月蛾 · 月华流光'],
 ['seraph','晨曦天使',3,'ward','#F4DA98','象牙金羽 · 每次发射舒展半透明天使翼']
].map(([id,name,tier,icon,color,detail],art)=>({id,name,tier,icon,color,detail,art,type:'skin'}));
const relics=[
 {id:'ticket',name:'幸运票根',tier:0,icon:'learn',detail:'开局多一次重抽',rerolls:1},
 {id:'bandage',name:'旧日绷带',tier:0,icon:'ward',detail:'开局携带一张缝补',card:'heal-one',unlock:'ward'},
 {id:'windmill',name:'纸风车',tier:0,icon:'wind',detail:'风系构筑更易相遇',unlock:'tornado'},
 {id:'candle',name:'旧烛台',tier:1,icon:'fire',detail:'自带烛焰 · 火系更易相遇',starter:'fire',unlock:'inferno'},
 {id:'lucky-root',name:'命运怀表',tier:1,icon:'seed',detail:'多两次重抽 · 配套略易相遇',rerolls:2},
 {id:'frost-letter',name:'霜纹圣柩',tier:2,icon:'ice',detail:'自带霜针、全屏冻结牌与一次重抽',starter:'ice',card:'absolute-winter',rerolls:1},
 {id:'stone-charm',name:'磐石圣印',tier:2,icon:'stone',detail:'自带磐石 · 生命上限增加一颗',starter:'stone',hearts:1},
 {id:'halo-crown',name:'晨曦羽冠',tier:3,icon:'ward',detail:'多两颗心、两次重抽，携带护符与不败时刻',starter:'ward',hearts:2,rerolls:2,card:'aegis'},
 {id:'penny-magnet',name:'贪财小磁铁',tier:0,icon:'seed',detail:'金币掉率由12%升至18%，本局掉币上限+60',coinChance:.06,coinCap:60},
 {id:'study-lens',name:'开窍放大镜',tier:0,icon:'learn',detail:'所有经验获得量增加15%',xp:1.15},
 {id:'bottomless-purse',name:'漏底聚宝袋',tier:1,icon:'seed',detail:'每次掉币额外+2枚，本局掉币上限+60',coinValue:2,coinCap:60},
 {id:'last-match',name:'背水火柴',tier:1,icon:'fire',detail:'当前生命低于3颗时，所有攻击伤害增加45%',lowHearts:3,lowDamage:1.45},
 {id:'devil-contract',name:'小鬼借据',tier:2,icon:'glass',detail:'生命上限-2，伤害+25%；每次掉币+2、掉币上限+120、通关金币+50%',hearts:-2,damage:1.25,coinValue:2,coinCap:120,coinVictory:1.5}
,...require('./special-relics').relics].map((r,art)=>({...r,art,type:'ability'}));
const legacy={'spark':'lucky-root','acid-bottle':'stone-charm','first-flame':'candle','first-breeze':'windmill','fervent-heart':'halo-crown'};
const tierWeights=[40,34,20,6],cost=2;
const find=(type,id)=>(type==='skin'?skins:relics).find(i=>i.id===id);
const pool=[...relics,...skins];
const weights=pool.map(i=>({...i,weight:tierWeights[i.tier]/pool.filter(p=>p.tier===i.tier).length}));
module.exports={skins,relics,legacy,tierWeights,cost,pool:weights,find};


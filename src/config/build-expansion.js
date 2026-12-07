const colors={burn:'#C5663F',frost:'#5599A7',gust:'#669B88',charge:'#C4A94B',string:'#A66C51',momentum:'#B46F85',acid:'#899B54',stone:'#9C8870'};
const styles=['mage','ninja','cleric','alchemist'];
const card=(id,name,role,port,short,text,extra={})=>({id,name,icon:id,role,kind:role==='style'?'流派':role==='element'?'元素':role==='core'?'质变':'能力',color:colors[port]||colors.acid,effect:{[id]:1},max:1,weight:2.5,tags:[port==='acid'?'腐蚀':port==='stone'?'磐石':({burn:'火',frost:'冰',gust:'风',charge:'电',string:'满弦',momentum:'节拍'})[port]||'职业'],ports:{produce:[],consume:[],convert:[]},short,details:[text],description:short.join(' · '),set:'depth-expansion',...extra});
const rank=(u,lines)=>{u.ranks=[{effect:u.effect,short:u.short,details:u.details},...lines.map(([a,b,text],i)=>({effect:{},short:[a,b],details:[text,'沿用预算，不再递归派生。'],clause:u.id+':'+(i+2),minPicks:i?11:6,minBosses:i?2:1}))];u.max=3;return u;};
const cards=[
 rank(card('cleric','巡夜圣职','style','momentum',['护住漏球召哨兵','满拉三中补护符'],'自带一次护符，拦住漏球后召唤短命哨兵。八秒冷却结束后，三次满拉命中补回护符；最多一名哨兵。',{weight:4,tags:['职业','保护'],color:'#AE9464',excludes:styles.filter(x=>x!=='cleric'),ports:{produce:['string'],consume:['string'],convert:[]}}),[
  ['哨兵先救压线','首箭推退威胁','哨兵优先射击压线目标，首次射击附带推退。'],
  ['哨兵继承元素','只取一种状态','哨兵继承召唤时火、冰、腐蚀、磐石中的一种状态；次级弹不再触发职业与领域。']]),
 rank(card('alchemist','瓶中炼金师','style','burn',['满拉回收标记','下发瓶弹变招'],'命中留下回收标记，再次满拉命中可收回一种状态。下一发瓶弹按药剂破碎变招，无元素也能回收空瓶。',{weight:4,tags:['职业','回收'],color:'#8C7199',excludes:styles.filter(x=>x!=='alchemist'),ports:{produce:['burn'],consume:['burn','frost','charge'],convert:[]}}),[
  ['短拉保留药剂','满拉才释放','有药剂时，短拉不消耗药剂；满拉才让瓶弹破碎变招。'],
  ['双瓶轮转','存两种不同药剂','可保存两种不同药剂，按回收顺序逐发释放；一发只用一瓶。']]),
 rank(card('corrode','酸蚀泡','element','acid',['贴体持续蚀壳','剥壳再传邻敌'],'主弹命中叠腐蚀，最多三层，每0.5秒侵蚀；每次主命中只补入其伤害54%的酸量，最多储存162%，次级命中不补酸。标记持续4秒。退阶或击破时消耗一层向邻敌传蚀；Boss三次命中也能触发。',{weight:4,ports:{produce:['burn'],consume:[],convert:[]}}),[
  ['独敌回溅','无邻敌也能传蚀','没有邻敌时，将传蚀改为回溅仍存活的原目标。'],
  ['满层化酸针','耗尽腐蚀再贯穿','三层腐蚀触发传蚀时，耗尽全部层数，改为射出一枚贯穿酸针。']]),
 rank(card('stone','磐石印','element','stone',['标重横推','撞到邻球才碎击'],'主弹标记并横推气球，真正撞到邻球时消耗标记碎击。Boss不能被推，三次命中改为崩出石片。',{weight:4,ports:{produce:['gust'],consume:[],convert:[]}}),[
  ['借墙横推解围','孤敌向上退让','借墙命中没有邻敌时，消耗质量标记推退目标一次。'],
  ['碰撞迸碎石','波及另一邻敌','真正碰撞后，可再用剩余追加预算向另一邻敌崩出一枚石片。']]),
 rank(card('corrosion-cloud','腐蚀云','core','acid',['剥壳留酸雾','需酸蚀与配套'],'酸蚀泡＋穿透／爆破。退阶时留下短命酸雾，有限燃料侵蚀范围内气球；每次发射只占一组留场。',{requires:{corrode:1},requiresAny:['pierce','blast'],minPicks:5,ports:{produce:['burn'],consume:['burn'],convert:[]}}),[
  ['余酸附厚球','消散不补燃料','自然消散时，把剩余燃料集中到一只腐蚀目标。'],
  ['满拉剥Boss甲','收招时可留云','满拉命中收招中的Boss时，也可用本次留场额度制造腐蚀云，不按Boss血量比例扣伤。']]),
 rank(card('stone-well','磐石井','core','stone',['标重收拢','结束撞击标记者'],'磐石印＋弹射／重弹。命中留井，收拢并标重气球，结束时消耗标记撞击；Boss受撞击但不位移。',{requires:{stone:1},requiresAny:['bounce','power'],minPicks:5,ports:{produce:['gust'],consume:['gust'],convert:[]}}),[
  ['落井在两敌间','调整聚拢落点','存在邻球时，把井放在命中者与邻球之间。'],
  ['余石留印','等下一发再撞','井结束后，给幸存气球留一次短时质量标记，等待下一发主弹推挤。']])
];
const branches=[
 ['miasma-spread','瘴气蔓延','corrosion-cloud','acid-rain','acid',['剥壳引云迁移','只迁移一次'],'云内气球退阶时，酸云沿轨迹移向该目标一次，不补燃料与寿命。',[
  ['传云先救压线','不增加迁移次数','迁移优先选择附近更靠近防线的腐蚀目标。'],['迁移留下酸迹','沿途共享燃料','迁移轨迹也可侵蚀经过的目标，和云体共享燃料与命中锁。']]],
 ['acid-rain','酸雨','corrosion-cloud','miasma-spread','acid',['酸雾改间歇落雨','预示后再侵蚀'],'把持续酸雾改成间歇落酸，先显露落点，再集中侵蚀；不增加场燃料。',[
  ['首雨锁定厚球','之后落点固定','第一次落雨前，落点移向范围内最厚的目标一次。'],['末雨穿过球群','先蚀后方未染者','最后一轮落酸优先侵蚀纵向通道中尚未腐蚀的目标。']]],
 ['gravity-well','重力井','stone-well','shatter-ring','stone',['放弃结束撞击','驻留收拢更久'],'井持续收拢，但放弃正常结束撞击，不把控制直接变成额外伤害。',[
  ['井口短暂牵住','每井最多两只','第一次进入井心的两只气球各短暂停留一次。'],['散井向上释放','最多推退三球','结束时把井内最多三只气球向上推退一次，不追加伤害。']]],
 ['shatter-ring','碎石环','stone-well','gravity-well','stone',['蓄积后爆环','提前结束收拢'],'井蓄积0.8秒后释放碎石环并提前结束，只打有质量标记的目标。',[
  ['爆前贴近厚球','只锁一次爆心','0.6秒时移到范围内最厚的标记目标位置，仍在0.8秒爆开。'],['余石凝追针','耗剩余井燃料','爆环后若还有燃料与追加预算，向一只邻敌送出碎石针。']]]
];
for(const[id,name,root,other,port,short,text,rs]of branches)cards.push(rank(card(id,name,'core',port,short,text,{kind:'分支',requires:{[root]:1},evolves:[root],excludes:[other],minPicks:7,ports:{produce:[port==='acid'?'burn':'gust'],consume:[port==='acid'?'burn':'gust'],convert:[]}}),rs));
const stoneFusions=['lavastone','icewall','sandstorm'];
for(const[id,name,port,requires,root,short,text]of [
 ['acidfire','酸焰','acid',{corrode:1,fire:1},null,['退阶传蚀带火','消耗腐蚀再传薪'],'传蚀附带余火，只消耗一次腐蚀与追加预算，不让火焰再次生成传蚀。'],
 ['cryocorrode','冻蚀','frost',{corrode:1,ice:1,freeze:1},null,['冰封暂存腐蚀','解冻消耗后结算'],'冻结期间腐蚀不衰减，解冻时消耗最多两层结算一次；不能重置冻结抗性。'],
 ['miasma','游走毒雾','acid',{'corrosion-cloud':1,wind:1},'corrosion-cloud',['酸雾追踪标记者','离开原有位置'],'腐蚀云改为慢速追随腐蚀目标，不同时留下原地酸雾，伤害与寿命共用。'],
 ['electrolysis','电解','charge',{corrode:1,electric:1},null,['首跳搬运腐蚀','每次发射仅一次'],'真实传导的第一跳可消耗首敌一层腐蚀并搬到受击者，不附赠额外雷链。'],
 ['shatterstone','碎岩蚀爆','stone',{corrode:1,stone:1},null,['剥壳消耗双印','腐蚀改碎石溅射'],'有质量标记的目标剥壳时，消耗标记和腐蚀，把正常传蚀改为两邻敌碎石溅射。'],
 ['lavastone','熔岩井','burn',{'stone-well':1,fire:1},'stone-well',['井结束变火坑','放弃结束撞击'],'先聚拢，随后放弃石击改成短命火坑；沿用剩余燃料，与其他磐石井进化互斥。'],
 ['icewall','凝霜冰墙','frost',{'stone-well':1,ice:1},'stone-well',['井收束成冰障','每敌只拦一次'],'井变为短命冰障，拦截向下穿过的气球；不冻结Boss、不刷新抗性，放弃结束石击。'],
 ['sandstorm','回摆沙暴','gust',{'stone-well':1,wind:1},'stone-well',['收拢推开交替','失去持续吸附'],'用节拍交替收拢与推开，不让往返位移反复结算碰撞伤害。']
])cards.push(card(id,name,'core',port,short,text,{kind:'融合',fusion:true,requires,evolves:root?[root]:undefined,minPicks:6,excludes:stoneFusions.includes(id)?stoneFusions.filter(x=>x!==id):[],ports:{produce:[port==='acid'?'burn':port==='stone'?'gust':port],consume:[port==='acid'?'burn':port==='stone'?'gust':port],convert:[]}}));
const stores=['ember-jar','ice-cellar','wind-bag','capacitor','string-box','momentum-pool'];
for(const[id,name,port,requires,any,short,text]of [
 ['igniter','借墙引燃器','burn',{fire:1,bounce:1},null,['触墙后首次命中','余焰洒向邻球'],'触墙后的首次主弹命中，花追加预算点燃两只邻球；不无条件替代烛焰。'],
 ['condenser','短弦冷凝片','frost',{ice:1},null,['短拉把霜散开','放弃满弦换控场'],'短拉首次命中，花追加预算把霜散到两邻球；不附赠冻结。'],
 ['blower','贴墙鼓风机','gust',{wind:1},null,['贴墙命中横收','与上推分开作用'],'靠近侧墙命中时，把最多三只邻球横向拉近；每次发射一次。'],
 ['coil','借墙线圈','charge',{electric:1,bounce:1},null,['首次触墙后导电','首跳可跨更远'],'触墙后的第一跳导电可跨180像素，跳数与次级预算不增加。'],
 ['ember-jar','火种罐','burn',{fire:1},null,['收走当前燃烧','下一发破瓶传火'],'消耗命中目标的燃烧，储存一瓶；下一发首碰把火种传向两邻敌。'],
 ['ice-cellar','霜封匣','frost',{ice:1},null,['收走未冻结的霜','下一发碎出冰针'],'消耗未冻结目标的霜，下一发首碰散出两枚不递归的冰针。'],
 ['wind-bag','聚风袋','gust',{wind:1},null,['延后本发推退','下发扩大推退域'],'储存时放弃本次发射的风推退，下一发首碰在更大范围推退最多三球。'],
 ['capacitor','蓄雷瓶','charge',{electric:1},null,['延后本发雷链','下发瓶破双导电'],'储存时放弃本次发射雷链，下一发首碰释放两次有预算的短链；不递归传导。'],
 ['string-box','弦匣','string',{},['focus','pierce','ninja','cleric','alchemist'],['借出一次贯穿','下发归还穿透'],'主弹有额外穿透时，存走一次穿透，下一发的中央主弹再获得一次穿透。'],
 ['momentum-pool','节拍池','momentum',{},['crit','thousand','meteor'],['暂存第三发伴射','下发化追踪一击'],'收走第三发的伴射或陨星爆破，下一发首碰送出一枚追踪弹。'],
 ['quick-string','回折快弦','string',{},['ninja','pierce','bounce'],['短拉直飞再折返','与孤注满弦互斥'],'短拉变为短程直线回旋弹，不吃重力，飞行0.45秒后回弹弓；不增加伤害。'],
 ['fixed-string','稳持定弦','string',{},['focus','mage','cleric','alchemist'],['满拉稳持后放手','中央主弹会追踪'],'拉满后保持至少0.3秒，中央主弹转为追踪；不放宽满拉阈值。'],
 ['combo-talisman','连中符','momentum',{},['mage','ninja','cleric','alchemist'],['三发连中蓄节拍','漏球会清空连中'],'连续三次发射命中，蓄一次下发节拍；每次发射只算一次，漏球清空连中。'],
 ['momentum-hammer','节拍重锤','momentum',{},['crit','thousand','meteor','combo-talisman'],['第三发改冲击','舍弃节拍伴射'],'第三发舍弃原节拍伴射或陨星爆破，改为首碰时冲击邻敌；不增加基础伤害。']
])cards.push(card(id,name,'support',port,short,text,{requires,requiresAny:any||undefined,minPicks:3,weight:1.8,reservoir:stores.includes(id)?port:undefined,excludes:stores.includes(id)?stores.filter(x=>x!==id):id==='quick-string'?['focus']:[],ports:{produce:[],consume:[port],convert:[]}}));
for(const[id,name,from,to,requires,any,short,text]of [
 ['burn-to-gust','火借风势','burn','gust',{fire:1},null,['消耗余焰','换一次推退'],'消耗命中目标0.6秒燃烧，换一次小范围推退；无有效目标不扣除。'],
 ['frost-to-charge','冷凝生电','frost','charge',{ice:1},null,['消耗霜时长','换邻敌一次导电'],'消耗命中目标0.6秒霜，向一只邻敌导电；不清冻结或冻结抗性。'],
 ['gust-to-string','顺风借弦','gust','string',{wind:1},null,['消费本次风推','下发借一次贯穿'],'本次确实推退了气球才可转换，下一发中央主弹借一次贯穿，不自动满拉或免费发射。'],
 ['string-to-momentum','满弦成拍','string','momentum',{},['focus','crit','cleric','alchemist'],['消耗满弦判定','下发提早到节拍'],'本次失去满弦追击／破盾判定，换下一发提早触发第三发节拍。'],
 ['charge-to-burn','过载发热','charge','burn',{electric:1},null,['消耗导电余荷','受击目标燃烧'],'真实导电留下的余荷可转成一次余焰，不增加雷链次数。'],
 ['momentum-to-frost','节拍凝霜','momentum','frost',{},['crit','thousand','meteor','combo-talisman'],['舍弃节拍伴射','换压线目标附霜'],'消耗第三发节拍或已蓄节拍，舍弃对应伴射，给一只压线目标附霜；有冻结核心才可短冻。']
])cards.push(card(id,name,'support',from,short,text,{requires,requiresAny:any||undefined,minPicks:5,weight:1.6,details:[text,'一发最多衔接两次转换；与追加招式共用机会，不能循环产能。'],conversion:{from,to},ports:{produce:[to],consume:[from],convert:[from+'>'+to]}}));
// Each well has one terminal form. Combining a timed ring with a lava phase
// would erase the ring's event; reject that draft instead of offering a dead rank.
const wellForms=['gravity-well','shatter-ring','lavastone','icewall','sandstorm'];
cards.find(u=>u.id==='cleric').ranks[2].requiresAny=['fire','ice','corrode','stone'];
for(const u of cards){if(wellForms.includes(u.id))u.excludes=[...new Set([...u.excludes||[],...wellForms.filter(id=>id!==u.id)])];if(u.id==='acid-rain')u.excludes.push('miasma');if(u.id==='miasma')u.excludes.push('acid-rain');}
module.exports=cards;

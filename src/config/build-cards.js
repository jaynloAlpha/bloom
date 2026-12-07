// 基础牌改变攻击动作；强构筑必须同时满足元素、配套能力和已选次数。
const card = (id, name, color, effect, tags, short, details, extra = {}) =>
  ({ id, name, icon: id, color, max: 1, weight: 3, effect, tags, short, details, tag: tags[0], description: short.join(' · '), kind: '能力', ...extra });
module.exports = [
  card('power', '破壳重弹', '#B95F49', { damage: 1 }, ['通用'], ['一击破厚球'], ['基础伤害由1变2，专门对付厚气球。', '只出现一次，不用反复堆伤害。'], { minPicks: 3 }),
  card('multi', '双生弹丸', '#698C76', { projectiles: 1 }, ['忍者'], ['多一颗弹丸', '各自继承元素'], ['每次多射一颗，呈小角度散开。', '每颗都保留元素与穿透，最多三颗。'], { max: 2, weight: 4 }),
  card('pierce', '一箭穿云', '#567D98', { pierce: 1 }, ['忍者', '风'], ['穿过再打一球'], ['每颗弹丸多击穿一个目标。', '同一弹丸不会反复伤害同一目标。'], { max: 2, weight: 4 }),
  card('bounce', '弹跳魔法', '#887395', { bounce: 1 }, ['忍者', '风'], ['侧墙弹射', '绕后打弱点'], ['每颗弹丸增加一次侧墙反弹。', '可斜射绕过 Boss 正面的吸入口。'], { max: 2, weight: 4 }),
  card('blast', '爆米花派对', '#B58832', { blast: 46 }, ['法师', '火'], ['命中炸开一圈'], ['命中后炸到周围气球，继承燃烧和霜。', '爆破不再引爆，避免无限连锁。'], { weight: 4 }),
  card('crit', '节拍双响', '#B46F85', { crit: 0 }, ['忍者'], ['每三发伴射星弹'], ['每第三次发射，额外飞出一颗星弹。', '星弹完整继承元素，无伤害折扣。'], { minPicks: 2 }),
  card('learn', '灵感满满', '#758652', { xpMultiplier: 0.25 }, ['成长'], ['更快获得新能力'], ['击破经验增加四分之一，只出现一次。', '当前攻击不变，适合早期投资。'], { kind: '成长', minPicks: 3 }),
  card('speed', '直射银针', '#5F8993', { speedMultiplier: 0.15 }, ['风'], ['直线飞行', '不再受重力'], ['弹丸取消重力，初速略微提高。', '更容易瞄准远处和侧墙反弹。']),
  card('mage', '星术师', '#8976AF', { mage: 1 }, ['法师'], ['星核追击邻敌', '继承燃烧与霜'], ['命中后向附近另一目标追加星击。', '满拉命中Boss，星核回返追加一次攻击。', '追击携带燃烧和霜，与影忍互斥。'], { kind: '流派', excludes: ['ninja'], weight: 4 }),
  card('ninja', '影忍', '#667C88', { ninja: 1 }, ['忍者'], ['快射手里剑', '自带一次穿透'], ['手里剑快射、快飞，自带一次穿透。', '满拉命中Boss，嵌入的回刃追加一次攻击。', '回刃不递归，与星术师互斥。'], { kind: '流派', excludes: ['mage'], weight: 4 }),
  card('fire', '烛焰', '#C5663F', { fire: 1 }, ['火', '法师'], ['灼烧 · 击破传火'], ['命中灼烧1.8秒，击破后传火给邻球。', '星击、爆破、导电也会携带灼烧。', '配合爆破／法师／重弹解锁余烬火场。'], { kind: '元素', weight: 4 }),
  card('ice', '霜针', '#5599A7', { ice: 1 }, ['冰'], ['减速 · 霜花扩散'], ['命中减速，击破把霜花传给邻球。', '基础霜针不能冻结，保留进化空间。', '配合穿透／法师／护符解锁绝对零度。'], { kind: '元素', weight: 4 }),
  card('wind', '回风', '#669B88', { wind: 1 }, ['风', '忍者'], ['风压推退', '额外穿透一球'], ['命中推退邻近气球，并携带燃烧与霜。', '额外穿透一球；连续推退有短暂恢复间隔。', '配合穿透／弹射／忍者解锁驻留龙卷。'], { kind: '元素', weight: 4 }),
  card('electric', '电火花', '#C4A94B', { electric: 1 }, ['电'], ['闪电跳向邻球'], ['命中向一个邻近目标跳电，完整伤害。', '传导也会携带燃烧和霜，不无限递归。', '配合多弹／法师／银针解锁雷网传导。'], { kind: '元素', weight: 4 }),
  card('ward', '缝补护符', '#9B8969', { ward: 1 }, ['稳健', '冰'], ['回一心 · 挡漏球', '每20杀修复护符'], ['恢复一心，并抵挡下一次漏球扣心。', '每击破20球修复护符，只存一次。', '满血也有防护作用。'], { minPicks: 2 }),
  card('glass', '玻璃誓约', '#BC6672', { glass: 1 }, ['冒险'], ['两枚45%伤害玻璃刃','本局最大心−1 · 漏球多扣心'], ['接受时本局生命上限减少一颗，移除誓约不返还。', '每发伴射两枚45%伤害玻璃刃，继承霜火与穿透，不再触发职业追击、爆破或领域。', '漏球多扣一心，护符仍可挡住。'], { kind: '冒险', minLives: 2, minMaxLives:2, minPicks: 3 }),
  card('focus', '孤注满弦', '#A66C51', { focus: 1 }, ['冒险'], ['只可满拉发射', '贯穿 · 冲击波'], ['拉力达到88%才能发射，短拉取消。', '满弦额外贯穿三球，命中炸出冲击波。', '不乘伤害，代价是更长拉距。'], { kind: '冒险', minPicks: 3 }),
  card('seed', '共生种子', '#809454', { seed: 1 }, ['成长'], ['20杀孵化伴射', '40杀长成双精灵'], ['暂时不改变主弹伤害。', '此后20杀伴射一精灵，40杀伴射两只，每只35%伤害。', '精灵继承霜火与穿透，不再触发职业追击、爆破或领域。'], { kind: '成长', minPicks: 2 }),
  card('tornado', '驻留龙卷', '#69A990', { tornado: 1 }, ['风'], ['小龙卷收拢气球', '偏控制 · 伤害有限'], ['需回风＋穿透／弹射／影忍任一。', '每次发射只留一组场，风刃每次最多打三球。', '持续1.6秒，叠场不叠伤，不能无限续场。'], { kind: '质变', requires: { wind: 1 }, requiresAny: ['pierce', 'bounce', 'ninja'], minPicks: 3 }),
  card('inferno', '余烬火场', '#CD7443', { inferno: 1 }, ['火'], ['命中铺开火场', '途经持续灼烧'], ['需烛焰＋爆破／星术师／重弹任一。', '至少已选三次；命中留下持续火场。', '持续2.4秒，每轮最多灼烧四球，不叠场伤害。'], { kind: '质变', requires: { fire: 1 }, requiresAny: ['blast', 'mage', 'power'], minPicks: 3 }),
  card('freeze', '绝对零度', '#79B9D1', { freeze: 1 }, ['冰'], ['霜针变为冻结', '打碎冰壳波及邻敌'], ['需霜针＋穿透／星术师／护符任一。', '至少已选三次；冻结气球0.9秒。', '冻结后有抗性间隔，Boss只减速。'], { kind: '质变', requires: { ice: 1 }, requiresAny: ['pierce', 'mage', 'ward'], minPicks: 3 }),
  card('conduit', '雷网传导', '#D9BE59', { conduit: 1 }, ['电'], ['闪电逐个传四敌', '霜火随雷电扩散'], ['需电火花＋多弹／星术师／银针任一。', '至少已选三次；闪电依次传到四敌，后续跳跃逐渐衰减。', '单次不重复目标，不能反向无限传导。'], { kind: '质变', requires: { electric: 1 }, requiresAny: ['multi', 'mage', 'speed'], minPicks: 3 }),
  card('firestorm', '火龙卷', '#BE6D42', { firestorm: 1 }, ['火', '风'], ['龙卷进化为火旋', '控场换为灼烧清群'], ['龙卷＋烛焰，或火场＋回风，融合为火旋。', '替换普通场，不额外叠放龙卷和火场。', '与雷暴风眼互斥；保留元素弹丸能力。'], { kind: '质变',fusion:true,recipePaths:[['tornado','fire'],['inferno','wind']],excludes:['thunderstorm'],requires: { fire: 1, wind: 1 }, requiresAny: ['tornado', 'inferno'], minPicks: 4 }),
  card('blizzard', '碎霜风暴', '#6298B0', { blizzard: 1 }, ['冰', '风'], ['冰壳击碎成风暴'], ['需霜针＋回风＋冻结／龙卷任一。', '击破霜冻气球，向周围抛出冰片。', '冰片携带冻结，不再递归碎裂。'], { kind: '质变', requires: { ice: 1, wind: 1 }, requiresAny: ['freeze', 'tornado'], minPicks: 4 }),
  card('steam', '冷热剧变', '#A28FAD', { steam: 1 }, ['火', '冰'], ['冷热相撞爆裂'], ['需烛焰＋霜针，至少已选三次。', '冰火的小蒸汽升级成大范围爆裂。', '同一目标触发间隔0.6秒，不递归。'], { kind: '质变', requires: { fire: 1, ice: 1 }, minPicks: 3 }),
  card('meteor', '陨星术', '#B47A47', { meteor: 1 }, ['法师', '火'], ['每三发落陨星', '大范围爆破'], ['需星术师＋烛焰，至少已选三次。', '每第三次发射，中央星核化作陨星。', '扩大爆破覆盖，完整保留元素。'], { kind: '质变', requires: { mage: 1, fire: 1 }, minPicks: 3 }),
  card('thousand', '千刃回岚', '#5D9886', { thousand: 1 }, ['忍者', '风'], ['每三发多两刃'], ['需影忍＋回风，至少已选三次。', '每第三次发射，额外甩出两枚风刃。', '完整伤害与元素，不再次分裂。'], { kind: '质变',fusion:true,requires: { ninja: 1, wind: 1 }, minPicks: 3 }),
  card('boomerang','回旋影刃','#658E8D',{boomerang:1},['忍者','风'],['影刃折返再命中','远处目标较难够到'],['影忍＋弹射：飞出0.75秒后向弹弓折返。','回程可再次穿过两球，追击预算不重置。','换取第二轮命中，但缩短最远射程。'],{kind:'质变',requires:{ninja:1,bounce:1},minPicks:4,weight:2}),
  card('mirror','霜镜折射','#80B4C1',{mirror:1},['冰','忍者'],['撞墙折出双冰针','需要斜射借墙'],['霜针＋弹射：首次撞墙折出两枚冰针。','冰针完整伤害、继承霜冻，飞行距离较短。','每次发射只折射一次，不再引发分裂。'],{kind:'质变',requires:{ice:1,bounce:1},minPicks:4,weight:2}),
  card('thunderstorm','雷暴风眼','#8EAB8C',{thunderstorm:1},['风','电'],['龙卷进化为雷眼','收拢后逐个放电'],['驻留龙卷＋电火花，风刃改为短链放电。','雷眼每轮最多连接三球，伤害总量有限。','与火龙卷／余火接种互斥，选择领域方向。'],{kind:'质变',fusion:true,requires:{tornado:1,electric:1},excludes:['firestorm'],minPicks:5,weight:2}),
  card('frostshock','霜雷共鸣','#83BAC3',{frostshock:1},['冰','电'],['击中冰封弹出霜雷','先冻结 · 再传导'],['绝对零度＋电火花，解锁霜雷共鸣。','再次击中已冻结目标，霜雷溅向两个邻敌。','共用次级预算；Boss不能冻结，不触发此招。'],{kind:'质变',fusion:true,requires:{ice:1,electric:1,freeze:1},recipePaths:[['freeze','electric']],minPicks:5,weight:2}),
  card('rekindle','余火接种','#B78C58',{rekindle:1},['火','成长'],['火场将熄时迁移','附近有燃烧才续种'],['余烬火场＋共生种子，延续火焰位置。','熄灭时移向附近燃烧目标，留下小余火。','只迁移一次，火龙卷也可接种；与雷眼互斥。'],{kind:'质变',fusion:true,requires:{inferno:1,seed:1},minPicks:5,weight:2}),
  card('starvault','星轨蓄能','#9B84B5',{starvault:1},['法师','成长'],['慢慢储存三颗星','满拉释放追踪星'],['星术师＋共生种子，战斗中每八秒蓄一星。','最多储存三颗，满拉时释放追踪星。','短拉不消耗；暂停不蓄能，星击不递归。'],{kind:'质变',fusion:true,requires:{mage:1,seed:1},minPicks:4,weight:2}),
  card('clutch','压线反击','#BB7962',{clutch:1},['冒险','忍者'],['压线命中甩出双刃','靠近防线才触发'],['满弦／弹射／玻璃任一，解锁压线反击。','直接击中防线前110像素内目标，向上甩双刃。','间隔1.5秒；承担漏球风险，换取紧急清群。'],{kind:'冒险',requiresAny:['focus','bounce','glass'],minPicks:4,weight:2})
];
// Existing elemental combinations receive the same visible synthesis treatment.
for(const u of module.exports)if(['blizzard','steam','meteor'].includes(u.id))u.fusion=true;
module.exports.find(u=>u.id==='rekindle').excludes=['thunderstorm'];
module.exports.find(u=>u.id==='thunderstorm').excludes=['firestorm','rekindle'];
const roots={firestorm:['tornado','inferno'],thunderstorm:['tornado'],blizzard:['freeze','tornado'],frostshock:['freeze'],rekindle:['inferno']};
module.exports.find(u=>u.id==='learn').maxPicks=6;
module.exports.find(u=>u.id==='seed').maxPicks=7;
for(const u of module.exports){
 u.role=['mage','ninja'].includes(u.id)?'style':['fire','ice','wind','electric'].includes(u.id)?'element':u.kind==='质变'||u.id==='clutch'?'core':'support';
 if(roots[u.id])u.evolves=roots[u.id];
}
module.exports.push(...require('./build-branches').map(u=>({...u,role:'core'})),...require('./build-surprises').map(u=>({...u,role:u.transaction?'trade':'mutation'})));
require('./build-depth').attach(module.exports);
module.exports.push(...require('./build-expansion'));
for(const u of module.exports)if(u.role==='style')u.excludes=['mage','ninja','cleric','alchemist'].filter(id=>id!==u.id);
for(const u of module.exports){const terminal=require('./terminal-skills').entries[u.id];if(terminal&&u.ranks?.[2])u.ranks[2].details=[...u.ranks[2].details,'终阶秘技「'+terminal.name+'」：真实主弹命中时每次发射仅判定一次，6.5%触发，独立冷却18秒。','普通难度需已选14次并击败5位Boss；分支终阶另需根能力Lv.2。'];}

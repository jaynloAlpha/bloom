// Fixed chapter budgets, never scaled against the current player's DPS.
const kinds=require('./bosses');
const rows=[
 ['masked-capybara',['面具球','鼓腮母球'],['blow','inhale','guard'],['三拍鼓腮','憋气大肚','左右假面'],['fan','mother','masks']],
 ['giraffe',['草叶球','竹节球'],['leaf-breath','neck-spin','juggle'],['草叶蛇行','旋颈珠链','弹簧三连'],['snake','orbit','jab']],
 ['swimming-bear',['泡澡鸭球','救生圈球'],['paw','roll','paw'],['拍水起泡','仰泳分流','滑水快道'],['rise','split','lane']],
 ['bat',['回声球','锁笼球'],['sonic','seal','downburst'],['迟到的回声','借走一招','翼下散阵'],['echo','cage','vfan']],
 ['carousel',['木马球','打气筒球'],['gallop','waltz','encore'],['三嘴齐吹','半圈快马','打气不停'],['triple','orbit-lane','pump']],
 ['barista',['咖啡豆球','奶泡母球'],['coffee','refuse','notes'],['手冲长链','奶泡藏豆','回旋唱片'],['pour','foam','return']],
 ['loofah-granny',['汤圆球','蒸汽锅球'],['ladle','steam','pressure'],['一勺管饱','两边冒汽','高压催熟'],['lob','inward','pressure']],
 ['trick-board',['黑棋球','白棋球'],['stones','waterfall','rules'],['还差一颗','翻盘瀑布','黑白换拍'],['five','cascade','swap']],
 ['elegant-penguin',['音符球','冰鞋球'],['ice-step','sing','stagefall'],['三步交汇','拖长音','滑倒谢幕'],['converge','notes','ring']],
 ['roaring-sword',['感叹号球','话筒球'],['shout','ban','cable'],['三声加码','一口长喊','话筒接力'],['shout','rapid','microphone']],
 ['zipper-bun',['馅料球','盖章包子球'],['ingredients','stamp','zipper'],['馅料传送带','盖个厚章','肚里有货'],['conveyor','armor','bun']],
 ['vintage-car',['轮胎球','尾气球'],['drift','lastlap','engine'],['甩尾留香','轮胎快车道','进气口打嗝'],['drift','race','bounce']],
 ['city-bus',['乘客球','站牌球'],['landmark','camera','tourists'],['下一站二选一','合影集合','停停走走'],['stops','tourist','bus-lane']],
 ['affirmation-sheep',['便签羊球','奖杯球'],['affirm','doubt','trophy'],['替你挡一下','绕进死胡同','越夸越膨胀'],['shield','spiral','trophy']],
 ['emperor-seal',['兵俑球','弹窗母球'],['money','soldiers','confirm'],['小龙点兵','盖章出列','再确认一次'],['gold','army','popup']]
];
// Same-chapter ordinary shell-chain costs, fixed before a run. Summoned
// formations trade lower headcount for actual durability, not hit-count locks.
const hp=[6,13,21,24,31,57,64,68,72,83,88,93,98,107,113];
const catalog=Object.fromEntries(rows.map(([kind,names,actors,titles,patterns],index)=>[kind,{kind,index,names,sheet:'boss_balloons_'+['a','b','c'][Math.floor(index/5)],cell:(index%5)*4,hp:hp[index],speed:28+index*2.8,limit:12+Math.floor(index*1.4),moves:patterns.map((pattern,i)=>({id:kind+':'+i,actor:actors[i],name:titles[i],pattern,duration:[4.4,4.9,5.2][i]+index*.035,tell:1.3+(['five','race','popup','stops'].includes(pattern)?.35:0),recover:[2,2.1,2.5][i]}))}]));
const profiles={companion:{count:.38,hp:.3,speed:.42,tell:2.2,cap:8,lane:1.2,tempo:.7},relaxed:{count:.65,hp:.62,speed:.68,tell:1.85,cap:16,lane:1.45,tempo:.85},standard:{count:1,hp:1,speed:1,tell:1.45,cap:28,lane:1.9,tempo:1},challenge:{count:1.1,hp:1.12,speed:1.12,tell:1.3,cap:32,lane:2.1,tempo:1.08},carnival:{count:1.2,hp:1.2,speed:1.22,tell:1.2,cap:36,lane:2.3,tempo:1.15}};
const types=rows.flatMap(([kind,names],i)=>names.map((name,n)=>({id:'boss-balloon-'+i+'-'+n,name,color:['#D79957','#83B8A1','#B19FC6'][i%3],special:true,hp:hp[i],hits:hp[i],xp:0,rank:1,unlockTime:Infinity,weight:0,bossOwner:kind,variant:n})));
function spec(kind){return catalog[kind];}
function profile(game){return profiles[game.difficultyId]||profiles.standard;}
module.exports={catalog,types,spec,profile,profiles,kinds};

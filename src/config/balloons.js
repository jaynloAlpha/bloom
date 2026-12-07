const balance = require('./balloon-balance');
const types = [
  { id: 'red', name: '红气球', color: '#D16A55', rank: 1, xp: 1, weight: 5, unlockTime: 0 },
  { id: 'green', name: '绿气球', color: '#76A47B', rank: 2, xp: 1, weight: 4, unlockTime: 12 },
  { id: 'blue', name: '蓝气球', color: '#729FC0', rank: 3, xp: 1, weight: 3.5, unlockTime: 28 },
  { id: 'stone', name: '石气球', color: '#99978B', rank: 4, xp: 1, weight: 3, unlockTime: 52 },
  { id: 'rocket', name: '火箭气球', color: '#D48A4E', rank: 5, xp: 2, weight: 2.3, unlockTime: 110, splitInto: 'stone', splitCount: 2 },
  { id: 'saucer', name: '飞碟气球', color: '#9A92B4', rank: 6, xp: 3, weight: 1.8, unlockTime: 180 },
  { id: 'pirate', name: '海盗船气球', color: '#AD794C', rank: 7, xp: 3, weight: 1.55, unlockTime: 260, speed: .8, splitInto: 'saucer', splitCount: 2 },
  { id: 'longcat', name: '长条猫猫气球', color: '#D79D55', rank: 8, xp: 3, weight: 1.3, unlockTime: 375, speed: .86 },
  { id: 'chick', name: '背带小鸡气球', color: '#D5B344', rank: 9, xp: 4, weight: 1.15, unlockTime: 450, speed: .9 },
  { id: 'apple', name: '缺口苹果气球', color: '#BE5F4A', rank: 10, xp: 4, weight: 1, unlockTime: 540, speed: .88 },
  { id: 'vulture', name: '出壳秃鹰气球', color: '#9C9385', rank: 11, xp: 5, weight: .85, unlockTime: 640, speed: .78, splitInto: 'apple', splitCount: 2 },
  { id: 'kabutack', name: '卡布达气球', color: '#BB493E', rank: 12, xp: 6, weight: .8, unlockTime: 720, speed: .72 },
  { id: 'monkey', name: '香蕉猴子气球', color: '#AE794F', rank: 13, xp: 6, weight: .72, unlockTime: 810, speed: .78 },
  { id: 'thunder-fighter', name: '雷霆战机气球', color: '#547DAD', rank: 14, xp: 7, weight: .65, unlockTime: 900, speed: .82 },
  { id: 'dolphin', name: '蓝色海豚气球', color: '#4D87C9', rank: 15, xp: 7, weight: .58, unlockTime: 1000, speed: .76 },
  { id: 'splash', name: '水花气球', color: '#75B6BD', rank: 1, hp: 1, xp: 0, weight: 1, unlockTime: Infinity, special: true, speed: .72, splitCount: 1, randomRanks: [3,6] },
  { id: 'leaf', name: '草叶气球', color: '#9BB263', rank: 1, hp: 1, xp: 1, weight: 1, unlockTime: Infinity, special: true, speed: 0.58 },
  { id: 'bullet', name: '尖弹气球', color: '#8A82A3', rank: 2, hp: 2, xp: 1, weight: 1, unlockTime: Infinity, special: true, speed: 1.85 },
  { id: 'black-vortex', name: '黑龙卷气球', color: '#555C59', rank: 3, hp: 3, xp: 1, weight: 1, unlockTime: Infinity, special: true, speed: 0.9, splitInto: 'green', splitCount: 2 }
];
const festival=require('./festival-balloons');
types.push(...require('./boss-summons').types);
types.push({id:'golden-surprise',eventOnly:true,name:'金币气球',color:'#EDC95A',rank:1,hp:24,xp:0,weight:0,unlockTime:Infinity,special:true},{id:'relic-cashier',eventOnly:true,name:'胆小收银机',color:'#D9B45C',rank:1,hp:1,xp:0,weight:0,unlockTime:Infinity,special:true});
for(const t of festival)types.push({...t,hits:0,xp:6+Math.floor((t.rank-16)/6),splitInto:t.splitRank?([...types,...festival].find(n=>n.rank===t.splitRank&&!n.special)?.id):undefined});
// Hits measure one form's shell, not its rank. hp is cumulative along the
// unsplit downgrade chain; split descendants receive their own full shells.

for(const type of types){
 if(!type.special){
  type.hits=balance.hits.standard[type.rank-1];
 }
 if(type.special)type.hits=type.hp;
 if(!type.special){const down=type.downRank||type.rank-1;type.hp=type.hits+(types.find(t=>!t.special&&t.rank===down)?.hp||0);}
}
module.exports=types;

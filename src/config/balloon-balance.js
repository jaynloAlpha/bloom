// Fixed shell costs; red stays a one-hit cleanup target. No DPS-based HP scaling.
const balance={
 hits:{
  companion:[1,1,1,2,2,2,2,2,2,2,2,3,2,3,2],
  relaxed:  [1,2,2,3,2,3,3,2,2,3,3,4,3,4,3],
  standard: [1,2,3,4,3,4,4,3,3,4,4,5,4,5,4],
  challenge:[1,2,3,4,3,4,4,3,3,4,4,5,4,5,4],
  carnival: [1,3,3,4,3,4,5,3,4,4,4,5,4,5,5]
 },
 // Forms unlock by time AND choices, not by the current damage output.
 picks:[0,0,1,3,6,8,10,10,11,12,12,13,13,14,14],
 chapterRanks:[4,6,7,8,9],
 unlock:{companion:1.25,relaxed:1.12,standard:1,challenge:.92,carnival:.86},
 chaff:{companion:.65,relaxed:.45,standard:.25,challenge:.18,carnival:.12},
 peelXp:.5,
 xp:{companion:1.5,relaxed:1.15,standard:1,challenge:1,carnival:1}
};

for(const[id,list]of Object.entries(balance.hits))for(let i=0;i<50;i++)list.push(id==='companion'?2+i%2:id==='relaxed'?3+i%2:id==='carnival'?5+i%3:4+i%3);
for(let i=0;i<50;i++)balance.picks.push(Math.min(26,15+Math.floor(i/4)));
module.exports=balance;

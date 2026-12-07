const difficultyRewards={
 companion:{dropValue:4,runDropCap:240,victoryCoins:120},
 relaxed:{dropValue:6,runDropCap:360,victoryCoins:180},
 standard:{dropValue:9,runDropCap:540,victoryCoins:360},
 challenge:{dropValue:13,runDropCap:780,victoryCoins:660},
 carnival:{dropValue:18,runDropCap:1080,victoryCoins:1080}
};
const order=Object.keys(difficultyRewards);
function rewards(run){return difficultyRewards[run.rewardDifficulty||run.difficultyId]||difficultyRewards.standard;}
function lower(a,b){return order[Math.min(Math.max(0,order.indexOf(a)),Math.max(0,order.indexOf(b)))];}
function price(profile){return profile.chestCoupons>0?630:900;}
module.exports={chestPrice:900,dropChance:.12,...difficultyRewards.standard,difficultyRewards,rewards,lower,price,
 coinChance:.15,collectionChance:.60,retryChance:.15,couponChance:.10,pityAfter:4,
 duplicates:[600,750,1050,1500],coinPrizes:[{amount:600,weight:50},{amount:900,weight:40},{amount:1350,weight:10}]};

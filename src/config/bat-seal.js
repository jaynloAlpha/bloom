// Fixed encounter pressure, not scaled to the player's temporarily missing DPS.
// Times are game seconds; world caps still apply. Aimed full pulls remain the counter.
const profiles={
 companion:{duration:3.5,volleys:1,count:1,rank:1,interval:1.6,tell:1,wind:0},
 relaxed:{duration:5,volleys:2,count:1,rank:2,interval:1.8,tell:.9,wind:0},
 standard:{duration:7,volleys:2,count:2,rank:2,interval:1.8,tell:.8,wind:.18},
 challenge:{duration:7,volleys:3,count:2,rank:3,interval:1.55,tell:.7,wind:.24},
 carnival:{duration:7,volleys:3,count:2,rank:3,interval:1.4,tell:.65,wind:.3}
};
module.exports={profiles,firstVolley:1.15,gustSeconds:1.3,recovery:.75};

// Area abilities trade raw damage for control and time. Each cast shares its
// field allowance; fields have finite damage fuel and cannot refresh forever.
module.exports={
 fields:{
  tornado:{radius:42,life:1.6,maxLife:2.1,tick:.4,targets:3,hit:.25,fuel:2.4,pull:18,vertical:10},
  inferno:{radius:46,life:2.4,maxLife:2.8,tick:.4,targets:4,hit:.18,fuel:2.8,pull:0,vertical:0,burn:.65},
  firestorm:{radius:52,life:1.8,maxLife:2.2,tick:.4,targets:4,hit:.28,fuel:3.2,pull:20,vertical:10,burn:.65},
  thunderstorm:{radius:48,life:1.8,maxLife:2.2,tick:.6,targets:3,hit:.3,fuel:2.7,pull:18,vertical:8}
 },
 fieldLock:.32,windPush:12,windRecovery:.55,
 chainScale:[1,.8,.65,.55],linkLife:.32,linkDelay:.055,
 starCharge:8,starLimit:3,clutchCooldown:1.5,sealBreakFraction:.08
};

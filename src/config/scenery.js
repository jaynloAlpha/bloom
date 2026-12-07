// Background motion is independent from enemies and never consumes gameplay RNG.
const profiles={
 intro:{cloud:1.8,wheel:.045,wind:.35,lamps:.25,beat:.28,mist:.12,threat:0,warm:.1},
 flow:{cloud:2.8,wheel:.075,wind:.6,lamps:.4,beat:.4,mist:.14,threat:0,warm:.1},
 pressure:{cloud:4.6,wheel:.14,wind:1,lamps:.7,beat:.65,mist:.16,threat:.2,warm:0},
 breathe:{cloud:1.5,wheel:.04,wind:.3,lamps:.25,beat:.24,mist:.14,threat:0,warm:.22},
 rise:{cloud:5.2,wheel:.17,wind:1.15,lamps:.78,beat:.72,mist:.16,threat:.25,warm:0},
 warning:{cloud:7,wheel:.006,wind:1.5,lamps:1,beat:1.15,mist:.28,threat:1,warm:0},
 boss:{cloud:5,wheel:.015,wind:1.25,lamps:.85,beat:.85,mist:.25,threat:1,warm:0},
 recovery:{cloud:1.8,wheel:.055,wind:.35,lamps:.55,beat:.3,mist:.13,threat:0,warm:1}
};
module.exports={profiles,blendSeconds:1.15,duskStart:120,duskDuration:480,
 journey:{anticipation:24,previewAlpha:.14,feather:.36,seconds:7.2},
 wheel:{x:.844,y:.309,rx:48,ry:.073,cabins:12},
 flags:[[.097,.171,1],[.165,.209,1],[.295,.254,1],[.667,.321,1],[.927,.21,-1]],
 lamps:[[.035,.232],[.07,.239],[.103,.247],[.048,.347],[.102,.366],[.203,.382],[.964,.36],[.929,.373],[.876,.385],[.94,.277]]
};

const P=require('./run-profile');
const hitAt=i=>1.08+i*.18;
const burstAt=i=>hitAt(i)+.88;
const total=items=>5.2+(items.some(i=>i.tier===3)?.6:0)+Math.max(0,items.length-2)*.18;
function cues(items){return[['release',.86,'release_full'],...items.flatMap((_,i)=>[['hit'+i,hitAt(i),'shield_break'],['pop'+i,burstAt(i),'card_cast']]),['reveal',total(items),'charge_ready']];}
function open(g){g.homePerformance=null;g.homePanel={kind:'lottery',page:0};const b=g.profile.pendingLottery,age=b?.age||0;g.lotteryShow=b?{age,total:total(b.items),sounds:Object.fromEntries(cues(b.items).map(([id,at])=>[id,age>=at]))}:null;g.lotteryCount=g.lotteryCount||2;}
function begin(g){if(!P.home(g)||g.homePanel?.kind!=='lottery'||g.lotteryShow||g.treasureArtReady===false)return false;const b=P.drawBatch(g,g.lotteryCount||2);if(!b)return false;g.lotteryShow={age:0,total:total(b.items),sounds:{}};g.sound('charge_ready');return true;}
function update(g,dt){const s=g.lotteryShow;if(!s||!P.home(g)||g.homePanel?.kind!=='lottery'||g.suspended)return;
 s.age=Math.min(s.total,s.age+Math.max(0,Math.min(.05,Number.isFinite(dt)?dt:0)));
 for(const [id,at,sound]of cues(g.profile.pendingLottery.items))if(s.age>=at&&!s.sounds[id]){s.sounds[id]=true;g.sound(sound);}
}
function close(g){const b=g.profile.pendingLottery;if(b&&g.lotteryShow){b.age=g.lotteryShow.age;g.saveProfile(g.profile);}g.lotteryShow=null;g.homePanel=null;}
function ready(g){return!!g.lotteryShow&&g.lotteryShow.age>=g.lotteryShow.total;}
module.exports={open,begin,update,close,ready,total,hitAt,burstAt};

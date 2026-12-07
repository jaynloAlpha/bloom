// Performance modes follow the real ammunition schedule, not a fixed four-cel
// replay per projectile. Full authored actors and their mouth anchors stay shared.
const sustained=new Set(['fan','snake','orbit','orbit-lane','pour','return','inward','swap','rapid','conveyor','drift','bounce','spiral']);
const charged=new Set(['mother','foam','bun','trophy','popup','pump','pressure','microphone','stops','tourist','cage','five','ring','armor','lane','masks','split']);
function mode(pattern){return sustained.has(pattern)?'sustain':charged.has(pattern)?'charge':'burst';}
function sample(b,s){if(s.version!==37||s.stage!=='active'||!s.releasePlan)return null;const plan=s.releasePlan,modeId=mode(plan.pattern),cues=(s.actingCues||[]).filter(c=>c.move===s.move&&c.at<=b.age+.00001),past=cues[cues.length-1],future=s.schedule.filter(c=>!c.options.gate||!s.suppressed[c.options.gate]),next=future[0]?.at,age=past?b.age-past.at:Infinity;
 if(age<.08)return{frame:2,anticipation:0,recoil:1-age/.35,beatAge:age};
 if(modeId==='sustain'&&past){const end=future.length?future[future.length-1].at+.24:(s.actionLastClock??plan.last)+.24;if(s.clock<=end){const phase=Math.max(0,s.clock-plan.first);return{frame:[1,2,3,2][Math.floor(phase*8)%4],anticipation:0,recoil:.12+.08*Math.sin(phase*12)**2,beatAge:age,sustained:true};}}
 if(age<.18)return{frame:2,anticipation:0,recoil:1-age/.35,beatAge:age};
 if(age<.42)return{frame:3,anticipation:0,recoil:Math.max(0,1-age/.5),beatAge:age};
 if(next!==undefined){const until=Math.max(0,next-s.clock),lead=modeId==='charge'?.8:.35;return{frame:until<lead?1:0,anticipation:Math.max(0,1-until/lead),recoil:0,beatAge:age};}
 return{frame:age<.62?1:0,anticipation:0,recoil:0,beatAge:age,settled:age>=.62};
}
module.exports={mode,sample};

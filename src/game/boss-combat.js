// Defense follows visible actions; the recovery window rewards deliberate aim.
function multiplier(b,direct){
 if(b.phase==='enter')return .35;
 if(b.phase==='stunned')return 1.35;
 if(b.kind==='swimming-bear'&&b.phase==='roll')return .6;
 if(b.kind==='bat'&&b.phase==='sonic')return .75;
 if(b.kind==='giraffe'&&b.phase==='neck-spin')return direct?1.25:.75;
 if(b.kind==='carousel'&&b.phase==='waltz')return .75;
 if(b.kind==='carousel'&&b.phase==='encore')return 1.25;
 if(b.phase==='idle')return 1.15;
 return 1;
}
function recovery(b,previous){
 // Every completed attack leaves a real clearing / counterattack window.
 // Enrage shortens it, but does not turn the fight into an endless summon loop.
 if(b.phase==='idle'&&previous!=='idle')b.phaseTime=Math.max(b.phaseTime,b.enraged?1.8:2.4);
}
module.exports={multiplier,recovery};

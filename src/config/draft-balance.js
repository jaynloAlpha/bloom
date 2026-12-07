// Difficulty changes soft affinity weights and the chance of earning a visible
// mastery ticket. Fusion prerequisites stay the same across difficulties.
const modes={
 companion:{affinity:1.3,rank:1.25,mastery:1.2,fusion:1.2,pity:2,rare:1.2,xp:1.12,ascend:1},
 relaxed:{affinity:1.25,rank:1.12,mastery:1.1,fusion:1.1,pity:3,rare:1.1,xp:1.06,ascend:.9},
 standard:{affinity:1.18,rank:1,mastery:1,fusion:1,pity:3,rare:1,xp:1,ascend:.8},
 challenge:{affinity:1.12,rank:.86,mastery:.78,fusion:.9,pity:6,rare:.9,xp:.98,ascend:.6},
 carnival:{affinity:1.06,rank:.74,mastery:.6,fusion:.8,pity:8,rare:.75,xp:.96,ascend:.4}
};
function draft(run){return modes[run.difficultyId]||modes.standard;}
function completion(run){const core=require('../game/loadout').groups(run).core.length,fusions=require('./upgrades').filter(u=>u.fusion&&run.build[u.id]).length,mastered=require('../game/build-ranks').mastered(run);return{core,fusions,mastered,complete:core>=2&&fusions>=1&&mastered>=2};}
module.exports={modes,draft,completion};

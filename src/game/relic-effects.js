const E=require('../config/economy');
function multiplier(run){const r=run.relicEffects||{},base=run.training?.damage||1;return base*(r.damage||1)*(r.lowHearts&&run.lives>0&&run.lives<r.lowHearts?r.lowDamage:1);}
function resources(run){const r=run.relicEffects||{},t=run.training||{},base=E.rewards(run);return{chance:Math.min(.5,E.dropChance+(r.coinChance||0)+(t.coinChance||0)),value:base.dropValue+(r.coinValue||0),cap:base.runDropCap+(r.coinCap||0)+(t.coinCap||0),victory:Math.round(base.victoryCoins*(r.coinVictory||1))};}
module.exports={multiplier,resources};

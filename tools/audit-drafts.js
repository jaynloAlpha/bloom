// Equal-opportunity draft cohort. This measures build assembly, not survival.
const fs=require('node:fs'),{Game}=require('../src/game/game'),P=require('../src/game/progression'),R=require('../src/game/rogue-progress'),B=require('../src/config/draft-balance'),{random,choose}=require('./bots/policies');
function cohort(n=100,seed=240001){
 const result=[];
 for(const difficulty of Object.keys(B.modes)){
  let complete=0,masters=0,fusions=0,tickets=0;
  for(let i=0;i<n;i++){
   const g=new Game({difficulty,rng:random(seed+i*7919)});g.reset();g.world.clear();g.sound=()=>{};g.rng=random(seed+i*7919);g.run.draft.ascensions=0;
   for(let chapter=0;chapter<15;chapter++){
    if(chapter){g.run.bosses=chapter-1;R.bossReward(g,{x:195,y:160});g.run.bosses=chapter;}
    for(let pick=0;pick<3;pick++){
     g.run.level=chapter*3+pick+2;g.run.time=chapter*100;g.run.pending=1;g.mode='upgrade';g.run.choices=P.draft(g);
     if(!g.run.choices.length){g.mode='running';continue;}const id=choose(g,'greedy',random(seed^i^chapter^pick));g.choose(id);
    }
   }
   const c=B.completion(g.run);complete+=Number(c.complete);masters+=c.mastered;fusions+=c.fusions;tickets+=g.run.draft.ascensionEarned||0;
  }
  result.push({difficulty,n,fullBuildRate:complete/n,meanMastered:masters/n,meanFusions:fusions/n,meanAscensions:tickets/n});console.log(JSON.stringify(result.at(-1)));
 }
 return{seed,n,choicesPerRun:45,bossMilestones:14,note:'Equal 45 upgrade opportunities, real draft/eligibility/selection and four mastery checks; no combat or survival claim. Complete = 2 cores + 1 fusion + 2 rank-III skills.',results:result};
}
if(require.main===module){const r=cohort(Number(process.argv[2]||100));fs.writeFileSync('docs/draft-difficulty-cohort.json',JSON.stringify(r,null,2)+'\n');}
module.exports={cohort};

// Aggregate independent campaign batches without changing their source hashes.
const fs=require('node:fs'),{summarize,interval}=require('./bots/report');
function aggregate(){
 const files=['bot-audit-lobby-final-modes.json','bot-audit-lobby-mid-retuned.json','bot-audit-lobby-final-highest.json'];
 const batches=files.map(file=>({file,report:JSON.parse(fs.readFileSync('docs/'+file,'utf8'))}));
 const runs=batches.flatMap(({file,report})=>report.runs.filter(r=>file!==files[0]||['companion','relaxed'].includes(r.difficulty)).map(r=>({...r,sourceReport:file})));
 const summary=summarize(runs),highest=summary.find(s=>s.difficulty==='carnival'&&s.policy==='greedy'&&s.cards==='smart');
 const failures=[];
 if(!highest||highest.n<20)failures.push('Highest difficulty requires at least 20 greedy/smart campaigns');
 if(highest&&(highest.rate<.35||highest.rate>.65))failures.push('Highest difficulty is outside the 35–65% calibration band');
 if(runs.some(r=>r.reason==='exception'||String(r.reason).includes('stall')))failures.push('Runtime exception or stalled campaign');
 return{createdAt:new Date().toISOString(),sources:batches.map(({file,report})=>({file,sourceHash:report.sourceHash})),note:'15 bosses, actual starting lives, 120Hz production logic. Greedy is a heuristic, not globally optimal or a human win-rate estimate. Lower-mode batches are small smoke samples. Highest-mode gameplay parameters were unchanged by the later middle-mode-only recovery/timer adjustment.',summary,acceptance:{passed:!failures.length,failures,highestTarget:.5,highestBand:[.35,.65],highestCi95:highest?interval(highest.wins,highest.n):null,minimumHighestSamples:20},runs};
}
if(require.main===module){const r=aggregate();fs.writeFileSync('docs/campaign-lobby-results.json',JSON.stringify(r,null,2)+'\n');console.table(r.summary.map(s=>({difficulty:s.difficulty,policy:s.policy,completed:s.wins+'/'+s.n,rate:s.rate,fullBuildRate:s.fullBuildRate})));console.log(r.acceptance);if(!r.acceptance.passed)process.exitCode=1;}
module.exports={aggregate};

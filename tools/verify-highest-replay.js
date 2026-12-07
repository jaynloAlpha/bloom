const fs=require('node:fs'),assert=require('node:assert/strict'),{run}=require('./bots/sim');
if(require.main===module){
 const history=JSON.parse(fs.readFileSync('docs/bot-audit-lobby-final-highest.json','utf8')),prior=history.runs.find(r=>r.policy==='greedy'&&r.success);
 const now=run({difficulty:'carnival',policy:'greedy',cards:'smart',seed:prior.seed,bosses:15,seconds:7200});
 const fields=['success','reason','time','lives','bosses','shots','popped','build','stats'],pick=r=>Object.fromEntries(fields.map(k=>[k,r[k]]));
 assert.deepEqual(pick(now),pick(prior));
 const result={seed:prior.seed,matched:true,fields,note:'One deterministic replay checks that preschool-only changes and middle-mode parameters leave this highest-mode campaign unchanged; it is not a new 20-run calibration.'};
 fs.writeFileSync('docs/highest-ladder-replay.json',JSON.stringify(result,null,2)+'\n');console.log(result);
}

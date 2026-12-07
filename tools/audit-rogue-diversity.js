const fs=require('node:fs'),path=require('node:path');
const catalog=require('../src/config/upgrades'),cfg=require('../src/config/rogue');
const {sourceHash}=require('./audit-bots');
const mean=a=>a.length?+(a.reduce((n,x)=>n+x,0)/a.length).toFixed(2):null;
function compare(a,b){const x=new Set(a),y=new Set(b),union=new Set([...x,...y]);return union.size?[...x].filter(id=>y.has(id)).length/union.size:1;}
function summarize(report){
 const byId=new Map(catalog.map(u=>[u.id,u])),errors=[];
 const groups=new Map();
 for(const r of report.runs){
  const capacity=r.slotCapacity||cfg.slots;
  for(const[role,ids]of Object.entries(r.slots||{}))if(ids.length>capacity[role])errors.push(`${r.difficulty}/${r.policy}/${r.seed}: ${role} overflow`);
  if(Object.values(r.build).filter(n=>n>=3).length>cfg.masteryLimit)errors.push(`${r.seed}: mastery overflow`);
  if(r.slotCapacity)for(const u of catalog)if(r.build[u.id]&&!require('../src/game/loadout').prerequisites(u,r.build))errors.push(`${r.seed}: orphan ${u.id}`);
  if(r.reason==='exception')errors.push(`${r.seed}: runtime exception`);
  if((r.rareShown||[]).length>cfg.rareOffers)errors.push(`${r.seed}: rare display overflow`);
  if(Object.keys(r.build).filter(id=>byId.get(id)?.role==='mutation').length>1)errors.push(`${r.seed}: multiple mutations`);
  const key=r.difficulty+'/'+r.policy;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);
 }
 const summary=[...groups].map(([key,rows])=>{
  const signatures=rows.map(r=>Object.keys(r.build).filter(id=>['style','element','core','mutation'].includes(byId.get(id)?.role)).sort());
  const similarity=[];for(let i=0;i<signatures.length;i++)for(let j=i+1;j<signatures.length;j++)similarity.push(compare(signatures[i],signatures[j]));
  return{key,n:rows.length,wins:rows.filter(r=>r.success).length,
   uniqueLoadouts:new Set(signatures.map(s=>s.join(','))).size,
   meanJaccard:mean(similarity),meanOwnedFlags:mean(rows.map(r=>Object.keys(r.build).length)),
   meanOccupiedSlots:mean(rows.map(r=>Object.values(r.slots).flat().length)),
   meanMeaningfulPicks:mean(rows.map(r=>r.meaningfulPicks)),
   meanMastered:mean(rows.map(r=>Object.values(r.build).filter(n=>n>=3).length)),
   meanFirstCoreTime:mean(rows.map(r=>r.decisions.find(d=>byId.get(d.id)?.role==='core')?.time).filter(Number.isFinite)),
   mutationChosen:rows.filter(r=>r.rare).length,
   branches:Object.fromEntries(catalog.filter(u=>u.kind==='分支').map(u=>[u.id,rows.filter(r=>r.build[u.id]).length]))};
 });
 return{sourceHash:report.sourceHash,currentSource:report.sourceHash===sourceHash(),config:report.config,
  note:'Jaccard compares profession/element/core/mutation flags between different seeds of the same difficulty and policy; lower means more different. Supply rewards and repeated ranks are excluded. This is a diversity diagnostic, not a player satisfaction or true win-rate estimate.',
  errors,passed:errors.length===0,summary};
}
if(require.main===module){const input=path.resolve(process.argv[2]||'docs/bot-rogue-validation.json'),out=path.resolve(process.argv[3]||'docs/rogue-diversity.json');const report=summarize(JSON.parse(fs.readFileSync(input,'utf8')));fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.table(report.summary.map(({branches,...r})=>r));if(!report.passed)process.exitCode=1;console.log(out);}
module.exports={summarize,compare};

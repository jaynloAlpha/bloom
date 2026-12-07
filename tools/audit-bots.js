const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {Worker,isMainThread,parentPort}=require('node:worker_threads');
const policies=['random','greedy','worst','lookahead','route-wind','route-fire','route-ice','route-corrosion','route-stone','route-cleric','route-alchemist'];
if(!isMainThread){
 const {run}=require('./bots/sim');parentPort.on('message',job=>{
  let result;try{result=run(job.options);}catch(error){result={...job.options,success:false,reason:'exception',error:error.stack,time:0,bosses:0,lives:0,maxLives:5,lastShotAgo:0,bossEvents:[],losses:[],checkpoints:[],decisions:[],used:[],...error.simulation};}
  parentPort.postMessage({id:job.id,result});
 });
}else if(require.main===module){main().catch(error=>{console.error(error);process.exitCode=1;});}
function args(argv){
 const raw={};for(let i=0;i<argv.length;i++){const key=argv[i];if(!key.startsWith('--'))throw Error('Unexpected argument '+key);raw[key.slice(2)]=argv[i+1]?.startsWith('--')||!argv[i+1]?true:argv[++i];}
 const allowed=new Set(['count','policy-counts','seed','seconds','bosses','max-escapes','modes','policies','cards','aim','workers','lookahead','samples','world-index','out','assert','min-rate','min-samples','resume','mutations']);
 for(const key of Object.keys(raw))if(!allowed.has(key))throw Error('Unknown option --'+key);
 const config={count:Number(raw.count||10),policyCounts:Object.fromEntries(String(raw['policy-counts']||'').split(',').filter(Boolean).map(entry=>{const[k,n]=entry.split('=');return[k,Number(n)];})),seed:Number(raw.seed??10001),seconds:Number(raw.seconds||1260),bosses:Number(raw.bosses||5),maxEscapes:Number(raw['max-escapes']||0),
  modes:String(raw.modes||'companion,relaxed,standard,challenge,carnival').split(','),policies:String(raw.policies||'random,greedy,lookahead').split(','),
  cardModes:String(raw.cards||'smart').split(','),aim:String(raw.aim||'auto'),workers:Number(raw.workers||Math.min(3,os.availableParallelism?.()||os.cpus().length)),lookaheadSeconds:Number(raw.lookahead||4),samples:Number(raw.samples||1),
  worldIndex:String(raw['world-index']||'on'),out:String(raw.out||'docs/bot-audit-latest.json'),resume:raw.resume?String(raw.resume):null,assert:!!raw.assert,minRate:Number(raw['min-rate']||.9),minSamples:Number(raw['min-samples']||20)};
 const known=require('../src/config/difficulties').modes.map(m=>m.id);
 for(const id of config.modes)if(!known.includes(id))throw Error('Unknown difficulty '+id);
 for(const id of config.policies)if(!policies.includes(id))throw Error('Unknown policy '+id);
 for(const[id,n]of Object.entries(config.policyCounts))if(!policies.includes(id)||!Number.isInteger(n)||n<=0)throw Error('Invalid policy-counts');
 for(const id of config.cardModes)if(!['smart','none','random'].includes(id))throw Error('Unknown active-card policy '+id);
 if(!['auto','novice'].includes(config.aim))throw Error('Unknown aiming policy '+config.aim);
 config.mutations=String(raw.mutations||'on');if(!['on','off'].includes(config.mutations))throw Error('Unknown mutations setting');
 if(!['on','off'].includes(config.worldIndex))throw Error('Unknown world-index setting');
 for(const key of ['count','seconds','bosses','workers','samples','lookaheadSeconds'])if(!Number.isFinite(config[key])||config[key]<=0)throw Error('Invalid '+key);
 if(!Number.isInteger(config.count)||!Number.isInteger(config.workers)||config.workers>8)throw Error('Count/workers must be integers, workers <= 8');
 if(!Number.isInteger(config.minSamples)||config.minSamples<1)throw Error('Invalid min-samples');
 if(!Number.isFinite(config.seed)||!Number.isInteger(config.bosses)||!Number.isInteger(config.samples)||!Number.isInteger(config.maxEscapes)||config.maxEscapes<0||config.minRate<0||config.minRate>1||!Number.isFinite(config.minRate))throw Error('Invalid seed, objective or acceptance threshold');
 return config;
}
function sourceHash(){
 const hash=crypto.createHash('sha256'),root=path.resolve(__dirname,'..');
 const visit=dir=>{for(const e of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const p=path.join(dir,e.name);if(e.isDirectory())visit(p);else if(p.endsWith('.js')){hash.update(path.relative(root,p));hash.update(fs.readFileSync(p));}}};
 visit(path.join(root,'src'));visit(path.join(root,'tools/bots'));return hash.digest('hex');
}
async function batch(jobs,count,onProgress){
 if(!jobs.length)return[];
 const results=new Array(jobs.length),workers=[];let next=0,done=0,stopped=false;
 try{return await new Promise((resolve,reject)=>{
  const fail=error=>{if(!stopped){stopped=true;reject(error);}};
  for(let i=0;i<Math.min(count,jobs.length);i++){
   const worker=new Worker(__filename);workers.push(worker);
   worker.on('error',fail);worker.on('exit',code=>{if(code&&!stopped)fail(Error('Worker exited '+code));});
   worker.on('message',message=>{
    if(message.error){fail(Error(message.error));return;}
    results[message.id]=message.result;done++;onProgress?.(done,jobs.length,message.result);
    if(done===jobs.length){stopped=true;resolve(results);}else if(next<jobs.length)worker.postMessage(jobs[next++]);
   });worker.postMessage(jobs[next++]);
  }
 });}finally{stopped=true;await Promise.all(workers.map(w=>w.terminate()));}
}
async function main(){
 if(process.argv.includes('--help')){console.log('node tools/audit-bots.js --count 10 --policy-counts lookahead=30 --seed 10001 --policies lookahead,greedy,random --modes standard,carnival --cards smart,none --seconds 1260 --bosses 5 --workers 6 --out docs/bot-audit.json\nPolicies: '+policies.join(', ')+'\n--mutations off: refuse mutation choices without replacing the real draft pool.\n--assert: require each difficulty lookahead/smart >= --min-rate .9, n >= --min-samples 20, no stalls or exceptions.\n--resume <report.jsonl>: reuse finished cases only when source hash and simulation settings match.');return;}
 const config=args(process.argv.slice(2)),jobs=[];
 for(const difficulty of config.modes)for(const policy of config.policies)for(const cards of config.cardModes)for(let i=0;i<(config.policyCounts[policy]||config.count);i++)jobs.push({id:jobs.length,options:{...config,difficulty,policy,cards,indexed:config.worldIndex==='on',seed:(config.seed+i*7919)>>>0}});
 const start=Date.now(),hash=sourceHash(),target=path.resolve(config.out),journal=target.replace(/\.json$/i,'')+'.jsonl';
 const key=r=>[r.difficulty,r.policy,r.cards,r.seed].join('/'),resumed=new Map();
 if(config.resume){const lines=fs.readFileSync(path.resolve(config.resume),'utf8').trim().split('\n').map(line=>JSON.parse(line)),meta=lines.shift();
  if(meta.sourceHash!==hash||['seconds','bosses','maxEscapes','lookaheadSeconds','samples','worldIndex','mutations','aim'].some(k=>meta.config[k]!==config[k]))throw Error('Cannot resume after source or simulation setting changes');
  for(const r of lines)resumed.set(key(r),r);
 }
 const recovered=jobs.filter(j=>resumed.has(key(j.options))).map(j=>resumed.get(key(j.options))),pending=jobs.filter(j=>!resumed.has(key(j.options))).map((j,id)=>({...j,id}));
 fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(journal,JSON.stringify({sourceHash:hash,config})+'\n'+recovered.map(r=>JSON.stringify(r)+'\n').join(''));
 const fresh=await batch(pending,config.workers,(done,total,r)=>{
  fs.appendFileSync(journal,JSON.stringify(r)+'\n');
  if(done%Math.max(1,Math.floor(total/10))===0||done===total)console.log(`${done+recovered.length}/${jobs.length} ${r.difficulty}/${r.policy}: ${r.reason} @ ${r.time}s`);
 });
 const runs=[...recovered,...fresh].sort((a,b)=>key(a).localeCompare(key(b)));
 const {summarize,html,assess}=require('./bots/report');
 const report={version:1,createdAt:new Date().toISOString(),sourceHash:hash,elapsedSeconds:+((Date.now()-start)/1000).toFixed(2),config,
  note:'正式120Hz逻辑，真实初始生命、Boss、掉牌与拖拽/选卡动画。各策略使用相同种子集合。前瞻仅比较当前候选卡和独立采样未来，不是全局最优或真人胜率。',summary:summarize(runs),runs};
 report.acceptance=assess(report);
 fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n');fs.writeFileSync(target.replace(/\.json$/i,'')+'.html',html(report));
 console.table(report.summary.map(s=>({difficulty:s.difficulty,policy:s.policy,cards:s.cards,completed:s.wins+'/'+s.n,rate:(s.rate*100).toFixed(1)+'%',bosses:s.meanBosses,reasons:JSON.stringify(s.reasons)})));
 console.log('Report: '+target+' | '+report.elapsedSeconds+'s');
 if(config.assert&&!report.acceptance.passed){console.error('Acceptance failed: '+report.acceptance.failures.join('; '));process.exitCode=1;}
}
module.exports={args,batch,sourceHash};

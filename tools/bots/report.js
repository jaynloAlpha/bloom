function interval(wins,n){
 if(!n)return[0,1];const z=1.96,p=wins/n,d=1+z*z/n,mid=(p+z*z/(2*n))/d,span=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
 return[Math.max(0,mid-span),Math.min(1,mid+span)].map(x=>+x.toFixed(4));
}
function summarize(runs){
 const groups=new Map();for(const r of runs){const key=[r.difficulty,r.policy,r.cards].join('/');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
 return[...groups].map(([key,rows])=>{
  const times=rows.map(r=>r.time).sort((a,b)=>a-b),wins=rows.filter(r=>r.success).length;
  return{key,difficulty:rows[0].difficulty,policy:rows[0].policy,cards:rows[0].cards,n:rows.length,wins,rate:+(wins/rows.length).toFixed(4),ci95:interval(wins,rows.length),
   medianTime:times[Math.floor(times.length/2)],meanBosses:+(rows.reduce((n,r)=>n+r.bosses,0)/rows.length).toFixed(2),
   fullBuildRate:+(rows.filter(r=>Number.isFinite(r.completeAt)).length/rows.length).toFixed(4),meanMastered:+(rows.reduce((n,r)=>n+(r.mastered||0),0)/rows.length).toFixed(2),simulationTickP95:Math.max(...rows.map(r=>r.performance?.simulationTickP95||0)),
   reasons:Object.fromEntries([...new Set(rows.map(r=>r.reason))].map(reason=>[reason,rows.filter(r=>r.reason===reason).length])),
   failedSeeds:rows.filter(r=>!r.success).map(r=>r.seed)};
 });
}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function assess(report){
 const failures=[];
 for(const mode of report.config.modes){
  const row=report.summary.find(s=>s.difficulty===mode&&s.policy==='lookahead'&&s.cards==='smart');
  if(!row)failures.push(mode+': missing lookahead/smart');
  else{
   if(row.n<report.config.minSamples)failures.push(mode+': insufficient samples '+row.n);
   if(row.rate<report.config.minRate)failures.push(mode+': completion '+row.rate);
   if(Object.keys(row.reasons).some(r=>r.includes('stall')))failures.push(mode+': stalled');
  }
 }
 if(report.runs.some(r=>r.reason==='exception'))failures.push('Runtime exception');
 return{enforced:report.config.assert,passed:!failures.length,minRate:report.config.minRate,minSamples:report.config.minSamples,failures};
}
function html(report){
 const pct=n=>(100*n).toFixed(1)+'%';
 const rows=report.summary.map(s=>`<tr><td>${escape(s.difficulty)}</td><td>${escape(s.policy)}</td><td>${escape(s.cards)}</td><td>${s.wins}/${s.n}</td><td><meter min="0" max="1" value="${s.rate}"></meter> ${pct(s.rate)}</td><td>${s.ci95.map(pct).join(' – ')}</td><td>${s.meanBosses}</td><td>${escape(JSON.stringify(s.reasons))}</td></tr>`).join('');
 const failures=report.runs.filter(r=>!r.success).map(r=>`<details><summary>${escape(r.difficulty+' / '+r.policy+' / '+r.cards+' / seed '+r.seed)} — ${escape(r.reason)} @ ${r.time}s</summary><p>Boss ${r.bosses}, hearts ${r.lives}/${r.maxLives}, last shot ${r.lastShotAgo}s ago</p><pre>${escape(JSON.stringify({error:r.error,bosses:r.bossEvents,losses:r.losses,build:r.build,choices:r.decisions.map(d=>({time:d.time,id:d.id,offered:d.offered,candidates:d.candidates})),cards:r.used,checkpoints:r.checkpoints},null,2))}</pre></details>`).join('');
 return`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>气球游园会 · 机器人难度审计</title><style>body{font:15px/1.6 system-ui;background:#f5efdf;color:#302a27;margin:32px auto;padding:0 22px;max-width:1250px}h1{font-size:26px}table{border-collapse:collapse;width:100%;background:#fffcf4}th,td{border-bottom:1px solid #d8cfb9;text-align:left;padding:10px;font-size:13px}meter{width:75px}details{background:#fffcf4;padding:12px;margin:10px 0;border:1px solid #d8cfb9}summary{cursor:pointer}pre{white-space:pre-wrap;font-size:12px}small{color:#6c6256}</style><h1>机器人难度审计</h1><p>${escape(report.note)}</p><p>目标：${report.config.bosses} 位Boss，限 ${report.config.seconds} 游戏秒；初始生命使用正式配置；最大逃走数 ${report.config.maxEscapes}。95%区间为Wilson区间。</p><small>Source SHA256: ${report.sourceHash} · ${escape(report.createdAt)}</small><div style="overflow:auto"><table><thead><tr><th>难度</th><th>选卡策略</th><th>主动牌</th><th>完成</th><th>完成率</th><th>95%区间</th><th>平均击败Boss</th><th>结局</th></tr></thead><tbody>${rows}</tbody></table></div><h2>失败种子与可复盘记录</h2>${failures||'<p>本批样本无失败。</p>'}</html>`;
}
module.exports={interval,summarize,html,assess};

// Encoded bytes and decoded RGBA estimates, not actual device/GPU allocations.
const fs=require('node:fs'),path=require('node:path'),{performance}=require('node:perf_hooks');
const root=path.resolve(__dirname,'..'),sheets=require('../src/config/illustrations'),{Game}=require('../src/game/game'),{demand}=require('../src/game/art-demand');
const mib=n=>+(n/1048576).toFixed(3);
function audit(){
 const rows=Object.entries(sheets).map(([id,s])=>({id,width:s.width,height:s.height,frames:s.cols*s.rows,
  encodedMiB:mib(fs.statSync(path.join(root,'dist/release',s.image)).size),estimatedDecodedMiB:mib(s.width*s.height*4)}));
 const g=new Game(),stages=[];
 for(const mode of ['ready','running']){g.mode=mode;const d=demand(g),ids=[...new Set([...d.required,...d.prefetch])];stages.push({mode,required:d.required.length,prefetch:d.prefetch.length,estimatedReadyAndPrefetchMiB:mib(ids.reduce((n,id)=>n+sheets[id].width*sheets[id].height*4,0))});}
 const result={note:'width × height × 4 RGBA estimate; excludes GPU copies, decoder/cache overhead and garbage-collection delay. Prefetch totals assume all requested sheets finish.',home:rows.find(r=>r.id==='lobby_motion'),stages,largest:rows.sort((a,b)=>b.estimatedDecodedMiB-a.estimatedDecodedMiB).slice(0,12)};
 const beforeFile=path.join(root,'vfx/tmp/atlas-before-frame.js');
 if(fs.existsSync(beforeFile)){
  const old=require(beforeFile),{IllustrationAtlas}=require('../src/render/illustration-atlas'),atlas=new IllustrationAtlas(),ctx={drawImage(){}};
  const ids=['balloons','fields','giraffe_idle','lobby_motion'];for(const id of ids)atlas.entries[id]={spec:sheets[id],ready:true,image:{}};
  function measure(fn){let mark=performance.now();for(let i=0;i<250000;i++)fn.call(atlas,ctx,ids[i%4],i%16,195,300,80,80);return performance.now()-mark;}
  measure(old);measure(atlas.frame);const before=[],after=[];
  for(let i=0;i<7;i++){if(i%2){after.push(measure(atlas.frame));before.push(measure(old));}else{before.push(measure(old));after.push(measure(atlas.frame));}}
  const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
  result.indexingBenchmark={callsPerSample:250000,beforeMedianMs:median(before),afterMedianMs:median(after),note:'Node CPU indexing microbenchmark with no-op drawImage; excludes actual canvas/GPU rendering and is not device FPS.'};
 }
 fs.writeFileSync(path.join(root,'docs/animation-cost-audit.json'),JSON.stringify(result,null,2)+'\n');return result;
}
if(require.main===module)console.log(JSON.stringify(audit(),null,2));
module.exports={audit};

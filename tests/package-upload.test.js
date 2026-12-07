const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {auditPackage}=require('../tools/package-audit');
const {createArtDownloads}=require('../src/platform/art-downloads');
function fixture(t){
  const parent=path.resolve(__dirname,'../vfx/tmp'),root=fs.mkdtempSync(path.join(parent,'package-test-'));
  t.after(()=>{if(!fs.realpathSync(root).startsWith(parent+path.sep))throw Error('Unexpected cleanup path');fs.rmSync(root,{recursive:true,force:true});});
  fs.mkdirSync(path.join(root,'art/a'),{recursive:true});fs.mkdirSync(path.join(root,'tools'));
  fs.writeFileSync(path.join(root,'game.json'),JSON.stringify({subpackages:[{name:'a',root:'art/a/'}]}));
  fs.writeFileSync(path.join(root,'project.config.json'),JSON.stringify({packOptions:{ignore:[{type:'folder',value:'tools'}]}}));
  fs.writeFileSync(path.join(root,'game.js'),'main');fs.writeFileSync(path.join(root,'art/a/game.js'),'pack');
  fs.writeFileSync(path.join(root,'art/a/image.png'),Buffer.alloc(25));fs.writeFileSync(path.join(root,'tools/unshipped.bin'),Buffer.alloc(4096));
  return root;
}
test('体积检查按上传忽略配置分清首包/分包，任一预算失败都明确报错',t=>{
  const root=fixture(t),r=auditPackage(root);assert.equal(r.passed,true);assert.equal(r.packages[0].bytes,29);assert.ok(r.totalBytes<4096);assert.equal(r.mainBytes+r.packages[0].bytes,r.totalBytes);
  assert.ok(auditPackage(root,{main:r.mainBytes,eachPackage:100,total:10000}).errors.some(s=>s.startsWith('Main')));
  assert.ok(auditPackage(root,{main:10000,eachPackage:29,total:10000}).errors.some(s=>s.startsWith('Subpackage')));
  assert.ok(auditPackage(root,{main:10000,eachPackage:100,total:r.totalBytes}).errors.some(s=>s.startsWith('Total')));
  fs.unlinkSync(path.join(root,'art/a/game.js'));assert.ok(auditPackage(root).errors.some(s=>s.startsWith('Missing')));
});
test('构建和 CDN 配置拒绝越界、重叠目录与带凭据的域名',t=>{
  const root=fixture(t);
  fs.writeFileSync(path.join(root,'game.json'),JSON.stringify({subpackages:[{name:'a',root:'art/a/'},{name:'b',root:'art/a/nested/'}]}));
  assert.throws(()=>auditPackage(root),/Overlapping/);
  const {normalizeBase}=require('../tools/cdn-art');assert.equal(normalizeBase('https://cdn.example.org/game/'),'https://cdn.example.org/game');
  for(const url of ['http://cdn.example.org/','https://user:secret@cdn.example.org/','https://cdn.example.org/?token=x'])assert.throws(()=>normalizeBase(url));
  assert.throws(()=>require('../tools/build').assertOutput(path.resolve(__dirname,'..')),/outside/);
});
function remoteFixture(){
  const stored=new Map(),contents={},requests=[],specs=[];let inFlight=0,maximum=0,fail=false;
  for(let i=0;i<5;i++){const data=Buffer.from('raster-content-'+i),sha256=crypto.createHash('sha256').update(data).digest('hex'),md5=crypto.createHash('md5').update(data).digest('hex');const s={path:'art/future/'+i+'.png',url:'images/'+sha256+'.png',bytes:data.length,sha256,md5};contents[s.url]=data;specs.push(s);}
  const wx={env:{USER_DATA_PATH:'/sandbox'},getFileSystemManager:()=>({mkdirSync(){},
    statSync(p){if(!stored.has(p))throw Error('absent');return{size:stored.get(p).length,lastModifiedTime:0};},
    unlinkSync:p=>stored.delete(p),renameSync(a,b){stored.set(b,stored.get(a));stored.delete(a);},
    readdirSync:dir=>[...stored.keys()].filter(p=>p.startsWith(dir+'/')).map(p=>p.slice(dir.length+1)),
    getFileInfo({filePath,success}){queueMicrotask(()=>success({digest:crypto.createHash('md5').update(stored.get(filePath)).digest('hex')}));}
  }),downloadFile(o){requests.push(o);inFlight++;maximum=Math.max(maximum,inFlight);let progress;
    setImmediate(()=>{inFlight--;if(fail){o.success({statusCode:500});return;}const key=o.url.slice('https://cdn.example.org/'.length);stored.set(o.filePath,contents[key]);progress?.({progress:50});o.success({statusCode:200,filePath:o.filePath});});
    return{onProgressUpdate(fn){progress=fn;},abort(){}};
  }};
  return{stored,requests,specs,wx,get maximum(){return maximum;},setFail:value=>{fail=value;}};
}
test('可选远端资源按包去重、最多两路、校验内容，缓存命中不再下载',async()=>{
  const f=remoteFixture(),a=createArtDownloads(f.wx,{baseUrl:'https://cdn.example.org',packs:{future:f.specs}}),progress=[];
  const first=a.prepare('future',p=>progress.push(p));assert.equal(first,a.prepare('future'));
  const map=await first;assert.equal(f.requests.length,5);assert.equal(f.maximum,2);assert.equal(progress.at(-1),1);assert.ok(progress.every((v,i)=>!i||v>=progress[i-1]));
  const cached=await a.prepare('future');assert.deepEqual(cached,map);assert.equal(f.requests.length,5);
  f.stored.set(map[f.specs[0].path],Buffer.from('wrong-content!!'));await a.prepare('future');assert.equal(f.requests.length,6,'same-length corrupt cache is replaced');
  f.stored.delete(map[f.specs[1].path]);await a.prepare('future');assert.equal(f.requests.length,7,'evicted files are downloaded again');
});
test('可选远端失败不缓存半截文件，重试可恢复，未配置的包继续用微信分包',async()=>{
  const f=remoteFixture(),a=createArtDownloads(f.wx,{baseUrl:'https://cdn.example.org',packs:{future:[f.specs[0]]}});
  assert.equal(a.has('stage'),false);assert.equal(a.prepare('stage'),null);
  f.setFail(true);await assert.rejects(a.prepare('future'),/HTTP 500/);assert.equal(f.stored.size,0);
  f.setFail(false);const map=await a.prepare('future');assert.ok(map[f.specs[0].path]);assert.equal(f.requests.length,2);
});
test('压缩质量检查忽略完全透明 RGB 噪声，同时检测透明泄漏和白底边缘误差',()=>{
  const {compare}=require('../tools/package-images');
  const a=Buffer.from([20,20,20,255,255,0,0,0]);
  assert.equal(compare(a,Buffer.from([20,20,20,255,0,200,0,0])).pixelIdentical,true);
  const bad=compare(a,Buffer.from([20,20,20,128,255,0,0,64]));assert.ok(bad.alphaRmse>4);assert.equal(bad.transparentLeaks,1);assert.ok(bad.compositePsnr<32);
});

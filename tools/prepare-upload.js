/** Rebuild and validate a local upload artifact. Never uploads or publishes. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {auditPackage}=require('./package-audit'),profile=require('./release-profile');
const ROOT=path.resolve(__dirname,'..'),receiptName='release-receipt.json';
const allowed=new Set(['game.js','game.json','project.config.json','src','art','music','assets',receiptName,'project.private.config.json']);
function read(file){return JSON.parse(fs.readFileSync(file,'utf8'));}
function fingerprint(root,entries,skip=new Set()){
  const hash=crypto.createHash('sha256');
  function visit(relative){
    if(skip.has(relative))return;
    const full=path.join(root,relative),stat=fs.lstatSync(full);
    if(stat.isSymbolicLink())throw Error('拒绝发布链接文件：'+relative);
    if(stat.isDirectory())for(const name of fs.readdirSync(full).sort())visit(relative+'/'+name);
    else{hash.update(JSON.stringify(relative)+'\n'+stat.size+'\n');hash.update(fs.readFileSync(full));}
  }
  for(const name of [...entries].sort())if(fs.existsSync(path.join(root,name)))visit(name);
  return hash.digest('hex');
}
function sourceHash(root){return fingerprint(root,['game.js','game.json','project.config.json','package.json',...(fs.existsSync(path.join(root,'package-lock.json'))?['package-lock.json']:[]),'src','art','music','assets','tools','devtools']);}
function artifactHash(root){return fingerprint(root,fs.readdirSync(root),new Set([receiptName,'project.private.config.json']));}
function validateArtifact(root=ROOT){
  const dir=path.join(root,'dist/release');
  if(!fs.existsSync(dir))throw Error('尚无发布包，请先运行 npm run release。');
  if(fs.realpathSync(dir)!==path.resolve(dir))throw Error('发布目录不能是重定向或链接。');
  for(const name of fs.readdirSync(dir))if(!allowed.has(name))throw Error('发布目录混入非运行文件：'+name);
  const gmIsolation=require('./release-gm-guard').assertNoGM(dir);
  const project=read(path.join(dir,'project.config.json'));
  if(project.appid!==profile.appid||project.appid!==read(path.join(root,'project.config.json')).appid)throw Error('发布包 AppID 或已核实配额不匹配。');
  if(project.projectname!=='balloon-build-release'||project.compileType!=='game')throw Error('请使用 balloon-build-release 小游戏工程。');
  if(project.miniprogramRoot||project.minigameRoot)throw Error('发布工程不能重定向运行目录。');
  if(project.setting?.minified!==true||project.setting?.uploadWithSourceMap!==false)throw Error('发布设置必须压缩代码并关闭 SourceMap 上传。');
  if((project.packOptions?.ignore||[]).length||(project.packOptions?.include||[]).length)throw Error('白名单产物不应额外隐藏或包含文件。');
  if(read(path.join(dir,'game.json')).iOSHighPerformance!==true)throw Error('发布包未声明 iOS 高性能模式。');
  require('./strict-runtime').validateStrictRuntime(dir);
  const privateFile=path.join(dir,'project.private.config.json');
  if(fs.existsSync(privateFile)){
    const p=read(privateFile);
    if(p.appid&&p.appid!==project.appid||p.compileType&&p.compileType!=='game'||p.miniprogramRoot||p.minigameRoot||p.setting?.minified===false||p.setting?.uploadWithSourceMap===true||p.packOptions)throw Error('开发者工具私有配置覆盖了发布设置，请先修正 dist/release/project.private.config.json 中的覆盖项，再运行 npm run release。');
  }
  // Compare generated values instead of formatting, which the release minifier changes.
  const generated=relative=>{const context={module:{exports:{}}};require('node:vm').runInNewContext(fs.readFileSync(path.join(dir,relative),'utf8'),context,{timeout:500});return context.module.exports;};
  if(generated('src/config/build.js').mode!=='release')throw Error('产物不是 release 模式。');
  const delivery=generated('src/config/asset-delivery.js');
  if(delivery.baseUrl!==''||!delivery.packs||Object.keys(delivery.packs).length)throw Error('当前准备流程要求离线资源包，不能隐式使用 CDN。');
  const report=auditPackage(dir,profile.limits);
  if(report.packages.length>profile.maxSubpackages)report.errors.push('分包数量超过已核实上限。');
  if(report.errors.length)throw Error('发布检查未通过：'+report.errors.join('; '));
  return{...report,gmIsolation};
}
function stamp(root=ROOT,hash=sourceHash(root)){
  validateArtifact(root);
  const dir=path.join(root,'dist/release'),receipt={schema:1,preparedAt:new Date().toISOString(),appid:profile.appid,sourceSha256:hash,artifactSha256:artifactHash(dir),uploadVerified:false};
  fs.writeFileSync(path.join(dir,receiptName),JSON.stringify(receipt,null,2)+'\n');
  return check(root);
}
function check(root=ROOT){
  const report=validateArtifact(root),dir=path.join(root,'dist/release'),file=path.join(dir,receiptName);
  if(!fs.existsSync(file))throw Error('缺少发布准备凭据，请运行 npm run release。');
  const receipt=read(file);
  if(receipt.schema!==1||receipt.appid!==profile.appid||receipt.sourceSha256!==sourceHash(root))throw Error('源码或资源已经变化，发布包已过期，请重新运行 npm run release。');
  if(receipt.artifactSha256!==artifactHash(dir))throw Error('发布产物被修改，请重新运行 npm run release。');
  return{...report,preparedAt:receipt.preparedAt,uploadVerified:false};
}
async function main(args=process.argv.slice(2)){
  if(args.some(a=>a!=='--check'))throw Error('用法：node tools/prepare-upload.js [--check]');
  if(!args.includes('--check')){
    const before=sourceHash(ROOT);
    await require('./build').build(['release','--offline']);
    if(sourceHash(ROOT)!==before)throw Error('构建期间源码发生变化，请重新运行 npm run release。');
    stamp(ROOT,before);
  }
  const report=check();
  console.log('\n发布准备检查通过：'+report.mainMiB+' MiB 主包 / '+report.totalMiB+' MiB 总包 / '+report.packages.length+' 个分包');
  console.log('本地文件 '+report.totalBytes+' 字节（'+report.totalKiB+' KiB / '+report.totalDecimalMB+' MB）；总包预算 '+report.budgetMiB.total+' MiB，保留工具封装余量。此统计不是服务器 source size。');
  console.log('GM隔离校验通过：'+report.gmIsolation.checked+' 个代码/配置文件，无GM模块、入口或测试存储键。');
  console.log('工程：balloon-build-release\n导入目录：'+path.join(ROOT,'dist/release'));
  console.log('只从此目录上传；源码变化后须重新准备。公众平台开发版本出现后才确认上传成功。');
  console.log('本脚本没有上传、设置体验版、提审或发布。');
  return report;
}
module.exports={sourceHash,artifactHash,validateArtifact,stamp,check,main};
if(require.main===module)main().catch(error=>{console.error('\n发布准备失败：'+error.message);process.exitCode=1;});

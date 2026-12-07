/** Build upload artifacts; enforce entry, asset and byte budgets before success. */
const fs=require('node:fs'),path=require('node:path');
const {auditPackage}=require('./package-audit');
const ROOT=path.resolve(__dirname,'..');
const runtime=new Set(['game.js','game.json','project.config.json','src','art','music','assets']);
function assertOutput(target){
  const absolute=path.resolve(target),parent=path.dirname(absolute);
  if(!absolute.startsWith(path.join(ROOT,'dist')+path.sep))throw Error('Build target outside dist: '+absolute);
  for(const dir of [parent,absolute])if(fs.existsSync(dir)&&fs.realpathSync(dir)!==dir)throw Error('Refusing redirected build directory: '+dir);
}
function clearOutput(target){
  assertOutput(target);
  if(!fs.existsSync(target))return;
  // Windows DevTools can hold the project directory open. Retain that directory
  // and its private IDE settings instead of deleting its handle out from under it.
  const children=fs.readdirSync(target).filter(name=>name!=='project.private.config.json').map(name=>path.resolve(target,name));
  for(const file of children){
    if(!file.startsWith(path.resolve(target)+path.sep))throw Error('Cleanup target outside build directory');
    if(fs.lstatSync(file).isSymbolicLink())throw Error('Refusing linked build output: '+file);
  }
  for(const file of children)fs.rmSync(file,{recursive:true,force:true});
}
function checkEntries(root){
  const config=JSON.parse(fs.readFileSync(path.join(root,'game.json'),'utf8'));
  for(const p of config.subpackages||[]){
    const file=path.resolve(root,p.root,'game.js');
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())throw Error('Missing subpackage entry: '+p.root+'game.js');
  }
}
function copy(root,dest,allowedArt,overrides,relative=''){
  fs.mkdirSync(dest,{recursive:true});
  for(const entry of fs.readdirSync(root,{withFileTypes:true})){
    if(!relative&&!runtime.has(entry.name))continue;
    const rel=relative?relative+'/'+entry.name:entry.name;
    if(rel.startsWith('art/')&&!allowedArt.has(rel)&&![...allowedArt].some(file=>file.startsWith(rel+'/')))continue;
    // The source manifest describes authoring sprites and is not imported by runtime.
    if(rel.startsWith('assets/')&&rel!=='assets/audio'&&!rel.startsWith('assets/audio/')&&(rel!=='assets/manifest.json'||!overrides.keepAuthoringManifest))continue;
    if(entry.isSymbolicLink())throw Error('Refusing linked runtime resource: '+rel);
    if(entry.isDirectory())copy(path.join(root,entry.name),path.join(dest,entry.name),allowedArt,overrides,rel);
    else if(!entry.name.endsWith('.log'))fs.copyFileSync(overrides.get(rel)||path.join(root,entry.name),path.join(dest,entry.name));
  }
}
async function build(args=process.argv.slice(2)){
  const mode=args[0]==='release'?'release':'dev',dist=path.join(ROOT,'dist',mode);
  const baseIndex=args.indexOf('--cdn-base'),base=args.includes('--offline')?null:baseIndex<0?process.env.ART_CDN_BASE:args[baseIndex+1];
  const cdn=require('./cdn-art');
  if(baseIndex>=0&&!base)throw Error('--cdn-base needs a public HTTPS resource directory URL');
  if(base)cdn.normalizeBase(base);
  assertOutput(dist);checkEntries(ROOT);
  const deployment=path.join(ROOT,'dist/cdn-assets');assertOutput(deployment);
  const delivery=cdn.exportCdnArt(ROOT,deployment,base);
  if(args.includes('--prepare-cdn')){
    const bytes=Object.values(delivery.packs).flat().reduce((n,f)=>n+f.bytes,0);
    console.log('CDN 原画资源已导出：dist/cdn-assets（'+(bytes/1048576).toFixed(3)+' MiB）');
    console.log('上传此目录到 HTTPS 静态资源服务，并将域名配置为微信 downloadFile 合法域名。');
    console.log('然后运行 node tools/build.js '+mode+' --cdn-base https://你的资源域名/目录');return;
  }
  let overrides=new Map(),imageReport=null;
  if(!base){const prepared=await require('./package-images').prepareImages(ROOT);overrides=prepared.overrides;imageReport=prepared.report;}
  const game=JSON.parse(fs.readFileSync(path.join(ROOT,'game.json'),'utf8'));
  if(base)game.subpackages=game.subpackages.filter(pack=>!delivery.packs[pack.name]);
  const packs=require('../src/config/art-packs'),localNames=new Set(game.subpackages.map(p=>p.name)),allowedArt=new Set();
  for(const[name,ids]of Object.entries(packs.groups))if(localNames.has(name)){
    allowedArt.add('art/'+name+'/game.js');for(const id of ids)allowedArt.add(packs.image(id));
  }
  // Both paths are resolved, workspace-contained and checked for redirects above.
  clearOutput(dist);
  overrides.keepAuthoringManifest=mode!=='release';
  copy(ROOT,dist,allowedArt,overrides);
  if(mode==='dev'){
    // The development bootstrap lives outside the production runtime whitelist.
    // Never add a conditional GM import to game.js or src/.
    fs.cpSync(path.join(ROOT,'devtools'),path.join(dist,'devtools'),{recursive:true});
    fs.writeFileSync(path.join(dist,'game.js'),"require('./devtools/gm').startWechat();\n");
  }
  fs.writeFileSync(path.join(dist,'game.json'),JSON.stringify(game,null,2)+'\n');
  fs.writeFileSync(path.join(dist,'src/config/build.js'),"// Generated by tools/build.js\nmodule.exports={mode:'"+mode+"'};\n");
  fs.writeFileSync(path.join(dist,'src/config/asset-delivery.js'),'// Generated deployment manifest.\nmodule.exports='+JSON.stringify(base?delivery:{baseUrl:'',packs:{}})+';\n');
  const project=JSON.parse(fs.readFileSync(path.join(dist,'project.config.json'),'utf8'));
  if(mode==='release'){
    project.setting.minified=true;project.setting.uploadWithSourceMap=false;
    project.projectname='balloon-build-release';
    project.description='气球游园会 · 压缩发布包（请从此工程上传）';
    // The output is already a runtime-only whitelist; production ignore lists
    // here obscure whether the developer imported the source or release root.
    project.packOptions={ignore:[],include:[]};
  }else{
    project.projectname='balloon-build-dev-gm';
    project.description='这届气球不好带 · GM独立测试存档 · 禁止上传';
    project.setting.uploadWithSourceMap=false;
    project.packOptions={ignore:[],include:[]};
  }
  fs.writeFileSync(path.join(dist,'project.config.json'),JSON.stringify(project,null,2)+'\n');
  // Progress uses deployed bytes, including originals in remotely delivered packs.
  const bytes=Object.fromEntries(Object.values(packs.groups).flat().map(id=>{
    const name=packs.group(id),file=packs.image(id);
    return[id,delivery.packs[name]&&base?delivery.packs[name].find(s=>s.path===file).bytes:fs.statSync(path.join(dist,file)).size];
  }));
  fs.writeFileSync(path.join(dist,'src/config/art-bytes.js'),'// Encoded deployed image bytes.\nmodule.exports='+JSON.stringify(bytes)+';\n');
  const strict=require('./strict-runtime');strict.prepareStrictRuntime(dist);
  if(mode==='release')require('./release-gm-guard').assertNoGM(dist);
  const codeReport=mode==='release'?await require('./minify-release').minifyRelease(dist):null;
  if(mode==='release')require('./release-gm-guard').assertNoGM(dist);
  strict.validateStrictRuntime(dist);
  checkEntries(dist);
  const profile=mode==='release'?require('./release-profile'):null;
  if(profile&&project.appid!==profile.appid)throw Error('AppID 与已核实发布配额不符，请先核实并更新 tools/release-profile.js。');
  const report={...auditPackage(dist,require('./release-profile').limits),uploadVerified:false,delivery:base?'cdn-originals':'offline-indexed',remoteMiB:base?+(Object.values(delivery.packs).flat().reduce((n,f)=>n+f.bytes,0)/1048576).toFixed(3):0,images:imageReport,code:codeReport};
  if(profile&&report.packages.length>profile.maxSubpackages){report.errors.push('Too many subpackages for release profile');report.passed=false;}
  fs.writeFileSync(path.join(ROOT,'docs/package-'+mode+'-audit.json'),JSON.stringify(report,null,2)+'\n');
  console.log('首包 '+report.mainMiB+' MiB · 总包 '+report.totalMiB+' MiB · 项目总预算 '+report.budgetMiB.total+' MiB');
  const structuralErrors=report.errors.filter(message=>profile||message!=='Total package exceeds project budget');
  if(structuralErrors.length||args.includes('--strict-budget')&&!report.passed)throw Error('本地产物检查失败：'+report.errors.join('; ')+'. 详情见 docs/package-'+mode+'-audit.json。');
  if(!report.passed)console.warn('开发工程保留完整JS，仅用于本地调试；发布请运行 npm run release，只从 dist/release 上传。');
  console.log('产物生成完成：'+path.relative(ROOT,dist)+'（'+report.files+' 文件；未自动上传或验证后台版本）');
  console.log(base?'原画尺寸、颜色、透明度和帧数不变；后续资源下载缓存。':'索引 PNG 有轻微色差；原画保留于源码目录。');
}
module.exports={build,assertOutput,clearOutput};
if(require.main===module)build().catch(error=>{console.error(error.message);process.exitCode=1;});

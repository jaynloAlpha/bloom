const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {stamp,check,validateArtifact}=require('../tools/prepare-upload'),profile=require('../tools/release-profile');
function fixture(t){
  const parent=path.resolve(__dirname,'../vfx/tmp');fs.mkdirSync(parent,{recursive:true});
  const root=fs.mkdtempSync(path.join(parent,'release-check-')),out=path.join(root,'dist/release');
  t.after(()=>{if(!fs.realpathSync(root).startsWith(parent+path.sep))throw Error('Unexpected cleanup path');fs.rmSync(root,{recursive:true,force:true});});
  fs.mkdirSync(path.join(root,'src'),{recursive:true});fs.mkdirSync(path.join(out,'src/config'),{recursive:true});fs.mkdirSync(path.join(out,'art/a'),{recursive:true});
  fs.writeFileSync(path.join(root,'project.config.json'),JSON.stringify({appid:profile.appid}));fs.writeFileSync(path.join(root,'src/main.js'),'source');
  fs.writeFileSync(path.join(out,'project.config.json'),JSON.stringify({appid:profile.appid,projectname:'balloon-build-release',compileType:'game',setting:{minified:true,uploadWithSourceMap:false},packOptions:{ignore:[],include:[]}}));
  fs.writeFileSync(path.join(out,'game.json'),JSON.stringify({iOSHighPerformance:true,subpackages:[{name:'a',root:'art/a/'}]}));
  fs.writeFileSync(path.join(out,'game.js'),'entry');fs.writeFileSync(path.join(out,'art/a/game.js'),'pack');
  fs.writeFileSync(path.join(out,'src/config/build.js'),"module.exports={mode:'release'};");
  fs.writeFileSync(path.join(out,'src/config/asset-delivery.js'),'module.exports={"baseUrl":"","packs":{}};');
  require('../tools/strict-runtime').prepareStrictRuntime(out);
  return{root,out};
}
test('发布凭据区分准备与上传；源码变动、直接修改产物都会拒绝旧包',t=>{
  const {root,out}=fixture(t);
  assert.throws(()=>check(root),/缺少发布准备凭据/);
  assert.equal(stamp(root).uploadVerified,false);assert.equal(check(root).passed,true);
  fs.writeFileSync(path.join(root,'src/main.js'),'changed');assert.throws(()=>check(root),/发布包已过期/);
  stamp(root);fs.appendFileSync(path.join(out,'game.js'),'tampered');assert.throws(()=>check(root),/发布产物被修改/);
});
test('即使有忽略配置，发布目录也不能混入制作文件',t=>{
  const {root,out}=fixture(t);stamp(root);
  fs.mkdirSync(path.join(out,'vfx'));assert.throws(()=>check(root),/混入非运行文件：vfx/);
});
test('IDE 正常私有配置不使凭据过期，覆盖 AppID 或上传设置则拒绝',t=>{
  const {root,out}=fixture(t);stamp(root);const privateFile=path.join(out,'project.private.config.json');
  fs.writeFileSync(privateFile,JSON.stringify({libVersion:'3.17.4',setting:{compileHotReLoad:false}}));assert.equal(check(root).passed,true);
  fs.writeFileSync(privateFile,JSON.stringify({setting:{uploadWithSourceMap:true}}));assert.throws(()=>check(root),/私有配置覆盖/);
  fs.writeFileSync(privateFile,JSON.stringify({appid:'other'}));assert.throws(()=>check(root),/私有配置覆盖/);
});
test('发布体积和分包数量超限时，停止准备',t=>{
  const {root,out}=fixture(t),large=path.join(out,'art/a/large.png');
  fs.writeFileSync(large,'');fs.truncateSync(large,profile.limits.eachPackage+1);assert.throws(()=>validateArtifact(root),/Subpackage exceeds/);fs.unlinkSync(large);
  const packs=[];for(let i=0;i<=profile.maxSubpackages;i++){const dir='art/p'+i;fs.mkdirSync(path.join(out,dir));fs.writeFileSync(path.join(out,dir,'game.js'),'pack');packs.push({name:'p'+i,root:dir+'/'});}
  fs.writeFileSync(path.join(out,'game.json'),JSON.stringify({iOSHighPerformance:true,subpackages:packs}));require('../tools/strict-runtime').prepareStrictRuntime(out);assert.throws(()=>validateArtifact(root),/分包数量超过/);
});

test('散文件未到服务器30MB标注也必须保留封装余量，贴线包不能获凭据',t=>{
 const {root,out}=fixture(t),MiB=1048576;
 assert.ok(profile.limits.total<=28*MiB,'leave at least 2 MiB below historical 30 MiB');
 const packs=[];for(let i=0;i<8;i++){const dir='art/reserve'+i;fs.mkdirSync(path.join(out,dir));fs.writeFileSync(path.join(out,dir,'game.js'),'"use strict";');const file=path.join(out,dir,'image.bin');fs.writeFileSync(file,'');fs.truncateSync(file,3.5*MiB);packs.push({name:'reserve'+i,root:dir+'/'});}
 fs.writeFileSync(path.join(out,'game.json'),JSON.stringify({iOSHighPerformance:true,subpackages:packs}));
 const report=require('../tools/package-audit').auditPackage(out,profile.limits);
 assert.ok(report.totalBytes<30*1000000);assert.ok(report.packages.every(p=>p.bytes<profile.limits.eachPackage));
 assert.equal(report.totalKiB,Math.ceil(report.totalBytes/1024));assert.ok(report.errors.includes('Total package exceeds project budget'));
 assert.throws(()=>stamp(root),/Total package exceeds/);
});
test('错误工程名、CDN 隐式切换和不匹配的账号均阻止发布',t=>{
  const {root,out}=fixture(t),file=path.join(out,'project.config.json'),project=JSON.parse(fs.readFileSync(file));
  fs.writeFileSync(file,JSON.stringify({...project,projectname:'source'}));assert.throws(()=>validateArtifact(root),/balloon-build-release/);
  fs.writeFileSync(file,JSON.stringify({...project,appid:'other'}));assert.throws(()=>validateArtifact(root),/AppID/);
  fs.writeFileSync(file,JSON.stringify(project));fs.writeFileSync(path.join(out,'src/config/asset-delivery.js'),'"use strict";module.exports={"baseUrl":"https://example.org","packs":{}};');assert.throws(()=>validateArtifact(root),/不能隐式使用 CDN/);
});

test('发布检查兼容压缩器改写引号，并继续拒绝错误构建模式',t=>{
  const {root,out}=fixture(t),file=path.join(out,'src/config/build.js');
  fs.writeFileSync(file,'"use strict";module.exports={mode:"release"};');
  fs.writeFileSync(path.join(out,'src/config/asset-delivery.js'),'"use strict";module.exports={baseUrl:"",packs:{}};');
  assert.equal(validateArtifact(root).passed,true);
  fs.writeFileSync(file,'"use strict";module.exports={mode:"dev"};');
  assert.throws(()=>validateArtifact(root),/不是 release/);
});
test('重建保留已打开的项目目录和 IDE 私有设置，并移除陈旧产物',t=>{
  const {clearOutput}=require('../tools/build'),parent=path.resolve(__dirname,'../dist');fs.mkdirSync(parent,{recursive:true});
  const out=fs.mkdtempSync(path.join(parent,'release-clean-'));
  t.after(()=>{if(!fs.realpathSync(out).startsWith(parent+path.sep))throw Error('Unexpected cleanup path');fs.rmSync(out,{recursive:true,force:true});});
  fs.mkdirSync(path.join(out,'old'));fs.writeFileSync(path.join(out,'old/stale.bin'),'stale');fs.writeFileSync(path.join(out,'project.private.config.json'),'{}');
  const inode=fs.statSync(out).ino;clearOutput(out);
  assert.equal(fs.statSync(out).ino,inode);assert.deepEqual(fs.readdirSync(out),['project.private.config.json']);
  assert.throws(()=>clearOutput(path.resolve(__dirname,'..')),/outside dist/);
});

test('发布校验拒绝漏配高性能声明或缺少严格模式的运行文件',t=>{
 const {root,out}=fixture(t),file=path.join(out,'game.json'),config=JSON.parse(fs.readFileSync(file));
 fs.writeFileSync(file,JSON.stringify({...config,iOSHighPerformance:false}));assert.throws(()=>validateArtifact(root),/高性能模式/);
 fs.writeFileSync(file,JSON.stringify(config));fs.writeFileSync(path.join(out,'art/a/game.js'),'module.exports={};');assert.throws(()=>validateArtifact(root),/严格模式.*art/);
});

test('发布凭据拒绝混入运行目录的GM代码，测试工具变化也使旧发布凭据过期',t=>{
 const {root,out}=fixture(t);stamp(root);fs.writeFileSync(path.join(out,'src/renamed-helper.js'),'"use strict";globalThis.__balloonDevGM={};');assert.throws(()=>validateArtifact(root),/GM代码/);fs.unlinkSync(path.join(out,'src/renamed-helper.js'));stamp(root);fs.mkdirSync(path.join(root,'devtools'));fs.writeFileSync(path.join(root,'devtools/gm.js'),'changed dev tools');assert.throws(()=>check(root),/发布包已过期/);
});

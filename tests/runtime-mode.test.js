const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {runtimeMode}=require('../src/platform/runtime-mode');
test('高性能状态仅以实际 GameGlobal 标记为准，兼容缺失标记和浏览器',()=>{
 assert.equal(runtimeMode('ios',{isIOSHighPerformanceMode:true}).id,'ios-high-performance');
 for(const flag of [undefined,false,'true',1])assert.equal(runtimeMode('ios',{isIOSHighPerformanceMode:flag}).id,'ios-normal');
 assert.equal(runtimeMode('ios',null).id,'ios-normal');
 assert.equal(runtimeMode('android').id,'android');assert.equal(runtimeMode('devtools').id,'devtools');assert.equal(runtimeMode('browser',{isIOSHighPerformanceMode:true}).id,'browser');
});
test('产物严格模式覆盖子包及压缩代码，并真正阻止隐式全局写入',async t=>{
 const root=fs.mkdtempSync(path.resolve(__dirname,'../vfx/tmp/strict-runtime-'));
 t.after(()=>{if(!root.startsWith(path.resolve(__dirname,'../vfx/tmp')+path.sep))throw Error('Unsafe cleanup');fs.rmSync(root,{recursive:true,force:true});});
 fs.mkdirSync(path.join(root,'src'));fs.mkdirSync(path.join(root,'art/a'),{recursive:true});
 fs.writeFileSync(path.join(root,'game.js'),'module.exports=()=>{accidentalGlobal=1;};');
 fs.writeFileSync(path.join(root,'src/logic.js'),'module.exports={ok:1};');fs.writeFileSync(path.join(root,'art/a/game.js'),'// empty subpackage');
 const strict=require('../tools/strict-runtime');assert.throws(()=>strict.validateStrictRuntime(root),/严格模式/);assert.equal(strict.prepareStrictRuntime(root),3);
 await require('../tools/minify-release').minifyRelease(root);strict.validateStrictRuntime(root);
 const sandbox={module:{exports:{}}};vm.runInNewContext(fs.readFileSync(path.join(root,'game.js'),'utf8'),sandbox);assert.throws(()=>sandbox.module.exports(),/accidentalGlobal/);assert.equal(sandbox.accidentalGlobal,undefined);
});

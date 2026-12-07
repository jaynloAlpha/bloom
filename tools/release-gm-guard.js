// Reject development cheats before and after minification, and on every upload check.
const fs=require('node:fs'),path=require('node:path');
const markers=['BALLOON_DEV_GM_ONLY','__balloonDevGM','balloon-build:dev-gm','devtools/gm','devtools\\gm'];
function assertNoGM(root){let checked=0;function walk(dir,rel=''){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const name=rel?rel+'/'+e.name:e.name,full=path.join(dir,e.name);if(e.isSymbolicLink())throw Error('GM隔离校验拒绝链接：'+name);if(/(^|\/)(devtools|gm-tools|gm)(\/|[._-]|$)/i.test(name))throw Error('发布包混入GM开发文件：'+name);if(e.isDirectory())walk(full,name);else if(/\.(js|json|html)$/i.test(name)){checked++;const source=fs.readFileSync(full,'utf8');if(markers.some(s=>source.includes(s)))throw Error('发布包混入GM代码或入口：'+name);}}}walk(path.resolve(root));return{passed:true,checked};}
module.exports={assertNoGM,markers};

// Build-time enforcement for the iOS high-performance engine. This covers
// subpackage entries as well as generated configuration and business modules.
const fs=require('node:fs'),path=require('node:path');
function files(root){const list=[];function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isSymbolicLink())throw Error('Refusing strict-runtime symlink '+f);if(e.isDirectory())walk(f);else if(e.name.endsWith('.js'))list.push(f);}}walk(root);return list;}
const directive=/^\s*(['"])use strict\1\s*;/;
function prepareStrictRuntime(root){const list=files(root);for(const f of list){const code=fs.readFileSync(f,'utf8');if(!directive.test(code))fs.writeFileSync(f,"'use strict';\n"+code);}return list.length;}
function validateStrictRuntime(root){for(const f of files(root))if(!directive.test(fs.readFileSync(f,'utf8')))throw Error('运行 JS 缺少严格模式：'+path.relative(root,f));}
module.exports={prepareStrictRuntime,validateStrictRuntime};

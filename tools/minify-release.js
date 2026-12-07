// Build-time only. Runtime keeps CommonJS exports and property names intact.
const fs=require('node:fs'),path=require('node:path'),{minify}=require('terser');
const options={ecma:2020,module:false,toplevel:true,compress:{passes:1,unsafe:false},mangle:{properties:false},keep_fnames:false,keep_classnames:true,format:{comments:false},sourceMap:false};
async function minifyRelease(root){const files=[];
 function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isSymbolicLink())throw Error('Refusing minifier symlink '+file);if(entry.isDirectory())walk(file);else if(entry.name.endsWith('.js'))files.push(file);}}
 walk(path.join(root,'src'));files.push(path.join(root,'game.js'));files.sort();let before=0,after=0;
 for(const file of files){const input=fs.readFileSync(file,'utf8'),result=await minify(input,options);if(!result.code)throw Error('Empty minified runtime '+file);const code=result.code+'\n';before+=Buffer.byteLength(input);after+=Buffer.byteLength(code);fs.writeFileSync(file,code);}
 return{files:files.length,before,after,saved:before-after,tool:'terser '+require('terser/package.json').version,propertyMangle:false,keepClassNames:true,sourceMap:false};
}
module.exports={minifyRelease,options};

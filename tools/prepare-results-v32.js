const fs=require('node:fs'),path=require('node:path'),sharp=require('./resolve-sharp')();
async function main(){const root=path.resolve(__dirname,'..'),dir=path.join(root,'art/results');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'game.js'),'// Result animation subpackage.\n');const specs={};
 for(const kind of['victory','defeat']){const id='result_'+kind,source=path.join(root,'vfx/sources/results-v32/result-'+kind+'.png'),file='result-'+kind+'-v32.png';const meta=await sharp(source).metadata();await sharp(source).png({compressionLevel:9}).toFile(path.join(dir,file));
 specs[id]={width:meta.width,height:meta.height,cols:4,rows:4};}
 fs.writeFileSync(path.join(root,'src/config/result-art.js'),'// Generated raster animation metadata.\nmodule.exports='+JSON.stringify(specs,null,2)+';\n');console.log(JSON.stringify(specs));}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};

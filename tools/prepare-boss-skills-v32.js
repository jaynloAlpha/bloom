// Reproducible technical import only: resize complete generated cels, preserve
// alpha and make a versioned runtime sibling. Originals are never overwritten.
const fs=require('node:fs'),path=require('node:path'),sharp=require('./resolve-sharp')(),specs=require('../src/config/boss-skill-art');
const root=path.resolve(__dirname,'..');
async function main(){const report=[];for(const[k,s]of Object.entries(specs)){
 const source=path.join(root,'vfx/sources/boss-skills-v32',k+(k==='masked-capybara'?'-repair':'')+'.png'),file=path.join(root,'art',s.pack,s.file);
 await sharp(source).resize(768,768,{fit:'fill'}).png({compressionLevel:9}).toFile(file);report.push({kind:k,source:path.relative(root,source),file:path.relative(root,file),width:768,height:768,frames:16,tool:'built-in image_gen'});
 }fs.writeFileSync(path.join(root,'docs/art/boss-skills-v32-import.json'),JSON.stringify(report,null,2)+'\n');console.log('Imported '+report.length+' generated Boss sheets.');}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};

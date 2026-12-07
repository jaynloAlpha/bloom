// Remove invisible RGB only. All visible RGBA values are verified unchanged.
const fs=require('node:fs'),path=require('node:path'),sharp=require(process.argv[2]);
async function main(){
 const sheets=require('../src/config/illustrations'),archive='vfx/sources/lossless-alpha';fs.mkdirSync(archive,{recursive:true});let saved=0;
 for(const spec of Object.values(sheets)){
  const original=fs.readFileSync(spec.image),raw=await sharp(original).ensureAlpha().raw().toBuffer({resolveWithObject:true}),clean=Buffer.from(raw.data);
  for(let i=0;i<clean.length;i+=4)if(clean[i+3]===0)clean.fill(0,i,i+3);
  const compact=await sharp(clean,{raw:raw.info}).png({palette:false,compressionLevel:9,adaptiveFiltering:true}).toBuffer();
  if(compact.length>=original.length)continue;
  const check=await sharp(compact).ensureAlpha().raw().toBuffer();
  for(let i=0;i<check.length;i+=4)for(let c=0;c<4;c++)if((c===3||raw.data[i+3]>0)&&check[i+c]!==raw.data[i+c])throw Error('Visible pixel changed: '+spec.image);
  const target=path.join(archive,path.basename(spec.image));if(!fs.existsSync(target))fs.writeFileSync(target,original);
  fs.writeFileSync(spec.image,compact);saved+=original.length-compact.length;console.log(path.basename(spec.image)+' saved '+(original.length-compact.length));
 }
 require('./update-art-bytes')();console.log(JSON.stringify({savedBytes:saved}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});

// Authoring importer. The original generated paintings remain outside uploads.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),sharp=require('./resolve-sharp')();
async function main(){
 const {themes,artVersion}=require('../src/config/boss-scenes');
 const prompts=require('../docs/art/boss-scenes-'+artVersion+'-prompts.json');
 const sources=path.join(root,'vfx/sources/boss-scenes-'+artVersion);fs.mkdirSync(sources,{recursive:true});
 const report=[];
 for(const row of prompts.paths){
  const original=path.join(sources,row.id+'.png');if(!fs.existsSync(original))fs.copyFileSync(row.path,original);
  const output=path.join(root,require('../src/config/art-packs').image(themes[row.i].sheet));fs.mkdirSync(path.dirname(output),{recursive:true});
  await sharp(original).resize(640,1280,{fit:'fill'}).jpeg({quality:78,mozjpeg:true,chromaSubsampling:'4:2:0'}).toFile(output);
  report.push({boss:themes[row.i].boss,theme:themes[row.i].name,file:path.relative(root,output).replaceAll('\\','/'),bytes:fs.statSync(output).size});
 }
 const ambient=require('../docs/art/boss-scene-ambience-'+artVersion+'-prompt.json');
 const original=path.join(sources,'ambience.png');if(!fs.existsSync(original))fs.copyFileSync(ambient.path,original);
 // Generators may use rectangular cells even for a 4x4 atlas. Pack each cel
 // separately with aspect preserved; stretching the entire sheet warps props.
 const meta=await sharp(original).metadata(),ambientTiles=[];
 const rotor=ambient.rotorPath?path.join(sources,'rotor.png'):null;
 if(rotor&&!fs.existsSync(rotor))fs.copyFileSync(ambient.rotorPath,rotor);
 for(let i=0;i<16;i++){
  const left=Math.floor(i%4*meta.width/4),top=Math.floor(Math.floor(i/4)*meta.height/4);
  const width=Math.floor((i%4+1)*meta.width/4)-left,height=Math.floor((Math.floor(i/4)+1)*meta.height/4)-top;
  const cell=i===1&&rotor?fs.readFileSync(rotor):await sharp(original).extract({left,top,width,height}).png().toBuffer();
  const input=await sharp(cell).trim({threshold:12}).resize(192,192,{fit:'contain',background:'#00000000'}).png().toBuffer();
  ambientTiles.push({input,left:i%4*192,top:Math.floor(i/4)*192});
 }
 await sharp({create:{width:768,height:768,channels:4,background:'#00000000'}}).composite(ambientTiles).png().toFile(path.join(root,require('../src/config/art-packs').image('scene_ambience')));
 const manifestFile=path.join(root,'assets/manifest.json'),manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
 if(manifest.productionAtlases){
  // Retain the manifest's documented format, replace only the retired scenes.
  const sheets=require('../src/config/illustrations');
  if(Array.isArray(manifest.productionAtlases)){
   manifest.productionAtlases=manifest.productionAtlases.filter(row=>(typeof row==='string'?row:row.id)!=='scenes');
   for(const id of [...themes.map(t=>t.sheet),'scene_ambience']){
    const old=manifest.productionAtlases.findIndex(row=>(typeof row==='string'?row:row.id)===id);
    const spec={id,...sheets[id]};if(old>=0)manifest.productionAtlases[old]=spec;else manifest.productionAtlases.push(spec);
   }
  }else{
   delete manifest.productionAtlases.scenes;
   for(const id of [...themes.map(t=>t.sheet),'scene_ambience']){
    const {image,width,height,cols,rows}=sheets[id];manifest.productionAtlases[id]={image,width,height,cols,rows,metadata:'src/config/illustrations.js'};
   }
  }
 }
 fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
 fs.writeFileSync(path.join(root,'docs/art/boss-scenes-'+artVersion+'.json'),JSON.stringify({width:640,height:1280,quality:78,chromaSubsampling:'4:2:0',paintings:report,totalBytes:report.reduce((n,r)=>n+r.bytes,0)},null,2)+'\n');
 fs.mkdirSync(path.join(root,'vfx/previews'),{recursive:true});
 const tiles=await Promise.all(report.map(async(row,i)=>({input:await sharp(path.join(root,row.file)).resize(160,320).toBuffer(),left:(i%5)*164,top:Math.floor(i/5)*324})));
 await sharp({create:{width:816,height:968,channels:3,background:'#EFE3BF'}}).composite(tiles).jpeg({quality:90}).toFile(path.join(root,'vfx/previews/boss-scenes-'+artVersion+'-contact.jpg'));
 require('./update-art-bytes')(root);console.log(JSON.stringify(report));
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});

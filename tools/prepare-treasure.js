const fs=require('node:fs'),path=require('node:path'),sharp=require('./resolve-sharp')();
const root=path.resolve(__dirname,'..'),prompts=require('../docs/art/treasure-v27-prompts.json'),sheets=require('../src/config/illustrations');
const ids={skins:'skin_art',relics:'relic_art',chest:'treasure_chest',fx:'treasure_fx',hands:'treasure_hands',icons:'lobby_icons'};
async function main(){const sourceDir=path.join(root,'vfx/sources/treasure-v27');fs.mkdirSync(sourceDir,{recursive:true});const report=[];
 for(const row of prompts.paths){if(['skins','hands'].includes(row.id))continue;const source=path.join(sourceDir,row.id+'.png');if(!fs.existsSync(source))fs.copyFileSync(row.path,source);
  const id=ids[row.id],spec=sheets[id],meta=await sharp(source).metadata(),w=spec.width/spec.cols,h=spec.height/spec.rows,tiles=[];
  for(let i=0;i<spec.cols*spec.rows;i++){
   const x=i%spec.cols,y=Math.floor(i/spec.cols),left=Math.floor(x*meta.width/spec.cols),bounds=row.id==='fx'?[0,330,630,902,1180]:row.id==='skins'?[0,498,992,1536]:null;
   const top=bounds?bounds[y]:Math.floor(y*meta.height/spec.rows),width=Math.floor((x+1)*meta.width/spec.cols)-left,height=(bounds?bounds[y+1]:Math.floor((y+1)*meta.height/spec.rows))-top;
   const cell=await sharp(source).extract({left,top,width,height}).png().toBuffer();
   // Keep complete acting cels and all weapons at a consistent grid anchor.
   // Square props preserve aspect; the authored weapon/hand pose fills its cell.
   const input=await sharp(cell).resize(w,h,{fit:['skins','hands'].includes(row.id)?'fill':'contain',background:'#00000000'}).png().toBuffer();
   tiles.push({input,left:x*w,top:y*h});
  }
  const file=path.join(root,spec.image);fs.mkdirSync(path.dirname(file),{recursive:true});
  await sharp({create:{width:spec.width,height:spec.height,channels:4,background:'#00000000'}}).composite(tiles).png().toFile(file);report.push({id,file:spec.image,bytes:fs.statSync(file).size});
 }
 const manifestFile=path.join(root,'assets/manifest.json'),manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
 for(const id of Object.values(ids).filter(id=>sheets[id])){const {image,width,height,cols,rows}=sheets[id];manifest.productionAtlases[id]={image,width,height,cols,rows,metadata:'src/config/illustrations-v27.js'};}
 fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');require('./update-art-bytes')(root);
 await require('./prepare-treasure-v28')();
 fs.writeFileSync(path.join(root,'docs/art/treasure-v27.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});

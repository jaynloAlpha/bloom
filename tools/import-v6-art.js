// Export generated, full-resolution sources to runtime cels. No character drawing.
// node tools/import-v6-art.js <sharp module> <bear source> <enemy source>
const fs=require('node:fs'),path=require('node:path');
const sharp=require(process.argv[2]),{png,components}=require('./inspect-raster');
async function exportSheet(input,out,width){
 const resized=await sharp(input).resize({width}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 // Transparent RGB is irrelevant to composition; clear it before compression.
 for(let i=0;i<resized.data.length;i+=4)if(resized.data[i+3]===0)resized.data.fill(0,i,i+3);
 // Runtime colour export only for NEW sheets. Keep high-resolution sources;
 // 256 ink/watercolour colours retain silhouettes while bounding WeChat size.
 const indexed=await sharp(resized.data,{raw:resized.info}).png({palette:true,colours:256,quality:100,dither:.1}).toBuffer();
 const buffer=await sharp(indexed).ensureAlpha().png({palette:false,compressionLevel:9}).toBuffer();
 fs.writeFileSync(out,buffer);return png(out);
}
async function main(){
 const [bearSource,enemySource]=process.argv.slice(3);
 if(!bearSource||!enemySource)throw Error('Both source atlases required');
 const sourceDir='vfx/sources/v6';fs.mkdirSync(sourceDir,{recursive:true});
 fs.copyFileSync(bearSource,sourceDir+'/bear-source.png');fs.copyFileSync(enemySource,sourceDir+'/enemies-source.png');
 // The existing sling has a large painted RGB backdrop under alpha=0. Removing
 // only that invisible RGB buys space without resampling any visible old art.
 const slingPath='art/actors/sling-v3.png',old=png(slingPath),clean=Buffer.from(old.data);
 if(!fs.existsSync(sourceDir+'/sling-original.png'))fs.copyFileSync(slingPath,sourceDir+'/sling-original.png');
 for(let i=0;i<clean.length;i+=4)if(clean[i+3]===0)clean.fill(0,i,i+3);
 const compact=await sharp(clean,{raw:{width:old.width,height:old.height,channels:4}}).png({compressionLevel:9}).toBuffer();
 if(compact.length<fs.statSync(slingPath).size){
  fs.writeFileSync(slingPath,compact);const check=png(slingPath);
  for(let i=0;i<clean.length;i+=4)for(let c=0;c<4;c++)if((c===3||old.data[i+3]>0)&&old.data[i+c]!==check.data[i+c])throw Error('Visible sling pixel changed');
 }
 const bear=await exportSheet(bearSource,'art/wildlife/bear-v6.png',1024);
 const enemies=await exportSheet(enemySource,'art/wildlife/enemies-v6.png',768);
 const source=png(enemySource),parts=components(source),bands=[0,258,558,784,1023,1260,1536].map(y=>y/1536*source.height),frames=[];
 for(let row=0;row<6;row++){
  const found=parts.filter(p=>p.pixels>9000&&p.y+p.h*.5>=bands[row]&&p.y+p.h*.5<bands[row+1]).sort((a,b)=>a.x-b.x);
  if(found.length!==4)throw Error('Expected four complete cels in row '+row+', found '+found.length);
  for(const part of found){
   const extra=row===5?15:1,x=Math.max(0,part.x-extra),y=Math.max(bands[row],part.y-extra),x1=Math.min(source.width,part.x+part.w+extra),y1=Math.min(bands[row+1],part.y+part.h+extra);
   frames.push({rect:{x:x/source.width*enemies.width,y:y/source.height*enemies.height,w:(x1-x)/source.width*enemies.width,h:(y1-y)/source.height*enemies.height},pivot:{x:.5,y:.5}});
  }
 }
 const metadata={bear:{image:'art/wildlife/bear-v6.png',width:bear.width,height:bear.height,cols:4,rows:3},enemies:{image:'art/wildlife/enemies-v6.png',width:enemies.width,height:enemies.height,cols:4,rows:6,frames}};
 fs.writeFileSync('src/config/illustrations-v6.js','// Generated runtime export metadata; complete character cels.\nmodule.exports = '+JSON.stringify(metadata,null,2)+';\n');
 require('./update-art-bytes')();
 console.log(JSON.stringify({bearBytes:fs.statSync('art/wildlife/bear-v6.png').size,enemyBytes:fs.statSync('art/wildlife/enemies-v6.png').size,metadata},null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});

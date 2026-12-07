// Technical packing only. Original eight icons and generated five are retained
// as complete raster cels, with no paths or procedural relic illustrations.
const fs=require('node:fs'),path=require('node:path'),sharp=require('./resolve-sharp')(),root=path.resolve(__dirname,'..');
async function main(){const source=path.join(root,'vfx/sources/relics-v41/relics-five.png'),meta=await sharp(source).metadata(),layers=[{input:path.join(root,'art/treasure/relic-art-v27.png'),left:0,top:0}];
 for(let i=0;i<5;i++){const x0=Math.round(i%3*meta.width/3),x1=Math.round((i%3+1)*meta.width/3),y0=Math.round(Math.floor(i/3)*meta.height/2),y1=Math.round((Math.floor(i/3)+1)*meta.height/2),input=await sharp(source).extract({left:x0,top:y0,width:x1-x0,height:y1-y0}).resize(184,184,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).extend({left:4,right:4,top:4,bottom:4,background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer();layers.push({input,left:(8+i)%4*192,top:Math.floor((8+i)/4)*192});}
 await sharp({create:{width:768,height:768,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(layers).png({compressionLevel:9}).toFile(path.join(root,'art/treasure/relic-art-v41.png'));console.log('Packed 13 generated relic illustrations; old eight kept at their original indices.');}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};

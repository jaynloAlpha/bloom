// Pack one generated thrust-energy sprite. Fixed orientation, no physical sword.
const fs=require('node:fs'),sharp=require(process.argv[2]);
async function main(){
 const source=process.argv[3],archive='vfx/sources/v17',output='art/icons/card-tall-fx-v10.png';
 fs.mkdirSync(archive,{recursive:true});fs.copyFileSync(source,archive+'/thrust-energy-source.png');
 const before=archive+'/card-tall-before.png';if(!fs.existsSync(before))fs.copyFileSync(output,before);
 const parts=[{input:await sharp(before).extract({left:0,top:0,width:640,height:640}).png().toBuffer(),left:0,top:0}];
 const tile=await sharp(source).trim().resize(150,308,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer();
 for(let i=0;i<8;i++){
  const col=i%4,row=Math.floor(i/4);
  parts.push({input:tile,left:col*160+5,top:640+row*320+6});
 }
 const image=await sharp({create:{width:640,height:1280,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(parts).png({palette:true,colours:224,dither:.05,compressionLevel:9}).toBuffer();
 fs.writeFileSync(output,image);require('./update-art-bytes')();
 console.log(JSON.stringify({output,bytes:image.length,source:archive+'/thrust-energy-source.png',animation:'straight thrust, translation and opacity only'}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});

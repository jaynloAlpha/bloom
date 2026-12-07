// Repack generated complete cels; never paint replacement sprites in code.
const fs=require('node:fs'),path=require('node:path'),sharp=require(process.argv[2]);
async function main(){
 const input=process.argv[3],cell=160,columns=8,rows=[0,184,395,548,712,900,1086];
 const archive='vfx/sources/v10';fs.mkdirSync(archive,{recursive:true});fs.copyFileSync(input,archive+'/card-fx-source.png');
 const parts=[];
 // Portrait root/slash art replaces square proposals. Omit unused rows from
 // the shipped texture instead of decoding abandoned alternatives on phones.
 const selectedRows=[0,2,4,5];
 for(const[packed,row]of selectedRows.entries())for(let col=0;col<8;col++){
  const tile=await sharp(input).extract({left:col*181,top:rows[row],width:181,height:rows[row+1]-rows[row]}).resize(cell-6,cell-6,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer();
  parts.push({input:tile,left:col*cell+3,top:packed*cell+3});
 }
 const output='art/icons/card-fx-v10.png';
 await sharp({create:{width:cell*columns,height:cell*4,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(parts).png({palette:true,colours:224,dither:.1,compressionLevel:9}).toFile(output);
 const spec={width:cell*columns,height:cell*4,cols:8,rows:4};
 fs.writeFileSync('src/config/card-fx-art.js','// Whole painted cels: vortex, ice wave, cart, bomb/ward/contract.\nmodule.exports='+JSON.stringify(spec)+';\n');
 if(process.argv[4]){
  const tall=process.argv[4],meta=await sharp(tall).metadata(),tiles=[];fs.copyFileSync(tall,archive+'/card-tall-fx-source.png');
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
   const left=Math.round(col*meta.width/4),top=Math.round(row*meta.height/4),width=Math.round((col+1)*meta.width/4)-left,height=Math.round((row+1)*meta.height/4)-top;
   const tile=await sharp(tall).extract({left,top,width,height}).resize(154,314,{fit:'fill'}).png().toBuffer();tiles.push({input:tile,left:col*160+3,top:row*320+3});
  }
  await sharp({create:{width:640,height:1280,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(tiles).png({palette:true,colours:224,dither:.1,compressionLevel:9}).toFile('art/icons/card-tall-fx-v10.png');
  fs.writeFileSync('src/config/card-tall-fx-art.js','// Portrait-designed growth (0..7) and sword sweep (8..15), complete cels.\nmodule.exports={width:640,height:1280,cols:4,rows:4};\n');
 }
 require('./update-art-bytes')();
 const mf='assets/manifest.json',m=JSON.parse(fs.readFileSync(mf));m.version=10;m.note='21张水彩墨线图集；主动牌使用独立动画与前后景分层，首屏仍仅解码六张。';
 const all=require('../src/config/illustrations');m.productionAtlases=Object.fromEntries(Object.entries(all).map(([id,s])=>[id,{image:s.image,width:s.width,height:s.height,cols:s.cols,rows:s.rows,metadata:'src/config/illustrations.js'}]));
 fs.writeFileSync(mf,JSON.stringify(m,null,2)+'\n');console.log(JSON.stringify({output,...spec,bytes:fs.statSync(output).size}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});

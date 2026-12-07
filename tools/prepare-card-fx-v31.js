// Lossless repacking: retire the two obsolete invulnerability bubble cels only.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),sharp=require('./resolve-sharp')();
async function main(){const src=path.join(root,'art/icons/card-fx-v10.png'),out=path.join(root,'art/icons/card-fx-v31.png'),raw=await sharp(src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(raw.info.width!==1280||raw.info.height!==640)throw Error('Original atlas dimensions changed');
 const retained=Array.from({length:32},(_,i)=>i).filter(i=>i!==28&&i!==29),frames=[],packed=Buffer.alloc(960*800*4);
 for(const [slot,index]of retained.entries()){const x=index%8*160,y=Math.floor(index/8)*160,left=slot%6*160,top=Math.floor(slot/6)*160;for(let row=0;row<160;row++){const from=((y+row)*1280+x)*4;raw.data.copy(packed,((top+row)*960+left)*4,from,from+640);}frames[index]={rect:{x:left,y:top,w:160,h:160},sourceScale:false};}
 frames[28]={...frames[0],omitted:true};frames[29]={...frames[0],omitted:true};
 await sharp(packed,{raw:{width:960,height:800,channels:4}}).png({compressionLevel:9}).toFile(out);
 const next=await sharp(out).ensureAlpha().raw().toBuffer();
 for(const [slot,index]of retained.entries())for(let y=0;y<160;y++){const before=((Math.floor(index/8)*160+y)*1280+index%8*160)*4,after=((Math.floor(slot/6)*160+y)*960+slot%6*160)*4;if(!raw.data.subarray(before,before+640).equals(next.subarray(after,after+640)))throw Error('Cel pixels changed '+index);}
 fs.writeFileSync(path.join(root,'src/config/card-fx-art.js'),'// 32 logical indices; 30 pixel-identical cels, obsolete shield slots 28/29 omitted.\nmodule.exports='+JSON.stringify({width:960,height:800,cols:8,rows:4,frames})+';\n');
 const report={retained:retained.length,omitted:[28,29],pixelIdentical:true,sourceSha256:crypto.createHash('sha256').update(fs.readFileSync(src)).digest('hex'),rgbaSaved:1280*640*4-960*800*4,beforeBytes:fs.statSync(src).size,afterBytes:fs.statSync(out).size};fs.writeFileSync(path.join(root,'docs/card-fx-v31-repack.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));}
main().catch(e=>{console.error(e);process.exitCode=1;});

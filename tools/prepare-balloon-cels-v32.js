// User-authorized 4-to-2 idle reduction. Boss and attack sheets are untouched.
// Copy original RGBA rects exactly, retain nominal sizing for sourceScale,
// and alias logical frame indices so gameplay/collision metadata do not move.
const fs=require('node:fs'),path=require('node:path'),sharp=require('./resolve-sharp')(),original=require('../src/config/illustrations-v19');
async function main(){const root=path.resolve(__dirname,'..'),specs={},report=[];for(const n of[1,2,3,4,5,6]){const id='festival_'+n,s=original[id],source=path.join(root,'art/festival'+n+'/festival-'+n+'-v19.png'),raw=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const selected=Array.from({length:s.rows},(_,row)=>[row*4,row*4+2]).flat(),rects=selected.map(i=>{const a=s.frames[i].rect;return{x:Math.floor(a.x),y:Math.floor(a.y),w:Math.ceil(a.x+a.w)-Math.floor(a.x),h:Math.ceil(a.y+a.h)-Math.floor(a.y)};}),cw=Math.max(...rects.map(a=>a.w))+4,ch=Math.max(...rects.map(a=>a.h))+4,cols=4,rows=Math.ceil(selected.length/cols),width=cw*cols,height=ch*rows,out=Buffer.alloc(width*height*4),placed={};
 for(const[j,i]of selected.entries()){const src=rects[j],x=(j%cols)*cw+2,y=Math.floor(j/cols)*ch+2;for(let yy=0;yy<src.h;yy++)raw.data.copy(out,((y+yy)*width+x)*4,((src.y+yy)*raw.info.width+src.x)*4,((src.y+yy)*raw.info.width+src.x+src.w)*4);const old=s.frames[i];placed[i]={...old,rect:{...old.rect,x:x+old.rect.x-src.x,y:y+old.rect.y-src.y}};
 // Exact pixel verification against the original, before package encoding.
 for(let yy=0;yy<src.h;yy++)if(!out.subarray(((y+yy)*width+x)*4,((y+yy)*width+x+src.w)*4).equals(raw.data.subarray(((src.y+yy)*raw.info.width+src.x)*4,((src.y+yy)*raw.info.width+src.x+src.w)*4)))throw Error('RGBA mismatch '+id+':'+i);
 }
 const frames=Array.from({length:s.cols*s.rows},(_,i)=>placed[Math.floor(i/4)*4+(i%4<2?0:2)]),file='art/festival'+n+'/festival-'+n+(n<=3?'-v32.png':'-v33.png');await sharp(out,{raw:{width,height,channels:4}}).png({compressionLevel:9}).toFile(path.join(root,file));
 specs[id]={...s,width,height,frameWidth:s.width/s.cols,frameHeight:s.height/s.rows,paletteCols:cols,paletteRows:rows,frames};report.push({id,file,source:path.relative(root,source),originalFrames:32,retainedFrames:16,keep:[0,2],logicalMap:[0,0,2,2],pixelIdentical:true,originalSize:[s.width,s.height],packedSize:[width,height]});
 }fs.writeFileSync(path.join(root,'src/config/balloon-cels-v32.js'),'// Exact RGBA repack; two distinct idle cels, original logical timing.\nmodule.exports='+JSON.stringify(specs,null,2)+';\n');fs.writeFileSync(path.join(root,'docs/art/balloon-cels-v32.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};

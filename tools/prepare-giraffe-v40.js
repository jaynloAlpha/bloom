// Technical crop/repack and silhouette calibration only. Character pixels are
// generated whole cels; no anatomy is drawn, stretched or reconstructed here.
const fs=require('node:fs'),path=require('node:path'),sharp=require('./resolve-sharp')(),root=path.resolve(__dirname,'..'),{component,centroid,spine}=require('./prepare-giraffe-acting-v35');
async function importSheet(name,rows){
 const raw=await sharp(path.join(root,'vfx/sources/giraffe-v40/'+name+'.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true}),cw=raw.info.width/4,ch=raw.info.height/rows,frames=[];
 for(let i=0;i<4*rows;i++){
  const col=i%4,row=Math.floor(i/4),x0=Math.round(col*cw),x1=Math.round((col+1)*cw),y0=Math.round(row*ch),y1=Math.round((row+1)*ch),shape=component(raw,x0,x1,y0,y1),pts=shape.points;
  const left=Math.max(x0,Math.min(...pts.map(p=>p.x))-2),top=Math.max(y0,Math.min(...pts.map(p=>p.y))-2),right=Math.min(x1,Math.max(...pts.map(p=>p.x))+3),bottom=Math.min(y1,Math.max(...pts.map(p=>p.y))+3),height=bottom-top;
  const bodyUp=name==='acting'||i<4||i>=10,bright=p=>{const k=(p.y*raw.info.width+p.x)*4;return raw.data[k]>190&&raw.data[k+1]>140;},cream=p=>{const k=(p.y*raw.info.width+p.x)*4;return raw.data[k]>205&&raw.data[k+1]>175&&raw.data[k+2]>105;};
  const bodyPixels=pts.filter(p=>bright(p)&&(bodyUp?p.y<top+height*.28:p.y>bottom-height*.28)),face=pts.filter(p=>cream(p)&&(bodyUp?p.y>bottom-height*.34:p.y<top+height*.34));
  if(bodyPixels.length<20||face.length<20)throw Error('Missing landmarks '+name+':'+i);
  const body=centroid(bodyPixels),head=centroid(face),dx=head.x-body.x,dy=head.y-body.y,length=Math.hypot(dx,dy)||1,projection=p=>((p.x-head.x)*dx+(p.y-head.y)*dy)/length,max=Math.max(...face.map(projection)),mouth=centroid(face.filter(p=>projection(p)>max-12));
  const relative=p=>({x:+(p.x-body.x).toFixed(3),y:+(p.y-body.y).toFixed(3)});
  frames.push({source:'slender-goofy-v40',src:{left,top,width:right-left,height:bottom-top},body,head:relative(head),mouth:relative(mouth),neck:spine(raw,pts,body,head).map(relative),sourceScale:true});
 }
 const cellW=Math.max(...frames.map(f=>f.src.width))+4,cellH=Math.max(...frames.map(f=>f.src.height))+4,width=cellW*4,height=cellH*rows,out=Buffer.alloc(width*height*4);
 for(const[i,f]of frames.entries()){const x=i%4*cellW+2,y=Math.floor(i/4)*cellH+2;for(let yy=0;yy<f.src.height;yy++)raw.data.copy(out,((y+yy)*width+x)*4,((f.src.top+yy)*raw.info.width+f.src.left)*4,((f.src.top+yy)*raw.info.width+f.src.left+f.src.width)*4);f.rect={x,y,w:f.src.width,h:f.src.height};f.pivot={x:(f.body.x-f.src.left)/f.src.width,y:(f.body.y-f.src.top)/f.src.height};delete f.body;}
 await sharp(out,{raw:{width,height,channels:4}}).png({compressionLevel:9}).toFile(path.join(root,'art/giraffe/giraffe-'+name+'-v40.png'));
 // A square virtual cell keeps X/Y artwork scale and all gameplay landmarks equal.
 return{width,height,cols:4,rows,frameWidth:cw,frameHeight:cw,frames};
}
async function main(){const acting=await importSheet('acting',5),spin=await importSheet('spin',4);fs.writeFileSync(path.join(root,'src/config/giraffe-art-v40.js'),'// Generated complete slender giraffe cels and matching collision landmarks.\nmodule.exports='+JSON.stringify({acting,spin},null,2)+';\n');console.log(JSON.stringify({acting:acting.frames.length,spin:spin.frames.length}));}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};

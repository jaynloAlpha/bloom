const fs=require('node:fs'),sharp=require(process.argv[2]);
const archive='vfx/sources/v11';
async function pack(input,cols,rows,cell,bounds){
 const m=await sharp(input).metadata(),parts=[];
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const left=Math.round(col*m.width/cols),top=bounds?bounds[row]:Math.round(row*m.height/rows),width=Math.round((col+1)*m.width/cols)-left,height=(bounds?bounds[row+1]:Math.round((row+1)*m.height/rows))-top;
  const tile=await sharp(input).extract({left,top,width,height}).resize(cell-6,cell-6,{fit:'fill'}).png().toBuffer();parts.push({input:tile,left:col*cell+3,top:row*cell+3});
 }
 return sharp({create:{width:cols*cell,height:rows*cell,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(parts).png({palette:true,colours:256,dither:.1,compressionLevel:9}).toBuffer();
}
async function main(){
 fs.mkdirSync(archive,{recursive:true});const specs={};
 for(const[id,input,cols,rows,cell,output,bounds]of [
  ['carousel',process.argv[3],4,4,256,'art/wildlife/carousel-v11.png'],
  ['rituals',process.argv[4],8,4,160,'art/icons/rituals-v11.png',[0,242,499,688,887]],
  ['card_hand',process.argv[5],4,2,160,'art/icons/card-hand-v11.png',[0,520,887]]
 ]){
  if(!input)throw Error('Three image sources required');fs.copyFileSync(input,archive+'/'+id+'-source.png');
  const image=await pack(input,cols,rows,cell,bounds);fs.writeFileSync(output,image);specs[id]={width:cols*cell,height:rows*cell,cols,rows};
  if(id==='rituals'){
   specs[id].frames=Array.from({length:32},(_,i)=>({rect:{x:i%8*cell,y:Math.floor(i/8)*cell,w:cell,h:cell}}));
   const raw=await sharp(image).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   // The sword and arrow have narrow transparent margins. Their combat width
   // must describe the visible silhouette, especially the half-screen arrow.
   for(const index of[8,10]){
    const ox=index%8*cell,oy=Math.floor(index/8)*cell;let x0=cell,y0=cell,x1=0,y1=0;
    for(let yy=0;yy<cell;yy++)for(let xx=0;xx<cell;xx++)if(raw.data[((oy+yy)*raw.info.width+ox+xx)*4+3]>64){x0=Math.min(x0,xx);y0=Math.min(y0,yy);x1=Math.max(x1,xx);y1=Math.max(y1,yy);}
    specs[id].frames[index].rect={x:ox+Math.max(1,x0-2),y:oy+Math.max(1,y0-2),w:Math.min(cell-2,x1-x0+5),h:Math.min(cell-2,y1-y0+5)};
   }
  }
 }
 // Sigils are tiny in game. Repack the original separate crops at a suitable
 // resolution, keeping original artwork and its exact crop metadata archived.
 const oldFile='art/icons/sigils-v3.png',metaFile=archive+'/sigils-original.json',oldSource=archive+'/sigils-original.png';
 if(!fs.existsSync(oldSource)){fs.copyFileSync(oldFile,oldSource);fs.writeFileSync(metaFile,JSON.stringify(require('../src/config/illustrations').sigils));}
 const old=JSON.parse(fs.readFileSync(metaFile)),parts=[];
 for(const[i,frame]of old.frames.entries()){
  const rect=Object.fromEntries(Object.entries(frame.rect).map(([k,v])=>[k,Math.round(v)]));
  const tile=await sharp(oldSource).extract({left:rect.x,top:rect.y,width:rect.w,height:rect.h}).resize(186,186).png().toBuffer();parts.push({input:tile,left:(i%4)*192+3,top:Math.floor(i/4)*192+3});
 }
 await sharp({create:{width:768,height:768,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(parts).png({palette:true,colours:256,dither:.1,compressionLevel:9}).toFile(oldFile);
 specs.sigils={width:768,height:768,cols:4,rows:4};
 if(process.argv[6]){
  const source=process.argv[6];fs.copyFileSync(source,archive+'/ice-arrow-source.png');
  const raw=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});let x0=raw.info.width,y0=raw.info.height,x1=0,y1=0;
  for(let y=0;y<raw.info.height;y++)for(let x=0;x<raw.info.width;x++)if(raw.data[(y*raw.info.width+x)*4+3]>48){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  const output='art/icons/ice-arrow-v11.png';await sharp(source).extract({left:Math.max(0,x0-4),top:Math.max(0,y0-4),width:Math.min(raw.info.width-x0+4,x1-x0+9),height:Math.min(raw.info.height-y0+4,y1-y0+9)}).resize(512,768,{fit:'fill'}).png({palette:true,colours:256,dither:.1,compressionLevel:9}).toFile(output);
  specs.ice_arrow={width:512,height:768,cols:1,rows:1};
 }
 fs.writeFileSync('src/config/illustrations-v11.js','// Complete carousel, formation/actor, and split glove animation cels.\nmodule.exports='+JSON.stringify(specs,null,2)+';\n');
 require('./update-art-bytes')();delete require.cache[require.resolve('../src/config/illustrations')];delete require.cache[require.resolve('../src/config/illustrations-v11')];const sheets=require('../src/config/illustrations');
 const mf='assets/manifest.json',m=JSON.parse(fs.readFileSync(mf));m.version=11;m.note='25张水彩墨线图集、五位Boss、32种主动牌；新阵法在气球后方，持牌分层动画，首屏六张。';
 m.productionAtlases=Object.fromEntries(Object.entries(sheets).map(([id,s])=>[id,{image:s.image,width:s.width,height:s.height,cols:s.cols,rows:s.rows,metadata:'src/config/illustrations.js'}]));m.activeCards=require('../src/config/active-cards').cards;
 fs.writeFileSync(mf,JSON.stringify(m,null,2)+'\n');console.log(JSON.stringify(Object.fromEntries(Object.entries(specs).map(([id,s])=>[id,{...s,bytes:fs.statSync(sheets[id].image).size}]))));
}
main().catch(e=>{console.error(e);process.exitCode=1;});

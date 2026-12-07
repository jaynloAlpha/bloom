const fs=require('node:fs'),sharp=require(process.argv[2]);
const archive='vfx/sources/v15',smooth=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n);};
async function pack(id,input,cols,rows,cell){
 const m=await sharp(input).metadata(),parts=[];fs.copyFileSync(input,archive+'/'+id+'-source.png');
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const left=Math.round(col*m.width/cols),top=Math.round(row*m.height/rows),width=Math.round((col+1)*m.width/cols)-left,height=Math.round((row+1)*m.height/rows)-top;
  const data=await sharp(input).extract({left,top,width,height}).resize(cell-8,cell-8,{fit:'fill'}).ensureAlpha().raw().toBuffer(),size=cell-8,index=row*cols+col;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=(y*size+x)*4,edge=smooth(Math.min(x,y,size-1-x,size-1-y)/5);data[i+3]=Math.round(data[i+3]*edge);
   if(id==='arcana'&&index<7&&index!==3){
    const r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255,luma=r*.25+g*.6+b*.15;
    const signal=index===0?r*.55+g*.25+b*.2:index===5?Math.max(luma,b*.6+r*.2):luma;
    const cut=index===1||index===2?.52:index===0?.35:.34;
    data[i+3]=Math.round(data[i+3]*(.14+.86*smooth((signal-cut)/.34))*.86);
   }
  }
  parts.push({input:await sharp(data,{raw:{width:size,height:size,channels:4}}).png().toBuffer(),left:col*cell+4,top:row*cell+4});
 }
 await sharp({create:{width:cols*cell,height:rows*cell,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(parts).png({palette:true,colours:256,dither:.1,compressionLevel:9}).toFile('art/icons/'+id+'-v15.png');
 return{width:cols*cell,height:rows*cell,cols,rows};
}
async function main(){
 fs.mkdirSync(archive,{recursive:true});const specs={};
 for(const[id,file,cols,rows,cell]of[['rift',process.argv[3],4,2,256],['arcana',process.argv[4],4,3,192],['hammer',process.argv[5],4,2,192],['rush_car',process.argv[6],4,2,192]])specs[id]=await pack(id,file,cols,rows,cell);
 fs.writeFileSync('src/config/illustrations-v15.js','// Gravity well, geometric magic, mallet and charging car: authored raster cels.\nmodule.exports='+JSON.stringify(specs,null,2)+';\n');
 require('./update-art-bytes')();console.log(Object.fromEntries(Object.keys(specs).map(id=>[id,fs.statSync('art/icons/'+id+'-v15.png').size])));
}
main().catch(e=>{console.error(e);process.exitCode=1;});

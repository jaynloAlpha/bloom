// Offline alpha/material preparation. No pixel readback or image filtering in battle.
const fs=require('node:fs'),path=require('node:path'),sharp=require(process.argv[2]);
const sheets=require('../src/config/illustrations'),archive='vfx/sources/v12';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
async function tile(id,index,size=160){
 const s=sheets[id],w=s.width/s.cols,h=s.height/s.rows;
 const rect=s.frames?.[index]?.rect||{x:index%s.cols*w,y:Math.floor(index/s.cols)*h,w,h};
 const left=Math.round(rect.x),top=Math.round(rect.y),width=Math.round(rect.x+rect.w)-left,height=Math.round(rect.y+rect.h)-top;
 return sharp(s.image).extract({left,top,width,height}).resize(size,size).ensureAlpha().raw().toBuffer();
}
function material(data,size,tint,mode,phase=0){
 const out=Buffer.alloc(data.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255,peak=Math.max(r,g,b),light=r*.25+g*.6+b*.15;
  // Ink is deliberately removed from energy, but retained on all physical art.
  const ink=smooth((peak-.13)/.5),edge=smooth(Math.min(x,y,size-1-x,size-1-y)/5);
  const height=mode==='fire'?.6+.4*smooth((y/size+.12)/.85):1;
  const grain=.86+.14*Math.sin(x*.24+y*.14+phase)*Math.sin(y*.41-x*.1);
  out[i+3]=Math.round(data[i+3]*ink*edge*height*grain*(mode==='fire'?.98:.88));
  if(mode==='fire'){
   // Saturated red-orange edges retain contrast against warm paper; hot cores
   // tend toward ivory. Uniform tinting would turn fire into pale orange fog.
   const core=smooth((light-.58)/.4);
   out[i]=255;out[i+1]=Math.round((.16+.52*light+.27*core)*255);out[i+2]=Math.round((.015+.12*light+.57*core)*255);
  }else for(let k=0;k<3;k++)out[i+k]=Math.round(clamp(tint[k]*(.37+.63*peak)+(light>.65?(light-.65)*.7:0))*255);
 }
 return out;
}
async function main(){
 fs.mkdirSync(archive,{recursive:true});
 const cell=160,parts=[],colors=[[.5,.85,1],[1,.25,.4],[.78,.88,1],[1,.83,.45],[.6,.7,.72],[.28,.79,.95],[.69,.5,1],[1,.35,.1]];
 for(let i=0;i<8;i++){
  const data=material(await tile('rituals',i),cell,colors[i],i===7?'fire':'ring');
  parts.push({input:await sharp(data,{raw:{width:cell,height:cell,channels:4}}).png().toBuffer(),left:i*cell,top:0});
 }
 for(let i=0;i<16;i++){
  const data=material(await tile('fields',8+i),cell,i<8?[1,.46,.1]:[1,.62,.18],'fire',i*.8);
  parts.push({input:await sharp(data,{raw:{width:cell,height:cell,channels:4}}).png().toBuffer(),left:i%8*cell,top:(1+Math.floor(i/8))*cell});
 }
 const flame=await tile('sigils',0);
 for(let frame=0;frame<8;frame++){
  const warped=Buffer.alloc(flame.length),phase=frame*Math.PI/4;
  for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
   const rise=1-y/cell,dx=Math.sin(y*.075+phase)*rise*7,dy=Math.sin(phase+y*.035)*rise*4;
   const xx=Math.round(x-dx),yy=Math.round(y+dy);if(xx<0||xx>=cell||yy<0||yy>=cell)continue;
   flame.copy(warped,(y*cell+x)*4,(yy*cell+xx)*4,(yy*cell+xx)*4+4);
  }
  const data=material(warped,cell,[1,.53,.1],'fire',phase);
  parts.push({input:await sharp(data,{raw:{width:cell,height:cell,channels:4}}).png().toBuffer(),left:frame*cell,top:cell*3});
 }
 for(let i=0;i<8;i++){
  const data=material(await tile('rituals',24+i),cell,[.32,.8,.96],'water',i*.5);
  parts.push({input:await sharp(data,{raw:{width:cell,height:cell,channels:4}}).png().toBuffer(),left:i*cell,top:cell*4});
 }
 await sharp({create:{width:cell*8,height:cell*5,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(parts).png({palette:true,colours:256,dither:.1,compressionLevel:9}).toFile('art/elements/energy-v12.png');
 const [hand,sling]=process.argv.slice(3);if(!hand||!sling)throw Error('Four-digit hand and sling edit sources required');
 for(const[id,source]of[['hand',hand],['sling',sling]]){const dest=path.join(archive,id+'-source.png');if(path.resolve(source)!==path.resolve(dest))fs.copyFileSync(source,dest);}
 for(const[file,name]of[['art/icons/card-hand-v11.png','card-hand-before.png'],['art/actors/sling-v3.png','sling-before.png']])if(fs.existsSync(file))fs.renameSync(file,path.join(archive,name));
 const meta=await sharp(hand).metadata(),hands=[];
 // Match v11 palm/foreground-thumb registration exactly despite uneven source rows.
 for(let row=0;row<2;row++)for(let col=0;col<4;col++){
  const bounds=[0,Math.round(meta.height*520/887),meta.height],left=Math.round(col*meta.width/4),right=Math.round((col+1)*meta.width/4);
  hands.push({input:await sharp(hand).extract({left,top:bounds[row],width:right-left,height:bounds[row+1]-bounds[row]}).resize(154,154,{fit:'fill'}).png().toBuffer(),left:col*160+3,top:row*160+3});
 }
 await sharp({create:{width:640,height:320,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(hands).png({palette:true,colours:256,dither:.1,compressionLevel:9}).toFile(path.join(archive,'card-hand-v12.png'));
 const raw=await sharp(sling).resize(1024,1536,{fit:'fill'}).ensureAlpha().raw().toBuffer();
 // Reject generated background halo; it must not become a glow around wood.
 for(let i=3;i<raw.length;i+=4)raw[i]=Math.round(smooth((raw[i]/255-.66)/.34)*255);
 await sharp(raw,{raw:{width:1024,height:1536,channels:4}}).png({palette:true,colours:256,dither:.1,compressionLevel:9}).toFile('art/actors/sling-v12.png');
 require('./update-art-bytes')();
 const file='assets/manifest.json',manifest=JSON.parse(fs.readFileSync(file));manifest.version=12;
 manifest.note=Object.keys(sheets).length+'张统一水彩墨线图集，四指握弓与40格透明能量材质；材质仅后台预取，首屏仍六张。';
 for(const sprite of manifest.sprites||[])if(sprite.target)sprite.target=sprite.target.replace('sling-v3.png','sling-v12.png').replace('card-hand-v11.png','card-hand-v12.png');
 manifest.productionAtlases=Object.fromEntries(Object.entries(sheets).map(([id,s])=>[id,{image:s.image,width:s.width,height:s.height,cols:s.cols,rows:s.rows,metadata:'src/config/illustrations.js'}]));
 fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');
 console.log('Imported four-digit glove layers, sling and 40 offline energy material cels.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});

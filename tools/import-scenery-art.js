// Runtime export of imagegen-authored plates and motion cels; no procedural art.
const fs=require('node:fs'),sharp=require(process.argv[2]);
const {png}=require('./inspect-raster');
async function main(){
 const [plate,motion]=process.argv.slice(3);if(!plate||!motion)throw Error('Expected backplate and motion sheet');
 const dir='vfx/sources/scenery';fs.mkdirSync(dir,{recursive:true});
 if(!fs.existsSync(dir+'/stage-original.png'))fs.copyFileSync('art/stage/stage-v3.png',dir+'/stage-original.png');
 fs.copyFileSync(plate,dir+'/stage-backplate.png');fs.copyFileSync(motion,dir+'/stage-motion-source.png');
 const data=await sharp(plate).resize(941,1672,{fit:'fill'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 // A one-level RGB rounding error is invisible at this scale and removes only
 // high-frequency export noise; retain geometry, alpha and watercolour detail.
 for(let i=0;i<data.data.length;i+=4)for(let c=0;c<3;c++)data.data[i+c]=Math.min(255,Math.round(data.data[i+c]/2)*2);
 await sharp(data.data,{raw:data.info}).png({compressionLevel:9}).toFile('art/stage/stage-v3.png');
 const resized=await sharp(motion).resize(1024,768,{fit:'fill'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let i=0;i<resized.data.length;i+=4)if(!resized.data[i+3])resized.data.fill(0,i,i+3);
 const indexed=await sharp(resized.data,{raw:resized.info}).png({palette:true,colours:256,quality:100,dither:.1}).toBuffer();
 await sharp(indexed).ensureAlpha().png({palette:false,compressionLevel:9}).toFile('art/stage/stage-motion.png');
 const img=png('art/stage/stage-motion.png'),w=img.width/4,h=img.height/3,frames=[];
 for(let i=0;i<12;i++){
  let x0=(i%4+1)*w,y0=(Math.floor(i/4)+1)*h,x1=i%4*w,y1=Math.floor(i/4)*h;
  for(let y=Math.floor(i/4)*h;y<(Math.floor(i/4)+1)*h;y++)for(let x=i%4*w;x<(i%4+1)*w;x++)if(img.pixel(x,y)[3]>20){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  const x=Math.max(i%4*w,x0-2),y=Math.max(Math.floor(i/4)*h,y0-2),right=Math.min((i%4+1)*w,x1+3),bottom=Math.min((Math.floor(i/4)+1)*h,y1+3);
  if(right-x<3||bottom-y<3)throw Error('Missing motion frame '+i);
  const pivot=i===5?{x:.5,y:.025}:[6,7,8].includes(i)?{x:.045,y:i===7?.28:i===8?.12:.2}:{x:.5,y:.5};
  frames.push({rect:{x,y,w:right-x,h:bottom-y},pivot});
 }
 const spec={image:'art/stage/stage-motion.png',width:img.width,height:img.height,cols:4,rows:3,frames};
 fs.writeFileSync('src/config/scenery-art.js','// Authored motion assets, trimmed within each original cell.\nmodule.exports = '+JSON.stringify(spec,null,2)+';\n');
 require('./update-art-bytes')();
 console.log(JSON.stringify({plateBytes:fs.statSync('art/stage/stage-v3.png').size,motionBytes:fs.statSync('art/stage/stage-motion.png').size}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});

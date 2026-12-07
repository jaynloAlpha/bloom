const fs=require('node:fs');const {png,centroid,components}=require('./inspect-raster');
const {pathFor,apply}=require('../src/config/art-packs');
const source={giraffe_idle:['giraffe-idle-v3.png',4,4],giraffe_spin:['giraffe-spin-v3.png',4,4],giraffe_cast:['giraffe-cast-v3.png',4,4],fields:['fields-v3.png',8,4],impacts:['impacts-v3.png',8,4],utility:['utility-v3.png',4,4],balloons:['balloons-v3.png',4,4],sigils:['sigils-v3.png',4,4],capybara:['capybara-v3.png',4,4],stage:['stage-v3.png',1,1],sling:['sling-v3.png',1,1],status:['status-v3.png',4,4]};
// Artist-reviewed body/head seed landmarks on the complete spin cels. Pixel
// colour analysis refines these; no body-part extraction or image warping.
const spinBody=[[171,82],[510,83],[832,84],[1162,83],[242,533],[568,532],[886,538],[1163,541],[170,870],[490,871],[818,873],[1123,877],[112,1039],[441,1039],[768,1040],[1116,1040]];
const spinHead=[[180,268],[458,266],[742,260],[1037,210],[73,510],[432,410],[782,398],[1148,395],[172,694],[529,700],[850,707],[1190,724],[294,1072],[593,1152],[906,1167],[1137,1183]];
const result={};let bytes=0,decoded=0;
for(const[id,[file,cols,rows]]of Object.entries(source)){
 const image=pathFor(file);if(!fs.existsSync(image))continue;const img=png(image),m=result[id]={image,width:img.width,height:img.height,cols,rows};
 bytes+=fs.statSync(image).size;decoded+=img.width*img.height*4;
 if(id==='status'){
  const bands=[[0,340],[340,320],[660,306],[966,img.height-966]];m.frames=[];
  for(let i=0;i<16;i++){const [y,h]=bands[Math.floor(i/4)];m.frames.push({rect:{x:i%4*img.width/4,y,w:img.width/4,h}});}
 }
 if(id==='balloons'){
  const w=img.width/4,h=img.height/4,centres=[[155,150],[467,152],[787,173],[1100,150],[171,470],[478,495],[810,485],[1130,487],[149,822],[485,809],[802,861],[1105,872]];m.frames=[];
  const parts=components(img).filter(p=>p.pixels>10000);
  for(let i=0;i<12;i++){
   const seed=centres[i],r=parts.filter(p=>seed[0]>=p.x&&seed[0]<=p.x+p.w&&seed[1]>=p.y&&seed[1]<=p.y+p.h).sort((a,b)=>b.pixels-a.pixels)[0];
   if(!r)throw new Error('Balloon frame missing: '+i);const {pixels,...rect}=r;
   m.frames.push({rect,sourceScale:true,pivot:{x:(seed[0]-r.x)/r.w,y:(seed[1]-r.y)/r.h}});
  }
  // The ammunition faces are cropped around the round body, excluding the
  // decorative string and the squash poses in the row above.
  for(let i=12;i<16;i++)m.frames[i]={rect:{x:[161,475,785,1095][i-12]-85,y:1021,w:170,h:170},pivot:{x:.5,y:.5}};
 }
 if(id==='sigils'){
  const xs=[[8,354],[365,295],[680,350],[1040,276]],bands=[[0,322],[324,294],[620,280],[900,295]];m.frames=[];
  for(let i=0;i<16;i++){
   let [x,w]=xs[i%4];const [y,h]=bands[Math.floor(i/4)];
   if(i===8){x=8;w=348;}if(i===9||i===13){x=380;w=320;}if(i===10||i===14){x=700;w=330;}if(i===12){x=8;w=365;}
   m.frames.push({rect:{x,y,w,h}});
  }
 }
 if(id==='capybara'){
  const parts=components(img).filter(p=>p.pixels>10000),w=img.width/4,h=img.height/4;m.frames=[];
  const lips=[[255,228],[567,238],[893,243],[1218,237],[269,475],[576,484],[908,488],[1218,488],[257,824],[571,831],[895,835],[1221,841],[255,1092],[553,1073],[882,1083],[1230,1099]];
  for(let i=0;i<16;i++){
   const x=(i%4+.5)*w,y=(Math.floor(i/4)+.5)*h,r=parts.find(p=>x>=p.x&&x<=p.x+p.w&&y>=p.y&&y<=p.y+p.h);
   if(!r)throw new Error('Capybara frame missing: '+i);const {pixels,...rect}=r;
   m.frames.push({rect,sourceScale:true,pivot:{x:(x-r.x)/r.w,y:(y-r.y)/r.h},mouth:{x:+((lips[i][0]/1295*img.width-x)/w*150).toFixed(3),y:+((lips[i][1]/1215*img.height-y)/h*150).toFixed(3)}});
  }
 }
 if(id.startsWith('giraffe')){
  m.frames=[];const w=img.width/cols,h=img.height/rows,parts=components(img);
  if(parts.length!==16)throw new Error(id+': expected 16 separate complete characters');
  for(let i=0;i<16;i++){
   const x=i%4*w,y=Math.floor(i/4)*h,isSpin=id==='giraffe_spin';
   const bs=isSpin?{x:spinBody[i][0]/1268*img.width,y:spinBody[i][1]/1241*img.height}:{x:x+w*.5,y:y+h*(id==='giraffe_idle'?.24:.22)};
   const hs=isSpin?{x:spinHead[i][0]/1280*img.width,y:spinHead[i][1]/1241*img.height}:{x:x+w*.61,y:y+h*.83};
   const body=centroid(img,{x:bs.x-32,y:bs.y-28,w:64,h:56},bs,'body');
   const head=centroid(img,{x:hs.x-40,y:hs.y-40,w:80,h:80},hs,'head');
   const dx=head.x-body.x,dy=head.y-body.y,len=Math.hypot(dx,dy),nx=dy/len,ny=-dx/len;
   const neck=Array.from({length:17},(_,j)=>{
    const t=j/16,cx=body.x+dx*t,cy=body.y+dy*t;let sum=0,offset=0;
    if(j>2&&j<14)for(let d=-w*.19;d<=w*.19;d+=.5){
     const xx=cx+nx*d,yy=cy+ny*d;if(xx<x||xx>=x+w||yy<y||yy>=y+h)continue;
     const [r,g,b,a]=img.pixel(xx,yy);
     if(a>200&&r>140&&r>g*1.05&&g>b*1.2){const weight=Math.exp(-d*d/(w*w*.05));sum+=weight;offset+=d*weight;}
    }
    const d=sum?offset/sum:0;return{x:+((cx+nx*d-body.x)/w*240).toFixed(2),y:+((cy+ny*d-body.y)/h*240).toFixed(2)};
   });
   const rect=parts.find(r=>bs.x>=r.x&&bs.x<=r.x+r.w&&bs.y>=r.y&&bs.y<=r.y+r.h);
   if(!rect)throw new Error(id+': missing body in frame '+i);
   const {pixels,...bounds}=rect;
   m.frames.push({rect:bounds,sourceScale:true,pivot:{x:+((body.x-rect.x)/rect.w).toFixed(5),y:+((body.y-rect.y)/rect.h).toFixed(5)},head:{x:+((head.x-body.x)/w*240).toFixed(2),y:+((head.y-body.y)/h*240).toFixed(2)},neck});
  }
 }
}
fs.writeFileSync('src/config/illustrations.js','// Generated frame metadata; tool does not modify PNG pixels.\nmodule.exports = '+JSON.stringify(result,null,2)+';\nObject.assign(module.exports,require(\'./illustrations-v6\'));\nObject.assign(module.exports,require(\'./illustrations-v7\'));\nmodule.exports.stage_motion=require(\'./scenery-art\');\nrequire(\'./art-packs\').apply(module.exports);\n');
const additions=apply({...require('../src/config/illustrations-v6'),...require('../src/config/illustrations-v7'),stage_motion:require('../src/config/scenery-art')});
for(const m of Object.values(additions)){bytes+=fs.statSync(m.image).size;decoded+=m.width*m.height*4;}
console.log(JSON.stringify({sheets:Object.keys(result).length+Object.keys(additions).length,compressedMiB:bytes/1048576,decodedMiB:decoded/1048576}));
require('./update-art-bytes')();

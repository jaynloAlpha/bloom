// Read-only PNG analysis. Writes metadata, never changes generated image pixels.
const fs = require('node:fs');
const zlib = require('node:zlib');
function png(file) {
  const b = fs.readFileSync(file), width = b.readUInt32BE(16), height = b.readUInt32BE(20), channels = b[25] === 6 ? 4 : 3;
  if (b[24] !== 8 || ![2, 6].includes(b[25])) throw new Error('Unsupported PNG');
  const chunks = []; let at = 8;
  while (at < b.length) { const n = b.readUInt32BE(at), type = b.toString('ascii', at + 4, at + 8); if (type === 'IDAT') chunks.push(b.subarray(at + 8, at + 8 + n)); at += 12 + n; }
  const raw = zlib.inflateSync(Buffer.concat(chunks)), stride = width * channels, data = new Uint8Array(height * stride);
  const paeth = (a,b,c) => {const p=a+b-c,x=Math.abs(p-a),y=Math.abs(p-b),z=Math.abs(p-c);return x<=y&&x<=z?a:y<=z?b:c;};
  for (let y=0;y<height;y++) {const filter=raw[y*(stride+1)];for(let x=0;x<stride;x++){const a=x>=channels?data[y*stride+x-channels]:0,c=y&&x>=channels?data[(y-1)*stride+x-channels]:0,d=y?data[(y-1)*stride+x]:0;data[y*stride+x]=(raw[y*(stride+1)+1+x]+(filter===0?0:filter===1?a:filter===2?d:filter===3?Math.floor((a+d)/2):paeth(a,d,c)))&255;}}
  function pixel(x,y){x=Math.max(0,Math.min(width-1,Math.floor(x)));y=Math.max(0,Math.min(height-1,Math.floor(y)));const i=(y*width+x)*channels;return[data[i],data[i+1],data[i+2],channels===4?data[i+3]:255];}
  return {width,height,channels,pixel,data};
}
function centroid(img,rect,seed,mode) {
  let xsum=0,ysum=0,sum=0;
  for(let y=Math.floor(rect.y);y<rect.y+rect.h;y++)for(let x=Math.floor(rect.x);x<rect.x+rect.w;x++){
    const [r,g,b,a]=img.pixel(x,y);if(a<200)continue;
    const match=mode==='body'?r>135&&r>g*1.12&&g>b*1.25:r>155&&g/r>.76&&b/g>.46&&b<225;
    if(!match)continue;
    const distance=(x-seed.x)**2+(y-seed.y)**2,weight=Math.exp(-distance/(mode==='body'?450:900));
    xsum+=x*weight;ysum+=y*weight;sum+=weight;
  }
  return sum?{x:xsum/sum,y:ysum/sum}:seed;
}
function components(img){
 const seen=new Uint8Array(img.width*img.height),queue=new Int32Array(seen.length),result=[];
 const solid=i=>img.channels===3||img.data[i*4+3]>100;
 for(let i=0;i<seen.length;i++){
  if(seen[i]||!solid(i))continue;let start=0,end=1;queue[0]=i;seen[i]=1;
  let x0=img.width,y0=img.height,x1=0,y1=0;
  while(start<end){const at=queue[start++],x=at%img.width,y=Math.floor(at/img.width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
   for(const n of [x?at-1:-1,x<img.width-1?at+1:-1,y?at-img.width:-1,y<img.height-1?at+img.width:-1])if(n>=0&&!seen[n]&&solid(n)){seen[n]=1;queue[end++]=n;}
  }
  if(end>500)result.push({x:Math.max(0,x0-3),y:Math.max(0,y0-3),w:Math.min(img.width-1,x1+3)-Math.max(0,x0-3)+1,h:Math.min(img.height-1,y1+3)-Math.max(0,y0-3)+1,pixels:end});
 }
 return result;
}
module.exports={png,centroid,components};

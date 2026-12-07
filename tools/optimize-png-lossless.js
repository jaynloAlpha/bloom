// Packaging-only recompression: decoded pixels, alpha and metadata are identical.
const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto');
const {png}=require('./inspect-raster');
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc(b){let n=0xffffffff;for(const v of b)n=crcTable[(n^v)&255]^(n>>>8);return(n^0xffffffff)>>>0;}
function chunk(type,data){const t=Buffer.from(type),b=Buffer.alloc(data.length+12);b.writeUInt32BE(data.length);t.copy(b,4);data.copy(b,8);b.writeUInt32BE(crc(Buffer.concat([t,data])),data.length+8);return b;}
const hash=d=>crypto.createHash('sha256').update(d).digest('hex');
let saved=0;
for(const file of fs.readdirSync('art').filter(n=>n.endsWith('.png'))){
 const path='art/'+file,original=fs.readFileSync(path),p=png(path),stride=p.width*p.channels,raw=Buffer.alloc((stride+1)*p.height),d=p.data;
 for(let y=0;y<p.height;y++){
  const candidates=Array.from({length:5},()=>Buffer.alloc(stride));let best=0,bestScore=Infinity;
  for(let f=0;f<5;f++){
   let score=0;for(let x=0;x<stride;x++){
    const a=x>=p.channels?d[y*stride+x-p.channels]:0,b=y?d[(y-1)*stride+x]:0,c=y&&x>=p.channels?d[(y-1)*stride+x-p.channels]:0;
    const q=a+b-c,pa=Math.abs(q-a),pb=Math.abs(q-b),pc=Math.abs(q-c),pred=f===0?0:f===1?a:f===2?b:f===3?Math.floor((a+b)/2):pa<=pb&&pa<=pc?a:pb<=pc?b:c;
    const v=(d[y*stride+x]-pred)&255;candidates[f][x]=v;score+=Math.min(v,256-v);
   }if(score<bestScore){bestScore=score;best=f;}
  }raw[y*(stride+1)]=best;candidates[best].copy(raw,y*(stride+1)+1);
 }
 const compressed=zlib.deflateSync(raw,{level:9,memLevel:9}),parts=[original.subarray(0,8)];let at=8,inserted=false;
 while(at<original.length){const n=original.readUInt32BE(at),type=original.toString('ascii',at+4,at+8);if(type==='IDAT'){if(!inserted){parts.push(chunk('IDAT',compressed));inserted=true;}}else parts.push(original.subarray(at,at+n+12));at+=n+12;}
 const output=Buffer.concat(parts);if(output.length<original.length){fs.writeFileSync(path,output);if(hash(png(path).data)!==hash(d)){fs.writeFileSync(path,original);throw Error('Pixel mismatch '+file);}saved+=original.length-output.length;}
}
console.log(JSON.stringify({savedBytes:saved,decodedPixelsUnchanged:true}));

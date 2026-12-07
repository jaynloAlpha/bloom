// Only generated upload artifacts use indexed PNG. Authoring sources stay intact.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const settings={version:1,colours:256,dither:.15,effort:10,compressionLevel:9,minCompositePsnr:32,maxAlphaRmse:4};
// New reductions must beat the existing 32 dB floor by 2 dB. Retain the
// previous accepted encoding if no smaller higher-quality candidate qualifies.
const paletteSearch={version:4,minCandidatePsnr:34,candidates:[{quality:40,dither:.05,effort:5},{quality:30,dither:.05,effort:5}]};
// Local palettes keep every authored cel, size and frame. Candidates still
// pass the original quality thresholds before entering an upload artifact.
const tiledIds=new Set(['festival_3','fusion_fx','fusion_legacy','formation_a','formation_b','terminal_a','terminal_b','terminal_c']);
const tileSettings={version:1,colours:128,dither:.05,effort:7};
async function encodeTiles(sharp,source,raw,spec){
 const out=Buffer.from(raw.data),{width,height}=raw.info;
 for(let iy=0;iy<spec.rows;iy++)for(let ix=0;ix<spec.cols;ix++){
  const left=Math.floor(ix*width/spec.cols),top=Math.floor(iy*height/spec.rows),w=Math.floor((ix+1)*width/spec.cols)-left,h=Math.floor((iy+1)*height/spec.rows)-top;
  const encoded=await sharp(source).extract({left,top,width:w,height:h}).png({palette:true,colours:tileSettings.colours,dither:tileSettings.dither,effort:tileSettings.effort}).toBuffer();
  const pixels=await sharp(encoded).ensureAlpha().raw().toBuffer();
  for(let y=0;y<h;y++)pixels.copy(out,((top+y)*width+left)*4,y*w*4,(y+1)*w*4);
 }
 if(spec.palettePreserveAlpha)for(let i=3;i<out.length;i+=4)out[i]=raw.data[i];
 return sharp(out,{raw:{width,height,channels:4}}).png({compressionLevel:9}).toBuffer();
}
function compare(source,target){
  if(source.length!==target.length)throw Error('Decoded image dimensions changed');
  let black=0,white=0,alpha=0,count=0,visible=0,changed=false,transparentLeaks=0;
  for(let i=0;i<source.length;i+=4){
    const a=source[i+3]/255,b=target[i+3]/255;
    alpha+=(source[i+3]-target[i+3])**2;
    if(!source[i+3]&&target[i+3])transparentLeaks++;
    if(a>.03||b>.03){visible++;for(let c=0;c<3;c++){
      black+=(source[i+c]*a-target[i+c]*b)**2;
      white+=(source[i+c]*a+255*(1-a)-target[i+c]*b-255*(1-b))**2;count++;
    }}
    if(source[i+3]!==target[i+3]||(a>0&&(source[i]!==target[i]||source[i+1]!==target[i+1]||source[i+2]!==target[i+2])))changed=true;
  }
  const error=count?Math.max(black,white)/count:0;
  return {pixelIdentical:!changed,compositePsnr:error?10*Math.log10(255**2/error):99,
    alphaRmse:Math.sqrt(alpha/(source.length/4)),visiblePixels:visible,transparentLeaks};
}
async function prepareImages(root,log=console.log){
  const sharp=require('./resolve-sharp')();sharp.concurrency(1);
  const sheets=require('../src/config/illustrations'),cache=path.join(root,'vfx/build-cache/indexed-png');fs.mkdirSync(cache,{recursive:true});
  const rows=[],overrides=new Map(),jobs=[...new Set(Object.values(sheets).map(s=>s.image))].filter(p=>p.endsWith('.png'));
  let next=0;
  async function worker(){while(next<jobs.length){
    const relative=jobs[next++],source=fs.readFileSync(path.join(root,relative));
    const originalSpec=Object.entries(sheets).find(([id,s])=>tiledIds.has(id)&&s.image===relative)?.[1],tileSpec=originalSpec?{...originalSpec,cols:originalSpec.paletteCols||originalSpec.cols,rows:originalSpec.paletteRows||originalSpec.rows}:null;
    const sourceHash=hash(source),baselineKey=hash(sourceHash+JSON.stringify(settings)+sharp.versions.sharp+(tileSpec?JSON.stringify(tileSettings)+tileSpec.cols+','+tileSpec.rows+(tileSpec.palettePreserveAlpha?':exact-alpha':''):'')),key=hash(baselineKey+JSON.stringify(paletteSearch)),file=path.join(cache,key+'.png'),meta=path.join(cache,key+'.json');
    let row;
    if(fs.existsSync(file)&&fs.existsSync(meta)){
      const old=JSON.parse(fs.readFileSync(meta,'utf8'));
      if(old.sourceHash===sourceHash&&old.outputHash===hash(fs.readFileSync(file)))row=old;
    }
    if(!row){
      const raw=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});
      const baselineFile=path.join(cache,baselineKey+'.png'),baselineMeta=path.join(cache,baselineKey+'.json');let baseline;
      if(fs.existsSync(baselineFile)&&fs.existsSync(baselineMeta)){const old=JSON.parse(fs.readFileSync(baselineMeta));const bytes=fs.readFileSync(baselineFile);if(old.sourceHash===sourceHash&&old.outputHash===hash(bytes))baseline={bytes,encoding:old.encoding};}
      let output=baseline?.bytes||await sharp(source).png({palette:true,colours:settings.colours,dither:settings.dither,effort:settings.effort,compressionLevel:settings.compressionLevel}).toBuffer();
      const decoded=await sharp(output).ensureAlpha().raw().toBuffer({resolveWithObject:true});
      if(decoded.info.width!==raw.info.width||decoded.info.height!==raw.info.height)throw Error('Image resized: '+relative);
      let quality=compare(raw.data,decoded.data),encoding=baseline?.encoding||'indexed-png',quantizationQuality=100;
      const passes=q=>q.compositePsnr>=settings.minCompositePsnr&&q.alphaRmse<=settings.maxAlphaRmse&&q.transparentLeaks===0;
      if(tileSpec&&!passes(quality)){
       const tiled=await encodeTiles(sharp,source,raw,tileSpec),candidate=await sharp(tiled).ensureAlpha().raw().toBuffer(),q=compare(raw.data,candidate);
       if(tiled.length<source.length&&passes(q)&&(!tileSpec.palettePreserveAlpha||q.compositePsnr>=paletteSearch.minCandidatePsnr)){output=tiled;quality=q;encoding=tileSpec.palettePreserveAlpha?'cel-palette-exact-alpha':'cel-palette-rgba';}
      }
      for(const options of paletteSearch.candidates){
       const bytes=await sharp(source).png({palette:true,...options,compressionLevel:settings.compressionLevel}).toBuffer();
       if(bytes.length>=source.length||passes(quality)&&bytes.length>=output.length)continue;
       const decodedCandidate=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
       if(decodedCandidate.info.width!==raw.info.width||decodedCandidate.info.height!==raw.info.height)throw Error('Image resized: '+relative);
       const q=compare(raw.data,decodedCandidate.data);if(passes(q)&&q.compositePsnr>=paletteSearch.minCandidatePsnr){output=bytes;quality=q;encoding='indexed-png';quantizationQuality=options.quality;}
      }
      const accepted=output.length<source.length&&passes(quality);
      const chosen=accepted?output:source;
      if(!accepted)quality=compare(raw.data,raw.data);
      row={relative,sourceHash,outputHash:hash(chosen),before:source.length,after:chosen.length,width:raw.info.width,height:raw.info.height,
        encoding:accepted?encoding:'original',quantizationQuality:accepted&&encoding==='indexed-png'?quantizationQuality:null,...quality,qualityAccepted:accepted||quality.pixelIdentical};
      fs.writeFileSync(file,chosen);fs.writeFileSync(meta,JSON.stringify(row));
      log('图片 '+relative+' '+(row.before/1024).toFixed(0)+' → '+(row.after/1024).toFixed(0)+' KiB'+(accepted?'':'（保留原图）'));
    }
    overrides.set(relative,file);rows.push(row);
  }}
  await Promise.all([worker(),worker()]);
  rows.sort((a,b)=>a.relative.localeCompare(b.relative));
  return{overrides,report:{settings,paletteSearch,sharp:sharp.versions.sharp,images:rows.length,before:rows.reduce((n,r)=>n+r.before,0),after:rows.reduce((n,r)=>n+r.after,0),rows}};
}
module.exports={prepareImages,compare,settings};
if(require.main===module)prepareImages(path.resolve(__dirname,'..')).then(({report})=>{
  fs.writeFileSync(path.join(__dirname,'../docs/package-image-audit.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({...report,rows:undefined}));
}).catch(error=>{console.error(error);process.exitCode=1;});

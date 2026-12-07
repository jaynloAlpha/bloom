// Register the authored sheets and their WeChat package entries atomically.
const fs=require('node:fs'),path=require('node:path');
const {components}=require('./inspect-raster');
const root=path.resolve(__dirname,'..'),jobs=require('../docs/art/festival-generation-prompts.json');
const metadata={},registration={};
const pending=jobs.filter(j=>!fs.existsSync(path.join(root,j.dest))).map(j=>j.key);
fs.writeFileSync(path.join(root,'src/config/festival-art-state.js'),'// Pending whole-cel art is never replaced by an unrelated character.\nmodule.exports='+JSON.stringify({pending})+';\n');
for(const j of jobs){
 const file=path.join(root,j.dest);if(!fs.existsSync(file))continue;
 const png=fs.readFileSync(file);if(png.toString('hex',0,8)!=='89504e470d0a1a0a')throw Error('Expected PNG: '+j.dest);
 metadata[j.key]={width:png.readUInt32BE(16),height:png.readUInt32BE(20),cols:j.cols,rows:j.rows};
 // Generators may vary row heights. Index connected painted silhouettes instead
 // of assuming a uniform grid and cutting through a neighbouring character.
 const raster=require('./inspect-raster').png(file),parts=components(raster),h=raster.height/j.rows,cuts=[0];
 const manual=j.key==='festival_6'?[0,222,420,643,813,1004,1191,1455,raster.height]:null;
 const counts=Array.from({length:raster.height},(_,y)=>{let n=0;for(let x=0;x<raster.width;x++)if(raster.data[(y*raster.width+x)*4+3]>70)n++;return n;});
 for(let row=1;row<j.rows;row++){
  if(manual){cuts.push(manual[row]);continue;}
  let best=Math.round(h*row),score=Infinity;
  for(let y=Math.floor(h*(row-.39));y<Math.ceil(h*(row+.39));y++){
   if(y-cuts.at(-1)<h*.58)continue;let q=Math.abs(y-h*row)*.004;
   for(let k=-2;k<=2;k++)q+=counts[Math.max(0,Math.min(raster.height-1,y+k))];if(q<score){score=q;best=y;}
  }cuts.push(best);
 }cuts.push(raster.height);
 metadata[j.key].frames=[];
 for(let row=0;row<j.rows;row++)for(let col=0;col<j.cols;col++){
  if(j.equalCells){metadata[j.key].frames.push({rect:{x:col*raster.width/j.cols,y:row*raster.height/j.rows,w:raster.width/j.cols,h:raster.height/j.rows},sourceScale:false});continue;}
  const fx=j.key.startsWith('fusion_');
  let ps=parts.filter(p=>(p.x+p.w/2)/raster.width*j.cols>=col&&(p.x+p.w/2)/raster.width*j.cols<col+1&&p.y+p.h/2>=cuts[row]&&p.y+p.h/2<cuts[row+1]);
  if(fx){
   // Two wispy effects can touch through alpha without sharing their cells.
   // Index each separated cell directly instead of merging connected wisps.
   let left=raster.width,top=raster.height,right=0,bottom=0,pixels=0;
   for(let y=cuts[row]+2;y<cuts[row+1]-2;y++)for(let x=Math.ceil(col*raster.width/j.cols)+2;x<Math.floor((col+1)*raster.width/j.cols)-2;x++){
    if(raster.data[(y*raster.width+x)*4+3]<100)continue;left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);pixels++;
   }
   ps=pixels?[{x:left,y:top,w:right-left,h:bottom-top,pixels}]:[];
  }
  if(!ps.length)throw Error('Missing complete actor: '+j.key+' '+row+','+col);
  if(fx){const peak=Math.max(...ps.map(p=>p.pixels));ps=ps.filter(p=>p.pixels>=peak*.06);}
  // VFX wisps may have disconnected faint pixels. Sample only the authored
  // cell, never neighbouring rows' ice shards or stray particle components.
  const x=Math.max(fx?Math.ceil(col*raster.width/j.cols)+2:0,Math.min(...ps.map(p=>p.x))),y=Math.max(fx?cuts[row]+2:0,Math.min(...ps.map(p=>p.y))),right=Math.min(fx?Math.floor((col+1)*raster.width/j.cols)-2:raster.width,Math.max(...ps.map(p=>p.x+p.w))),bottom=Math.min(fx?cuts[row+1]-2:raster.height,Math.max(...ps.map(p=>p.y+p.h)));
  metadata[j.key].frames.push({rect:{x,y,w:right-x,h:bottom-y},sourceScale:true});
 }
 registration[j.pack]={id:j.key,file:path.basename(j.dest)};
 if(png.length>=4*1024*1024-256)throw Error('Split this art package before registering: '+j.dest);
 fs.writeFileSync(path.join(path.dirname(file),'game.js'),'// Resource-only WeChat subpackage entry.\n');
}
fs.writeFileSync(path.join(root,'src/config/illustrations-v19.js'),'// Whole actor cels; all frames are authored raster artwork.\nmodule.exports='+JSON.stringify(metadata,null,2)+';\n');
fs.writeFileSync(path.join(root,'src/config/festival-art-packs.js'),'module.exports='+JSON.stringify(registration,null,2)+';\n');
const game=JSON.parse(fs.readFileSync(path.join(root,'game.json'),'utf8'));
for(const pack of Object.keys(registration))if(!game.subpackages.some(p=>p.name===pack))game.subpackages.push({name:pack,root:'art/'+pack+'/'});
fs.writeFileSync(path.join(root,'game.json'),JSON.stringify(game,null,2)+'\n');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/manifest.json'),'utf8'));
for(const b of require('../src/config/festival-balloons')){
 if(b.artPending){const id='balloon.'+b.id,old=manifest.sprites.findIndex(s=>s.id===id),row={id,status:'pending-art',note:'Not spawned until whole-cel art is approved.'};if(old>=0)manifest.sprites[old]=row;else manifest.sprites.push(row);continue;}
 const j=jobs.find(j=>j.key===b.sheet),id='balloon.'+b.id;
 const row={id,target:'../'+j.dest,status:'ready',frame:b.row*4,frames:[0,1,2,3].map(n=>b.row*4+n)};
 const old=manifest.sprites.findIndex(s=>s.id===id);if(old>=0)manifest.sprites[old]=row;else manifest.sprites.push(row);
}
// productionAtlases is an object in the existing manifest.
const existing=manifest.productionAtlases;
for(const j of jobs){
 if(!metadata[j.key])continue;
 if(Array.isArray(existing)){if(!existing.some(a=>(typeof a==='string'?a:a.image||a.target||a.path)==='../'+j.dest))existing.push({id:j.key,image:'../'+j.dest,...metadata[j.key]});}
 else existing[j.key]={image:j.dest,...metadata[j.key],metadata:'src/config/illustrations-v19.js'};
}
const pendingActors=require('../src/config/festival-balloons').filter(b=>b.artPending).length;
manifest.version=19;manifest.note=(31+Object.keys(metadata).length)+'张整帧绘画图集，65阶配置（'+pendingActors+'种美术待补）、15位Boss；首屏仍只加载六张。';
fs.writeFileSync(path.join(root,'assets/manifest.json'),JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(path.join(root,'docs/art/festival-status.json'),JSON.stringify({tool:'built-in image_gen',promptFile:'docs/art/festival-generation-prompts.json',generated:jobs.filter(j=>metadata[j.key]).map(j=>({key:j.key,path:j.dest})),pending:jobs.filter(j=>pending.includes(j.key)).map(j=>({key:j.key,path:j.dest,reason:'Whole-cel art file missing'}))},null,2)+'\n');
console.log(JSON.stringify({sheets:Object.keys(metadata).length,packages:game.subpackages.length,pending,metadata}));

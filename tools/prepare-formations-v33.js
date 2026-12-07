// Technical atlas import; generated originals and retired art remain in source.
const fs=require('node:fs'),path=require('node:path'),sharp=require('./resolve-sharp')();
const root=path.resolve(__dirname,'..');
async function repack(id,source,keep,cols,cell,original){const raw=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true}),rows=Math.ceil(keep.length/cols),width=cols*cell,height=rows*cell,out=Buffer.alloc(width*height*4),frames=[];
 for(const[slot,i]of keep.entries()){const f=original.frames?.[i]||{rect:{x:i%original.cols*cell,y:Math.floor(i/original.cols)*cell,w:cell,h:cell}},src=f.rect,left=slot%cols*cell,top=Math.floor(slot/cols)*cell;for(let y=0;y<src.h;y++)raw.data.copy(out,((top+y)*width+left)*4,((src.y+y)*raw.info.width+src.x)*4,((src.y+y)*raw.info.width+src.x+src.w)*4);frames[i]={...f,rect:{...src,x:left,y:top}};}
 for(let i=0;i<original.cols*original.rows;i++)if(!frames[i])frames[i]={...frames[keep[0]],omitted:true};
 const file='art/icons/'+id+'-v33.png';await sharp(out,{raw:{width,height,channels:4}}).png({compressionLevel:9}).toFile(path.join(root,file));return{...original,width,height,frameWidth:cell,frameHeight:cell,frames};}
async function main(){const dir=path.join(root,'art/formations');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'game.js'),'// Layered formation art subpackage.\n');const specs={};
 for(const suffix of['a','b']){const source=path.join(root,'vfx/sources/formations-v33/formation-seals-'+suffix+'-v33.png');await sharp(source).resize(768,1536,{fit:'fill'}).png({compressionLevel:9}).toFile(path.join(dir,'formation-'+suffix+'-v33.png'));specs['formation_'+suffix]={width:768,height:1536,cols:2,rows:4};}
 const oldA=require('../src/config/illustrations-v15').arcana,oldR=require('../src/config/illustrations-v11').rituals;
 specs.arcana=await repack('arcana',path.join(root,'art/icons/arcana-v15.png'),[7,8,9,10,11],5,192,oldA);
 // Cel 4 is still a fallback for the ground pulse of unrelated build effects.
 specs.rituals=await repack('rituals',path.join(root,'art/icons/rituals-v11.png'),[4,...Array.from({length:25},(_,i)=>i+7)],5,160,oldR);
 fs.writeFileSync(path.join(root,'src/config/formation-art-v33.js'),'// New layered seals and retained legacy actor cels.\nmodule.exports='+JSON.stringify(specs,null,2)+';\n');
 console.log('Imported eight two-layer seals; retained all actors, orbiters and impact cels.');}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};

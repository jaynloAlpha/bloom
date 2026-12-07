// Technical resize/repack only; original generated RGBA art remains in source.
const fs=require('node:fs'),path=require('node:path'),sharp=require('./resolve-sharp')(),root=path.resolve(__dirname,'..');
async function main(){const specs={};fs.mkdirSync(path.join(root,'art/bosssummons'),{recursive:true});fs.writeFileSync(path.join(root,'art/bosssummons/game.js'),'// Generated Boss balloon and acceleration lane art.\n');
 for(const key of['a','b','c']){const source=path.join(root,'vfx/sources/boss-summons-v37/boss-balloons-'+key+'-v37.png'),meta=await sharp(source).metadata(),cell=160,cols=4,rows=5,frames=[],layers=[];
  for(let i=0;i<20;i++){const left=Math.round(i%4*meta.width/4),top=Math.round(Math.floor(i/4)*meta.height/5),width=Math.round((i%4+1)*meta.width/4)-left,height=Math.round((Math.floor(i/4)+1)*meta.height/5)-top;
   const raw=await sharp(source).extract({left,top,width,height}).resize(cell-12,cell-12,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).extend({top:6,bottom:6,left:6,right:6,background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha().raw().toBuffer();let mass=0,xsum=0,ysum=0;for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){const a=raw[(y*cell+x)*4+3]/255;mass+=a;xsum+=x*a;ysum+=y*a;}
   if(mass<300)throw Error('Empty generated cel '+key+':'+i);frames.push({rect:{x:i%4*cell,y:Math.floor(i/4)*cell,w:cell,h:cell},pivot:{x:xsum/mass/cell,y:ysum/mass/cell}});layers.push({input:await sharp(raw,{raw:{width:cell,height:cell,channels:4}}).png().toBuffer(),left:i%4*cell,top:Math.floor(i/4)*cell});
  }await sharp({create:{width:640,height:800,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(layers).png({compressionLevel:9}).toFile(path.join(root,'art/bosssummons/boss-balloons-'+key+'-v37.png'));specs['boss_balloons_'+key]={width:640,height:800,cols,rows,frameWidth:cell,frameHeight:cell,frames};
 }
 const lane=path.join(root,'vfx/sources/boss-summons-v37/boss-lanes-v37.png');await sharp(lane).resize(384,256,{fit:'fill'}).png({compressionLevel:9}).toFile(path.join(root,'art/bosssummons/boss-lanes-v37.png'));specs.boss_lanes={width:384,height:256,cols:3,rows:2};
 fs.writeFileSync(path.join(root,'src/config/boss-summon-art-v37.js'),'// Generated cels, alpha-weighted body pivots.\nmodule.exports='+JSON.stringify(specs,null,2)+';\n');console.log('Imported 30 exclusive balloon types, 60 poses and three lane materials.');
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};

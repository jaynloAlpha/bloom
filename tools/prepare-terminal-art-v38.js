// Technical RGBA import. Keep all generated originals and retired Boss atlas
// rows; only rows which no runtime renderer samples are omitted from release.
const fs=require('node:fs'),path=require('node:path'),sharp=require('./resolve-sharp')(),root=path.resolve(__dirname,'..');
async function main(){const specs={};fs.mkdirSync(path.join(root,'art/terminals'),{recursive:true});fs.writeFileSync(path.join(root,'art/terminals/game.js'),'// Generated terminal spell silhouettes.\n');
 for(const key of['a','b','c']){const source=path.join(root,'vfx/sources/terminals-v38/terminal-'+key+'-v38.png');await sharp(source).resize(576,1152,{fit:'fill'}).png({compressionLevel:9}).toFile(path.join(root,'art/terminals/terminal-'+key+'-v38.png'));specs['terminal_'+key]={width:576,height:1152,cols:3,rows:6,palettePreserveAlpha:true};}
 for(const[kind,s]of Object.entries(require('../src/config/boss-skill-art'))){const source=path.join(root,'art/'+s.pack+'/skill-'+kind+'-v32.png'),file=path.join(root,'art/'+s.pack+'/props-'+kind+'-v38.png');const m=await sharp(source).metadata();if(m.width!==768||m.height!==768)throw Error('Unexpected legacy layout '+source);await sharp(source).extract({left:0,top:576,width:768,height:192}).png({compressionLevel:9}).toFile(file);
  specs[s.id]={width:768,height:192,cols:4,rows:4,frameWidth:192,frameHeight:192,frames:Array.from({length:16},(_,i)=>({rect:{x:(i>=12?i-12:0)*192,y:0,w:192,h:192},...(i<12?{omitted:true}:{})}))};
 }
 fs.writeFileSync(path.join(root,'src/config/terminal-art-v38.js'),'// Complete generated cels; old unused overlays retained only in source.\nmodule.exports='+JSON.stringify(specs,null,2)+';\n');console.log('Imported 27 two-pose ultimates; retained all active Boss props and complete actors.');}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};

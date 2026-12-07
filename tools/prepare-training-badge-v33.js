const fs=require('node:fs'),path=require('node:path'),sharp=require('./resolve-sharp')();
const root=path.resolve(__dirname,'..');
async function main(){const src=path.join(root,'vfx/sources/training-v33/training-badge-v33.png');await sharp(src).resize(192,192).png({compressionLevel:9}).toFile(path.join(root,'art/lobbyicons/training-badge-v33.png'));console.log('Imported transparent training badge, 192x192.');}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};

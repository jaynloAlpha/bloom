const fs=require('node:fs'),path=require('node:path'),sharp=require('./resolve-sharp')();
async function prepare(){const root=path.resolve(__dirname,'..'),source=path.join(root,'vfx/sources/treasure-v28/skins.png'),spec=require('../src/config/illustrations').skin_art;
 await sharp(source).resize(spec.width,spec.height,{fit:'fill'}).png().toFile(path.join(root,spec.image));
 const file=path.join(root,'assets/manifest.json'),m=JSON.parse(fs.readFileSync(file));delete m.productionAtlases.treasure_hands;m.productionAtlases.skin_art={...spec,metadata:'src/config/illustrations-v27.js',source:'vfx/sources/treasure-v28/skins.png'};fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');require('./update-art-bytes')(root);
}
module.exports=prepare;if(require.main===module)prepare().catch(e=>{console.error(e);process.exitCode=1;});

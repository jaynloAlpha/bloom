const fs=require('node:fs'),path=require('node:path'),sharp=require('./resolve-sharp')();
async function prepare(){const root=path.resolve(__dirname,'..'),source=path.join(root,'vfx/sources/sling-v29/glove.png'),spec=require('../src/config/illustrations').sling_glove;
 await sharp(source).trim({background:'#00000000',threshold:2}).resize(spec.width,spec.height,{fit:'fill'}).png().toFile(path.join(root,spec.image));
 const file=path.join(root,'assets/manifest.json'),m=JSON.parse(fs.readFileSync(file));m.productionAtlases.sling_glove={...spec,source:'vfx/sources/sling-v29/glove.png'};fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');require('./update-art-bytes')(root);
}
module.exports=prepare;if(require.main===module)prepare().catch(e=>{console.error(e);process.exitCode=1;});

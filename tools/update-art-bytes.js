const fs=require('node:fs'),path=require('node:path'),packs=require('../src/config/art-packs');
module.exports=function(root=path.resolve(__dirname,'..')){
 const ids=Object.values(packs.groups).flat();
 const bytes=Object.fromEntries(ids.map(id=>[id,fs.statSync(path.join(root,packs.image(id))).size]));
 const target=path.join(root,'src/config/art-bytes.js'),source='// Encoded image byte weights for real download/decode progress.\nmodule.exports='+JSON.stringify(bytes)+';\n';
 if(!fs.existsSync(target)||fs.readFileSync(target,'utf8')!==source)fs.writeFileSync(target,source);
 return bytes;
};
if(require.main===module)module.exports();

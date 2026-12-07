const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const localPacks=new Set(['music','stage','actors','foundation','elements','icons','capybara','lobbyicons','lobbymascot']);
function normalizeBase(value){
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw Error('ART_CDN_BASE must be a public HTTPS directory URL without credentials, query or fragment');
  return url.href.replace(/\/$/,'');
}
function exportCdnArt(root,output,base=''){
  const config=require('../src/config/art-packs'),packs={};
  for(const[name,ids]of Object.entries(config.groups)){
    if(localPacks.has(name))continue;
    packs[name]=ids.map(id=>{
      const file=config.image(id),buffer=fs.readFileSync(path.join(root,file));
      const sha256=crypto.createHash('sha256').update(buffer).digest('hex'),md5=crypto.createHash('md5').update(buffer).digest('hex');
      const url='images/'+sha256+path.extname(file),target=path.join(output,url);
      fs.mkdirSync(path.dirname(target),{recursive:true});
      if(!fs.existsSync(target))fs.writeFileSync(target,buffer);
      else if(crypto.createHash('sha256').update(fs.readFileSync(target)).digest('hex')!==sha256)throw Error('Corrupt immutable CDN export: '+target);
      return{path:file,url,bytes:buffer.length,sha256,md5};
    });
  }
  const manifest={version:1,baseUrl:base?normalizeBase(base):'',packs};
  fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  return manifest;
}
module.exports={localPacks,normalizeBase,exportCdnArt};

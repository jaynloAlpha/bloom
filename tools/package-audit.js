const fs=require('node:fs'),path=require('node:path');
const MiB=1048576;
// Project release budget, deliberately not a claim about account-specific limits.
const budget={main:4*MiB,eachPackage:4*MiB,total:20*MiB};
function auditPackage(input,limits=budget){
  const root=path.resolve(input),game=JSON.parse(fs.readFileSync(path.join(root,'game.json'),'utf8'));
  const project=JSON.parse(fs.readFileSync(path.join(root,'project.config.json'),'utf8'));
  const errors=[],packs=[],seen=new Set(),ignores=project.packOptions?.ignore||[];
  for(const p of game.subpackages||[]){
    const relative=String(p.root||'').replace(/\\/g,'/').replace(/\/$/,'')+'/';
    if(!p.name||seen.has(p.name)||!p.root||relative.startsWith('/')||relative.split('/').includes('..'))throw Error('Invalid/duplicate subpackage '+JSON.stringify(p));
    if(packs.some(other=>relative.startsWith(other.root)||other.root.startsWith(relative)))throw Error('Overlapping subpackage '+relative);
    seen.add(p.name);packs.push({name:p.name,root:relative,bytes:0,files:0});
    if(!fs.existsSync(path.join(root,relative,'game.js')))errors.push('Missing subpackage entry: '+relative+'game.js');
  }
  const ignored=(relative,isDirectory)=>ignores.some(i=>{
    const value=String(i.value||'').replace(/\\/g,'/').replace(/^\.\//,'').replace(/\/$/,'');
    return i.type==='folder'&&(relative===value||relative.startsWith(value+'/'))||!isDirectory&&i.type==='file'&&relative===value;
  });
  const files=[];
  function walk(dir,rel=''){
    for(const e of fs.readdirSync(dir,{withFileTypes:true})){
      const relative=rel?rel+'/'+e.name:e.name;
      if(ignored(relative,e.isDirectory()))continue;
      if(e.isSymbolicLink())throw Error('Refusing linked upload resource: '+relative);
      const full=path.join(dir,e.name);
      if(e.isDirectory())walk(full,relative);else files.push({path:relative,bytes:fs.statSync(full).size});
    }
  }
  walk(root);
  const main=[];
  for(const file of files){const pack=packs.find(p=>file.path.startsWith(p.root));if(pack){pack.bytes+=file.bytes;pack.files++;}else main.push(file);}
  const mainBytes=main.reduce((n,f)=>n+f.bytes,0),totalBytes=files.reduce((n,f)=>n+f.bytes,0);
  if(mainBytes>=limits.main)errors.push('Main package exceeds project budget');
  for(const p of packs)if(p.bytes>=limits.eachPackage)errors.push('Subpackage exceeds project budget: '+p.name);
  if(totalBytes>=limits.total)errors.push('Total package exceeds project budget');
  const legacy=files.filter(p=>/^(assets\/fx\/|assets\/sprites\/giraffe-parts-v2\.png)/.test(p.path));
  if(legacy.length)errors.push('Legacy production resources found');
  return{mainBytes,totalBytes,totalKiB:Math.ceil(totalBytes/1024),totalDecimalMB:+(totalBytes/1000000).toFixed(3),mainMiB:+(mainBytes/MiB).toFixed(3),totalMiB:+(totalBytes/MiB).toFixed(3),
    illustrationsMiB:+(files.filter(p=>p.path.startsWith('art/')).reduce((n,p)=>n+p.bytes,0)/MiB).toFixed(3),
    files:files.length,packageMiB:Object.fromEntries(packs.map(p=>[p.name,+(p.bytes/MiB).toFixed(3)])),packages:packs,
    largestMain:main.sort((a,b)=>b.bytes-a.bytes).slice(0,10),
    budgetMiB:Object.fromEntries(Object.entries(limits).map(([k,v])=>[k,v/MiB])),legacyResources:legacy.length,passed:!errors.length,errors};
}
module.exports={auditPackage,budget};

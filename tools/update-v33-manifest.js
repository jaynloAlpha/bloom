// Authoring inventory only; runtime configuration remains in src/config.
const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
const file=path.join(root,'assets/manifest.json'),m=JSON.parse(fs.readFileSync(file,'utf8')),sheets=require('../src/config/illustrations');
for(const entry of m.sprites||[])if(entry.target?.startsWith('../art/')){const old=entry.target.slice(3),pack=old.split('/')[1],ids=Object.entries(sheets).filter(([,s])=>s.pack===pack);if(ids.length===1)entry.target='../'+ids[0][1].image;}
m.version=33;m.activeCards=require('../src/config/active-cards').cards;
m.formations={specs:require('../src/config/formation-seals'),metadata:'src/config/formation-art-v33.js',sources:'vfx/sources/formations-v33/',prompts:['docs/art/formation-seals-a-v33-prompt.json','docs/art/formation-seals-b-v33-prompt.json']};
m.trainingBadge={image:sheets.training_badge.image,source:'vfx/sources/training-v33/training-badge-v33.png',prompt:'docs/art/training-badge-v33-prompt.json'};
fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');

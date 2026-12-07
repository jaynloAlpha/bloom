const cards=require('../config/upgrades');
function ingredients(u,build={}){
 if(u.recipePaths){return u.recipePaths.slice().sort((a,b)=>b.filter(id=>build[id]).length-a.filter(id=>build[id]).length)[0].slice();}
 const result=Object.keys(u.requires||{});
 if(u.requiresAny?.length)result.push(u.requiresAny.find(id=>build[id])||u.requiresAny[0]);
 return result;
}
function upcoming(id,build={}){
 return cards.filter(u=>u.fusion&&!build[u.id]&&!(u.excludes||[]).some(x=>build[x])&&(Object.keys(u.requires||{}).includes(id)||u.requiresAny?.includes(id)||u.recipePaths?.some(p=>p.includes(id))))
  .sort((a,b)=>ingredients(a,build).filter(id=>!build[id]).length-ingredients(b,build).filter(id=>!build[id]).length).slice(0,2);
}
module.exports={ingredients,upcoming};

// Headless query acceleration only. Physics, ordering, RNG and entity objects
// remain unchanged. Stable physics components are indexed; active effects are
// conservatively included for later collider/decoy changes. Other keys scan.
function indexWorld(world){
 const keys=['balloon','boss','projectile','particle','pulse','field','activeEffect','sonic','collider','decoy','relayNode'];
 const sets=new Map(keys.map(k=>[k,new Set()]));
 const add=(id,e)=>{
  for(const[k,ids]of sets)if(e[k]!==undefined||e.activeEffect!==undefined&&(k==='collider'||k==='decoy'))ids.add(id);
 };
 const create=world.create.bind(world),destroy=world.destroy.bind(world),clear=world.clear.bind(world),query=world.query.bind(world);
 world.rebuildIndex=()=>{for(const ids of sets.values())ids.clear();for(const[id,e]of world.entities)add(id,e);};
 world.create=e=>{const id=create(e);add(id,e);return id;};
 world.destroy=id=>{for(const ids of sets.values())ids.delete(id);destroy(id);};
 world.clear=()=>{for(const ids of sets.values())ids.clear();clear();};
 world.query=(...components)=>{
  let candidates=null;for(const key of components){const ids=sets.get(key);if(ids&&(!candidates||ids.size<candidates.size))candidates=ids;}
  if(!candidates)return query(...components);
  const out=[];for(const id of candidates){const e=world.get(id);if(e&&components.every(k=>e[k]!==undefined))out.push([id,e]);}return out;
 };
 world.rebuildIndex();return world;
}
module.exports={indexWorld};

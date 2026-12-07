function state(game){return game.run.depth||(game.run.depth={serial:0,queue:[],combo:0,vials:[],store:null,stringCredit:0,momentum:0,clericReady:false,clericHits:0,clericRest:0});}
function source(p){return{damage:p.damage||1,build:{...p.build},cast:p.cast||(p.cast={fieldReady:true}),proc:p.proc||(p.proc={remaining:p.secondary?1:8,fieldReady:!p.secondary}),charge:p.charge||0,secondary:!!p.secondary};}
function enqueue(game,p,key,data,cost=1){
 const s=state(game);if(s.queue.length>=16||!require('./build-mastery').spend(p,key,cost))return false;
 s.queue.push({...data,p:source(p)});return true;
}
function flush(game,damage){
 const s=state(game),queue=s.queue.splice(0,16);
 for(const a of queue){const target=game.world.get(a.target);if(!target)continue;
  if(a.kind==='needle'){require('./build-mastery').needle(game,a.position,target,{...a.p,build:{...a.p.build,...a.status}},a.amount??a.p.damage,{remaining:a.remaining||1,homing:!!a.homing,visual:a.visual});continue;}
  if(a.status)require('./elements').applyStatus(target,{damage:a.statusDamage??a.p.damage,build:a.status,secondary:true,freezeDuration:a.freezeDuration});
  if(a.amount>0)damage(game,a.target,a.amount,0,false);
  if(a.link?.startsWith('fusion:'))require('./fusion-feedback').emit(game,a.link.slice(7),a.position,target.position);
  else if(a.link)require('./elements').link(game,a.position,target.position,a.link);
 }
}
module.exports={state,source,enqueue,flush};

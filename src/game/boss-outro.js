function begin(game,e){
 const r=game.run;
 r.defeat={entity:{position:{...e.position},collider:{...e.collider},boss:{...e.boss,phase:'idle',shield:false,suctionTail:0,flash:0,hp:0}},kind:e.boss.kind||'masked-capybara',age:0,total:1.75};
 r.hitStop=.075;r.scenery.pending=require('../config/boss-scenes').next(require('../config/bosses').indexOf(r.defeat.kind));
 if(r.defeat.kind==='masked-capybara')game.sound('boss_deflate');
 require('./rogue-progress').bossReward(game,e.position);
}
function step(game,dt){
 const r=game.run;if(r.defeat){r.defeat.age+=dt;if(r.defeat.age>=r.defeat.total)r.defeat=null;}
 if(r.hitStop>0){r.hitStop=Math.max(0,r.hitStop-dt);return true;}return false;
}
module.exports={begin,step};

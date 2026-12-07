// Shared painted rig geometry. Input gates and drawing use the same ball center.
const config=require('../config/game'),visual=require('../config/visuals'),{shotProfile}=require('./build');
function slingPose(game,time,bottomInset=0){
 const aim=game.aim||{x:0,y:0},strength=game.pullStrength(),shot=shotProfile(game.run),slingY=game.layout.slingY;
 const age=shot.cooldown-game.run.cooldown;
 const waveAge=game.run.orbitPulseAt===undefined?Infinity:game.run.time-game.run.orbitPulseAt;
 const kick=!game.aim&&waveAge>=0&&waveAge<.18?Math.sin(waveAge*48)*Math.exp(-waveAge*14)*7:!game.aim&&game.run.shots>0&&game.run.cooldown>0?Math.sin(age*48)*Math.exp(-age*14)*7:0;
 const guiding=game.relicGesture?.guide&&!game.relicGesture.circle;
 const tremble=game.aim&&strength>.88&&!guiding?Math.sin(time*37)*.55:0;
 const angle=aim.x/config.sling.maxPull*.045+kick*.002+tremble*.003;
 const zoomX=1.16,zoomY=(game.layout.height-slingY+25)/177;
 const sx=zoomX*(1-strength*.07+kick*.003),sy=zoomY*(1+strength*.018-kick*.0015);
 const grip={x:game.slingX+aim.x/game.pullGain*.04,y:game.layout.height+bottomInset+12+strength*2+kick*.3};
 const transform=(x,y)=>({x:grip.x+x*sx*Math.cos(angle)-y*sy*Math.sin(angle),y:grip.y+x*sx*Math.sin(angle)+y*sy*Math.cos(angle)});
 const rig=require('../config/sling-rigs'),bindings=rig.get(game.run.skin),l=rig.point(bindings.left),r=rig.point(bindings.right);
 const left=transform(l.x,l.y),right=transform(r.x,r.y),rest={x:(left.x+right.x)/2,y:(left.y+right.y)/2};
 return{angle,sx,sy,grip,kick,strength,left,right,rest,pouch:{x:rest.x+aim.x/game.pullGain+tremble,y:rest.y+aim.y/game.pullGain-kick*1.5}};
}
function ballCenter(g,time=0,bottomInset=g.slingBottomInset||0){const p=slingPose(g,time,bottomInset),ready=Math.max(0,1-g.run.cooldown/shotProfile(g.run).cooldown),radius=visual.projectile.loadedRadius*(g.aim?1+p.strength*.1:.8+ready*.2);return{x:p.pouch.x,y:p.pouch.y-radius*.6,radius};}
module.exports={slingPose,ballCenter};

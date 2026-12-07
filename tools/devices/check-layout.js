const assert=require('node:assert/strict');
const {Renderer}=require('../../src/render/renderer');
const {Game}=require('../../src/game/game');
const {cases,groups,profiles,reviewedAt}=require('./catalog');
function canvas(){const c=new Proxy({}, {get:(o,k)=>k in o?o[k]:()=>{}});return{width:0,height:0,getContext:()=>c};}
function checkLayout(){
  const ids=new Set(profiles.map(p=>p.id)),names=new Set();
  for(const group of groups){for(const id of group.profiles)assert.ok(ids.has(id),id);for(const name of group.models){const key=group.brand+':'+name;assert.ok(!names.has(key),'Duplicate model '+key);names.add(key);}}
  const r=new Renderer(canvas()),g=new Game(),rows=[];
  for(const size of cases()){
    r.resize(size);g.resize(r.height,r.pullGain);g.reset();g.autoEnabled=false;
    const v=r.viewport;
    assert.ok(Math.abs(v.offsetY+v.backgroundY*v.scale)<1e-7,size.id+' background top');
    assert.ok(Math.abs(v.backgroundHeight*v.scale-size.height)<1e-7,size.id+' background bottom');
    assert.ok(Math.abs(r.offsetY+r.height*r.scale-(size.height-v.safe.bottom))<1e-7,size.id+' vertical coverage');
    assert.ok(r.offsetX>=v.safe.left-1e-7&&r.offsetX+v.stageWidth<=size.width-v.safe.right+1e-7,size.id+' horizontal fit');
    assert.ok(Math.abs(r.offsetX+v.stageWidth/2-(v.safe.left+(size.width-v.safe.left-v.safe.right)/2))<1e-7,size.id+' centered');
    assert.ok(r.canvas.width*r.canvas.height<=1604000,size.id+' pixel budget');
    const anchor={x:g.slingX,y:g.layout.slingY},distance=Math.min(64,96*r.scale/r.pullGain);
    const touch={x:r.offsetX+anchor.x*r.scale,y:r.offsetY+anchor.y*r.scale};
    const begin=r.toLogical(touch.x,touch.y),end=r.toLogical(touch.x,touch.y+distance);
    assert.ok(g.beginAim(begin.x,begin.y),size.id+' bow touch');g.moveAim(end.x,end.y);
    assert.ok(g.pullStrength()>.999,size.id+' full draw');
    assert.ok(touch.y+distance<=size.height-v.safe.bottom,size.id+' bottom gesture clearance');
    g.releaseAim();assert.equal(g.run.shots,1);assert.equal(g.autoEnabled,false);
    let actions=0;
    for(const [mode,view] of [['ready'],['running'],['paused','main'],['paused','settings'],['paused','restart'],['paused','performance'],['upgrade']]){
      g.mode=mode;g.pauseView=view||'main';g.run.choices=['firestorm','glass','seed'];g.homePanel=null;r.draw(g);
      for(const a of r.actions){
        assert.ok(a.x>=-1e-7&&a.x+a.w<=390+1e-7&&a.y>=-1e-7&&a.y+a.h<=r.height+1e-7,size.id+' '+a.action+' visible');
        const p=r.toLogical(r.offsetX+(a.x+a.w/2)*r.scale,r.offsetY+(a.y+a.h/2)*r.scale);
        assert.equal(r.actionAt(p.x,p.y),a.action,size.id+' '+a.action+' touch alignment');actions++;
      }
    }
    rows.push({id:size.id,width:size.width,height:size.height,scale:+r.scale.toFixed(5),logicalHeight:+r.height.toFixed(2),stageWidth:+v.stageWidth.toFixed(2),stageHeight:v.stageHeight,actions,passed:true});
  }
  return{reviewedAt,method:'Node Canvas mock: real layout, menus, game input; no physical device or GPU claim',models:names.size,brands:new Set(groups.map(g=>g.brand)).size,profiles:profiles.length,cases:rows.length,states:rows.length*7,passed:true,results:rows};
}
module.exports={checkLayout};

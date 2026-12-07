const fs=require('node:fs'),path=require('node:path');
module.exports=async function(call,root){
 const evaluate=async(expression)=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const ids=require('../src/config/collection').skins.map(s=>s.id),files=[];
 await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;g.reset();g.world.clear();g.mode='running';r.resize({width:390,height:844,top:54,bottom:34,dpr:1});g.resize(r.height,r.pullGain);g.run.active.hand=[];g.cardArtReady=true;return true;})()`);
 for(const id of ids)for(const [name,aim]of [['idle',null],['left',{x:-65,y:60}],['right',{x:65,y:60}]]){
  const state=await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;g.run.skin=${JSON.stringify(id)};g.aim=${JSON.stringify(aim)};const bands=[],old=r.line;r.line=function(points,color,...args){if(color===${JSON.stringify(require('../src/render/sling-bands').styles[id][0])}&&points.length===3)bands.push(points.map(p=>[...p]));return old.call(this,points,color,...args);};try{r.draw(g,0);}finally{r.line=old;}return bands;})()`);
  if(name==='idle'){if(!state.length)throw Error('Missing idle band '+id);for(const [a,p,b]of state)if(Math.hypot(p[0]-(a[0]+b[0])/2,p[1]-(a[1]+b[1])/2)>1e-7)throw Error('Slack idle band '+id);}
  const data=await evaluate("__app.renderer.canvas.toDataURL('image/jpeg',.95).split(',')[1]"),file='vfx/previews/rig-'+id+'-'+name+'.jpg';fs.writeFileSync(path.join(root,file),Buffer.from(data,'base64'));files.push(file);
 }
 // The physical edge includes the bottom system inset. Check only visible fans.
 const windows=[{width:320,height:568,top:24,bottom:20,dpr:1},{width:430,height:932,top:62,bottom:34,dpr:1},{width:1180,height:820,top:48,bottom:20,dpr:1}];
 for(let i=0;i<windows.length;i++){
  const result=await evaluate(`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;r.resize(${JSON.stringify(windows[i])});g.resize(r.height,r.pullGain);g.aim=null;g.run.skin='ember';g.run.active.hand=[];for(const id of ['fervor','ninja-pair','spike-car','hammer-fall']){const card=g.giveCard(id);card.age=1;}r.draw(g,0);const edge=r.height+r.viewport.safe.bottom/r.scale;for(const a of r.actions.filter(a=>a.action.startsWith('active:'))){if(a.y<r.height-110||a.y+a.h>edge+.001)throw Error('Fan misplaced');if(r.actionAt(a.x+a.w*.5,a.y+a.h*.5)!==a.action)throw Error('Visible fan touch mismatch');if(r.actionAt(a.x+a.w*.5,edge+2))throw Error('Hidden fan catches touch');}return{edge,actions:r.actions.filter(a=>a.action.startsWith('active:')).length};})()`);
  const data=await evaluate("__app.renderer.canvas.toDataURL('image/jpeg',.95).split(',')[1]");fs.writeFileSync(path.join(root,'vfx/previews/fan-half-'+i+'.jpg'),Buffer.from(data,'base64'));if(result.actions!==4)throw Error('Incomplete hand fan');
 }
 const report={passed:true,skins:10,poses:30,windows:3,tautIdle:true,files};fs.writeFileSync(path.join(root,'docs/sling-rig-qa.json'),JSON.stringify(report,null,2)+'\n');return{passed:true,skins:10,poses:30,windows:3,tautIdle:true};
};

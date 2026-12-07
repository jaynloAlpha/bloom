const fs=require('node:fs'),path=require('node:path');
const {cases}=require('./devices/catalog');
module.exports=async function(call,root){
  const rows=[],shots=[];
  const selected=new Set(['iphone-se-portrait','iphone-island-max-portrait','android-360x800-portrait',
    'android-480x1067-portrait','ipad-air11-portrait','ipad-oled13-portrait','ipad-oled13-landscape',
    'fold-cover-344-portrait','fold-inner-768-portrait','fold-inner-996-portrait','split-third-portrait','floating-short-portrait']);
  for(const size of cases()){
    await call('Emulation.setDeviceMetricsOverride',{width:Math.round(size.width),height:Math.round(size.height),deviceScaleFactor:1,mobile:false});
    const result=await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{
      const {game:g,renderer:r}=__app,info=${JSON.stringify(size)};
      g.suspended=true;r.resize(info);g.resize(r.height,r.pullGain);g.reset();g.autoEnabled=false;g.run.spawnIn=g.run.nextBossAt=1e9;
      const rows=[];
      for(const mode of ['ready','paused','upgrade','running']){
        g.mode=mode;g.homePanel=null;g.run.choices=['firestorm','glass','seed'];r.time=.7;r.draw(g);
        for(const a of r.actions){
          if(a.x<-.001||a.x+a.w>390.001||a.y<-.001||a.y+a.h>r.height+.001)throw Error(info.id+' clipped '+a.action);
          const p=r.toLogical(r.offsetX+(a.x+a.w/2)*r.scale,r.offsetY+(a.y+a.h/2)*r.scale);
          if(r.actionAt(p.x,p.y)!==a.action)throw Error(info.id+' touch mismatch '+a.action);
        }
        const pixel=r.ctx.getImageData(Math.round((r.offsetX+195*r.scale)*r.info.dpr),0,1,1).data;
        if(!(pixel[0]||pixel[1]||pixel[2])||pixel[3]!==255)throw Error(info.id+' background must extend to window top');
        if(r.offsetX>3){const side=r.ctx.getImageData(Math.floor(r.offsetX/2*r.info.dpr),Math.floor(info.height/2*r.info.dpr),1,1).data;
          if(side[0]||side[1]||side[2]||side[3]!==255)throw Error(info.id+' side curtain remained');}
        rows.push({mode,actions:r.actions.length,backgroundFullHeight:true});
      }
      if(Math.abs(r.offsetY+r.height*r.scale-(info.height-info.bottom))>.001)throw Error('Vertical coverage');
      const x=r.offsetX+g.slingX*r.scale,y=r.offsetY+g.layout.slingY*r.scale,p=r.toLogical(x,y),end=r.toLogical(x,y+Math.min(64,96*r.scale/r.pullGain));
      if(!g.beginAim(p.x,p.y))throw Error('Bow start');g.moveAim(end.x,end.y);if(g.pullStrength()<.999)throw Error('Full draw');g.releaseAim();if(g.run.shots!==1||g.autoEnabled)throw Error('Manual fire');
      // Reproducible scenery and real loaded sprites across the expanded field.
      for(let i=0;i<12;i++){const px=45+(i%4)*98,py=105+Math.floor(i/4)*(g.layout.dangerY-150)/3;
        g.world.create({position:{x:px,y:py},collider:{radius:21},balloon:{type:i%3?'mint':'coral',color:i%3?'#839A78':'#CB6750',hp:1,maxHp:1,phase:i,baseX:px}});}
      g.giveCard('absolute-winter');g.giveCard('black-hole');r.draw(g);
      return{id:info.id,width:info.width,height:info.height,scale:r.scale,logicalHeight:r.height,states:rows,manualShot:true,passed:true};
    })()`});
    if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));rows.push(result.result.value);
    if(selected.has(size.id)){
      const name='device-'+size.id;
      // Export the actual backing store: avoids the Windows headless compositor's
      // large-viewport capture stalls and preserves the production pixel budget.
      const shot=await call('Runtime.evaluate',{returnByValue:true,expression:"__app.renderer.canvas.toDataURL('image/png').split(',')[1]"});
      if(shot.exceptionDetails)throw Error(JSON.stringify(shot.exceptionDetails));
      const relative='vfx/previews/'+name+'.png';fs.writeFileSync(path.join(root,relative),Buffer.from(shot.result.value,'base64'));shots.push(relative);
      if(['iphone-se-portrait','ipad-air11-portrait','fold-cover-344-portrait'].includes(size.id))for(const mode of ['ready','paused','upgrade']){
        const menu=await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const{game:g,renderer:r}=__app;g.mode=${JSON.stringify(mode)};r.draw(g);return r.canvas.toDataURL('image/png').split(',')[1];})()`});
        if(menu.exceptionDetails)throw Error(JSON.stringify(menu.exceptionDetails));
        const target='vfx/previews/'+name+'-'+mode+'.png';fs.writeFileSync(path.join(root,target),Buffer.from(menu.result.value,'base64'));shots.push(target);
      }
    }
  }
  // Actual DOM pointer events after a resize, not just a coordinate calculation.
  const info={width:820,height:1180,top:56,bottom:20,dpr:1};
  await call('Emulation.setDeviceMetricsOverride',{width:820,height:1180,deviceScaleFactor:1,mobile:false});
  const point=await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const{renderer:r,game:g}=__app;r.resize(${JSON.stringify(info)});g.resize(r.height,r.pullGain);g.reset();r.draw(g);return{x:r.offsetX+g.slingX*r.scale,y:r.offsetY+g.layout.slingY*r.scale};})()`});
  if(point.exceptionDetails)throw Error(JSON.stringify(point.exceptionDetails));const p=point.result.value;
  await call('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x,y:p.y+64,button:'left',buttons:1});
  await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y+64,button:'left',clickCount:1});
  const fired=await call('Runtime.evaluate',{returnByValue:true,expression:'__app.game.run.shots===1&&!__app.game.autoEnabled'});
  if(fired.result.value!==true)throw Error('Physical pointer events missed after iPad resize');
  const report={method:'Real Chromium Canvas2D and loaded game art; simulated windows, not physical devices',cases:rows.length,states:rows.length*4,pointerEvents:true,passed:true,shots,results:rows};
  fs.writeFileSync(path.join(root,'docs/device-browser-results.json'),JSON.stringify(report,null,2)+'\n');
  return{...report,results:undefined};
};

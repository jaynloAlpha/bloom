// Real Chromium media-element QA, with a real pointer gesture for autoplay.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{createServer}=require('./preview');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const root=path.resolve(__dirname,'..'),server=createServer();
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const profile=path.join(root,'vfx/tmp','music-qa-'+Date.now());fs.mkdirSync(profile,{recursive:true});
 const child=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--remote-allow-origins=http://localhost',
  '--disable-gpu','--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--user-data-dir='+profile,'about:blank'
 ],{windowsHide:true,stdio:'ignore'});
 let socket;
 try{
  const active=path.join(profile,'DevToolsActivePort');for(let i=0;i<100&&!fs.existsSync(active);i++)await wait(100);
  const port=fs.readFileSync(active,'utf8').split('\n')[0],pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
  let seq=0;const pending=new Map(),errors=[],requests=[];
  socket.onmessage=event=>{const m=JSON.parse(event.data);
   if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);
   if(m.method==='Network.responseReceived'&&m.params.response.status>=400)errors.push(m.params.response.url);
   if(m.method==='Network.requestWillBeSent'&&m.params.request.url.includes('/music/'))requests.push(m.params.request.url);
   const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}
  };
  const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>reject(new Error('CDP timeout '+method)),15000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});
  const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.text);return r.result.value;};
  const snapshot=()=>evaluate(`({mode:__app.game.mode,desired:__app.music.desired,ready:__app.music.ready,slots:__app.music.slots.map(s=>({id:s.id,playing:s.playing,paused:s.sound.paused,time:s.sound.currentTime,duration:s.sound.duration,volume:s.sound.volume,ready:s.ready,error:s.sound.error?.message}))})`);
  await call('Runtime.enable');await call('Network.enable');await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port});await wait(2200);
  assert.equal(requests.length,0,'No music media should download before a gesture');
  await call('Input.dispatchMouseEvent',{type:'mousePressed',x:195,y:505,button:'left',clickCount:1});
  await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:195,y:505,button:'left',clickCount:1});
  await evaluate(`__app.game.reset();__app.game.update=()=>{};__app.game.run.time=13;`);
  await wait(2000);const flow=await snapshot();assert.ok(flow.slots.some(s=>s.id==='flow'&&!s.paused&&s.time>.5));
  await evaluate(`__app.game.run.time=31`);await wait(2900);const pressure=await snapshot();assert.ok(pressure.slots.some(s=>s.id==='pressure'&&!s.paused&&s.time>1));assert.ok(pressure.slots.length<=2);
  await evaluate(`__app.game.run.bossWarning=true`);await wait(1500);const boss=await snapshot();assert.ok(boss.slots.some(s=>s.id==='boss'&&!s.paused&&s.time>.5));
  await evaluate(`__app.game.run.bossWarning=false;__app.game.run.bosses++;`);await wait(1100);const victory=await snapshot();assert.ok(victory.slots.some(s=>s.id==='victory'&&!s.paused&&s.time>.3));
  await evaluate(`__app.game.pause()`);await wait(200);const paused=await snapshot();await wait(800);const held=await snapshot();
  assert.ok(held.slots.every(s=>s.paused));assert.ok(Math.abs(held.slots.find(s=>s.id==='victory').time-paused.slots.find(s=>s.id==='victory').time)<.05);
  await evaluate(`__app.game.resume()`);await wait(500);const resumed=await snapshot();assert.ok(resumed.slots.find(s=>s.id==='victory').time>held.slots.find(s=>s.id==='victory').time+.2);
  await evaluate(`__app.music.victoryUntil=0;__app.game.run.time=13;`);await wait(2700);const returned=await snapshot();assert.ok(returned.slots.some(s=>s.id==='flow'&&s.time>flow.slots[0].time));
  await evaluate(`globalThis.loopSound=__app.music.current.sound;loopSound.currentTime=loopSound.duration-.2;`);await wait(750);const loop=await snapshot();assert.ok(loop.slots.some(s=>s.id==='flow'&&s.time<2&&!s.paused));
  await evaluate(`__app.audio.setMuted(true);__app.music.setMuted(true)`);await wait(150);const muted=await snapshot();assert.ok(muted.slots.every(s=>s.paused));
  await evaluate(`__app.music.setMuted(false);__app.game.mode='lost'`);await wait(150);const lost=await snapshot();assert.equal(lost.slots.length,0);assert.deepEqual(errors,[]);
  const report={flow,pressure,boss,victory,paused,held,resumed,returned,loop,muted,lost,requests,errors};
  fs.writeFileSync(path.join(root,'audio/music/browser-report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({tracksPlayed:[flow.desired,pressure.desired,boss.desired,victory.desired],paused:true,resumed:true,continuedPreviousPosition:true,loop:true,muted:true,failedStopped:true,errors}));
 }finally{socket?.close();child.kill();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

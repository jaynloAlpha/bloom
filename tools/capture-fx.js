// Local visual QA: real game code, real PNGs, Chromium screenshot. No game hooks.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createServer } = require('./preview');
const root = path.resolve(__dirname, '..');
const wait = ms => new Promise(r => setTimeout(r, ms));
async function main() {
  const server = createServer(process.argv.includes('--package-only')||process.argv.includes('--release-home-motion')?{root:path.join(root,'dist/release')}:{});
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  const profile = path.join(root, 'vfx/tmp', 'capture-' + Date.now());
  fs.mkdirSync(profile, { recursive: true });
  const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const child = spawn(chrome, ['--headless=new', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', '--remote-allow-origins=http://localhost', '--disable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  let socket;
  try {
    const active = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !fs.existsSync(active); i++) await wait(100);
    if (!fs.existsSync(active)) throw new Error('Headless Chromium did not start');
    const port = fs.readFileSync(active, 'utf8').split('\n')[0];
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    socket = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    let sequence = 0; const pending = new Map(), errors = [],held=[];
    socket.onmessage = event => {
      const message = JSON.parse(event.data);
      if(message.method==='Fetch.requestPaused')held.push(message.params);
      if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
      if (message.method === 'Network.responseReceived' && message.params.response.status >= 400) errors.push(message.params.response.url);
      if (!message.id) return;
      const request = pending.get(message.id); if (!request) return;
      pending.delete(message.id); clearTimeout(request.timer);
      message.error ? request.reject(new Error(JSON.stringify(message.error))) : request.resolve(message.result);
    };
    const call = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++sequence;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP timeout: ' + method+' '+(params.expression||'').slice(0,180))); }, 45000);
      pending.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params }));
    });
    await call('Runtime.enable'); await call('Network.enable'); await call('Page.enable');
    await call('Emulation.setDeviceMetricsOverride', { width: 430, height: 920, deviceScaleFactor: 2, mobile: true });
    if(process.argv.includes('--loading-only'))await call('Fetch.enable',{patterns:[{urlPattern:'*/art/*',requestStage:'Request'}]});
    if(process.argv.includes('--prefetch-only'))await call('Fetch.enable',{patterns:[{urlPattern:'*/art/capybara/*',requestStage:'Request'},{urlPattern:'*/art/giraffe/*',requestStage:'Request'}]});
    await call('Page.navigate', { url });
    await wait(1000);
    if(process.argv.includes('--loading-only')){
      const capture=async name=>{const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(root,'vfx/previews/'+name+'.png'),Buffer.from(shot.data,'base64'));};
      await capture('loading-progress');
      const check=await call('Runtime.evaluate',{returnByValue:true,expression:`({state:__app.renderer.art.state,progress:__app.renderer.art.progress(),start:__app.renderer.actions.some(a=>a.action==='start')})`});
      if(check.result.value.state!=='loading'||check.result.value.start)throw new Error('Loading gate failed');
      await call('Fetch.failRequest',{requestId:held[0].requestId,errorReason:'Failed'});await wait(150);await capture('loading-retry');
      const retry=await call('Runtime.evaluate',{returnByValue:true,expression:`__app.renderer.actions.some(a=>a.action==='art-retry')`});if(!retry.result.value)throw new Error('Retry button absent');
      console.log(JSON.stringify({loading:check.result.value,retry:true,errors}));return;
    }
    const spritesReady=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{const r=globalThis.__app.renderer;for(let i=0;i<240&&r.art.state==='loading';i++)await new Promise(resolve=>setTimeout(resolve,30));if(r.art.state!=='ready')throw new Error('Painted illustration sheets did not load');return true;})()`});
    if(spritesReady.exceptionDetails)throw new Error(JSON.stringify(spritesReady.exceptionDetails));
    if(process.argv.includes('--trace'))console.log('QA: boot art ready');
    if(process.argv.includes('--prefetch-only')){
      const report=await require('./capture-prefetch-scenes')(call,held,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));
      console.log(JSON.stringify({report,browserErrors:errors.length}));
      await call('Browser.close').catch(()=>{});return;
    }
    const fullArt=await call('Runtime.evaluate',{awaitPromise:true,expression:'globalThis.__app.game.suspended=true;globalThis.__app.renderer.art.loadAll()'});
    if(fullArt.exceptionDetails)throw new Error(JSON.stringify(fullArt.exceptionDetails));
    if(process.argv.includes('--boss-summons-only')){const report=await require('./capture-boss-summons-v37')(call,root);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;}
    if(process.argv.includes('--v31-only')){const report=await require('./capture-v31')(call,root);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;}
    if(process.argv.includes('--v32-only')){const report=await require('./capture-v32')(call,root);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;}
    if(process.argv.includes('--v33-only')){const report=await require('./capture-v33')(call,root);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;}
    if(process.argv.includes('--sling-rigs-only')){
      const report=await require('./capture-sling-rigs')(call,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--boss-encounters-only')){
      const report=await require('./capture-boss-encounters')(call,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--boss-acting-only')){const report=await require('./capture-boss-acting')(call,root);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;}
    if(process.argv.includes('--interactions-only')){
      const report=await require('./capture-interactions')(call,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--polish-only')){
      const report=await require('./capture-interaction-polish')(call,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--pause-only')){
      const report=await require('./capture-pause')(call,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--treasure-only')){
      const report=await require('./capture-treasure')(call,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--trace'))console.log('QA: all illustration sheets ready');
    if(process.argv.includes('--boss-scenes-only')){
      const report=await require('./capture-boss-scenes')(call,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));
      console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--package-only')){
      const checked=await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const{game:g,renderer:r}=__app;g.suspended=true;g.reset();g.mode='ready';r.time=.6;r.draw(g);const loaded=Object.values(r.art.entries).filter(e=>e.ready).length;if(loaded!==r.art.total)throw Error('Incomplete deployed art');return{loaded,total:r.art.total};})()`});
      if(checked.exceptionDetails)throw Error(JSON.stringify(checked.exceptionDetails));
      const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(root,'vfx/previews/package-offline-home.png'),Buffer.from(shot.data,'base64'));
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));
      console.log(JSON.stringify({art:checked.result.value,browserErrors:errors.length,source:'dist/release'}));return;
    }
    if(process.argv.includes('--devices-only')){
      // Freeze the RAF owner before resizing a battery of device windows.
      await call('Runtime.evaluate',{expression:'__app.game.suspended=true'});
      const report=await require('./capture-devices')(call,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));
      console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--perf-only')) {
      await require('./capture-performance')(call,fs,root,process.argv.includes('--baseline')?'before':'after'); return;
    }
    const button = await call('Runtime.evaluate', { returnByValue: true, expression: `(() => {
      const app = globalThis.__app, a = app.renderer.actions.find(a => a.action === 'start');
      return { x: (a.x + a.w / 2) * app.renderer.scale + app.renderer.offsetX, y: (a.y + a.h / 2) * app.renderer.scale + app.renderer.offsetY };
    })()` });
    const buttonPoint = button.result.value;
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', ...buttonPoint, button: 'left', clickCount: 1 });
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', ...buttonPoint, button: 'left', clickCount: 1 });
    const audioCheck = await call('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const app = globalThis.__app;
      for (let i = 0; i < 100 && Object.keys(app.audio.buffers).length < 24; i++) await new Promise(r => setTimeout(r, 30));
      if (Object.keys(app.audio.buffers).length !== 24 || !app.audio.unlocked) throw new Error('Audio unlock/decode failed');
      app.game.aim = { x: 0, y: 48 }; app.audio.update(app.game, 1);
      const source = app.audio.charge;
      for (let i = 0; i < 20; i++) app.audio.update(app.game, 1 + i / 60);
      if (source !== app.audio.charge) throw new Error('Charge loop recreated per frame');
      app.game.aim.y = 96; app.audio.update(app.game, 2);
      if (app.audio.charge.source.playbackRate.value < 1.2) await new Promise(r => setTimeout(r, 200));
      app.audio.suspend(); if (app.audio.voices.length) throw new Error('Hidden audio leaked');
      app.audio.show(); app.game.aim = null;
      return { decodedSounds: Object.keys(app.audio.buffers).length, contextState: app.audio.context.state };
    })()` });
    if (audioCheck.exceptionDetails) throw new Error(JSON.stringify(audioCheck.exceptionDetails));
    const result = await call('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const app = globalThis.__app;
      if (!app) throw new Error('Game did not boot');
      for (let i = 0; i < 80 && !Object.values(app.renderer.fx.entries).every(e => e.ready); i++) await new Promise(r => setTimeout(r, 50));
      if (!Object.values(app.renderer.fx.entries).every(e => e.ready)) throw new Error('VFX texture load failed');
      const game = app.game; game.reset(); game.suspended = true;
      // QA controls each frame below. Avoid a second automatic paint competing
      // with CDP captures, especially at iPad DPR2 resolution.
      const draw=app.renderer.draw.bind(app.renderer);
      app.renderer.draw=(g,dt)=>g.suspended&&dt>0?undefined:draw(g,dt);
      game.run.build = { blast: 1, speed: 1, crit: 1 };
      game.aim = { x: 0, y: 38 }; app.renderer.time = 0.25;
      game.world.create({ position: { x: 169, y: 340 }, velocity: { x: -95, y: -640 }, projectile: { age: 0.36 }, appearance: { build: { blast: 1, speed: 1 } } });
      game.world.create({ position: { x: 274, y: 232 }, pulse: { kind: 'pop', radius: 33, life: 0.29, total: 0.4 } });
      app.renderer.draw(game, 0);
      return { paintedSheets: Object.keys(app.renderer.art.entries).length, legacyTextures: Object.keys(app.renderer.fx.entries).length, mode: game.mode };
    })()` });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    const screenshot = await call('Page.captureScreenshot', { format: 'png' });
    const target = path.join(root, 'vfx/previews/in-game.png');
    fs.writeFileSync(target, Buffer.from(screenshot.data, 'base64'));
    if (errors.length) throw new Error('Browser errors: ' + errors.join(', '));
    // Capture a second scene exercising real boss/ghost rendering, not mock art.
    const bossScene = await call('Runtime.evaluate', { returnByValue: true, expression: `(() => {
      const app = globalThis.__app, g = app.game; g.world.clear(); g.run.time = 73;
      g.run.build = { power: 2, blast: 1, speed: 1, crit: 2 }; g.aim = { x: -18, y: 92 };
      g.world.create({ position: { x: 196, y: 171 }, collider: { radius: 43 }, boss: { hp: 58, maxHp: 86, phase: 'tell', turn: 1, phaseTime: 0.7, age: 2, flash: 0, shield: false, enraged: false } });
      for (let i = 0; i < 3; i++) g.world.create({ position: { x: 87 + i * 108, y: 260 + i * 20 }, collider: { radius: 21 }, balloon: { type: 'mint', color: '#839A78', hp: 1, maxHp: 1, phase: i, baseX: 87 + i * 108 } });
      g.world.create({ position: { x: 132, y: 390 }, collider: { radius: 21 }, balloon: { type: 'coral', color: '#CB6750', hp: 1, maxHp: 1, phase: 0, baseX: 132, ghost: { state: 'rush' } } });
      g.world.create({ position: { x: 280, y: 319 }, collider: { radius: 21 }, balloon: { type: 'coral', color: '#CB6750', hp: 1, maxHp: 1, phase: 1, baseX: 280, ghost: { state: 'tell' } } });
      app.renderer.draw(g, 0); return true;
    })()` });
    if (bossScene.exceptionDetails) throw new Error(JSON.stringify(bossScene.exceptionDetails));
    const bossShot = await call('Page.captureScreenshot', { format: 'png' });
    const bossTarget = path.join(root, 'vfx/previews/boss-and-ghost.png');
    fs.writeFileSync(bossTarget, Buffer.from(bossShot.data, 'base64'));
    const designShots = [];
    async function designShot(name, expression) {
      const evaluated = await call('Runtime.evaluate', { returnByValue: true, expression });
      if (evaluated.exceptionDetails) throw new Error(JSON.stringify(evaluated.exceptionDetails));
      const large = /^(ipad-large|ipad-landscape)/.test(name);
      // Headless compositor stalls capturing this large emulated surface on
      // Windows software rendering. Export the same real game canvas instead.
      const shot = large ? await call('Runtime.evaluate',{returnByValue:true,expression:"(()=>{const{renderer:r,game:g}=globalThis.__app;r.draw(g,0);return r.canvas.toDataURL('image/png').split(',')[1];})()"}) : await call('Page.captureScreenshot', { format: 'png' });
      const output = path.join(root, 'vfx/previews', name + '.png');
      fs.writeFileSync(output, Buffer.from(large?shot.result.value:shot.data, 'base64')); designShots.push(output);
    }
    if(process.argv.includes('--home-motion-only')||process.argv.includes('--release-home-motion')){
      const report=await require('./capture-home-performance')(call,designShot,root);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--companion-only')){
      const report=await require('./capture-companion')(call,designShot);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--lobby-only')){
      const report=await require('./capture-lobby')(call,designShot,root);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--fusions-only')){
      const report=await require('./capture-fusions')(call,designShot);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--depth-expansion-only')){
      const report=await require('./capture-depth-expansion')(call,designShot);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--festival-only')){
      const report=await require('./capture-festival')(call,designShot);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--build-depth-only')){
      const report=await require('./capture-build-depth')(call,designShot);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--rogue-only')){
      const report=await require('./capture-rogue')(call,designShot,root);if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--seal-only')){
      const report=await require('./capture-seal-pressure')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));return;
    }
    if(process.argv.includes('--v17-only')){
      const report=await require('./capture-v17-scenes')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));
      console.log(JSON.stringify({report,browserErrors:errors.length}));await call('Browser.close').catch(()=>{});return;
    }
    if(process.argv.includes('--journey-only')){
      const report=await require('./capture-journeys')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));
      console.log(JSON.stringify({report,browserErrors:errors.length}));await call('Browser.close').catch(()=>{});return;
    }
    if(process.argv.includes('--scenery-only')){
      const report=await require('./capture-scenery-scenes')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));
      console.log(JSON.stringify({report,designShots,browserErrors:errors.length}));
      await call('Browser.close').catch(()=>{});return;
    }
    if(process.argv.includes('--hud-only')){
      const report=await require('./capture-hud-scenes')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));
      console.log(JSON.stringify({report,designShots,browserErrors:errors.length}));
      await call('Browser.close').catch(()=>{});return;
    }
    if(process.argv.includes('--v6-only')){
      const report=await require('./capture-v6-scenes')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));
      console.log(JSON.stringify({report,designShots,browserErrors:errors.length}));
      await call('Browser.close').catch(()=>{});return;
    }
    if(process.argv.includes('--v7-only')){
      const report=await require('./capture-v7-scenes')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,designShots,browserErrors:errors.length}));
      await call('Browser.close').catch(()=>{});return;
    }
    if(process.argv.includes('--v15-only')){
      const report=await require('./capture-v15-scenes')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));
      await call('Browser.close').catch(()=>{});return;
    }
    if(process.argv.includes('--fracture-only')){
      const report=await require('./capture-fracture-scenes')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));
      await call('Browser.close').catch(()=>{});return;
    }
    if(process.argv.includes('--fan-only')){
      const report=await require('./capture-card-fan')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,browserErrors:errors.length}));
      await call('Browser.close').catch(()=>{});return;
    }
    if(process.argv.includes('--v12-only')){
      const report=await require('./capture-v12-scenes')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,designShots,browserErrors:errors.length}));
      await call('Browser.close').catch(()=>{});return;
    }
    if(process.argv.includes('--v11-only')){
      const report=await require('./capture-v11-scenes')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,designShots,browserErrors:errors.length}));
      await call('Browser.close').catch(()=>{});return;
    }
    if(process.argv.includes('--cards-fx-only')){
      const report=await require('./capture-card-fx')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,designShots,browserErrors:errors.length}));
      await call('Browser.close').catch(()=>{});return;
    }
    if(process.argv.includes('--v9-only')){
      const report=await require('./capture-v9-scenes')(call,designShot,root);
      if(errors.length)throw Error('Browser errors: '+errors.join(', '));console.log(JSON.stringify({report,designShots,browserErrors:errors.length}));
      await call('Browser.close').catch(()=>{});return;
    }
    for (const [phase, turn] of [['idle', 0], ['guard', 2], ['inhale', 3], ['stunned', 2], ['blow', 1]]) {
      await designShot('boss-' + phase, `(() => {
        const { game: g, renderer: r } = globalThis.__app;
        const b = g.world.query('boss')[0][1].boss;
        Object.assign(b, { phase: '${phase}', turn: ${turn}, shield: '${phase}' === 'guard', shieldHits: 3, maskLift: '${phase}' === 'idle' ? 0 : 1, shieldBurst: '${phase}' === 'stunned' ? 0.35 : 0, retaliate: 0.5 });
        if ('${phase}' === 'blow') {
          Object.assign(b, { phaseTime: 3.2, emitted: 0, emitIn: 0 });
          g.suspended = false;
          for (let i = 0; i < 100; i++) g.update(1 / 60);
          g.suspended = true;
        }
        r.time = 1.1; r.draw(g); return true;
      })()`);
    }
    const motion = await call('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const { game: g, renderer: r } = globalThis.__app, b = g.world.query('boss')[0][1].boss;
      const stream = r.canvas.captureStream(30), chunks = [];
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 1500000 });
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      const done = new Promise(resolve => { recorder.onstop = resolve; });
      Object.assign(b, { phase: 'blow', shield: false, maskLift: 1, springTime: 1 }); g.suspended = true;
      recorder.start();
      for (let i = 0; i < 60; i++) {
        r.time = i / 30; b.springTime = i < 20 ? 1 : (i - 20) / 30; b.flash = i >= 20 && i < 23 ? 0.05 : 0;
        r.draw(g); await new Promise(resolve => setTimeout(resolve, 33));
      }
      recorder.stop(); await done; stream.getTracks().forEach(track => track.stop());
      const data = new Uint8Array(await new Blob(chunks, { type: mime }).arrayBuffer()); let binary = '';
      for (let i = 0; i < data.length; i += 8192) binary += String.fromCharCode(...data.subarray(i, i + 8192));
      return btoa(binary);
    })()` });
    if (motion.exceptionDetails) throw new Error(JSON.stringify(motion.exceptionDetails));
    const motionTarget = path.join(root, 'vfx/previews/capybara-float.webm');
    fs.writeFileSync(motionTarget, Buffer.from(motion.result.value, 'base64'));
    await designShot('balloon-ladder', `(() => {
      const { game:g, renderer:r }=globalThis.__app;g.reset();g.world.clear();g.suspended=true;g.aim=null;
      for(const [i,type] of ${JSON.stringify(require('../src/config/balloons'))}.entries()) {
        const x=75+i%3*120,y=180+Math.floor(i/3)*135;
        g.world.create({position:{x,y},collider:{radius:25},balloon:{type:type.id,color:type.color,rank:type.rank,hp:type.hp,maxHp:type.hp,xp:type.xp,layered:true,phase:i,age:1,boost:true,baseX:x}});
      }
      r.time=1.1;r.draw(g);return true;
    })()`);
    for(const phase of ['idle','neck-spin','leaf-breath','juggle']) {
      await designShot('giraffe-'+phase, `(() => {
        const {game:g,renderer:r}=globalThis.__app;g.reset();g.world.clear();g.run.encounters=1;g.run.time=72;g.run.nextBossAt=72;g.suspended=false;g.update(.02);
        const b=g.world.query('boss')[0][1].boss;if(b.kind!=='giraffe')throw new Error('Second boss not giraffe');
        Object.assign(b,{phase:'${phase}',phaseTime:5,turn:'${phase}'==='neck-spin'?1:'${phase}'==='leaf-breath'?2:3,emitIn:0,emitted:0});
        for(let i=0;i<100;i++)g.update(1/60);g.suspended=true;r.time=g.run.time;r.draw(g);return true;
      })()`);
      const crop=await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const r=globalThis.__app.renderer;return{x:12*r.scale+r.offsetX,y:100*r.scale+r.offsetY,width:366*r.scale,height:Math.min(330,r.height-100)*r.scale,scale:2};})()`});
      const detail=await call('Page.captureScreenshot',{format:'png',clip:crop.result.value});fs.writeFileSync(path.join(root,'vfx/previews','giraffe-'+phase+'-detail.png'),Buffer.from(detail.data,'base64'));
    }
    async function recordEncounter(name, expression) {
      const capture=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression});
      if(capture.exceptionDetails)throw new Error(JSON.stringify(capture.exceptionDetails));
      fs.writeFileSync(path.join(root,'vfx/previews',name+'.webm'),Buffer.from(capture.result.value,'base64'));
    }
    const recordBegin=`const {game:g,renderer:r}=globalThis.__app;const stream=r.canvas.captureStream(30),chunks=[],recorder=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1800000});recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>{recorder.onstop=resolve;});recorder.start();`;
    const recordEnd=`recorder.stop();await done;stream.getTracks().forEach(t=>t.stop());const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);`;
    await designShot('fusion-recipes-v5',`(()=>{
      const {game:g,renderer:r}=globalThis.__app;g.reset();g.world.clear();g.suspended=true;g.run.build={fire:1,wind:1,tornado:1,ice:1,freeze:1,electric:1};
      g.mode='upgrade';g.run.pending=1;g.run.choices=['firestorm','thunderstorm','frostshock'];r.draw(g);return true;
    })()`);
    await designShot('fusion-detail-v5',`(()=>{const {game:g,renderer:r}=globalThis.__app;g.inspectUpgrade('firestorm');r.draw(g);return true;})()`);
    await designShot('fusion-confirm-v5',`(()=>{const {game:g,renderer:r}=globalThis.__app;g.upgradeDetail=null;g.selectUpgrade('firestorm');g.upgradeSelection.time=.18;r.draw(g);return true;})()`);
    await designShot('burn-attached-v5',`(()=>{
      const {game:g,renderer:r}=globalThis.__app;g.reset();g.world.clear();g.suspended=true;g.aim=null;
      for(let i=0;i<4;i++)g.world.create({position:{x:75+i%2*225,y:235+Math.floor(i/2)*140},collider:{radius:25},balloon:{type:i%2?'stone':'blue',hp:3,maxHp:3,phase:i,baseX:75+i%2*225},status:{burn:1.6,burnDamage:.8,burnTick:.3}});
      r.time=.31;r.draw(g);return true;
    })()`);
    await recordEncounter('electric-conduction-v5',`(async()=>{
      ${recordBegin}
      g.reset();g.world.clear();g.run.spawnIn=99;g.run.nextBossAt=999;g.suspended=true;g.run.build={electric:1,conduit:1};
      for(const [x,y]of [[80,265],[135,225],[195,280],[255,235],[310,295]])g.world.create({position:{x,y},collider:{radius:21},balloon:{type:'stone',hp:4,maxHp:4,layered:true,xp:1,age:0,phase:0,baseX:x}});
      for(let i=0;i<65;i++){
        if(i%25===0)g.world.create({position:{x:80,y:325},velocity:{x:0,y:-600},collider:{radius:6},projectile:{damage:1,remaining:1,bounce:0,blast:0,hit:new Set(),age:0,build:{electric:1,conduit:1}},appearance:{build:{electric:1,conduit:1}}});
        g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g);await new Promise(resolve=>setTimeout(resolve,33));
        if(i===9)globalThis.__electricFrame=r.canvas.toDataURL('image/png').split(',')[1];
      }
      ${recordEnd}
    })()`);
    const electricFrame=await call('Runtime.evaluate',{returnByValue:true,expression:'globalThis.__electricFrame'});fs.writeFileSync(path.join(root,'vfx/previews/electric-conduction-v5.png'),Buffer.from(electricFrame.result.value,'base64'));
    await recordEncounter('new-builds-v5',`(async()=>{
      ${recordBegin}
      for(const type of ['boomerang','mirror','starvault']){
        g.reset();g.world.clear();g.run.spawnIn=99;g.run.nextBossAt=999;g.suspended=true;g.run.build=type==='boomerang'?{ninja:1,bounce:1,boomerang:1}:type==='mirror'?{ice:1,bounce:1,mirror:1}:{mage:1,seed:1,starvault:1};g.run.stats.bounce=1;g.run.stats.pierce=1;g.run.stars=type==='starvault'?3:0;
        for(let i=0;i<5;i++)g.world.create({position:{x:80+i*55,y:310+i%2*60},collider:{radius:21},balloon:{type:'stone',hp:4,maxHp:4,layered:true,xp:1,age:0,phase:0,baseX:80+i*55}});
        g.beginAim(195,g.layout.slingY);g.moveAim(type==='mirror'?135:195,g.layout.slingY+80);g.releaseAim();
        for(let i=0;i<45;i++){g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g);await new Promise(resolve=>setTimeout(resolve,33));}
      }
      ${recordEnd}
    })()`);
    if(process.argv.includes('--build-only')){
      await call('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:2,mobile:true});await wait(100);
      await designShot('fusion-small-v5',`(()=>{const {game:g,renderer:r}=globalThis.__app;g.reset();g.world.clear();g.suspended=true;g.run.build={fire:1,wind:1,tornado:1,electric:1,ice:1,freeze:1};g.mode='upgrade';g.run.pending=1;g.run.choices=['firestorm','thunderstorm','frostshock'];r.draw(g);return true;})()`);
      await call('Emulation.setDeviceMetricsOverride',{width:430,height:920,deviceScaleFactor:2,mobile:true});await wait(100);
      await designShot('stored-stars-v5',`(()=>{const {game:g,renderer:r}=globalThis.__app;g.reset();g.world.clear();g.suspended=true;g.run.build={mage:1,seed:1,starvault:1};g.run.stars=3;g.aim={x:0,y:80};r.draw(g);return true;})()`);
      if(errors.length)throw new Error(errors.join(', '));console.log(JSON.stringify({builds:34,visuals:designShots,browserErrors:errors.length}));await call('Browser.close').catch(()=>{});return;
    }
    await recordEncounter('balloon-peeling',`(async()=>{
      ${recordBegin}
      g.reset();g.world.clear();g.run.spawnIn=99;g.run.nextBossAt=999;g.suspended=true;
      for(const [i,type,hp,color] of [[0,'stone',4,'#99978B'],[1,'rocket',5,'#D48A4E']]){const x=110+i*150;g.world.create({position:{x,y:220},collider:{radius:21},balloon:{type,color,rank:hp,hp,maxHp:hp,xp:i?2:1,layered:true,age:0,phase:0,baseX:x}});}
      for(let i=0;i<120;i++){
        const target=g.world.query('balloon').sort((a,b)=>a[1].position.x-b[1].position.x)[0]?.[1];
        if(i%8===0&&target)g.world.create({position:{x:target.position.x,y:target.position.y+50},velocity:{x:0,y:-850},collider:{radius:6},projectile:{age:0,damage:1,remaining:1,bounce:0,blast:0,hit:new Set()},appearance:{build:{}}});
        g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g);await new Promise(resolve=>setTimeout(resolve,33));
      }
      if(g.world.query('balloon').length)throw new Error('Tier demo failed to clear its descendants');
      ${recordEnd}
    })()`);
    await recordEncounter('capybara-inhale',`(async()=>{
      ${recordBegin}
      g.reset();g.world.clear();g.run.time=72;g.run.nextBossAt=72;g.suspended=false;g.update(.02);g.suspended=true;
      const boss=g.world.query('boss')[0][1];Object.assign(boss.boss,{phase:'inhale',phaseTime:8,turn:3,maskLift:1});g.run.build={mage:1};
      for(let i=0;i<75;i++){
        if(i%18===0)g.world.create({position:{x:boss.position.x+5,y:boss.position.y+135},velocity:{x:0,y:-850},collider:{radius:6},projectile:{age:0,damage:1,remaining:1,bounce:0,blast:0,hit:new Set(),build:{mage:1}},appearance:{build:{mage:1}}});
        g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g);await new Promise(resolve=>setTimeout(resolve,33));
      }
      ${recordEnd}
    })()`);
    await designShot('capybara-mouth',`(()=>{const {game:g,renderer:r}=globalThis.__app;r.draw(g);return true;})()`);
    await recordEncounter('giraffe-attacks',`(async()=>{
      ${recordBegin}
      g.reset();g.world.clear();g.run.encounters=1;g.run.time=72;g.run.nextBossAt=72;g.suspended=false;g.update(.02);g.suspended=true;
      const e=g.world.query('boss')[0][1],b=e.boss;
      for(const [j,phase]of ['neck-spin','leaf-breath','juggle'].entries()){
        for(const[id]of g.world.query('balloon'))g.world.destroy(id);Object.assign(b,{phase,phaseTime:8,turn:j+1,emitted:0,emitIn:0});
        for(let i=0;i<60;i++){
          if(j===0&&i%20===0){const tau=Math.PI*2,a=b.neckAngle===undefined?Math.PI/2:b.neckAngle,index=Math.floor((((a-Math.PI/2)%tau+tau)%tau)/tau*16),h=r.art.entries.giraffe_spin.spec.frames[index].neck[9],s=.75*(b.artScale||1),x=e.position.x+h.x*s,y=e.position.y+h.y*s;g.world.create({position:{x,y},velocity:{x:0,y:-100},collider:{radius:6},projectile:{age:0,damage:1,remaining:1,bounce:0,blast:0,hit:new Set()},appearance:{build:{}}});}
          g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g);await new Promise(resolve=>setTimeout(resolve,33));
        }
        if(j===0&&!g.world.query('balloon').some(([,e])=>e.balloon.type==='bullet'))throw new Error('Fan demo did not convert a projectile');
      }
      ${recordEnd}
    })()`);
    await recordEncounter('sling-pull-rebound',`(async()=>{
      ${recordBegin}
      g.reset();g.world.clear();g.run.spawnIn=99;g.run.nextBossAt=999;g.suspended=true;g.beginAim(195,g.layout.slingY);
      for(let i=0;i<75;i++){
        if(i<=30)g.moveAim(195+Math.sin(i/30*Math.PI)*14,g.layout.slingY+64/r.scale*Math.min(1,i/25));
        if(i===36)g.releaseAim();
        g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g);await new Promise(resolve=>setTimeout(resolve,33));
      }
      if(g.run.shots!==1)throw new Error('Pull/rebound did not produce one shot');
      ${recordEnd}
    })()`);
    await recordEncounter('ghost-soft-rush',`(async()=>{
      ${recordBegin}
      g.reset();g.world.clear();g.run.spawnIn=99;g.run.nextBossAt=999;g.suspended=true;
      const id=g.world.create({position:{x:195,y:245},collider:{radius:21},balloon:{type:'red',hp:1,maxHp:1,xp:1,phase:0,age:0,baseX:195,ghost:{state:'tell',timer:.7,tellTotal:.7,triggerY:240,motionAge:0}}});
      for(let i=0;i<75;i++){
        g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g);await new Promise(resolve=>setTimeout(resolve,33));
      }
      if(g.world.get(id)?.balloon.ghost.state!=='rush')throw new Error('Ghost transition failed');
      ${recordEnd}
    })()`);
    await designShot('giraffe-reaction-corridor',`(()=>{const {game:g,renderer:r}=globalThis.__app;g.reset();g.world.clear();g.run.encounters=1;g.run.time=72;g.run.nextBossAt=72;g.suspended=false;g.update(.02);g.suspended=true;r.time=g.run.time;r.draw(g);return true;})()`);
    if(process.argv.includes('--boss-only')){console.log(JSON.stringify({giraffe:'vfx/previews/giraffe-attacks.webm',pull:'vfx/previews/sling-pull-rebound.webm',ghost:'vfx/previews/ghost-soft-rush.webm',generatedSprites:true,browserErrors:errors.length}));if(errors.length)throw new Error(errors.join(', '));await call('Browser.close').catch(()=>{});return;}
    await recordEncounter('boss-reentry',`(async()=>{
      ${recordBegin}
      g.reset();g.world.clear();g.run.time=72;g.run.nextBossAt=72;g.suspended=false;g.update(.02);g.suspended=true;
      const e=g.world.query('boss')[0][1];Object.assign(e.boss,{hp:.01,phase:'idle',phaseTime:5});
      g.run.spawnIn=99;
      g.world.create({position:{x:e.position.x,y:e.position.y+65},velocity:{x:0,y:-850},collider:{radius:6},projectile:{age:0,damage:1,remaining:1,bounce:0,blast:0,hit:new Set()},appearance:{build:{}}});
      let returned=false;
      for(let i=0;i<50;i++){
        g.suspended=false;g.update(1/30);if(g.mode==='upgrade')g.choose(g.run.choices[0]);g.suspended=true;r.time=g.run.time;r.draw(g);
        if(i===24){returned=g.world.query('balloon').some(([,x])=>x.position.y>120);if(!returned)throw new Error('No visible wave within boss recovery window');}
        await new Promise(resolve=>setTimeout(resolve,33));
      }
      if(g.world.query('boss').length)throw new Error('Recovery demo failed to defeat boss');
      ${recordEnd}
    })()`);
    await recordEncounter('life-lost',`(async()=>{
      ${recordBegin}
      g.reset();g.world.clear();g.run.spawnIn=99;g.run.nextBossAt=999;g.suspended=true;
      g.world.create({position:{x:195,y:g.layout.dangerY-31},collider:{radius:21},balloon:{type:'red',color:'#D16A55',hp:1,maxHp:1,xp:1,layered:true,phase:0,baseX:195}});
      for(let i=0;i<52;i++){g.suspended=false;g.update(1/30);g.suspended=true;r.time=g.run.time;r.draw(g);await new Promise(resolve=>setTimeout(resolve,33));}
      if(g.run.lives!==4)throw new Error('Missed balloon did not remove one heart');
      ${recordEnd}
    })()`);
    await designShot('life-lost-feedback',`(()=>{const {game:g,renderer:r}=globalThis.__app;g.run.lives=5;g.loseLife({x:195,y:g.layout.dangerY},1,{type:'red',color:'#D16A55',radius:21});g.hurt.age=.12;r.draw(g);return true;})()`);
    await designShot('upgrade-cards', `(() => {
      const { game: g, renderer: r } = globalThis.__app; g.mode = 'upgrade'; g.run.pending = 1;
      g.run.choices = ['multi', 'bounce', 'blast']; g.run.level = 5; g.aim = null; r.draw(g); return true;
    })()`);
    const detailPoint = await call('Runtime.evaluate', { returnByValue: true, expression: `(() => {
      const r = globalThis.__app.renderer, a = r.actions.find(a => a.action === 'detail:bounce');
      return { x: (a.x + a.w / 2) * r.scale + r.offsetX, y: (a.y + a.h / 2) * r.scale + r.offsetY };
    })()` });
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', ...detailPoint.result.value, button: 'left', clickCount: 1 });
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', ...detailPoint.result.value, button: 'left', clickCount: 1 });
    await designShot('upgrade-detail', `(() => {
      const { game: g, renderer: r } = globalThis.__app;
      if (g.mode !== 'upgrade' || g.upgradeDetail !== 'bounce' || g.run.build.bounce) throw new Error('Detail selected card by accident');
      r.draw(g); return true;
    })()`);
    await designShot('build-cards', `(() => {
      const { game: g, renderer: r } = globalThis.__app; g.upgradeDetail = null;
      g.run.build = { mage: 1, fire: 1, wind: 1, pierce: 1, tornado: 1 }; g.run.choices = ['firestorm', 'glass', 'seed'];
      g.run.lives = 4; r.draw(g); return true;
    })()`);
    await designShot('card-selected', `(() => {
      const { game: g, renderer: r } = globalThis.__app;
      g.selectUpgrade('firestorm'); g.upgradeSelection.time = 0.18; g.suspended = true;
      r.draw(g); if (r.actions.length) throw new Error('Selection should block input'); return true;
    })()`);
    for (const [name, ids] of [
      ['mage-firestorm', ['mage', 'fire', 'multi', 'inferno', 'wind', 'pierce', 'tornado', 'firestorm', 'meteor']],
      ['ninja-blizzard', ['ninja', 'ice', 'wind', 'pierce', 'freeze', 'tornado', 'blizzard', 'thousand', 'multi']],
      ['electric-freeze', ['mage', 'electric', 'multi', 'conduit', 'ice', 'freeze', 'fire']],
      ['wind-tornado', ['ninja', 'wind', 'pierce', 'tornado']],
      ['fire-inferno', ['mage', 'fire', 'blast', 'inferno']]
    ]) {
      await designShot(name, `(() => {
        const { game: g, renderer: r } = globalThis.__app; g.reset(); g.world.clear();
        for (const id of ${JSON.stringify(ids)}) { g.mode = 'upgrade'; g.run.pending = 1; g.run.choices = [id]; if (!g.choose(id)) throw new Error('Illegal visual build: ' + id); }
        g.run.shots = 2; g.run.time = 110; g.run.nextBossAt = 200; g.run.spawnIn = 99;
        for (let i = 0; i < 20; i++) {
          const x = 57 + i % 5 * 69, y = 155 + Math.floor(i / 5) * 68;
          g.world.create({ position: { x, y }, collider: { radius: 21 }, balloon: { type: i % 3 ? 'coral' : 'violet', color: i % 3 ? '#CB6750' : '#9B7C95', hp: 4, maxHp: 4, xp: 1, baseX: x, phase: i } });
        }
        g.suspended = false; g.aim = { x: 0, y: 96 }; g.releaseAim();
        for (let i = 0; i < 23; i++) g.update(1 / 60);
        g.suspended = true; g.aim = { x: -14, y: 79 }; r.time = 1.2; r.draw(g); return true;
      })()`);
    }
    await designShot('element-evolutions', `(() => {
      const { game: g, renderer: r } = globalThis.__app; g.mode = 'upgrade'; g.upgradeDetail = null;
      g.run.choices = ['tornado', 'inferno', 'conduit']; r.draw(g); return true;
    })()`);
    await designShot('freeze-detail', `(() => {
      const { game: g, renderer: r } = globalThis.__app; g.run.choices = ['freeze', 'inferno', 'conduit']; g.inspectUpgrade('freeze'); r.draw(g); return true;
    })()`);
    await designShot('all-builds-pause', `(() => {
      const { game: g, renderer: r } = globalThis.__app; g.upgradeDetail = null;
      g.run.build = Object.fromEntries(${JSON.stringify(require('../src/config/upgrades').map(u => u.id))}.map(id => [id, 1])); g.mode = 'paused'; r.draw(g); return true;
    })()`);
    // 逐项实景、局部特写和时间段验证，不能用一张静态图冒充动画验收。
    for (const kind of ['tornado', 'inferno', 'firestorm']) {
      await designShot('quality-' + kind, `(() => {
        const { game: g, renderer: r } = globalThis.__app; g.reset(); g.world.clear(); g.suspended = true;
        g.run.build = { wind: 1, fire: 1, multi: 1, ['${kind}']: 1 }; g.run.level = 5; g.run.time = 80;
        const spec=${JSON.stringify(require('../src/config/combat').fields)}['${kind}'];g.world.create({ position: { x: 195, y: 302 }, field: { kind: '${kind}', radius:spec.radius, age: 0.64, life:spec.life-.64,total:spec.life } });
        for (const [i, x, y] of [[0, 180, 300], [1, 227, 337], [2, 100, 180], [3, 300, 200]]) g.world.create({ position: { x, y }, collider: { radius: 21 }, balloon: { color: i % 2 ? '#839A78' : '#CB6750', type: 'coral', hp: 2, maxHp: 2, baseX: x, phase: i } });
        r.time = 1.1; g.aim = { x: -10, y: 78 }; r.draw(g); return true;
      })()`);
      const rect = await call('Runtime.evaluate', { returnByValue: true, expression: `(() => { const r = globalThis.__app.renderer; return { x: 90 * r.scale + r.offsetX, y: 190 * r.scale + r.offsetY, width: 210 * r.scale, height: 210 * r.scale, scale: 2 }; })()` });
      const detail = await call('Page.captureScreenshot', { format: 'png', clip: rect.result.value });
      fs.writeFileSync(path.join(root, 'vfx/previews', 'quality-' + kind + '-detail.png'), Buffer.from(detail.data, 'base64'));
    }
    await designShot('quality-tornado-dark', `(() => {
      const { game: g, renderer: r } = globalThis.__app;
      const field = g.world.query('field')[0][1].field; field.kind = 'tornado'; field.radius = 42;
      const original = r.background;
      r.background = () => { r.ctx.fillStyle = '#29363B'; r.ctx.fillRect(0, 0, 390, r.height); };
      try { r.draw(g); } finally { r.background = original; } return true;
    })()`);
    const fieldMotion = await call('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const { game: g, renderer: r } = globalThis.__app; g.world.clear(); g.aim = null;
      for (const [i, kind] of ['tornado', 'inferno', 'firestorm'].entries()) {
        const x = 81 + i * 114, y = 330;
        g.world.create({ position: { x, y }, field: { kind, radius: kind === 'firestorm' ? 65 : 54, age: 0, life: 2.2, total: 2.2 } });
        g.world.create({ position: { x: x + 5, y: y + 3 }, collider: { radius: 21 }, balloon: { color: '#CB6750', type: 'coral', hp: 2, maxHp: 2, phase: i, baseX: x + 5 } });
      }
      const stream = r.canvas.captureStream(30), chunks = [], recorder = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: 2000000 });
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; const done = new Promise(resolve => { recorder.onstop = resolve; }); recorder.start();
      for (let i = 0; i < 76; i++) { const time = i / 30; for (const [, e] of g.world.query('field')) { e.field.age = time; e.field.life = Math.max(0, 2.2 - time); } r.time = time; r.draw(g); await new Promise(resolve => setTimeout(resolve, 33)); }
      recorder.stop(); await done; stream.getTracks().forEach(track => track.stop());
      const bytes = new Uint8Array(await new Blob(chunks, { type: 'video/webm' }).arrayBuffer()); let binary = '';
      for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(binary);
    })()` });
    if (fieldMotion.exceptionDetails) throw new Error(JSON.stringify(fieldMotion.exceptionDetails));
    fs.writeFileSync(path.join(root, 'vfx/previews/quality-fields.webm'), Buffer.from(fieldMotion.result.value, 'base64'));
    const stress = await call('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const { game: g, renderer: r } = globalThis.__app; g.world.clear(); g.run.build = { ninja: 1, wind: 1, fire: 1, ice: 1, electric: 1, tornado: 1, inferno: 1, freeze: 1, conduit: 1 }; g.aim = { x: 0, y: 96 };
      for (let i = 0; i < 42; i++) { const x = 45 + i % 7 * 50, y = 135 + Math.floor(i / 7) * 58; g.world.create({ position: { x, y }, collider: { radius: 21 }, balloon: { type: 'coral', color: i % 2 ? '#839A78' : '#CB6750', hp: 2, maxHp: 3, phase: i, baseX: x }, ...(i % 3 === 0 ? { status: { frost: 1, frozen: 0.6, burn: 1 } } : {}) }); }
      for (let i = 0; i < 4; i++) g.world.create({ position: { x: 75 + i % 2 * 235, y: 250 + Math.floor(i / 2) * 140 }, field: { kind: i % 2 ? 'inferno' : 'tornado', radius: 60, age: 0.6, life: 1.4, total: 2 } });
      for (let i = 0; i < 80; i++) g.world.create({ position: { x: 35 + i % 10 * 35, y: 130 + Math.floor(i / 10) * 46 }, velocity: { x: 45, y: -900 }, collider: { radius: 6 }, projectile: { age: i * 0.07 }, appearance: { build: { ...g.run.build }, phase: i } });
      for (let i = 0; i < 24; i++) g.world.create({ position: { x: 50 + i % 6 * 58, y: 150 + Math.floor(i / 6) * 85 }, pulse: { kind: ['fire', 'ice', 'wind', 'electric'][i % 4], radius: 28, life: 0.29, total: 0.45, color: '#E8CB7E' } });
      const times = [], intervals = []; let previous;
      for (let i = 0; i < 45; i++) {
        const timestamp = await new Promise(resolve => requestAnimationFrame(resolve));
        if (previous !== undefined) intervals.push(timestamp - previous); previous = timestamp;
        r.time = i / 60; const start = performance.now(); r.draw(g); times.push(performance.now() - start);
      }
      const sorted = times.slice(10).sort((a, b) => a - b);
      if (!r.vfxDense || g.world.query('field').length !== 4) throw new Error('Dense VFX fallback did not engage');
      return { environment: 'Windows headless Chromium --disable-gpu, 430x920, DPR2; 45 requestAnimationFrame samples, first10 discarded; not mobile FPS', meanDrawMs: +(sorted.reduce((a,b) => a+b,0) / sorted.length).toFixed(2), p95DrawMs: +sorted[Math.floor(sorted.length * 0.95)].toFixed(2), meanFrameIntervalMs: +(intervals.slice(10).reduce((a,b) => a+b,0) / intervals.slice(10).length).toFixed(2), balloons: 42, projectiles: 80, fields: 4, pulses: 24, denseFallback: r.vfxDense };
    })()` });
    if (stress.exceptionDetails) throw new Error(JSON.stringify(stress.exceptionDetails));
    fs.writeFileSync(path.join(root, 'vfx/previews/quality-report.json'), JSON.stringify(stress.result.value, null, 2) + '\n');
    const crowded = await call('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(root, 'vfx/previews/quality-stress.png'), Buffer.from(crowded.data, 'base64'));
    await designShot('pause-difficulty', `(() => {
      const { game: g, renderer: r } = globalThis.__app; g.mode = 'running'; g.pause(); r.draw(g); return true;
    })()`);
    const difficultyPoint = await call('Runtime.evaluate', { returnByValue: true, expression: `(() => {
      const r = globalThis.__app.renderer, a = r.actions.find(a => a.action === 'difficulty:companion');
      return { x: (a.x + a.w / 2) * r.scale + r.offsetX, y: (a.y + a.h / 2) * r.scale + r.offsetY };
    })()` });
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', ...difficultyPoint.result.value, button: 'left', clickCount: 1 });
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', ...difficultyPoint.result.value, button: 'left', clickCount: 1 });
    await designShot('pause-companion', `(() => {
      const { game: g, renderer: r } = globalThis.__app;
      if (g.difficultyId !== 'companion' || g.mode !== 'paused') throw new Error('Pause difficulty control failed');
      if (!g.world.query('balloon').every(([, e]) => e.collider.radius === 27)) throw new Error('Existing balloon difficulty did not update');
      r.draw(g); return true;
    })()`);
    await call('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 2, mobile: true });
    await wait(100);
    await designShot('pause-small-screen', `(() => { const { game: g, renderer: r } = globalThis.__app; r.draw(g); return true; })()`);
    await designShot('upgrade-small-screen', `(() => { const { game: g, renderer: r } = globalThis.__app; g.upgradeDetail = null; g.mode = 'upgrade'; g.run.choices = ['firestorm', 'glass', 'seed']; r.draw(g); return true; })()`);
    const devices=[];
    for(const [name,width,height,top,bottom]of [['iphone-full-pull',390,844,54,34],['ipad-portrait',768,1024,56,20],['ipad-large',1024,1366,56,20],['ipad-landscape',1180,820,48,20],['ipad-split',507,1024,56,20]]){
      // Windows software compositing stalls above five million backing pixels.
      // Layout/input are still tested at the true CSS device size; large iPad
      // visual captures use DPR1, while the smaller devices retain DPR2.
      await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:width>=1000?1:2,mobile:true});await wait(100);
      await designShot(name,`(()=>{const {game:g,renderer:r}=globalThis.__app;document.documentElement.style.setProperty('--safe-top','${top}px');document.documentElement.style.setProperty('--safe-bottom','${bottom}px');dispatchEvent(new Event('resize'));g.reset();g.suspended=true;g.beginAim(195,g.layout.slingY);g.moveAim(195,g.layout.slingY+64/r.scale);r.draw(g);if(g.pullStrength()<.999)throw new Error('Physical full pull failed');return true;})()`);
      const layout=await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const {game:g,renderer:r}=globalThis.__app;return{name:'${name}',width:r.info.width,height:r.info.height,logicalHeight:r.height,fullPullPx:96/r.pullGain*r.scale,bottomClearancePx:r.info.height-(r.offsetY+(g.layout.slingY+96/r.pullGain)*r.scale)};})()`});devices.push(layout.result.value);
      if(width>=500)await designShot(name+'-cards',`(()=>{const {game:g,renderer:r}=globalThis.__app;g.aim=null;g.mode='upgrade';g.run.choices=['firestorm','glass','seed'];r.draw(g);return true;})()`);
    }
    // Actual captured browser pointer sequence, not a direct call to the game.
    await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    const touch=await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const {game:g,renderer:r}=globalThis.__app;g.reset();g.suspended=true;r.draw(g);return{x:195*r.scale+r.offsetX,y:g.layout.slingY*r.scale+r.offsetY};})()`});
    const p=touch.result.value;
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y}]});
    await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x,y:p.y+64}]});
    const charged=await call('Runtime.evaluate',{returnByValue:true,expression:'globalThis.__app.game.pullStrength()'});
    if(charged.result.value<.999)throw new Error('Captured touch lost full charge');
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const fired=await call('Runtime.evaluate',{returnByValue:true,expression:'globalThis.__app.game.run.shots'});
    if(fired.result.value!==1)throw new Error('Captured touch did not fire exactly once');
    fs.writeFileSync(path.join(root,'vfx/previews/device-report.json'),JSON.stringify({devices,touchCharge:charged.result.value,touchShots:fired.result.value},null,2)+'\n');
    if (errors.length) throw new Error('Browser errors: ' + errors.join(', '));
    console.log(JSON.stringify({ screenshot: target, bossScreenshot: bossTarget, motionPreview: motionTarget, designShots, ...result.result.value, ...audioCheck.result.value, browserErrors: errors.length }));
    await call('Browser.close').catch(() => {});
  } finally {
    if (socket) socket.close();
    child.kill(); server.close();
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });

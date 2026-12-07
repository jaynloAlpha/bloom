const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { bundle } = require('../tools/preview');
const { start } = require('../src/main');
const config = require('../src/config/game');
function mockCanvas() {
  const context = new Proxy({}, { get(target, key) { return key in target ? target[key] : () => {}; } });
  return { width: 0, height: 0, getContext: () => context };
}
test('入口从开始、瞄准、升级到后台恢复，触点与渲染一致', () => {
  let handlers, nextFrame;
  const canvas = mockCanvas();
  const app = start({ canvas, size: () => ({ width: 390, height: 844, top: 0, bottom: 0, dpr: 2 }), bind: h => { handlers = h; }, frame: f => { nextFrame = f; }, readRecord: () => 0, saveRecord() {}, haptic() {} });
  const rail=app.renderer.actions.find(a=>a.action==='home-lottery');handlers.down(rail.x+20,rail.y+20,8);assert.equal(app.renderer.homePressed,'home-lottery');handlers.move(380,800,8);handlers.up(380,800,8);assert.equal(app.game.homePanel,null);assert.equal(app.renderer.homePressed,null);
  assert.equal(app.game.mode, 'ready');const begin=app.renderer.actions.find(a=>a.action==='start');handlers.down(begin.x+begin.w/2,begin.y+begin.h/2,1);assert.equal(app.renderer.homePressed,'start');assert.equal(app.game.mode,'ready');handlers.up(begin.x+begin.w/2,begin.y+begin.h/2,1);assert.equal(app.game.mode,'running');
  const sx = config.sling.x, sy = config.sling.y, pullY = sy + config.sling.maxPull;
  handlers.down(sx, sy, 1); handlers.move(sx, pullY, 2); assert.equal(app.game.aim.y, 0);
  handlers.move(sx, pullY, 1); handlers.up(sx, pullY, 1); assert.equal(app.game.run.shots, 1);
  handlers.hide(); assert.equal(app.game.suspended, true); handlers.show(); nextFrame(1000); nextFrame(1016);
  assert.ok(app.game.run.time > 0); handlers.resize(); assert.equal(canvas.width, 780);
  app.game.run.pending = 1; require('../src/game/progression').offer(app.game); app.renderer.draw(app.game);
  const details = app.renderer.actions.find(a => a.action.startsWith('detail:'));
  handlers.down(details.x + details.w / 2, details.y + details.h / 2, 3);
  assert.equal(app.game.mode, 'upgrade'); assert.ok(app.game.upgradeDetail); assert.equal(Object.keys(app.game.run.build).length, 0);
  const back = app.renderer.actions.find(a => a.action === 'detail-close');
  handlers.down(back.x + back.w / 2, back.y + back.h / 2, 4);
  assert.equal(app.game.upgradeDetail, null); assert.equal(app.game.mode, 'upgrade');
  handlers.down(195, 344, 3); assert.equal(app.game.mode, 'upgrade'); assert.ok(app.game.upgradeSelection);
  for (let i = 0; i < 9; i++) app.game.update(0.05);
  assert.equal(app.game.mode, 'running'); assert.equal(Object.keys(app.game.run.build).length, 1);
});
test('浏览器预览 bundle 可执行，首帧无外部依赖', () => {
  const canvas = mockCanvas(); canvas.addEventListener = () => {};
  const document = { querySelector: () => canvas, addEventListener() {} };
  const sandbox={ document, innerWidth: 390, innerHeight: 844, devicePixelRatio: 1, requestAnimationFrame() {}, addEventListener() {}, localStorage: { getItem: () => null } };
  vm.runInNewContext(bundle(), sandbox);
  assert.equal(canvas.width, 390);
  sandbox.getComputedStyle=()=>({getPropertyValue:name=>({'--safe-top':'47px','--safe-bottom':'34px','--safe-left':'34px','--safe-right':'0px'}[name])});
  vm.runInNewContext(bundle(),sandbox);
  assert.equal(sandbox.__app.renderer.info.left,34);assert.equal(sandbox.__app.renderer.offsetY,47);
});

test('手机和平板满拉只移动64物理像素，取消或改变窗口不误发射', () => {
  let handlers, size;
  const app = start({ canvas: mockCanvas(), bind: h => { handlers = h; }, frame() {}, readRecord: () => 0, saveRecord() {}, haptic() {},
    size: () => size || { width: 390, height: 844, top: 54, bottom: 34, dpr: 2 } });
  for (const [width,height,top,bottom] of [[390,844,54,34],[768,1024,56,20],[1024,1366,56,20],[1180,820,48,20],[507,1024,56,20]]) {
    size={width,height,top,bottom,dpr:2}; handlers.resize(); app.game.reset(); app.renderer.draw(app.game);
    const r=app.renderer,g=app.game,x=195*r.scale+r.offsetX,y=g.layout.slingY*r.scale+r.offsetY;
    handlers.down(x,y,1);handlers.move(x,y+64,1);
    assert.ok(g.pullStrength()>0.999); assert.ok(height-(y+64)>85,'full pull stays away from the home indicator');
    const before=g.run.shots;handlers.cancel();handlers.up(x,y+64,1);assert.equal(g.run.shots,before);
    handlers.down(x,y,1);handlers.move(x,y+64,1);handlers.up(x,y+64,1);assert.equal(g.run.shots,before+1);
    g.run.cooldown=0;handlers.down(x,y,1);handlers.resize();assert.equal(g.aim,null);assert.equal(handlers.pointer(),null);
  }
});

test('微信安全区换算窗口原点，失效胶囊或异常安全区不污染布局', () => {
  const old=global.wx; let info,menu={};
  try {
    global.wx={createCanvas:mockCanvas,getWindowInfo:()=>info,getMenuButtonBoundingClientRect:()=>menu};
    const platform=require('../src/platform/wechat').createWechatPlatform();
    info={windowWidth:768,windowHeight:960,pixelRatio:2,screenTop:64,safeArea:{top:88,bottom:1004,left:0,right:768}};
    menu={bottom:48};assert.deepEqual(platform.size(),{width:768,height:960,dpr:2,top:56,bottom:20,left:0,right:0});
    info={windowWidth:720,windowHeight:744,pixelRatio:2,screenLeft:200,screenTop:80,safeArea:{left:218,right:904,top:104,bottom:800}};
    assert.deepEqual(platform.size(),{width:720,height:744,dpr:2,top:56,bottom:24,left:18,right:16});
    menu={bottom:NaN};info={windowWidth:390,windowHeight:844,pixelRatio:3,safeArea:{top:NaN,bottom:Infinity}};
    assert.equal(platform.size().top,0);assert.equal(platform.size().bottom,0);
    info.safeArea={top:9999,bottom:-9999};menu={bottom:9999};const size=platform.size();
    assert.ok(size.top<=844*.2&&size.bottom<=844*.15);
  } finally { global.wx=old; }
});

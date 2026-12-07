const test=require('node:test'),assert=require('node:assert/strict');
const {viewport,windowInsets}=require('../src/core/viewport');
test('2020–2026主流机型矩阵：竖屏/横屏/折叠/分屏铺满高度，菜单与手动拉弓命中一致',()=>{
  const report=require('../tools/devices/check-layout').checkLayout();
  assert.ok(report.models>500);assert.ok(report.cases>90);assert.equal(report.passed,true);
});
test('宽度跨过500不会突然缩小，iPad可用高度放大26.7%，小手机保持原有比例',()=>{
  const left=viewport({width:499,height:820,top:48,bottom:20}),right=viewport({width:500,height:820,top:48,bottom:20});
  assert.ok(Math.abs(right.scale-left.scale)<.003);
  const ipad=viewport({width:820,height:1180,top:56,bottom:20});
  assert.ok(Math.abs(ipad.scale/((1180-76)/760)-760/600)<1e-10);
  assert.equal(ipad.logicalHeight,600);assert.equal(ipad.stageHeight,1104);
  assert.equal(viewport({width:390,height:844}).scale,1);
});
test('悬浮窗安全区按双轴窗口原点相交，窗口内胶囊另行处理',()=>{
  assert.deepEqual(windowInsets({screenLeft:200,screenTop:80,safeArea:{left:218,right:904,top:104,bottom:800}},720,744),{left:18,right:16,top:24,bottom:24});
  assert.deepEqual(windowInsets({screenLeft:200,screenTop:80,safeArea:{left:0,right:1366,top:24,bottom:1004}},720,744),{left:0,right:0,top:0,bottom:0});
  for(const info of [{},{safeArea:{top:NaN,right:Infinity}},{screenTop:NaN,screenLeft:Infinity}])assert.deepEqual(windowInsets(info,390,844),{left:0,right:0,top:0,bottom:0});
});
test('异常窗口与高分屏不出现NaN/无限尺寸，4K窗口也受像素预算约束',()=>{
  for(const info of [{width:NaN,height:Infinity,dpr:0},{width:-1,height:0,top:Infinity},{width:3840,height:2160,dpr:4}]){
    const v=viewport(info);for(const key of ['scale','logicalHeight','width','height','dpr','pullGain'])assert.ok(Number.isFinite(v[key])&&v[key]>0,key);
    assert.ok(v.width*v.height*v.dpr*v.dpr<=1600000.01);
  }
});

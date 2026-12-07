'use strict';
// The platform selects the engine before business JS starts. Configuration is
// a request; only GameGlobal's documented flag confirms the active runtime.
function runtimeMode(platform,gameGlobal){
  if(platform==='browser')return {id:'browser',label:'浏览器预览'};
  if(gameGlobal?.isIOSHighPerformanceMode===true)return {id:'ios-high-performance',label:'iOS 高性能'};
  if(platform==='ios')return {id:'ios-normal',label:'iOS 普通模式'};
  if(platform==='android')return {id:'android',label:'Android'};
  if(platform==='devtools')return {id:'devtools',label:'微信开发者工具'};
  return {id:'wechat',label:'微信普通模式'};
}
module.exports={runtimeMode};

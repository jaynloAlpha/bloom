// 构建模式开关，默认 auto。
// auto 时按微信运行环境自动判定：
//   develop（开发者工具）→ dev
//   trial（体验版）      → dev（家人测试时也能拿到日志）
//   release（正式版）    → release
// tools/build.js 会把它覆盖成 'dev' 或 'release' 生成 dist 产物。
module.exports = { mode: 'auto' };

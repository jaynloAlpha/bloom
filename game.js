// 微信小游戏入口。核心逻辑不直接依赖 wx，便于本地验证。
const { start } = require('./src/main');
const { createWechatPlatform } = require('./src/platform/wechat');
start(createWechatPlatform());
# iOS 高性能模式接入（2026-10-27）

依据[微信官方《高性能模式》](https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-high-performance.html)，本工程在 `game.json` 设置 `iOSHighPerformance: true`。这会请求平台在符合条件的环境自动使用该引擎，不是运行中切换引擎的 API。官方说明需要微信 ≥ 8.0.18、iOS ≥ 14；其他环境继续兼容普通模式。

## 平台开通与验收

运营者需在微信公众平台「首页游戏能力地图 → 研发能力 → 生产提效包 → 开通高性能模式」开通。本次代码改动不能确认、更改或代替后台开通状态。最低 iOS 版本也在该页面配置，工程没有虚构对应的 game.json 字段。

重新运行 `npm run release`，从 `dist/release` 的 `balloon-build-release` 工程预览/上传。用 iPhone 扫码后，暂停 → 游玩设置 → 运行信息查看「运行模式」；实际进入时显示「iOS 高性能」，否则显示「iOS 普通模式」。微信调试面板也可交叉核实。浏览器预览和开发者工具不代表真机状态。

状态只读取官方 `GameGlobal.isIOSHighPerformanceMode === true`，不会依据版本号、配置开关或设备型号推断成功。启动日志记录运行模式，无新增网络上报。普通模式、Android、浏览器都保留现有渲染与帧预算策略；没有因为声明高性能就提高像素比或强制更高帧率。

平台可能缓存曾打开的普通模式版本。先核实后台开关、当前预览版本及实际运行标记；不要自动清除用户数据。本游戏金币、收藏和养成都保存在本地，删除小游戏有丢失本地进度的风险。

## 严格模式和兼容

`tools/strict-runtime.js` 在开发/发布构建时给所有运行 `.js` 加严格模式，覆盖主入口、业务模块、生成配置和分包入口；压缩后再次验证。预览打包器同样在严格模式下运行。`release:check` 拒绝未声明高性能模式或缺少严格模式的包，避免后续发布漏配。

当前使用 Canvas 2D、PNG 图集、WebAudio/InnerAudio，没有使用官方列出的不支持接口 GameServerManager、RecorderManager、VideoDecoder，也未新增纹理格式或 WebGL 专属设置。已有真机安全区、资源按需加载与内存回收策略继续适用。

检查命令：`node --test tests/runtime-mode.test.js tests/release-preparation.test.js`、`npm test`、`npm run release`、`npm run release:equivalence`、`npm run release:check`。浏览器测试验证兼容与业务一致性，实际模式和帧率仍需微信 iOS 真机验收。

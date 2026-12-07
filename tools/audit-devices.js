const fs=require('node:fs'),path=require('node:path');
const {groups,profiles,reviewedAt}=require('./devices/catalog');
const report=require('./devices/check-layout').checkLayout();
const root=path.resolve(__dirname,'..');
fs.writeFileSync(path.join(root,'docs/device-layout-results.json'),JSON.stringify(report,null,2)+'\n');
const lines=[`# 手机和平板适配清单（${reviewedAt}）`,'',
  `本轮列出 ${report.models} 个主流型号，${report.brands} 个品牌/子品牌，覆盖 2020–2026 年已发布设备中的主要系列。不是全球全部 SKU，也不代表已对每台机器做过真机测试。Wi-Fi/蜂窝、存储、颜色、运营商版本不重复计数。`,'',
  '运行时不读取机型白名单，按微信实际窗口、安全区和胶囊位置布局。未列出的型号同样走自适应路径。安卓系统显示缩放、导航方式、微信版本会改变逻辑窗口，不能从面板分辨率直接推导固定的游戏尺寸。折叠机外屏/内屏、分屏/悬浮窗都重新计算布局，改变窗口会取消未完成手势，避免误射。','',
  '## 本轮修复','',
  '- 取消宽度达到 500 后强制保留 760 逻辑高度的缩小规则，统一使用经过完整排版验证的 600 最小逻辑高度。典型 iPad 主体放大 26.7%，游戏场景从顶部可用边缘铺到底部安全区。',
  '- 采用等比缩放，角色不拉长，碰撞和触摸坐标同步。不画外围幕帘，宽屏两侧及安全区等剩余空间一律黑色，不裁切游戏区域。竖屏小游戏的横屏回归也遵循完整场地可见，不强行拉伸成横版。',
  '- 安全区按窗口原点相交处理（宿主提供横向原点时同时换算）；仍保留系统胶囊和底部手势区。',
  '- 画布背板继续受约 160 万像素预算约束，放大布局不会按平板面板像素无上限渲染。自动拉弓默认关闭。','',
  '## 验证范围与边界','',
  `自动检查 ${report.profiles} 种窗口、${report.cases} 个竖横屏案例、${report.states} 个界面状态（首页、战斗、暂停、三选一）：纵向覆盖、居中、安全区、菜单可见、按钮触点、手动满拉、背板预算。结果见 [device-layout-results.json](device-layout-results.json)。`,
  '真实 Chromium 画布截图与绘制检查另见 device-browser-results.json；这两种检查均不能证明某台手机的微信基础库、GPU、发热、帧率已通过真机测试。机型清单是适配目标与回归归组，状态为“窗口模拟通过，真机待验”。未计算市场份额，不能将型号数解释为用户覆盖率。',
  '苹果 profile 是全屏默认逻辑尺寸的回归基准，实际使用仍扣除微信窗口安全区；安卓 profile 是覆盖范围而非逐型号 DPI。2026 年仅收入官网已列明的型号，未发布机型不猜测。','',
  '## 型号清单','',
  '| 品牌 | 系列 | 型号（逐项列出） | 回归窗口组 | 官方查询来源 |','|---|---|---|---|---|'];
for(const g of groups)lines.push(`| ${g.brand} | ${g.series} | ${g.models.join('、')} | ${g.profiles.join(' / ')} | ${g.sources.map((url,i)=>`[来源${i+1}](${url})`).join(' ')} |`);
lines.push('','## 测试窗口（逻辑 px，不是面板 px）','','| 标识 | 宽×高 | 顶/底安全预留 | 类别 |','|---|---|---|---|');
for(const p of profiles)lines.push(`| ${p.id} | ${p.width}×${p.height} | ${p.top}/${p.bottom} | ${p.kind} |`);
lines.push('','每个窗口另跑横屏。补充横向安全边距、不同 DPR、无效安全区、跨 500px 连续性、4K 背板预算的独立测试。安卓 profile 并不保证等同于表中每台手机的出厂逻辑分辨率。','',
  '## 复现','','```powershell','node --test tests/device-layout.test.js tests/runtime.test.js tests/visuals.test.js','node tools/audit-devices.js','node tools/capture-fx.js --devices-only','node tools/build.js dev','node tools/build.js release','```','',
  '真机优先顺序：用户反馈的 iPad → iPhone SE / 刘海 / 灵动岛大屏 → 低端安卓（三键导航）→ 主流安卓（手势导航）→ 安卓折叠内外屏 → iPad 分屏/悬浮窗。验收拉弓不触发系统手势、胶囊不挡暂停、手牌不盖弹弓、旋转/展开后触点不错位，另记录微信版本与性能。','');
fs.writeFileSync(path.join(root,'docs/DEVICE-COMPATIBILITY.md'),lines.join('\n'));
console.log(JSON.stringify({...report,results:undefined}));

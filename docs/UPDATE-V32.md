# v31–v32 更新与验收

## 结算演出与技能素材

胜利：疲惫谢幕 → 奖杯砸下 → 奖杯咬手套 → 角色抢回奖杯 → 跳舞落地 → 举杯循环。失败：泄气摊平 → 被小气球偷笑 → 不服气挣扎 → 扎紧漏气尾巴 → 重新鼓起 → 举弓准备再来。各16帧独立生成图集，先播前12帧叙事，再循环末4帧；演出后显示分项金币与战绩，支持跳过、回主界面、重新开始。暂停/后台冻结，渲染不修改战斗或重复发钱。源码 `src/render/result-theatre.js`，导入 `node tools/prepare-results-v32.js`。源图和生成提示摘要保存在 `vfx/sources/results-v32/` 与 `docs/art/generated-*-v32.json`，使用内置 image_gen。

15 位 Boss 各有16格技能/机关绘画图集，三行独立动作、末行独立可交互机关。发招按 encounter 预警、真实 lastAttack、nextBeat、收招时钟选帧；机关跟随真实实体和碰撞位置，波体仍可击碎。撤去旧 Canvas 技能道具画法，只保留血量、读条、危险范围等 UI 标记。未做运行时光流或谎称真机帧率提升。导入 `node tools/prepare-boss-skills-v32.js`，映射 `src/config/boss-skill-art.js`，播放器 `src/render/boss-skill-player.js`。只预取当前/下一位，退休图集释放。

## 金币与箱子

| 难度 | 每次掉币 | 掉币上限 | 通关奖 | 基础满额总计 |
| --- | ---: | ---: | ---: | ---: |
| 陪伴 | 4 | 240 | 120 | 360 |
| 悠闲 | 5 | 300 | 150 | 450 |
| 标准 | 6 | 360 | 240 | 600 |
| 挑战 | 7 | 480 | 330 | 810 |
| 狂欢 | 8 | 600 | 450 | 1050 |

掉落基础概率仍12%，遗物/养成可修改。失败保留已捡金币，无通关奖；结算幂等。本局中途调低难度后，后续掉落与通关奖沿用本局最低档；已获得金币不倒扣。该表是理论满额收益，不是真人通过率。

箱子常价900；60%收藏、15%金币（600/900/1350，条件权重50/40/10）、15%再来一箱、10%七折券。收藏内部四档权重40/34/20/6（游戏不打印品质称谓），最高档基础单箱概率3.6%，原为0.44%。重复收藏按材质档返600/750/1050/1500币。

连续4箱没获得新收藏，第5箱从未拥有池按原权重重新抽取；全收藏时保底900金币。奖池显示基础概率并说明保底的条件变化。券不过期，一次抵270金币，不叠加；箱子、券、钱随扣箱同一事务即时入账，重启续播或收下不再授奖。不自动连续开免费箱；玩家可随时离开，不用倒计时或近失奖制造紧迫感。存档新增 `chestCoupons/chestMisses`，旧票迁移和旧待领奖事务保留。

## 删除构筑与局外养成

三选一的已选格子点击显示红×，再点×移除该组及依赖，沿用真实 `loadout.remove` 退回属性、清除相关职业状态。按用户最新要求，去掉底部整块删除教学说明，留给玩家探索。未消耗选择/重抽/精修券，仍有效候选原地保留；失效前置补候选，“替换xxx”元数据同步重算。确认选择动画期间不可删除。历史投入次数不回退，不凭删除重新刷稀有机会。

新增磁铁、放大镜、聚宝袋、背水火柴、小鬼借据，共13遗物；收藏池共23件。金币购点价格100+40×已购，36点上限；六项属性上限与数值在 `src/config/training.js`。分配/重置免费且不退购买金币；当前暂停局保持快照，下次开局生效。

字体小字使用系统无衬线，标题保留复古字体；法规正文支持滚动。个人运营身份/联系信息用户暂不提供，隐私政策指向微信展示主体和反馈投诉路径，后续补充，不虚构联系方式。

## 发布预算

原图留存。大图集按格独立量化，但仍要求与原图对比 PSNR≥32、alpha RMSE≤4、透明漏像素0，不降低质量门槛。

本轮用户另行授权减少小怪待机冗余：festival1/2/3 的24种气球每种保留原第0/2帧（逻辑索引映射0/0/2/2），保留每个原画RGBA及原比例、枢轴、动作周期和判定；不删角色，不减 Boss 和技能帧。重排脚本逐行校验原像素，`frameWidth/frameHeight` 保持原 sourceScale。源图与制作大目录不进产物。重排命令 `node tools/prepare-balloon-cels-v32.js`，报告 `docs/art/balloon-cels-v32.json`。

## 验证入口

`npm test`；`node tools/audit-economy.js`；`npm run release`；`npm run release:equivalence`；`node tools/capture-fx.js --package-only --v31-only`；`node tools/capture-fx.js --package-only --v32-only`；`npm run qa:bosses`；`node tools/capture-fx.js --package-only --treasure-only`；`npm run release:check`。

视觉报告/录屏保存在 docs 的 QA JSON 和 `vfx/previews/v32-*`。头部高性能声明按 [微信官方高性能文档](https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-high-performance.html)，后台开通与实际 iOS 引擎仍需真机核实，详见 `IOS-HIGH-PERFORMANCE.md`。

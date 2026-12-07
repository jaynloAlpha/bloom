# Boss v30 实现验证

## 本轮结果

- 自动测试：388 项通过。
- 完整通关模拟：52 局，均使用真实选择、掉落、Boss、生命与手牌；预期死亡照常计入失败，没有补血或取消死亡。没有异常、进度停滞、时钟停滞、Boss 逃逸或计时耗尽。
- 幼儿短拉：12/12 通关，关闭自动拉弓；随机和最差选卡各 6 局，随机使用主动牌。
- 狂欢主动破招/贪心构筑：15/20 通关（75%），95% Wilson 区间约 53.1%–88.8%。这不是全局最优策略或真人胜率；仍高于原先约 50% 的调校目标，不能宣布该目标已达成。
- 机器人自动瞄准与持续追踪目标比真人操作稳定，最终难度须结合微信真机操作校准。没有按样本结果动态调节局内血量，也没有为凑 50% 修改胜负。

## 五档探索样本

| 难度 | 选卡策略 | 完整通关 |
| --- | --- | --- |
| carnival | greedy | 1/2 |
| carnival | random | 0/2 |
| challenge | greedy | 2/2 |
| challenge | random | 0/2 |
| companion | greedy | 2/2 |
| companion | random | 2/2 |
| relaxed | greedy | 2/2 |
| relaxed | random | 2/2 |
| standard | greedy | 2/2 |
| standard | random | 2/2 |

每组仅两局，不能据此推断稳定的人群胜率。幼儿与最高档另有上面的独立样本。

## 表现、兼容与发布

- 真实压缩发布包：15 位 Boss × 预警/攻击/第二阶段 = 45 张截图，3 段实时更新录像，无浏览器异常。
- 复用原画关键帧，新增独立机关、开壳内锅、压力表、轨道、场景碎片和击破反馈；没有增加大图集、CDN 或视频播放依赖。
- 源码/压缩版：3 个常规样本及 30 个 Boss 双种子对照通过。半血覆盖夹具会固定调低生命以覆盖阶段，不用于通过率统计。
- 软件 Canvas 压测：更新 P95 0.50 ms，绘制 P95 11.50 ms；追踪弹峰值 12。这是无头桌面浏览器计时，不代表 iPhone/iPad FPS。游戏内原有 FPS、CPU、慢帧、实体及追踪数量收集保留。
- 388 项测试亦覆盖手机/平板绘制、暂停、随机数不变、伤害共享、护航、部件持久破坏和发出后不随收招消失。
- 发布主包 1.131 MiB，总包 29.855 MiB，36 个分包、314 个运行文件；预算未放宽。
- 仅从 dist/release 的 balloon-build-release 工程上传。本次没有上传、设置体验版或发布。

## 证据

- docs/boss-v30-final-child.json
- docs/boss-v30-final-highest.json
- docs/boss-v30-final-matrix.json
- docs/boss-encounters-visual-qa.json
- docs/release-equivalence.json
- docs/package-release-audit.json
- vfx/previews/boss-v30-*.jpg / *.webm

较早的 campaign-audit / highest-audit / highest-final 等报告为历史调校样本，不能混作本次样本。最终三份模拟报告来自同一个战斗逻辑冻结点；之后仅替换椭圆的绘制方式以兼容 Canvas，并清理文件末尾空白，模拟逻辑未改变。

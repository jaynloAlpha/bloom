# 编码与配置框架

## 为什么使用轻量 ECS

气球、弹丸、碎屑都有位置与生命周期，属性组合也会持续增加。实体使用 ID，组件保存纯数据，系统按组件组合处理行为；技能修改玩家属性和弹丸生成参数，不需要为每种 build 建子类。

当前使用 Map 和对象实现，几十个气球加受上限约束的弹丸和粒子，方便调试和在微信直接运行。查询会创建快照数组，不属于面向数万实体的高性能 archetype ECS。性能瓶颈出现后，先通过真机分析确认，再考虑对象池、缓存查询、空间分区或 typed arrays。

界面、微信 API、存储和游戏状态机保留在 ECS 外。单局资源存在 `game.run`；不会为了统一形式把所有东西做成实体。

## 组件约定

| 组件 | 数据 | 消费系统 |
| --- | --- | --- |
| position | x, y；逻辑像素 | 移动、碰撞、渲染 |
| velocity | x, y；像素/秒 | 弹丸、粒子移动 |
| collider | radius | 连续碰撞 |
| balloon | type, hp, maxHp, xp, color, baseX, phase | 漂浮、伤害、漏球、渲染 |
| projectile | damage, charge, remaining, bounce, blast, hit:Set, age | 弹道、碰撞、破盾、清理 |
| boss | hp, maxHp, phase, phaseTime, turn, shield, age | 导演、技能、伤害、渲染 |
| particle | life, total, color, radius | 特效、清理 |
| appearance | build 快照, phase | 弹丸卫星、轨道与尾迹 |
| pulse | radius, color, life, total | 命中及爆破波纹、清理 |

实体删除立即生效；查询返回快照。遍历中的伤害结算需再次检查实体是否存在，避免爆破先销毁目标后重复得分。实体 ID 在同一个 World 中不复用。

## 每个固定逻辑步

1. 更新单局时间与发射冷却。
2. 气球下降、左右漂浮、压线扣机会；机会归零立即失败。
3. 弹丸重力与移动，线段与圆求交，交点排序，穿透依飞行顺序结算。
4. 处理命中伤害和爆破范围伤害，销毁气球，累计积分与经验，生成受上限约束的碎屑、波纹和经验光点。
5. 清理粒子、波纹与经验反馈。
6. 有待选强化时进入升级界面；否则导演按游戏时钟补充编队、预警与生成 Boss。清空屏幕不结束游戏。

逻辑采用 1/120 秒固定步长，每帧最多接受 0.05 秒输入；切后台不会补算离线时间。渲染跟随屏幕刷新。重力使用半隐式 Euler，轨迹预览使用解析抛物线，存在小于数像素的离散误差；散射侧弹道和反弹后轨迹不在预览内。

## 状态流

```text
ready → running → upgrade → running
           ↕          ↳ 连续升级时逐个选择
         paused
           ↓
          lost → running（重开）
          won → running（继续无尽，保留本局）
```

后台 `suspended` 是独立标记，保留进入后台前的选择界面或手动暂停状态。所有中断都会取消拖拽。输入只追踪一个触点，坐标先经过安全区及等比缩放逆变换。

`config/difficulties.js` 统一定义五档反应与操作压力。只有暂停状态允许 `Game.setDifficulty` 修改；现存气球立即换用落速与半径，保持相对防线进度，不删除超出新上限的目标；Boss保留血量比例，后续节奏按当前档位消费。浏览器/微信适配层读写本机难度设置，失败时安全回退。`pullStrength` 统一短拉辅助、装填视觉与声音；工厂和预测弹道采用同一个助力上限。

Boss逻辑使用通用 `boss` 组件；`kind: masked-capybara` 标识首位角色。`maskLift` 由固定步驱动，技能预兆先摘面具，防御由绘制层表现双手举面具。身体命中与面具装饰分离；裂纹、破盾碎片和眩晕均取自真实战斗状态。

## Build 规则

- 只在发射时将玩家当前属性快照写入弹丸；选择强化后，已飞出的弹丸保持原有属性，下一次发射生效。
- 每颗弹丸最多命中同一个气球一次；穿透次数指额外可命中的气球数。
- 范围伤害在直接命中位置触发，伤害等于该弹丸伤害；范围伤害不递归引爆，不消耗额外穿透次数。穿透弹多次直接命中时，可多次触发范围伤害。
- 常规多弹卡最多三发；玻璃誓约、种子精灵、节拍双响和千刃追加完整伤害伴射，整次受80弹丸预算限制。职业不再附带减伤/慢射；直射银针取消重力，预测弹道同步。
- 经验牌只出现一次，增加四分之一经验；经验保留小数，界面经验条按比例显示。种子用击破计数孵化伴射精灵，不修改伤害。护符防漏状态与修复计数由 run 保存，重开清空。
- 升级门槛和经验条共用progression.threshold：前四次仍为6/10/14/18经验，此后加入`1.25 × max(0, level − 4)²`的二次增长项，最终向上取整。经验奖励及加成保持，溢出按新等级门槛继续结算并排队选卡；不按经过时间或清场速度涨价。参数在config/game.js，固定奖励供给对照可用tools/audit-progression.js复核，数据见docs/progression-balance.json。
- 新的深度规则见`docs/BUILD-SPEC.md`：`build-depth`给17项已有牌附加31条行为升阶，`build-ranks`统一增量属性、显示与回退，`build-mastery`限制整次发射的新增派生；六个ports只描述真实状态/事件接口，不覆盖旧计时。`loadout.capacity`按Boss击败数计算8→14位，每局最多3项三阶，替换保护跨位置前置。
- `config/build-cards.js` 联合build-branches/build-surprises/build-expansion定义87项候选的属性、短说明、机制、标签、前置与互斥；`upgrades.js` 保留统一入口。`game/build.js` 计算发射属性、精灵成长、选择次数/必需与任选前置合法性与最多18%的亲和权重提升。抽卡按权重无放回抽取，排除满阶、互斥与不满足前置项目；卡池不足三个时显示剩余项，耗尽时转换为主动牌补给。
- `game/elements.js` 分离直接能力入口与状态继承入口。追击、爆破、导电、碎冰继承燃烧和霜，但不再生成子触发链；projectile.proc 限制每弹最多8次二次伤害、一次留场。status 存储灼烧、霜、冻结、抗性和蒸汽冷却；field 支持龙卷、火场、火龙卷，同类近场合并，全场4个。冻结先于幽灵与惯性移动判断；Boss不冻结技能。所有计时跟随固定步，暂停、选卡与后台冻结。
- UI调用 `Game.selectUpgrade` 创建0.38秒确认动画，期间没有战斗更新和点击热区。动画结束才由 `progression.choose` 应用构筑；测试和模拟器可直接调用 `choose`。后台冻结确认计时，重开清空确认状态。
- `damage` 是立即结算函数，Boss 护盾和破盾也在同一顺序中处理。声音写入最多48条的队列，由平台音频总线在帧结束合并、限频和消费，不从 Renderer 发声。

## 配置扩展

新增气球：在 `config/balloons.js` 增加记录，保持 id 唯一。当前支持生命、经验、颜色与出现权重；通用灼烧和减速复用 `status`，特殊行为增加独立组件和系统。

新增强化：在 `config/build-cards.js` 增加定义，数值属性先在 `config/game.js` 的 `player` 声明；由 `game/build.js`、工厂或元素系统消费。生产图标映射位于 `render/painted-art.js`，`upgrade-cards.js`管理卡片和点击徽章。同步 manifest 图标槽位和机制测试；短说明、详情与前置必须对应实际效果。

配置布局约束：气球持续从顶部进入，普通气球最多42个，幽灵最多2个。逻辑宽度390，优先占满安全区宽度，逻辑高度最小600。`core/layout.js` 计算贴底弹弓和防线；`Game.resize` 保持气球相对防线进度，并调整幽灵触发点。弹丸位置和纵向速度随布局调整。面板居中位移与按钮热区共用同一变换。`game/director.js` 控制节奏和 Boss 技能，详见 `ENDLESS.md`。

`config/visuals.js` 管理近景弹弓与卫星参数，`render/projectile-fx.js` 负责轨道和形状。卫星纯渲染，不加入 ECS 碰撞；`appearance.build` 独立于玩家当前 build，保持已发射弹丸的视觉和数值快照一致。绘制使用确定性相位，不消耗玩法 RNG。粒子、反馈、波纹分别受数量上限控制。

复古描线、表情和纸纹集中在 `render/retro.js`。`render/carnival-stage.js` 分离冷色远景、暖色战斗区和边缘前景；`render/spell-art.js` 统一图标与特效入口；`vfx-shapes`、`vfx-fields`、`vfx-impact`、`vfx-projectile` 分别管理材质基础、前后领域、命中及弹丸/状态。持续场独立age只由固定步更新；每屏装饰预算只影响绘制。平台注入离屏画布工厂，纸纹和 pattern 只构建一次，不可用时回退静态颗粒。装饰不消耗玩法随机数；陨星扩大后的视觉与碰撞半径一致，其余装饰不改变命中范围。

## 平台与验证

`game/scenery-director.js`将持续模式导演、Boss预警、Boss战及回场转换为背景状态；按固定步更新云位移、轮盘角度、旗布与灯光节拍，缓动进入暮色和技能色调。`config/scenery.js`集中管理速度、亮度、强弱段与美术锚点。`render/moving-stage.js`只读取状态，采样底图和可动图集；吊舱保持直立，灯光缓存为小离屏纹理，窗口变化重建天空渐变。动画不改实体、伤害或玩法随机数。

`render/compact-hud.js`集中管理悬浮状态信息、生命图标坐标和暂停热区；hurt-feedback共享生命位置，避免调整HUD后碎心错位。普通信息保持在顶部43像素内，Boss血条底缘53像素，无横贯舞台的实色背景。Renderer的战斗裁切从54像素开始，stream.top为64、spawnY为42，弹道预览共用入口基准。

构筑扩展：game/abilities.js处理回旋、墙面折射、短命次级弹丸、追踪储星和压线反击；game/recipes.js按卡定义计算配方及后续方向，不修改抽卡权重。config/combat.js集中配置领域半径、寿命、目标数、伤害额度、推力和电链衰减。同次发射共享cast留场额度，proc仍独立；所有计时由固定步推进。融合记录保存在run.fusions，提示在暂停和后台冻结。基础目录34张，追加八分支、四异变和三交易/补给，再加38项新路线，共87项。

微信入口只 require 微信适配层，浏览器 DOM 不进入小游戏依赖链。AppID 和现有开发者工具设置保留，上传过滤测试、文档与预览工具。生命周期与触摸接口可参照 [微信官方 Canvas 引擎平台适配说明](https://wechat-miniprogram.github.io/minigame-canvas-engine/tutorial/platform.html)。

`npm test` 覆盖高速碰撞、重复命中、穿透、爆破、散射、经验、连续升级、冻结、失败重开、持续模式、Boss、幽灵和声音生命周期。`tools/capture-fx.js` 在真实浏览器中触摸解锁、解码21个音效、检查单循环和后台停止，输出游戏/Boss 截图。模拟 Canvas 和浏览器均不能替代微信真机验证。

IllustrationAtlas提供按id采样的完整帧接口，实体不保存Image。31张图集按art-packs分为11个独立资源包，首屏只等待6张基础图集，其余按构筑与Boss登场预取；加载、失败重试与门禁共用状态，避免低质量程序绘制成为生产回退。headless测试可禁用图片。

## 阶级敌人、共享Boss几何与扣血呈现

balloon-rules管理自然进程池、阶级外形和退阶；systems.damage统一处理退阶、有限拆分、溢出伤害与一次奖励，ghost独立。boss-geometry输出长颈鹿颈管/头部与嘴部位置供碰撞和绘制共用；giraffe-director负责三技能，director按encounters交替Boss。捕获弹丸由projectile.capture保存Boss ID、半径、角度、年龄，固定步收束，不进入普通命中；主人消失则清理。

Game.loseLife记录独立hurt与重震动请求，hurt-feedback分开绘制世界震动/漏球与静止HUD碎心；主循环优先消费重震动且不在后台触发。声音队列为关键负反馈预留抢占能力。balloon-art优先采样绘画图集；IllustrationAtlas统一加载15张生产图集，giraffe-art主体与高速残影均采样完整角色。boss-geometry读取该帧锚点和颈部轨迹，绘制层不拼接或重画脖子。所有敌人普通血量点已移除。新增规则与扩展入口详见ENEMIES.md。

Renderer.resize区分手机和平板舞台，计算安全区偏移、缩放与pullGain。Game.resize保存该输入倍率，moveAim将短物理拖动映射到原有96逻辑拉力；皮兜绘制使用逆倍率，弹道、伤害与原发射速度不受屏幕大小影响。缩放时取消输入并保持气球下落进度。设备验收输出vfx/previews/device-report.json及五种尺寸截图。

## 分阶段加载与移动端耗电控制

首屏仅解码六张核心美术，初始解码像素33.00MiB；不包含Canvas、音频和微信环境。原舞台改为高质量JPEG，释放包体积给新场景与卡牌；无损源图保留在vfx制作目录。每个资源分包低于项目4MiB预算，主动牌和新场景在首屏就绪后准备。

IllustrationAtlas最多同时准备/解码两张图片，优先启动不同分包。Wechat.prepareArt复用下载任务，onProgressUpdate汇报真实下载百分比；下载占85%权重，图片可用占15%，按PNG实际字节加权。下载25秒、图片30秒超时可重试，成功资源不重载，过期回调不覆盖新请求。主包被微信下载之前无法显示自绘进度。

art-demand在首屏六张核心图集就绪后，后台准备构筑特效和首位Boss；开始按钮不等待这些预取。当前Boss登场时便开始准备下一位，始终只预取一位未来Boss，不全量驻留。核心/当前战斗所需资源优先，并发上限仍为两张。未来图集失败按2、8、30秒间隔退避重试，成功图片不重载。若预定Boss时刻仍未就绪，director继续普通编队下落，资源就绪后才启动完整预警并开战，不冻结、不弹加载面板、不额外插入过场。Boss结束释放已解码角色，下载包仍可复用微信缓存。已被场上实体实际使用的资源若加载失败，仍保留冻结及手动重试保护。

背景切换使用scenery-director独立状态。所有章节都在战斗中持续7.2秒先远后近显露下一幕，输入、升级和物理正常推进；不取消拖拽或蓄力。scene-journey只混合背景和侧翼色彩，不绘制全屏关幕或阻塞操作。提前提示和正式过渡复用一个深度蒙版画布，不增加下载图集；详见SCENE-JOURNEYS.md。

FrameBudget限制战斗最高60帧、开始/加载页20帧、选卡30帧，选择反馈动画最高60帧。暂停不重复绘制，后台停止RAF链，恢复清空时间差。持续CPU超预算2秒降到30帧，低开销持续15秒后恢复；不依赖温度传感器。120Hz固定步进不变。DPR上限2，总像素预算约160万；安全区和CSS输入独立。

World.query只为匹配结果创建键值对，避免先创建整表数组。音频解码并发上限2、播放上限仍六路。普通直接命中振动限频280ms；龙卷、灼烧、电链等间接伤害不请求振动、不反复刷新受击挤压或Boss闪烁，也不连发受击声；间接降阶和击破保留缩小的爆裂及两枚碎片。漏球重振动保留优先级。保留既有光晕缓存；对照后未采用会增加跨画布复制开销的动态离屏缓存。

179项测试覆盖加载、门禁、失败恢复、Boss预取、经验曲线、主动牌、战后演出与待机行为。capture-fx --loading-only检查浏览器加载/断网界面，--prefetch-only主动拦截Boss贴图请求，验证失败期间仍能游玩、资源恢复后完整预警和下一位Boss的预取不打断当前Boss战；--scenery-only检查节奏和暂停逐像素一致，--v9-only验收拖牌、主动效果、四幕和胜利录像，--cards-fx-only验收基础主动牌的分层动作，--v11-only验收新牌与旋转木马，--v12-only验收四指手部和透明材质，--perf-only记录40球同场景。Headless Canvas提交时间不含真机GPU、网络与温度；不据此宣称温度下降。真机应分别测试冷启动、缓存启动和连续十分钟游玩。

透明材质保持 Canvas2D，离线去暗边并导出40格 alpha 动画纹理；运行时只做局部柔光与受预算限制的流光。energy图集仅后台预取，失败回退原画，未成为资源门禁。具体取舍和材质标准见 [ENERGY-MATERIALS-V12.md](ENERGY-MATERIALS-V12.md)。

官方接口依据：https://github.com/wechat-miniprogram/minigame-api-typings/blob/master/types/wx/lib.wx.api.d.ts 。异步分包不要求Worker；微信也支持独立Worker，本轮主要处理资源等待、像素开销和无效绘制。

自动拉弓由game/auto-bow在固定步驱动，draw/hold/scan状态保留真实拉力动画，瞄准不调用玩法RNG。game/build-seal通过派生视图暂时扣除能力，不删改run.build或run.stats；既有弹丸快照保持不变。bat-director的声波使用扫过线段接触，共享整段转化预算，并保留防线反应走廊。新角色资源都由art-demand预取，蝙蝠生成的高阶敌人图集也纳入门禁。

## 八槽位与单局惊喜规则

loadout.js按根能力划分1职业、2元素、2核心、3辅助。evolves递归归属原位置；替换先计算整组移除清单，再验证前置并退回全部效果。build-seal只临时影响effective，不修改拥有的槽位。构筑已满且没有后续成长的普通经验直接补给手牌；Boss/遭遇机会仍可打开替换。

rogue-progress.js保存有限重抽/跳过、特殊机会、异变展示及选择上限、精确Boss奖励牌身份与下一Boss投资。每局最多展示两种不同异变、最多选择一种；机会抽取率30%，基础亲和最多一次18%。连续三次没有配套候选且有合法核心时补入一个，不保证指定配方。run-profile.js只保存发现、纪念物选择、通关次数，平台存储失败安全回退。

rogue-elements.js管理八条分支和领域异变，仍遵守原有场燃料、次级命中、实体和寿命预算。relayNode最多三枚、2.5秒；影幕复射只生成不可递归的短命次级弹。视觉只读逻辑状态，图标组合使用已有绘画素材，不新增同步下载。

十五Boss且最终玉玺已击破后由progression.offer进入won；退场期间不抢先结算。continueEndless保持世界、分数与构筑，仅解除主局终点。普通失球保护使用游戏时钟0.8秒，Boss逃走不受此保护；玻璃誓约单次多扣一心仍有效。Boss每轮技能后至少2.4/狂暴1.8个节奏秒休息，反击窗口采用原有115%受伤倍率。


## 腐蚀、磐石与新职业

config/build-expansion新增38项。depth-combat管理独立腐蚀／质量状态与真实推挤碰撞；depth-fields管理有限燃料酸云、迁移／酸雨和五种互斥井终形；depth-professions管理护符、有限哨兵、目标回收标记和FIFO双瓶；depth-support管理生产、互斥储放、短拉／稳持与六种转换。全部在固定步推进，暂停不推进私有状态。

depth-runtime仅排队已付费的追加接触，容量16，cast.mastery两次预算和原proc预算共同约束，flush不再扣第二次；次级命中只继承状态，不回到主命中入口。game/ports使用有类型适配器、明确来源／接收者ID、单事件去重与两跳账本；来源拒绝或目标拒收不消费，没有无限回路。loadout.remove负责级联清理私有储物，build-seal通过有效视图暂停使用，既有发射快照可以完成。

depth-art只读世界，使用16格新图标与16格酸雾／碎石动作图集；贴体酸雾、质量印、哨兵、瓶弹和就绪状态分别采样原画。两张原画位于depthicons/depthfx独立分包；art-demand在首位／下一位Boss之后尽早预取，不把新图集加入首屏或战斗门禁，失败用已有手绘母题，不中断心流。共31张图集、11个美术分包加music分包。当前总包约24.307MiB，依最新优先级保留画质，原20MiB项目预算仍明确报告超限。

新增回归见tests/build-expansion.test.js，视觉夹具命令：node tools/capture-fx.js --depth-expansion-only；本轮287项非完整通关回归通过，7场景浏览器检查无运行错误。

## 深阶气球与舞台Boss

festival-balloons/festival-bosses分别描述50个新阶序及十位新Boss。festival-enemies提供悬停、摆荡、护盾、反制和有限子代；festival-director管理预告、五招、变形与喘息；festival-stage管理独立stageProp/stageHazard和限时stageRules。攻击物上限16、场域8、普通小球子代8；技能结束保留正在下落的攻击，破招、死亡及逃走清理来源，暂停不推进。碰撞仍由正式projectileSystem扫掠，伤害及元素共用既有入口。

festival-art只采样完整绘画cels；register-festival-art按连通轮廓索引，保留原始纵横比，生成分包game.js、元数据、manifest和资源状态清单。全部50种新形态美术已齐全，artPending列表为空；未来若缺图仍会自动排除随机池并绕开降阶链，避免错误角色占位。新增资源只按下一Boss或解锁前120秒预取，首屏仍六张。详情和验证见FESTIVAL-EXPANSION.md。

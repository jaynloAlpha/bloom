# 首页立绘交互

## 最终要求

对外名称为《这届气球不好带》。开始界面去掉旧中文名称和英文副标题，保留最高分、票券、功能图标和开局能力等实用信息，开始按钮改为“开始游戏”。透明背景继续显示真实游乐场。

原立绘形象保持。点击后必须正面看向玩家，全程皱眉、嘴角向下，不笑、不眨眼卖萌、不竖拇指；裂屏停留时也维持生气表情，演出结束恢复待机。

## 美术和补间

- 原画：内置 image_gen 制作完整角色关键帧，四指手套。原始待机图与重新绘制的正面生气攻击分别存于 `vfx/sources/lobby/lobby-motion-v23-source.png` 和 `lobby-angry-v24-source.png`。
- 补间：`python tools/prepare-home-motion.py`。制作机使用 numpy、scipy、Pillow 与 OpenCV DIS，先稳定脚底锚点，双向光流配合预乘透明度补间；对遮挡、手指和眼皮的不可靠区域保留临近原画轮廓，避免双影。
- 产物：`art/lobbymascot/lobby-motion-v24.png`，每帧320像素，48帧待机按24fps循环，32帧攻击按30fps播放。攻击使用固定时间轴、0.60秒放弦、0.90秒撞屏，2.85秒后复原。
- 不再用整张图片上下浮动代替待机。描边离线烘焙，运行时每次只采样一张完整角色帧，不逐帧创建离屏贴图，不在手机上算光流。
- 依赖仅在制作目录：`python -m pip install --target vfx/tools/home-interpolation --only-binary=:all: --no-deps opencv-python-headless`。此命令要求制作机已有 numpy、scipy、Pillow；这些工具均不进游戏包。

## 输入、反馈与性能

- 手指按下后须在立绘区域抬起才触发，拖出/取消不误射；演出期间重复点击不会堆积。
- 角色放弦时从中央弹弓前生成独立弹丸，随透视加速放大，撞屏后裂纹从中心向外传播、停留并淡出。复用已有确定性裂纹拓扑，不产生战斗伤害或实体。
- 菜单按钮始终可用，开始游戏或打开功能面板会清除演出；切后台冻结计时。
- 动画仍放在 lobbymascot 分包，首屏六张核心资源不增加。动画就绪时首页30fps，点击短时60fps；进入战斗后沿用原战斗帧率策略。
- 战斗期间回收首页动作图集，保留小静态立绘；返回首页再加载动画。图集为2560×3200，RGBA基础估算31.25 MiB，不能只看约2.24 MiB的PNG包体。详见 `ANIMATION-PERFORMANCE.md`。

## 验证与发布

`node --test tests/home-performance.test.js tests/illustrations.test.js tests/lobby-queue.test.js tests/runtime.test.js tests/screen-fracture.test.js` 检查输入确认、一次性声音、战斗状态隔离、生命周期、热区和旧裂纹卡牌回归。

`node tools/capture-fx.js --home-motion-only` 用真实浏览器鼠标事件检查点击，在手机、iPad竖屏/横屏捕获表情、飞球和裂纹阶段，并验证裂纹期间能直接开始游戏。截图与动画预览在 `vfx/previews/`。

`node tools/capture-fx.js --release-home-motion` 同样检查实际 `dist/release` 产物；该检查不上传项目。完整回归346项通过，浏览器54张图集加载、首页点击、裂纹期间开始游戏、手机/iPad三个窗口均已通过；浏览器结果不等于真机GPU或温度实测。

完成美术后更新 `node tools/update-art-bytes.js`；发布仍必须执行 `npm run release` 和 `npm run release:check`，只从 `dist/release` 上传。

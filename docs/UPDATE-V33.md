# v33 阵法、出牌显形与加练徽章

八套独立生成的阵法：太极、古剑、吸血、石牢、潮汐、绯月、蝶梦、冰息。每套外框与核心分离，使用生成的手绘云纹、铜饰、兽口、石刻、冰晶等素材；缓慢反向转动与呼吸缩放由程序播放。中心低透明度并绘在气球后，避免遮住目标；密集模式仍保留主要纹样。裂界剑继续使用其独立剑刺/玻璃碎裂表现。

空间类、召唤类和下一击弹药类共29张卡，上推55–90逻辑像素逐渐变成实际技能素材，回拉可逆，松手达到96才入释放队列。预览不创建世界实体、不调用施法/随机数、不造成伤害或扣牌。瞬时治疗、数值强化等七张保留卡牌。小丑改为释放位置部署，让显形与落点相符；其他伤害、范围、周期保持原逻辑。

后台加练补齐独立深绿珐琅、黄铜边框徽章，哑铃、弹弓、齿轮体现训练与分配；首页入口和加练页标题共用，随首页预取。原图和提示分别在 `vfx/sources/training-v33/`、`docs/art/training-badge-v33-prompt.json`，使用内置 image_gen。阵法原图和提示在 `vfx/sources/formations-v33/`、`docs/art/formation-seals-*-v33-prompt.json`。

包体按既有授权，把 festival4/5/6 追加24种小气球待机精简到原画0/2帧，仍以0/0/2/2映射原逻辑索引。累计festival1–6共48种；RGBA逐像素复制、尺寸、周期、碰撞不变，源图全部保留。Boss、Boss技能、结算演出不删帧。旧阵法图集退役后重新打包，但保留所有仍用到的角色、蝶群、机关、冲击以及其他构筑的地面脉冲图。

导入：`node tools/prepare-formations-v33.js`、`node tools/prepare-training-badge-v33.js`、`node tools/prepare-balloon-cels-v32.js`、`node tools/update-art-bytes.js`、`node tools/update-v33-manifest.js`。

验收：`npm test`、`npm run release`、`npm run release:equivalence`、`node tools/capture-fx.js --package-only --v33-only`、`node tools/capture-fx.js --package-only --interactions-only`、`node tools/capture-fx.js --package-only --treasure-only`、`npm run release:check`。原生输入截图与软件绘制耗时在 `docs/v33-visual-qa.json`，它们不代表真机FPS。最终上传仅使用 `dist/release`。

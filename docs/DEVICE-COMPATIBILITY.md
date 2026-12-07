# 手机和平板适配清单（2026-10-22）

本轮列出 724 个主流型号，13 个品牌/子品牌，覆盖 2020–2026 年已发布设备中的主要系列。不是全球全部 SKU，也不代表已对每台机器做过真机测试。Wi-Fi/蜂窝、存储、颜色、运营商版本不重复计数。

运行时不读取机型白名单，按微信实际窗口、安全区和胶囊位置布局。未列出的型号同样走自适应路径。安卓系统显示缩放、导航方式、微信版本会改变逻辑窗口，不能从面板分辨率直接推导固定的游戏尺寸。折叠机外屏/内屏、分屏/悬浮窗都重新计算布局，改变窗口会取消未完成手势，避免误射。

## 本轮修复

- 取消宽度达到 500 后强制保留 760 逻辑高度的缩小规则，统一使用经过完整排版验证的 600 最小逻辑高度。典型 iPad 主体放大 26.7%，游戏场景从顶部可用边缘铺到底部安全区。
- 采用等比缩放，角色不拉长，碰撞和触摸坐标同步。不画外围幕帘，宽屏两侧及安全区等剩余空间一律黑色，不裁切游戏区域。竖屏小游戏的横屏回归也遵循完整场地可见，不强行拉伸成横版。
- 安全区按窗口原点相交处理（宿主提供横向原点时同时换算）；仍保留系统胶囊和底部手势区。
- 画布背板继续受约 160 万像素预算约束，放大布局不会按平板面板像素无上限渲染。自动拉弓默认关闭。

## 验证范围与边界

自动检查 50 种窗口、100 个竖横屏案例、400 个界面状态（首页、战斗、暂停、三选一）：纵向覆盖、居中、安全区、菜单可见、按钮触点、手动满拉、背板预算。结果见 [device-layout-results.json](device-layout-results.json)。
真实 Chromium 画布截图与绘制检查另见 device-browser-results.json；这两种检查均不能证明某台手机的微信基础库、GPU、发热、帧率已通过真机测试。机型清单是适配目标与回归归组，状态为“窗口模拟通过，真机待验”。未计算市场份额，不能将型号数解释为用户覆盖率。
苹果 profile 是全屏默认逻辑尺寸的回归基准，实际使用仍扣除微信窗口安全区；安卓 profile 是覆盖范围而非逐型号 DPI。2026 年仅收入官网已列明的型号，未发布机型不猜测。

## 型号清单

| 品牌 | 系列 | 型号（逐项列出） | 回归窗口组 | 官方查询来源 |
|---|---|---|---|---|
| Apple | iPhone SE | iPhone SE (2020)、iPhone SE (2022) | iphone-se | [来源1](https://support.apple.com/en-us/108044) |
| Apple | iPhone mini | iPhone 12 mini、iPhone 13 mini | iphone-mini | [来源1](https://support.apple.com/en-us/108044) |
| Apple | iPhone 6.1″ | iPhone 12、iPhone 12 Pro、iPhone 13、iPhone 13 Pro、iPhone 14、iPhone 16e、iPhone 17e | iphone-61 | [来源1](https://support.apple.com/en-us/108044) |
| Apple | iPhone 6.7″（早期） | iPhone 12 Pro Max、iPhone 13 Pro Max、iPhone 14 Plus | iphone-max-early | [来源1](https://support.apple.com/en-us/108044) |
| Apple | iPhone 灵动岛 | iPhone 14 Pro、iPhone 15、iPhone 15 Pro、iPhone 16 | iphone-island | [来源1](https://support.apple.com/en-us/108044) |
| Apple | iPhone 灵动岛大屏 | iPhone 14 Pro Max、iPhone 15 Plus、iPhone 15 Pro Max、iPhone 16 Plus | iphone-island-max | [来源1](https://support.apple.com/en-us/108044) |
| Apple | iPhone 6.3″ | iPhone 16 Pro、iPhone 17、iPhone 17 Pro、iPhone 18 Pro | iphone-pro-63 | [来源1](https://support.apple.com/en-us/108044) [来源2](https://support.apple.com/en-us/148590) |
| Apple | iPhone 6.9″ | iPhone 16 Pro Max、iPhone 17 Pro Max、iPhone 18 Pro Max | iphone-pro-69 | [来源1](https://support.apple.com/en-us/108044) [来源2](https://support.apple.com/en-us/148591) |
| Apple | iPhone Air | iPhone Air | iphone-air | [来源1](https://support.apple.com/en-us/125092) |
| Apple | iPad 10.2″ | iPad 第8代 (2020)、iPad 第9代 (2021) | ipad-102 | [来源1](https://support.apple.com/en-us/108043) [来源2](https://support.apple.com/en-us/118451) |
| Apple | iPad / Air 10.9–11″ | iPad 第10代 (2022)、iPad A16 (2025)、iPad Air 第4代 (2020)、iPad Air 第5代 (2022)、iPad Air 11 M2 (2024)、iPad Air 11 M3 (2025)、iPad Air 11 M4 (2026) | ipad-air11 | [来源1](https://support.apple.com/en-us/108043) [来源2](https://support.apple.com/en-us/119894) |
| Apple | iPad mini | iPad mini 第6代 (2021)、iPad mini A17 Pro (2024) | ipad-mini | [来源1](https://support.apple.com/en-us/108043) [来源2](https://support.apple.com/en-us/121456) |
| Apple | iPad Pro 11″ LCD | iPad Pro 11 第2代 (2020)、iPad Pro 11 第3代 (2021)、iPad Pro 11 第4代 (2022) | ipad-pro11 | [来源1](https://support.apple.com/en-us/108043) [来源2](https://support.apple.com/en-us/111842) |
| Apple | iPad 12.9–13″ LCD | iPad Pro 12.9 第4代 (2020)、iPad Pro 12.9 第5代 (2021)、iPad Pro 12.9 第6代 (2022)、iPad Air 13 M2 (2024)、iPad Air 13 M3 (2025)、iPad Air 13 M4 (2026) | ipad-129 | [来源1](https://support.apple.com/en-us/108043) [来源2](https://support.apple.com/en-us/126472) |
| Apple | iPad Pro 11″ OLED | iPad Pro 11 M4 (2024)、iPad Pro 11 M5 (2025) | ipad-oled11 | [来源1](https://support.apple.com/en-us/108043) [来源2](https://support.apple.com/en-us/119892) |
| Apple | iPad Pro 13″ OLED | iPad Pro 13 M4 (2024)、iPad Pro 13 M5 (2025) | ipad-oled13 | [来源1](https://support.apple.com/en-us/108043) [来源2](https://support.apple.com/en-us/119891) |
| Xiaomi | 数字 / Ultra / T | 小米10、小米10 Pro、小米10 至尊纪念版、小米10S、小米11、小米11 Pro、小米11 Ultra、小米11 青春版、Xiaomi 11T、Xiaomi 11T Pro、小米12、小米12 Pro、小米12X、小米12S、小米12S Pro、小米12S Ultra、Xiaomi 12T、Xiaomi 12T Pro、小米13、小米13 Pro、小米13 Ultra、Xiaomi 13T、Xiaomi 13T Pro、小米14、小米14 Pro、小米14 Ultra、Xiaomi 14T、Xiaomi 14T Pro、小米15、小米15 Pro、小米15 Ultra、小米17、小米17 Pro、小米17 Pro Max、小米17 Ultra、Xiaomi 17 Max、Xiaomi 17T、Xiaomi 17T Pro、Xiaomi 18 Pro、Xiaomi 18 Pro Max | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://www.mi.com/global/phone/) [来源2](https://www.mi.com/tw/support/user-guide/) [来源3](https://www.mi.com/shop) |
| Xiaomi | MIX / 折叠 | 小米MIX 4、小米MIX FOLD、小米MIX FOLD 2、小米MIX FOLD 3、小米MIX Fold 4、小米MIX Flip、小米MIX Flip 2、Xiaomi 18 Fold | fold-cover-320 / fold-cover-344 / fold-cover-374 / fold-inner-600 / fold-inner-720 / fold-inner-768 / fold-inner-820 / fold-inner-996 / fold-inner-1080 | [来源1](https://www.mi.com/global/phone/) [来源2](https://www.mi.com/tw/support/user-guide/) [来源3](https://www.mi.com/shop) |
| REDMI | K 系列 | Redmi K30 Pro、Redmi K30 至尊纪念版、Redmi K30S 至尊纪念版、Redmi K40、Redmi K40 Pro、Redmi K40 Pro+、Redmi K40 游戏增强版、Redmi K40S、Redmi K50、Redmi K50 Pro、Redmi K50 电竞版、Redmi K50 至尊版、Redmi K60、Redmi K60 Pro、Redmi K60E、Redmi K60 至尊版、Redmi K70、Redmi K70 Pro、Redmi K70E、Redmi K70 至尊版、REDMI K80、REDMI K80 Pro、REDMI K80 至尊版、REDMI K90、REDMI K90 Pro Max | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://www.mi.com/global/phone/) [来源2](https://www.mi.com/tw/support/user-guide/) [来源3](https://www.mi.com/shop) |
| REDMI | Note / 数字 | Redmi Note 9 4G、Redmi Note 9 5G、Redmi Note 9 Pro、Redmi Note 10、Redmi Note 10 Pro、Redmi Note 11、Redmi Note 11 Pro、Redmi Note 11 Pro+、Redmi Note 11T Pro、Redmi Note 11T Pro+、Redmi Note 12、Redmi Note 12 Pro、Redmi Note 12 Pro+、Redmi Note 12 Turbo、Redmi Note 13、Redmi Note 13 Pro、Redmi Note 13 Pro+、REDMI Note 14、REDMI Note 14 Pro、REDMI Note 14 Pro+、REDMI Note 15、REDMI Note 15 Pro、REDMI Note 15 Pro+、Redmi 9、Redmi 9A、Redmi 10、Redmi 12、Redmi 13、Redmi 14C | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://www.mi.com/global/phone/) [来源2](https://www.mi.com/tw/support/user-guide/) [来源3](https://www.mi.com/shop) |
| POCO | F / X / M | POCO F2 Pro、POCO F3、POCO F4、POCO F4 GT、POCO F5、POCO F5 Pro、POCO F6、POCO F6 Pro、POCO F7、POCO F7 Pro、POCO F7 Ultra、POCO X3 NFC、POCO X3 Pro、POCO X4 Pro 5G、POCO X5、POCO X5 Pro、POCO X6、POCO X6 Pro、POCO X7、POCO X7 Pro、POCO M3、POCO M4 Pro、POCO M5、POCO M6 Pro、POCO M7 Pro | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://www.mi.com/tw/support/user-guide/) |
| HUAWEI | P / Pura / Mate | P40、P40 Pro、P40 Pro+、P50、P50 Pro、P50E、P60、P60 Pro、P60 Art、Pura 70、Pura 70 Pro、Pura 70 Pro+、Pura 70 Ultra、Pura 80、Pura 80 Pro、Pura 80 Ultra、Mate 40、Mate 40E、Mate 40 Pro、Mate 40 Pro+、Mate 40 RS、Mate 50、Mate 50E、Mate 50 Pro、Mate 50 RS、Mate 60、Mate 60 Pro、Mate 60 Pro+、Mate 60 RS、Mate 70、Mate 70 Pro、Mate 70 Pro+、Mate 70 RS | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://consumer.huawei.com/cn/support/content/zh-cn15956630/) [来源2](https://consumer.huawei.com/cn/support/content/zh-cn15916202/) [来源3](https://consumer.huawei.com/cn/phones/) |
| HUAWEI | nova / 畅享 | nova 7、nova 7 Pro、nova 7 SE、nova 8、nova 8 Pro、nova 9、nova 9 Pro、nova 9 SE、nova 10、nova 10 Pro、nova 10 SE、nova 11、nova 11 Pro、nova 11 Ultra、nova 11 SE、nova 12、nova 12 Pro、nova 12 Ultra、nova 12 活力版、nova 13、nova 13 Pro、nova 14、nova 14 Pro、nova 14 Ultra、畅享 50 Pro、畅享 60、畅享 60 Pro、畅享 70、畅享 70 Pro、畅享 70X | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://consumer.huawei.com/cn/support/content/zh-cn15956630/) [来源2](https://consumer.huawei.com/cn/support/content/zh-cn15916202/) [来源3](https://consumer.huawei.com/cn/phones/) |
| HUAWEI | 折叠 / 三折 | Mate Xs、Mate X2、Mate Xs 2、Mate X3、Mate X5、Mate X6、Mate X7、Mate XT、Mate XTs、P50 Pocket、Pocket S、Pocket 2、nova Flip、Pura X | fold-cover-320 / fold-cover-344 / fold-cover-374 / fold-inner-600 / fold-inner-720 / fold-inner-768 / fold-inner-820 / fold-inner-996 / fold-inner-1080 | [来源1](https://consumer.huawei.com/cn/support/content/zh-cn15956630/) [来源2](https://consumer.huawei.com/cn/support/content/zh-cn15916202/) [来源3](https://consumer.huawei.com/cn/phones/) |
| HONOR | Magic / 数字 | 荣耀30、荣耀30 Pro、荣耀30 Pro+、荣耀50、荣耀50 Pro、荣耀60、荣耀60 Pro、荣耀70、荣耀70 Pro、荣耀80、荣耀80 Pro、荣耀90、荣耀90 Pro、荣耀100、荣耀100 Pro、荣耀200、荣耀200 Pro、荣耀300、荣耀300 Pro、荣耀300 Ultra、荣耀400、荣耀400 Pro、荣耀500、荣耀500 Pro、荣耀600 Pro、荣耀Magic3、荣耀Magic3 Pro、荣耀Magic4、荣耀Magic4 Pro、荣耀Magic5、荣耀Magic5 Pro、荣耀Magic6、荣耀Magic6 Pro、荣耀Magic7、荣耀Magic7 Pro、荣耀Magic8、荣耀Magic8 Pro、荣耀Magic8 Pro Air、荣耀Magic9、荣耀Magic9 Pro Max | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://www.honor.com/cn/phones/) [来源2](https://www.honor.com/cn/support/products/) |
| HONOR | X / Power / Play | 荣耀X10、荣耀X20、荣耀X20 SE、荣耀X30、荣耀X30i、荣耀X30 Max、荣耀X40、荣耀X40 GT、荣耀X50、荣耀X50 GT、荣耀X60、荣耀X60 Pro、荣耀X60i、荣耀X60 GT、荣耀X70、荣耀X70i、荣耀X80i、荣耀Power、荣耀Power2、荣耀Play4、荣耀Play5、荣耀Play6T、荣耀Play7T、荣耀Play8T、荣耀Play9T | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://www.honor.com/cn/phones/) [来源2](https://www.honor.com/cn/support/products/) |
| HONOR | Magic 折叠 | 荣耀Magic V、荣耀Magic Vs、荣耀Magic V2、荣耀Magic Vs2、荣耀Magic V3、荣耀Magic Vs3、荣耀Magic V5、荣耀Magic V6、荣耀Magic V Flip、荣耀Magic V Flip2 | fold-cover-320 / fold-cover-344 / fold-cover-374 / fold-inner-600 / fold-inner-720 / fold-inner-768 / fold-inner-820 / fold-inner-996 / fold-inner-1080 | [来源1](https://www.honor.com/cn/phones/) [来源2](https://www.honor.com/cn/support/products/) |
| OPPO | Find X / Reno | Find X2、Find X2 Pro、Find X3、Find X3 Pro、Find X5、Find X5 Pro、Find X6、Find X6 Pro、Find X7、Find X7 Ultra、Find X8、Find X8 Pro、Find X8 Ultra、Find X9、Find X9 Pro、Find X10、Find X10 Pro Max、Reno4、Reno4 Pro、Reno5、Reno5 Pro、Reno6、Reno6 Pro、Reno7、Reno7 Pro、Reno8、Reno8 Pro、Reno9、Reno9 Pro、Reno10、Reno10 Pro、Reno10 Pro+、Reno11、Reno11 Pro、Reno12、Reno12 Pro、Reno13、Reno13 Pro、Reno14、Reno14 Pro、Reno15、Reno15 Pro、Reno16、Reno16 Pro | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://www.oppo.com/cn/smartphones/) |
| OPPO | K / A | K7、K7x、K9、K9 Pro、K9s、K10、K10 Pro、K11、K11x、K12、K12x、K12 Plus、K13、K13 Turbo、K13 Turbo Pro、A52、A72、A92s、A93、A95、A96、A97、A1、A2、A2 Pro、A3、A3 Pro、A5 Pro、A6 Pro | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://www.oppo.com/cn/smartphones/) |
| OPPO | Find N 折叠 | Find N、Find N2、Find N2 Flip、Find N3、Find N3 Flip、Find N5、Find N6 | fold-cover-320 / fold-cover-344 / fold-cover-374 / fold-inner-600 / fold-inner-720 / fold-inner-768 / fold-inner-820 / fold-inner-996 / fold-inner-1080 | [来源1](https://www.oppo.com/cn/smartphones/) |
| vivo | X / S | X50、X50 Pro、X50 Pro+、X60、X60 Pro、X60 Pro+、X70、X70 Pro、X70 Pro+、X80、X80 Pro、X90、X90 Pro、X90 Pro+、X100、X100 Pro、X100 Ultra、X100s、X200、X200 Pro、X200 Pro mini、X200s、X200 Ultra、X300、X300 Pro、X300s、X300 Ultra、X500、X500 Pro、X500 Pro Max、S6、S7、S9、S10、S10 Pro、S12、S12 Pro、S15、S15 Pro、S16、S16 Pro、S17、S17 Pro、S18、S18 Pro、S19、S19 Pro、S20、S20 Pro、S30、S30 Pro mini、S50、S50 Pro mini、S60 | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://m.vivo.com.cn/originos) [来源2](https://www.vivo.com.cn/vivo/index/) [来源3](https://www.vivo.com.cn/vivo/product/contrast?code=x50) |
| vivo | Y 系列 | Y70s、Y73s、Y52s、Y53s、Y55s、Y76s、Y77、Y78、Y100、Y100i、Y200、Y200 GT、Y300、Y300 Pro、Y500、Y500 Pro、Y600 Pro、Y600 Turbo | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://m.vivo.com.cn/originos) [来源2](https://www.vivo.com.cn/vivo/index/) [来源3](https://www.vivo.com.cn/vivo/product/contrast?code=x50) |
| vivo | X 折叠 | X Fold、X Fold+、X Fold2、X Flip、X Fold3、X Fold3 Pro、X Fold5、X Fold6 | fold-cover-320 / fold-cover-344 / fold-cover-374 / fold-inner-600 / fold-inner-720 / fold-inner-768 / fold-inner-820 / fold-inner-996 / fold-inner-1080 | [来源1](https://m.vivo.com.cn/originos) [来源2](https://www.vivo.com.cn/vivo/index/) [来源3](https://www.vivo.com.cn/vivo/product/contrast?code=x50) |
| iQOO | 数字 / Neo / Z | iQOO 3、iQOO 5、iQOO 5 Pro、iQOO 7、iQOO 8、iQOO 8 Pro、iQOO 9、iQOO 9 Pro、iQOO 10、iQOO 10 Pro、iQOO 11、iQOO 11 Pro、iQOO 12、iQOO 12 Pro、iQOO 13、iQOO 15、iQOO 15 Ultra、iQOO Neo3、iQOO Neo5、iQOO Neo5S、iQOO Neo6、iQOO Neo7、iQOO Neo7 SE、iQOO Neo8、iQOO Neo8 Pro、iQOO Neo9、iQOO Neo9 Pro、iQOO Neo10、iQOO Neo10 Pro、iQOO Neo11、iQOO Z1、iQOO Z3、iQOO Z5、iQOO Z6、iQOO Z7、iQOO Z8、iQOO Z9、iQOO Z9 Turbo、iQOO Z10、iQOO Z10 Turbo、iQOO Z11 | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://m.vivo.com.cn/originos) [来源2](https://www.vivo.com.cn/vivo/index/) [来源3](https://www.vivo.com.cn/vivo/product/contrast?code=x50) |
| OnePlus | 数字 / Ace | 一加8、一加8 Pro、一加8T、一加9、一加9 Pro、一加9R、一加9RT、一加10 Pro、一加10T、一加11、一加12、一加13、一加13T、一加15、一加Ace、一加Ace 竞速版、一加Ace Pro、一加Ace 2、一加Ace 2V、一加Ace 2 Pro、一加Ace 3、一加Ace 3V、一加Ace 3 Pro、一加Ace 5、一加Ace 5 Pro | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://www.oneplus.com/cn/store) [来源2](https://www.oneplus.com/cn/15) [来源3](https://www.oneplus.com/cn/ace/specs) |
| realme | GT / Neo / 数字 | 真我X50、真我X50 Pro、真我GT、真我GT 大师版、真我GT 大师探索版、真我GT2、真我GT2 Pro、真我GT2 大师探索版、真我GT5、真我GT5 Pro、真我GT6、真我GT7、真我GT7 Pro、真我GT8、真我GT8 Pro、真我GT Neo、真我GT Neo2、真我GT Neo3、真我GT Neo5、真我GT Neo5 SE、真我GT Neo6、真我GT Neo6 SE、真我Neo7、真我Neo7 Turbo、真我Neo8、真我10 Pro、真我10 Pro+、真我11 Pro、真我11 Pro+、真我12 Pro、真我12 Pro+、真我13 Pro、真我13 Pro+、真我14 Pro、真我14 Pro+、真我15、真我15 Pro | android-360x800 / android-393x873 / android-412x915 | [来源1](https://www.realme.com/realme-phones) [来源2](https://www.realme.com/cn/realme-gt-neo) |
| Samsung | Galaxy S / Note | Galaxy S20、Galaxy S20+、Galaxy S20 Ultra、Galaxy S20 FE、Galaxy S21、Galaxy S21+、Galaxy S21 Ultra、Galaxy S21 FE、Galaxy S22、Galaxy S22+、Galaxy S22 Ultra、Galaxy S23、Galaxy S23+、Galaxy S23 Ultra、Galaxy S23 FE、Galaxy S24、Galaxy S24+、Galaxy S24 Ultra、Galaxy S24 FE、Galaxy S25、Galaxy S25+、Galaxy S25 Ultra、Galaxy S25 Edge、Galaxy S25 FE、Galaxy S26、Galaxy S26+、Galaxy S26 Ultra、Galaxy S26 FE、Galaxy Note20、Galaxy Note20 Ultra | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://www.samsung.com/uk/smartphones/compare/) [来源2](https://www.samsung.com/uk/mobile-phone-buying-guide/best-samsung-s-series-phone/) |
| Samsung | Galaxy A | Galaxy A51、Galaxy A71、Galaxy A52、Galaxy A52s、Galaxy A72、Galaxy A53、Galaxy A54、Galaxy A55、Galaxy A56、Galaxy A57、Galaxy A32、Galaxy A33、Galaxy A34、Galaxy A35、Galaxy A36、Galaxy A37、Galaxy A12、Galaxy A13、Galaxy A14、Galaxy A15、Galaxy A16、Galaxy A17、Galaxy A22、Galaxy A23、Galaxy A25、Galaxy A26、Galaxy A27 | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://www.samsung.com/uk/smartphones/compare/) [来源2](https://www.samsung.com/uk/mobile-phone-buying-guide/best-samsung-s-series-phone/) |
| Samsung | Galaxy Z 折叠 | Galaxy Z Fold2、Galaxy Z Fold3、Galaxy Z Fold4、Galaxy Z Fold5、Galaxy Z Fold6、Galaxy Z Fold7、Galaxy Z Fold8、Galaxy Z Flip、Galaxy Z Flip 5G、Galaxy Z Flip3、Galaxy Z Flip4、Galaxy Z Flip5、Galaxy Z Flip6、Galaxy Z Flip7、Galaxy Z Flip7 FE、Galaxy Z Flip8 | fold-cover-320 / fold-cover-344 / fold-cover-374 / fold-inner-600 / fold-inner-720 / fold-inner-768 / fold-inner-820 / fold-inner-996 / fold-inner-1080 | [来源1](https://www.samsung.com/uk/smartphones/compare/) [来源2](https://www.samsung.com/uk/mobile-phone-buying-guide/best-samsung-s-series-phone/) |
| Google | Pixel | Pixel 4a、Pixel 4a 5G、Pixel 5、Pixel 5a、Pixel 6、Pixel 6 Pro、Pixel 6a、Pixel 7、Pixel 7 Pro、Pixel 7a、Pixel 8、Pixel 8 Pro、Pixel 8a、Pixel 9、Pixel 9 Pro、Pixel 9 Pro XL、Pixel 9a、Pixel 10、Pixel 10 Pro、Pixel 10 Pro XL、Pixel 10a | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://support.google.com/pixelphone/answer/7158570?hl=en) |
| Google | Pixel Fold | Pixel Fold、Pixel 9 Pro Fold、Pixel 10 Pro Fold | fold-cover-320 / fold-cover-344 / fold-cover-374 / fold-inner-600 / fold-inner-720 / fold-inner-768 / fold-inner-820 / fold-inner-996 / fold-inner-1080 | [来源1](https://support.google.com/pixelphone/answer/7158570?hl=en) |
| REDMI | 近期在售更新 | REDMI K100 Pro、REDMI K100 Pro Max、REDMI Note 17、REDMI Note 17 Pro、REDMI Note 17 Pro 焕新版、REDMI 17 5G | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://www.mi.com/shop) |
| HUAWEI | 近期 Mate / Pura / nova | Mate 70 Air、Mate 80、Mate 80 Pro、Mate 80 Pro Max、Mate 80 RS、Mate 90 Pro Max、Pura 80 Pro+、Pura 90、Pura 90 Pro、Pura 90 Pro Max、nova 15、nova 15 Pro、nova 15 Ultra、nova 16、nova 16 Pro、nova 16 Ultra | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://consumer.huawei.com/cn/support/content/zh-cn16075711/) [来源2](https://consumer.huawei.com/cn/phones/mate90-pro-max/) [来源3](https://consumer.huawei.com/cn/phones/nova15/) |
| HUAWEI | 近期折叠更新 | Mate XT 2、Pura X Max、Pura X View、nova Flip S | fold-cover-320 / fold-cover-344 / fold-cover-374 / fold-inner-600 / fold-inner-720 / fold-inner-768 / fold-inner-820 / fold-inner-996 / fold-inner-1080 | [来源1](https://consumer.huawei.com/cn/support/content/zh-cn16081770/) [来源2](https://consumer.huawei.com/cn/support/content/zh-cn16081318/) |
| iQOO | 近期在售更新 | iQOO 16、iQOO 15T、iQOO Neo11 至尊版、iQOO Z11S、iQOO Z11i | android-360x640 / android-360x800 / android-393x873 / android-412x915 / android-480x1067 | [来源1](https://m.vivo.com.cn/originos) [来源2](https://www.vivo.com.cn/vivo/index/) [来源3](https://www.vivo.com.cn/vivo/product/contrast?code=x50) |

## 测试窗口（逻辑 px，不是面板 px）

| 标识 | 宽×高 | 顶/底安全预留 | 类别 |
|---|---|---|---|
| iphone-se | 375×667 | 24/0 | phone |
| iphone-mini | 375×812 | 54/34 | phone |
| iphone-61 | 390×844 | 54/34 | phone |
| iphone-max-early | 428×926 | 54/34 | phone |
| iphone-island | 393×852 | 62/34 | phone |
| iphone-island-max | 430×932 | 62/34 | phone |
| iphone-pro-63 | 402×874 | 62/34 | phone |
| iphone-pro-69 | 440×956 | 62/34 | phone |
| iphone-air | 420×912 | 62/34 | phone |
| ipad-102 | 810×1080 | 56/20 | tablet |
| ipad-air11 | 820×1180 | 56/20 | tablet |
| ipad-mini | 744×1133 | 56/20 | tablet |
| ipad-pro11 | 834×1194 | 56/20 | tablet |
| ipad-129 | 1024×1366 | 56/20 | tablet |
| ipad-oled11 | 834×1210 | 56/20 | tablet |
| ipad-oled13 | 1032×1376 | 56/20 | tablet |
| android-320x640 | 320×640 | 48/24 | android |
| android-360x640 | 360×640 | 48/24 | android |
| android-360x720 | 360×720 | 48/24 | android |
| android-360x780 | 360×780 | 48/24 | android |
| android-360x800 | 360×800 | 48/24 | android |
| android-360x820 | 360×820 | 48/24 | android |
| android-384x832 | 384×832 | 48/24 | android |
| android-393x851 | 393×851 | 48/24 | android |
| android-393x873 | 393×873 | 48/24 | android |
| android-400x900 | 400×900 | 48/24 | android |
| android-411x891 | 411×891 | 48/24 | android |
| android-412x915 | 412×915 | 48/24 | android |
| android-412x960 | 412×960 | 48/24 | android |
| android-432x960 | 432×960 | 48/24 | android |
| android-480x1067 | 480×1067 | 48/24 | android |
| fold-cover-320 | 320×748 | 48/24 | fold-cover |
| fold-cover-344 | 344×882 | 48/24 | fold-cover |
| fold-cover-374 | 374×900 | 48/24 | fold-cover |
| fold-inner-600 | 600×720 | 48/24 | fold-inner |
| fold-inner-720 | 720×840 | 48/24 | fold-inner |
| fold-inner-768 | 768×896 | 48/24 | fold-inner |
| fold-inner-820 | 820×972 | 48/24 | fold-inner |
| fold-inner-996 | 996×744 | 48/24 | fold-inner |
| fold-inner-1080 | 1080×760 | 48/24 | fold-inner |
| android-pad-800 | 800×1280 | 48/24 | tablet |
| android-pad-900 | 900×1440 | 48/24 | tablet |
| android-pad-1280 | 1280×1920 | 48/24 | tablet |
| legacy-small | 320×568 | 48/20 | window |
| split-third | 320×1024 | 48/20 | window |
| split-half | 507×1024 | 48/20 | window |
| split-wide | 694×1024 | 48/20 | window |
| floating | 623×681 | 48/20 | window |
| floating-short | 744×540 | 48/20 | window |
| fractional | 419.5×877.25 | 48/20 | window |

每个窗口另跑横屏。补充横向安全边距、不同 DPR、无效安全区、跨 500px 连续性、4K 背板预算的独立测试。安卓 profile 并不保证等同于表中每台手机的出厂逻辑分辨率。

## 复现

```powershell
node --test tests/device-layout.test.js tests/runtime.test.js tests/visuals.test.js
node tools/audit-devices.js
node tools/capture-fx.js --devices-only
node tools/build.js dev
node tools/build.js release
```

真机优先顺序：用户反馈的 iPad → iPhone SE / 刘海 / 灵动岛大屏 → 低端安卓（三键导航）→ 主流安卓（手势导航）→ 安卓折叠内外屏 → iPad 分屏/悬浮窗。验收拉弓不触发系统手势、胶囊不挡暂停、手牌不盖弹弓、旋转/展开后触点不错位，另记录微信版本与性能。

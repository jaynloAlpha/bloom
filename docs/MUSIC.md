# 背景音乐接入

用户提供的 Suno 原始 MP3 保留在 `audio/music/`，不进入发布包。根目录 `music/` 是新生成的运行时音乐分包，不是母版目录。

| 源音乐 | 用途 | 游戏版本 |
| --- | --- | --- |
| Springy Circus Loop | 开场、普通下落、喘息、战后恢复 | music/flow.mp3，约24.48秒循环 |
| Carnival Swing | 密集波次、升压阶段 | music/pressure.mp3，约23.92秒循环 |
| Carnello Motif | Boss预警、Boss战 | music/boss.mp3，约22.81秒循环 |
| F-Major Flourish | 击败Boss后的奖励和换幕 | music/victory.mp3，约7.61秒，单次 |

三个长曲的自动节拍估计约117.45/120.19/126.05 BPM。这只是分析值，不是人工确认的节拍或调性。它们是独立编曲，不能当作严格同步的分轨叠加；当前按真实战斗状态渐变切换，不按歌曲时间硬安排Boss出场，不声称严格按小节切换。

普通和密集状态稳定一秒后切换，防止临界值跳变；常规渐变约1.25秒，Boss约0.45秒，胜利约0.25秒。返回某个循环时继续其原进度。胜利曲不会拖住下一幕出怪，弱网下未及时就绪的胜利反馈也不延迟补播。升级选卡保留音乐但降至40%混音增益；蓄力降至75%、扣血降至60%，平滑恢复。暂停、后台与静音暂停媒体并保留位置；失败停止，重开清理旧局状态。沿用暂停界面的声音开关。

首屏美术就绪后后台准备 `music` 分包，首次触摸前不创建或播放音乐媒体。音乐从不加入美术加载门禁；失败退避15秒重试，战斗照常进行。播放器最多两个（含待加载、渐变退出），使用浏览器媒体元素/微信InnerAudioContext播放压缩音频，不把长曲解码为大块WebAudio PCM。音效仍使用原有最多六路声音总线。音量写入限频，完成渐变后销毁退出播放器。

运行音乐使用44.1kHz、单声道、64kbps MP3，无封面和制作元数据，合计约0.604MiB。统一目标响度约-20 LUFS并预留峰值空间，最终MP3解码后检查没有削波。三个循环通过端点频谱/音量相似性选择片段，加入40毫秒离线交叉接缝；这不等于人工确认和声衔接完美。原曲完整保留，以后若有远程资源服务，可重新制作更长、更高码率版本。

## 制作与验证

```powershell
python -m pip install --target audio/tools/vendor imageio-ffmpeg==0.6.0
python tools/prepare-music.py
node tools/check-music.js
npm test
node tools/build.js dev
node tools/build.js release
node tools/check-art-package.js dist/release
```

脚本还使用Python的numpy/scipy；导入报告、母版SHA256、切片位置、节拍估计、最终解码峰值与接缝统计保存在 `audio/music/import-report.json`。真实Chromium播放报告在 `audio/music/browser-report.json`。自动化验证四种播放状态、循环、暂停冻结、恢复、原位置续播、静音和失败停止；浏览器脚本及资源错误为零。

项目保持主包4MiB、每分包4MiB、总包20MiB的保守预算，`check-art-package.js`按所有分包根目录扣除后计算主包，音乐不会被误算进主包。发布包约19.94MiB，剩余空间有限。

手机扬声器上的音乐/音效比例、各原曲的主观适配、循环和声、微信真机循环接缝、系统静音和音频中断恢复仍需实际试听，不以静音运行的浏览器媒体播放测试替代听感验收。

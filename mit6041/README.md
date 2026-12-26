# MIT 6.041｜概率系统分析与应用概率 · 25 讲动画源码

第 9 讲里，John Tsitsiklis 教授扔了 8 枚回形针，4 枚碰线，算出来 π ≈ 2。下面这帧就是他报出答案的那一刻。

![第 9 讲，八枚回形针，碰线的四枚标黄](example.png)

想看动画怎么做，先打开 [第 9 讲的投针代码](L09/part34.ts)。搜 `function clip` 看每枚回形针何时落下，搜 `const sim` 看后面的模拟。**8 枚来自课堂，10,000 次是计算机模拟**。固定种子 604109 的这次模拟有 3,229 次碰线，估计值约为 3.097。[逐次记录](L09/throws.csv)可用来核对。

## 自己渲染一帧

需要 Git、Node.js 22 和 npm。只取动画引擎和课程源码，不需要下载课堂视频、音轨或模型。

```sh
git clone --depth 1 --filter=blob:none --sparse --branch feat/course-reader https://github.com/siddhartha-yz/cs336-lecture-animation.git
cd cs336-lecture-animation
git sparse-checkout set studio mit6041
npm ci --prefix studio --no-audit --no-fund
node mit6041/frame.cjs L09 1799 example.png
```

参数依次是**讲号、从正片开始算的秒数、输出文件**。试试 `L01 14` 看开场，或 `L10 350` 看教授停下讲解、动笔板书时的画面。要看第一枚回形针落下，用 FFmpeg 编码 180 帧：

```sh
node mit6041/frame.cjs L09 1765 - 180 | ffmpeg -v error -f rawvideo -pixel_format rgba -video_size 1920x1080 -framerate 60 -i - -c:v libx264 -pix_fmt yuv420p -threads 2 clip.mp4
```

输出为 **1080p、60 fps 的无声动画**。运行 `node mit6041/check.cjs` 可检查 25 讲的时间线、抽帧渲染并核对预告剪点。加一个输出目录参数可保存检查帧。

## 按讲找代码

讲名链接到动画工程，右栏链接到 MIT OpenCourseWare 原课。每讲的 `lecture.json` 记录六章起止秒数、原片偏移和成片帧数。

| 讲次 | 动画源码 | 原课 |
| --- | --- | --- |
| L01 | [概率模型与公理](L01/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-1-video/) |
| L02 | [条件概率与贝叶斯法则](L02/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-2-video/) |
| L03 | [独立性](L03/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-3-video/) |
| L04 | [计数](L04/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-4-video/) |
| L05 | [离散随机变量、概率质量函数与期望](L05/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-5-video/) |
| L06 | [离散随机变量举例与联合概率质量函数](L06/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-6-video/) |
| L07 | [多个离散随机变量](L07/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-7-video/) |
| L08 | [连续随机变量](L08/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-8-video/) |
| L09 | [多个连续随机变量](L09/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-9-video/) |
| L10 | [连续型贝叶斯法则与导出分布](L10/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-10-video/) |
| L11 | [导出分布、卷积、协方差与相关系数](L11/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-11-video/) |
| L12 | [迭代期望、全方差与随机项数的和](L12/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-12-video/) |
| L13 | [伯努利过程](L13/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-13-video/) |
| L14 | [泊松过程（一）](L14/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-14-video/) |
| L15 | [泊松过程（二）](L15/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-15-video/) |
| L16 | [马尔可夫链（一）](L16/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-16-video/) |
| L17 | [马尔可夫链（二）](L17/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-17-video/) |
| L18 | [马尔可夫链（三）](L18/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-18-video/) |
| L19 | [弱大数定律](L19/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-19-video/) |
| L20 | [中心极限定理](L20/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-20-video/) |
| L21 | [贝叶斯统计推断（一）](L21/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-21-video/) |
| L22 | [贝叶斯统计推断（二）](L22/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-22-video/) |
| L23 | [经典统计推断（一）](L23/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-23-video/) |
| L24 | [经典统计推断（二）](L24/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-24-video/) |
| L25 | [经典统计推断（三）](L25/) | [视频](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-25-video/) |

## 从画面找到实现

- **场景与推导**：[第 9 讲时间线](L09/timeline.json)用 `startFrame` 和 `frames` 标出每个场景。[index.ts](L09/index.ts) 把六章分给三个绘图文件：`part12.ts`、`part34.ts`、`part56.ts`。用场景 ID 定位绘图函数。第 1 讲的两段角色演示另见 [performance.cjs](L01/performance.cjs)。
- **板书与停顿**：第 10 讲按幕存放。[map.json](L10/map.json) 把课堂秒数对到场景帧，[board.cjs](L10/board.cjs) 插值，再由 [chalk.cjs](L10/chalk.cjs) 同步书写。第 [13](L13/lecture.json)、[17](L17/lecture.json) 讲为保留轻声和板书，分别记录了画面和声音的剪除区间。
- **声音与字幕**：正片保留英语课堂原声，不用合成配音。每讲 `mix.json` 记录选曲、进出点与响度；[预告混音函数](L00/duck.py)用 NumPy 处理自备的 48 kHz 单声道人声和双声道音乐。完整制作原则见[文案](../studio/EDITORIAL.md)和[原声、字幕与板书](../studio/READING.md)。

### 第 0 集、双语字幕与封面

[预告时间线](L00/timeline.json)里，`shots` 是 10 个画面剪点区间，`voice` 是 6 段原声的定位数据，`pages` 是 18 组中英字幕。英文跟口播，中文用 LaTeX 排公式。下面的命令先在新目录里生成字幕卡和片尾图层：

```sh
# 另需 Python 3、XeLaTeX（xeCJK）、pdftocairo、Arial 和 Noto Sans/Serif CJK SC
python3 mit6041/captions/example.py trailer
(cd trailer && node ../mit6041/L00/title.cjs)
```

如有按本版时间线渲染的 1080p60、YUV420P 无字幕视频，把 L01、L09、L10、L16、L20 的文件按 `L01.mp4` 等命名，放进 `trailer/`。安装 FFmpeg、PyAV 和 NumPy 后运行：

```sh
(cd trailer && python3 ../mit6041/L00/cut.py preview)
```

`preview` 抽出 27 帧，换成 `render` 输出无声净画面和内嵌字幕版。更换输入后在新目录重做，避免复用旧的开场和片尾缓存。[封面脚本](L00/cover.cjs)在当前目录运行：`node mit6041/L00/cover.cjs original.mp4 edition.mp4`。两个输入分别是第 1 讲原片和动画版；脚本把同一时刻的课堂与动画拼在一起，裁切坐标按原片尺寸设定。

## 来源与使用范围

John Tsitsiklis · MIT OpenCourseWare · [6.041SC Probabilistic Systems Analysis and Applied Probability, Fall 2013](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/)。本项目是非官方学习改编，包括剪辑、动画重绘、模拟和双语字幕。动画编程和字幕制作有 AI 辅助。

原课视频标注 [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/)，课程页面与本人的课程改编内容采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)。使用时请保留署名、注明改动并遵守[原课条款](https://ocw.mit.edu/pages/privacy-and-terms-of-use/)。引擎与第三方依赖按各自条款使用。

这里提供动画源码和预告字幕示例，不含课堂录音、原视频、整讲字幕包、成片或音乐文件。Vincent Rubinetti 的配乐授权仅限已说明的频道和用途，不随源码转授；复用时请自行取得授权或另选音乐。详见[配乐使用记录](../studio/MUSIC.md)。

# 走进 GPU 内部：内存层级、线程束与 FlashAttention

*GPUs: Memory Hierarchy, Warps & FlashAttention* · CS336 Lecture 5

每个 Act PR 负责 `src/acts/act<k>/` 下的 12 镜。替换本幕 `scenes.ts` 的画法，新增的装置也放在本幕目录里；Remotion 的 `FullAct1`–`FullAct7` 和原生 Skia 走同一个画手入口。普通占位镜是一把字幕时尺：柱宽是这句字幕的帧数，柱高是字符数，金线是当前帧。它供作者查切点，随后换成正式装置。

**分幕开发时，在本幕的 `cut.json` 调整字幕窗口。** 初始窗口来自 `intake/l05/word-timings.json` 的 `sub_windows`。可以拆句或并句；窗口不能相交或超出口播，拼回的文字须与 `narration.json` 的 `sub` 逐字相同。并行开发时只锁镜序及 `id / kind / frames / holdFrames`；总装精修时，`src/data/cut.json` 的 84 条镜头须与各幕逐条一致。若获准补译，同步相应镜头的 `narration.json` 和纯文本 `voice-manifest.json` 的 `sub`，并把定稿窗口同步至 `word-timings.json` 的 `sub_windows`。章卡位于各幕第一镜的口播内，`chapterOut` 对齐英文分句末帧，不占额外时长。

口播共 167,034 帧。每幕一处提问，落音后保留末句并显示 180 帧金色思考环；第 84 镜另留 90 帧。总计 **168,384 帧，即 46:46.4（60 fps）**。文献切面预留在 1.11、2.9、3.7、5.6、6.7、7.7。4.4 距 3.7 仅 299.27 秒，保留黑底琉璃金字塔。

从仓库根目录进入工程，可单查本幕或抽一张带字幕的帧：

```sh
cd lectures/l05
npm ci --prefer-offline --no-audit
node scripts/check-40m-act.mjs 4
npm run still -- FullAct4 build/pyramid.png --frame=6329
```

合幕前运行 `npm run typecheck && npm run check:frames`。字体已覆盖定稿口播、分镜和工程源码；引入新字时，用 FontTools 和本机 Noto Serif CJK SC 运行 `python3 scripts/rebuild-font.py`。

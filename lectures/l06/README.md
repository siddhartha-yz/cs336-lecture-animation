# 手写算子核函数：性能剖析、CUDA 与 Triton 实战

接手一幕时，在 `src/acts/act<k>/scenes.ts` 把单行双语标题替换为分镜中的装置。每幕 12 镜，镜名取自分镜锚点；Studio 的 `FullAct1`–`FullAct7` 可看带字幕的整幕，`Shots` 可看单镜。只改本幕的画面、动画节拍或字幕，无需改共享文件。

从本 worktree 根目录检查第三幕：

```bash
cd lectures/l06
node scripts/check-40m-act.mjs 3
```

**修字幕断词**：改本幕 `cut.json` 的 `captions`。初始窗口取自 `intake/l06/word-timings.json` 的 `sub_windows`；调整后，各窗仍是镜内 60 fps 的左闭右开区间，互不重叠，拼接须逐字等于 `narration.json` 的 `sub`（含空格）。合集 `src/data/cut.json` 记录初始帧表；跨幕只核对镜头顺序、类型、口播帧数和停顿，不同步字幕断点。

**读帧钟**：`frames` 只计口播；画面长度为 `frames + (holdFrames ?? 0)`。提问落音后追加 180 帧，保留末句字幕并显示金色倒计时；最后一镜另留 90 帧收尾。合幕前在本目录跑 `npm run typecheck && npm run check:frames`。

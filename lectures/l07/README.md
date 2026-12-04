# L07 · 跨卡通信与并行原语

接手一幕，只改 `src/acts/act<k>/index.ts` 和同目录的 `cut.json`。每幕 12 镜；七套可运行的分镜草模分别画出互联层级、集合通信、NCCL 软件栈、批次分片、矩阵分块、流水线和节点拓扑。按锁定的[分镜](../../intake/l07/storyboard.md)和[数值出处](../../intake/l07/sources.md)替换本幕草模，无需改总表、其他幕或共享渲染器。

从本 worktree 根目录进入工程，先看其中一镜：

```bash
cd lectures/l07
npm run still -- reduce_scatter_sum_and_shard_simultaneously build/sum.png --frame=1066
npm run check:act -- 2
```

`npm run studio` 中的 `Shots` 收录全部 84 镜（Remotion ID 把下划线换为连字符）；`FullAct1`–`FullAct7` 使用同一套画面和字幕。预览默认静音，无需私有音频。主画面止于 y=890；字幕逐窗绘成单行。配色和纸面规则见[视觉宪法](VISUAL_CONSTITUTION_v2.md)。

### 两种观看时钟

| 版本 | 60 fps 总长 | 提问镜 |
| --- | ---: | --- |
| 锁帧母版（默认） | **166,386 帧 · 46:13.100** | 保留口播及下一镜的原始位置，不插停顿，不在说话时转圈 |
| 思考版（`StudyAct1`–`StudyAct7`） | **167,646 帧 · 46:34.100** | 7 个问题各在落音后追加 180 帧静默，保留末句字幕，显示金色圆弧 |

`frames` 始终是[签核口播帧数](../../intake/l07/voice-manifest.json)；七个问题的 `holdFrames: 180` 是可播放的追加静默，不计入口播。录音没有预留这 21 秒。看第一幕问题的思考窗：`npm run still -- odd_nine_gpu_straggler_riddle_q build/pause.png --with-holds --frame=1905`。

### 改本幕，最后再合表

- `index.ts` 的画师使用 `Clock`、`Stage` 和本幕镜表。初始 `open / focus / settle` 取自真实词首。需要新的动作节拍时，从[词时钟](../../intake/l07/word-timings.json)选帧，位置用浮点插值。图片可放到 `public/plates/act<k>/`，在本幕 cut 的 `plates` 中声明，用 `g.plate('act2/图名', …)` 访问。
- 字幕 `[起帧, 止帧, 原文]` 左闭右开。改断句可以调整边界，拼接须逐字等于[锁稿](../../intake/l07/narration.json)的 `sub`（含空格）。`npm run captions:rebuild -- 2` 会用对齐稿 **替换第二幕的字幕**，保留其他字段。人工精排后无需运行。
- 并行开发运行 `npm run typecheck && npm run check:frames`；跨幕只比对 `id / kind / frames / holdFrames`，不会因别人改了合法断句而失败。七幕收齐后，集成人员运行 `npm run sync:master`；母版拼接入口会拒绝与各幕不同步的字幕或画面 cue。

### 宿主机出片

在 **worktree 根目录** 运行以下命令，用宿主机的全局渲染锁逐幕出片。它调用本讲的原生 Skia 渲染脚本，读取签核的逐镜 WAV 和[四乐章配乐清单](../../intake/l07/music.json)，首选可用的 RTX NVENC。`CS336_NATIVE_WORKERS` 是上限，即使显式传入更多 `--workers` 也不会突破。

```bash
(
  set -e
  for k in 1 2 3 4 5 6 7; do
    python3 pipeline/render_host.py l07 --act "$k" --engine native --native-workers 1 --skip-check
  done
  python3 pipeline/render_host.py l07 --script render:40m:full --engine native --skip-check
)
```

`--skip-check` 用于同版源码已跑过上述门禁时。输出在仓库的 `local/renders/l07/`：`l07-40m-full.mp4`（干声）和 `l07-40m-full-bgm.mp4`（侧链配乐）。每帧对应 800 个 48 kHz 样本；替换成片前，脚本用 ffprobe 分别核视频帧数、两轨零起点及精确结束时间。如需单独导出思考版，在本讲目录依次调用 `npm run render:40m:act -- <k> --engine=native --with-holds` 和 `npm run render:40m:full -- --with-holds`；文件名带 `-study`。宿主机想单测合片链路可用 `npm run check:mux`：只编码 83 帧，两种混音都走实际拼接与验轨代码。

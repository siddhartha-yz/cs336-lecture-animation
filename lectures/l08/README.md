# CS336 Lecture 8 · 千卡集群实战兵法：ZeRO 算术、3D 并行与前沿大模型拆解

接到第 *k* 幕，只改 `src/acts/act<k>/`。每幕的 `scenes.ts` 已按 12 个定稿镜号挂上可替换的动图，`cut.json` 决定它们何时出现。Studio、单镜和宿主机都直接读分幕文件。比如第二幕的 ZeRO 账本用同一条 GB 标尺画出 DDP、ZeRO-1、ZeRO-2、FSDP 的每卡状态显存。

从仓库根目录进入工程；若没有依赖，先在本目录运行 `npm ci`。

```bash
cd lectures/l08
node scripts/check-40m-act.mjs 2
npm run still -- adamw-16-psi-byte-audit build/adamw.png --frame=1000
npm run studio -- --port=3096
```

Studio 的 `/FullAct2` 带中文字幕，`/Lecture` 连播七幕，**Shots** 可单看一镜。镜表 ID 保留下划线；单镜 Composition ID 用连字符。预览默认静音，不需要复制私有人声。

| 幕 | 可接手的主装置 |
|---|---|
| 1 | NVSwitch 节点、机内外带宽、光互连芯片阵列 |
| 2 | 混合精度 AdamW 字节账本与集合通信 |
| 3 | 流水线微批波前、反向传播的两条依赖 |
| 4 | MLP 列切与行切、TP 与 SP 的激活账本 |
| 5 | 环传 KV、因果掩码、词元到专家的路由 |
| 6 | 全局批预算、通信重叠上限与设备布局 |
| 7 | Llama 3 的两种上下文配置、DeepSeek-V3 与前沿训练配方 |

### 一镜只有一只时钟

`frames` 是实际口播帧数；字幕是镜内左闭右开区间 `[from, to, text]`。初始字幕窗原样来自 [word-timings.json](../../intake/l08/word-timings.json)，每镜的 `focus` 对应同文件中的英文词首。可在本幕细调字幕切点、`cues`、`beats` 和 `stableFrames`；字幕拼接必须等于定稿 `sub`，最后一窗必须止于 `frames`。画面对象、数值与单位见[分镜](../../intake/l08/storyboard.md)和[资料来源](sources.md)。

口播 **171,890 帧**。7 个提问各在落音后保留最后一句字幕和 180 帧金色思考环；末镜另定格 90 帧。画面共 **173,240 帧，48:07 又 20 帧（60 fps）**。镜内硬切按相邻两帧的图元判定；正文、字幕及思考环在 Remotion 与 Skia 共用同一套画法。

### 分幕时只锁时钟，总装时才同步整表

```bash
npm run typecheck && npm run check:frames
```

七幕并行自检。跨幕只比 `id / kind / frames / holdFrames`，不要求编辑中的字幕、cue、稳定帧跟主索引相同。分幕开发者不改 `src/acts/index.ts`、`src/data/cut.json` 或共享字体。七幕归并后，由总装者运行 `npm run sync:master` 汇总完整镜表；合片入口会拒绝过期索引。若新增汉字，用装有 FontTools 和 Brotli 的 Python 运行 `python3 scripts/rebuild-font.py`，也可运行 `uv run --with fonttools --with brotli scripts/rebuild-font.py`。脚本通过 Fontconfig 选取 Noto Sans/Serif CJK SC Regular；两份字形子集均随工程提供。

### 宿主机出片

在**仓库根目录**运行。先分别渲染 1–7 幕，每次一幕，再合片；完整渲染不在受限沙箱内运行。

```bash
python3 pipeline/render_host.py l08 --act 2 --engine native --native-workers 1
python3 pipeline/render_host.py l08 --script render:40m:full --engine native
```

输出均在 `local/renders/l08/`：单幕 `l08-40m-act<k>.mp4`、干声全片 `l08-40m-full.mp4` 和配乐全片 `l08-40m-full-bgm.mp4`。原生 Skia 默认单 worker，可通过 `CS336_NATIVE_WORKERS` 限流；继承 nice 19 和空闲 I/O 优先级。合片按每视频帧 800 个 48 kHz 采样插入思考静默，从 [music.json](../../intake/l08/music.json) 取四乐章及混音参数，并将交叉淡化中心对齐第 4、6、7 幕开头。

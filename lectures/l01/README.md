# 把字拼成词元 · L01 Act 1–3

**审第二、三幕：** 打开仓库根目录下的 `local/renders/l01/l01-act2-3.mp4`。从 `aab` 的两种切口开始，到为模型追加两行参数结束：10 镜，12,185 帧，**3:23.083 / 1080p60**，带 Orus 原声和 86 条压印中文字幕。第三幕从 **1:22.917** 开始。

第一幕的母片仍是 `local/renders/l01/l01-act1.mp4`：8 镜 + 问句后的 5 秒 OP，9,441 帧，**2:37.350**，60 条小句字幕。Studio 的 `Lecture` 将三幕顺接到第 18 镜，共 21,626 帧（6:00.433）。

## 看一镜，或在 Studio 对帧

从仓库根目录进入工程。预览和静帧只需要 Node.js、Chrome/Chromium 和本地字体包，不需要声音目录。可以用 `REMOTION_BROWSER` 指定浏览器。

```bash
cd lectures/l01
npm ci
npm run still -- Act2-3 build/utf8-error.png --frame=3941
npm run studio -- --port=3097
```

在 [Studio / Act2-3](http://127.0.0.1:3097/Act2-3) 按新母片的时间码对帧；[Act1](http://127.0.0.1:3097/Act1) 保留原剪辑，[Lecture](http://127.0.0.1:3097/Lecture) 是三幕连续版。`Shots` 中可单看不带字幕的镜头。三者共读 [cut.json](src/data/cut.json)，镜内从 0 起算，字幕在出点帧消失。

| 新母片入点 | 镜号 | 看什么 |
| ---: | --- | --- |
| 0:00.000 | `encode_order_q` | `aab` 的两个候选共享中间的 `a` |
| 0:12.083 | `encode_min_rank` | 256 先于 257；规则表外侧的箭头指向依赖它的 258 |
| 0:33.400 | `decode_bytes` | 两组词表切片落入同一条字节流，只做一次 UTF-8 解码 |
| 0:45.417 | `invalid_utf8` | 并排检查 `97 / 0x61` 与 `128 / 0x80` 的开头位 |
| 1:06.783 | `errors_replace` | 打开替换开关，整串返回 `a�a` |
| 1:22.917 | `regex_why` | `dog.`、`dog!`、`dog?` 各占一个槽 |
| 1:44.333 | `regex_split` | 刀切出五个独立片段；`␣you` 的空格在墙内 |
| 2:07.800 | `special_tokens` | 词表有 50,257 项，最后一项的地址是 50256 |
| 2:34.067 | `vocab_tradeoff` | 用同一串、同一窗口量序列、矩阵和词频 |
| 3:02.517 | `vocab_surgery` | 两张矩阵同时追加行；旧行锁住，新增行开始更新 |

新母片的局部帧加 **9,441** 即为 `Lecture` 的帧号。例如母片 f3941（单字节 `0x80`）可用以下命令定位：

```bash
# 仓库根目录
python3 production/cs336-lecture-animation/scripts/locate_feedback.py lectures/l01/src/data/cut.json '#13382'
```

### 第一幕与 OP 的原帧号

| 镜号 | 整片帧 [入, 出) | 看什么 |
| --- | ---: | --- |
| `cold_open` | 0–1134 | 四条线索汇入切刀；暗态的 `shop` 仍能读清 |
| `token_atom` | 1134–2268 | 301、1831、8396 按顺序送回 `st · raw · berry`，再按行查嵌入表 |
| `unicode_limit` | 2268–3278 | 上尺量码点，下尺数 Unicode 15.1 已收字符 |
| `utf8_tradeoff` | 3278–4568 | 4 个字符展开为 10 个字节，注意力方阵从 4 × 4 长为 10 × 10 |
| `core_question` | 4568–5273 | 天平一边保住字节底座，另一边收短序列 |
| `op` | 5273–5573 | 5 秒静音片头，开入下一镜的实际首帧 |
| `bpe_idea` | 5573–6692 | 逐窗计次，4 次 `aa` 命中只产生 2 处互不重叠的替换 |
| `bpe_trace` | 6692–8057 | 三次合并：`L: 11→9→7→5`，`V: 4→5→6→7` |
| `bpe_to_bytes` | 8057–9441 | 在 0–255 之上学到 256、257、258；新串 `aaabc` 编为 `[258, 99]` 再还原 |

## 用锁定音轨出母片

在有 `local/voice/l01/` 的审片机上，从仓库根目录运行：

```bash
(cd lectures/l01 && npm run render:act2-3)
python3 lectures/l01/scripts/check-preview.py local/renders/l01/l01-act2-3.mp4 \
  --cut lectures/l01/src/data/cut.json --edit act2-3
```

导出器先对照 `voice-manifest.json` 的两幕逐镜核对顺序、帧数和完整字幕，再顺接十条 48 kHz 单声道 PCM。每视频帧是 800 个采样；实录切口与其整数帧相差最多 640 个采样（13.33 ms）。镜间保留全部原采样，片尾补 160 个零采样到 f12185。写入正式路径前，导出器把成片 AAC 解码，按每条原 WAV 的原始采样位置逐段比对。

字幕先用本地 Whisper large-v3 将**送读文本**对齐到各自的 WAV，再用 `silencedetect` 的停顿校正小句入退；屏幕保留锁稿的**显示文本**。例如 `encode_min_rank` 的「256」在镜内 f520，`regex_split` 的「空格」在 f1012，动作锚点不挪到句首。

**重出首幕**用 `npm run render:act1`，无需准备后十镜音轨。它逐镜补齐或裁去不足一帧的静音底噪，保留 240,000 个片头静音采样；对原文件运行 `check-preview.py … --cut lectures/l01/src/data/cut.json` 仍按首幕检查。两个导出命令都支持指定声音目录与输出路径：

```bash
# lectures/l01/
npm run render:act2-3 -- /path/to/voice/l01 /path/to/l01-act2-3.mp4
```

旧两镜样片仍用 `npm run render:pilot` 从 `local/voice/l01-pilot/` 按 [pilot.json](src/data/pilot.json) 的 2,428 帧重出。切口、码点、字节与矩阵的读法见[数值来源](sources.md)。

## 提交前自检

从仓库根目录运行。公开源码检查不读取私音。

```bash
python3 pipeline/lecture.py check l01 &&
python3 pipeline/check_palette.py lectures/l01 &&
python3 -m unittest discover -s pipeline/tests &&
(cd lectures/l01 && npm run typecheck && npm run lint:visuals && npm run check:frames)
```

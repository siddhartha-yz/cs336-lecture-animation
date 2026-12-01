# 把字拼成词元 · L01 Act 1

在一排固定的 `a a a b d a a a b a c` 下，看操作行从 11 格缩到 5 格。参照尺不动：每一轮都可以沿金色或彩色括号，看清被合并的是哪几个原字符。

**审片入口：** 仓库根目录下的 `local/renders/l01/l01-act1.mp4`。片长 **2:37.350**（9441 帧，1080p60），带 Orus 口播和 60 条压印小句字幕。OP 位于问句之后。

## 看一镜，或在 Studio 对帧

从仓库根目录进入工程。预览和静帧只需要 Node.js、Chrome/Chromium 和本地字体包，不需要声音目录。可以用 `REMOTION_BROWSER` 指定浏览器。

```bash
cd lectures/l01
npm ci
npm run still -- Lecture build/third-merge.png --frame=7930
npm run studio -- --port=3097
```

打开 [Studio / Lecture](http://127.0.0.1:3097/Lecture) 看带字幕的 Act 1；**Shots** 下可以逐镜看清片（例如 `bpe-trace`）。[cut.json](src/data/cut.json) 是本幕唯一画面时钟：镜内从 0 开始，字幕的出点不含在显示区间内。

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

整片帧号可直接反查，例如从仓库根目录运行：

```bash
python3 production/cs336-lecture-animation/scripts/locate_feedback.py lectures/l01/src/data/cut.json '#7930'
```

## 用锁定音轨出母片

在有 `local/voice/l01/` 的审片机上，从仓库根目录运行：

```bash
(cd lectures/l01 && npm run render:act1)
python3 lectures/l01/scripts/check-preview.py local/renders/l01/l01-act1.mp4 \
  --cut lectures/l01/src/data/cut.json
```

导出器对照 `voice-manifest.json` 的 `acts.act1` 和八条 cue 核对镜长、顺序和完整字幕，逐镜读取 48 kHz 单声道 PCM。每帧对应 800 个采样；仅在镜尾补零或去掉不足一帧的底噪以对齐整数边界，不调速。OP 单独写入 240,000 个零采样。写入正式路径前会核对成片帧数、音频流，并将解码后的八段 AAC 对原 WAV 做零偏移相关检查。

本次小句由**实录波形**定时：先把已锁送读文本在各自 WAV 上用本地 Whisper large-v3 做强制词对齐，再用 `silencedetect` 的停顿校正入退点；连续语流的动作用具体词首，不硬贴字幕首帧。例如 `utf8_tradeoff` 的「256」在镜内 f462，「二次」在 f1136。问句最后的语音在本镜 f668 附近结束，到镜尾仅余 37 帧；接下来的 OP 延续天平，至 OP f53 才开始显标题，末字到标题仍有约 1.5 秒。

如需指定声音目录或输出位置：

```bash
cd lectures/l01
npm run render:act1 -- /path/to/voice/l01 /path/to/l01-act1.mp4
```

**旧两镜样片**仍可用 `npm run render:pilot` 从 `local/voice/l01-pilot/` 按 [pilot.json](src/data/pilot.json) 的 2428 帧重出；在 Studio 选择 `Pilot` 即可看旧时钟。`Lecture` 的静帧和旁车字幕使用本幕时钟。切分、码点、字节及合并规则见[数值来源](sources.md)。

## 提交前自检

从仓库根目录运行。公开源码检查不读取私音。

```bash
python3 pipeline/lecture.py check l01 &&
python3 pipeline/check_palette.py lectures/l01 &&
python3 -m unittest discover -s pipeline/tests &&
(cd lectures/l01 && npm run typecheck && npm run lint:visuals && npm run check:frames)
```

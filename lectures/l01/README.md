# 把字拼成词元 · L01

审第四幕，打开 `local/renders/l01/l01-act4.mp4`；从头看，打开 `local/renders/l01/l01-full.mp4`。两份都是 **1920 × 1080 / 60 fps** 的带声母片：Orus 讲英文，字幕只用锁定的中文显示稿，中英术语留在画面上。路径相对仓库根目录。

| 母片 | 镜头 | 中文字幕 | 总帧数 | 时长 |
| --- | ---: | ---: | ---: | ---: |
| 第四幕 `l01-act4.mp4` | 5 | 37 条 | 6,959 | 1:55.983 |
| 全集 `l01-full.mp4` | 23 | 173 条 | 28,591 | 7:56.517 |

### 第四幕从哪里看

| 第四幕入点 | 全集入点（帧号） | 画面 |
| ---: | ---: | --- |
| 0:00.000 | 6:00.533（21632） | 四个开场问题再摆一次：用字符尺和词块窗分别读拼写、倒序、算术和中文。 |
| 0:23.283 | 6:23.817（23029） | `ice cream shop` 只要三块；把空格留在提示末尾，`␣shop` 就变成 `220` 和 `24643`。 |
| 0:48.917 | 6:49.450（24567） | 在 GPT-J 嵌入散点上放大孤立的小簇，再看早期聊天模型如何把复述答成 `distribute`。 |
| 1:08.000 | 7:08.533（25712） | 两份语料流入不同的表：词表已有行号，训练流量为零的嵌入行却原样进入前向计算。 |
| 1:32.450 | 7:32.983（27179） | 同一条 T 恤商品记录，JSON 116 格，YAML 99 格。两把尺最终归回开场的 `Tokenizer`。 |

[镜表](src/data/cut.json)以 60 fps 记镜内整数帧；第四幕的局部帧号加 **21,632** 就是全集帧号。23 段英文共 28,501 帧。第 23 镜在 f28501 收声后另留 **90 帧**无字幕定格。播放顺序紧贴同一条实录，中途不插入归档中文版的 5 秒 OP。

### 对帧与复渲

```bash
# 仓库根目录
cd lectures/l01
npm ci
npm run still -- Act4 build/trailing-space.png --frame=2866
npm run studio -- --port=3097
```

在 [Studio / Act4](http://127.0.0.1:3097/Act4) 按短片的时间码对帧；[Full](http://127.0.0.1:3097/Full) 和 `Lecture` 都是英文全集，`Shots` 可单看不带字幕的一镜。源码预览默认静音，可用 `REMOTION_BROWSER` 指定 Chrome/Chromium。

```bash
# lectures/l01/，需本机有已签核的 local/voice/l01/
npm run render:act4
npm run render:full
python3 scripts/check-preview.py ../../local/renders/l01/l01-act4.mp4 --cut src/data/cut.json --edit act4
python3 scripts/check-preview.py ../../local/renders/l01/l01-full.mp4 --cut src/data/cut.json --edit full
```

导出器逐镜对 `voice-manifest.json`，再逐采样核对 23 条单镜 WAV 与 `full.wav`。全集使用连续的原声；第四幕从原 WAV 的 **360.540 秒**取样，不把音频切口硬挪到最近的视频帧。只在片尾补静音。写入正式路径前，脚本将候选 MP4 解码，在每镜原始采样位置比对声音；`check-preview.py` 另从压印画面逐帧检查字幕入退和安全区。两个导出命令都可接受 `-- /path/to/voice /path/to/output.mp4`。

字幕与动作分开对齐：字幕小句依英文实录词首及停顿入退，`beats[].wordFrame` 则标出物件真正变化的关键词。逐镜拼回字幕即为[锁稿](../../intake/l01/narration.json)的 `sub`。镜头中的 ID、散点坐标和配置计数见[数值来源](sources.md)。

### 源码门禁与历史剪辑

```bash
# 仓库根目录
python3 pipeline/lecture.py check l01 &&
python3 pipeline/check_palette.py lectures/l01 &&
python3 -m unittest discover -s pipeline/tests &&
(cd lectures/l01 && npm run typecheck && npm run lint:visuals && npm run check:frames)
python3 pipeline/lecture.py check-all
python3 pipeline/check_palette.py
```

有私音时，可再运行 `node scripts/check-english.mjs ../../local/voice/l01/voice-manifest.json --intake=../../intake/l01/narration.json`（工作目录 `lectures/l01/`）。改过画面文案时，在有 FontTools、Fontconfig 和 Noto Serif CJK SC Regular 的环境里运行 `python3 scripts/rebuild-font.py` 重建子集，再运行 `npm run check:frames`。

旧版 [Act1、Act2-3](src/data/zh-review.json) 和两镜 [Pilot](src/data/pilot.json) 仍可独立复剪：`npm run render:act1` 保留 300 帧 OP（仍可按原 ID `op` 单镜渲染），`npm run render:act2-3` 保留原两幕镜表，`npm run render:pilot` 保留 2,428 帧样片。前两者优先读 `local/voice/l01-zh-archive/`；在仍按旧布局存放中文签核音轨的机器上，原来的目录参数也可继续使用。

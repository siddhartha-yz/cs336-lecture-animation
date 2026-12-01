# 把字拼成词元 · L01 首幕样片

在 `strawberry` 上数三个 **r**，再看 GPT-2 实际收到的三块：`st | raw | berry`。第二镜沿用这颗草莓，让同一组整数先还原文字，再去嵌入表取行。样片止于第 2428 帧，不含后续 Unicode 或 BPE 教学段。

## 看一帧，或在 Studio 逐拍看

从仓库根目录运行。需要 Node.js、Chrome/Chromium、FFmpeg/ffprobe 和 Fontconfig；可用 `REMOTION_BROWSER` 指定浏览器。

```bash
cd lectures/l01
npm ci
npm run still -- Lecture build/spacing.png --frame=974
npm run studio -- --port=3096
```

打开 [Studio / Lecture](http://127.0.0.1:3096/Lecture) 看带字幕的完整画面。**Shots** 下的 `cold-open` 和 `token-atom` 是无字幕的独立镜头；镜表和原声仍用 `cold_open`、`token_atom`。例如，整片 f1822 的反向箭头在第二镜 f531。预览和静帧都不需要音轨或网络字体。

## 出带声审片

在已有 `local/voice/l01-pilot/` 的工作机，从仓库根目录运行：

```bash
(cd lectures/l01 && npm run render:pilot)
python3 lectures/l01/scripts/check-preview.py local/renders/l01/l01-pilot.mp4
python3 pipeline/review_clips.py \
  --input local/renders/l01/l01-pilot.mp4 \
  --out local/review-clips/l01 \
  --srt local/voice/l01-pilot/captions.srt
```

`render:pilot` 先把镜长、14 条字幕的文字和首尾帧逐一比对锁定 manifest；再由 Remotion 压印字幕，并从零时刻封装完整的 `full.wav` 为 48 kHz 单声道 AAC。不裁末尾、不变速。独立检出时可指定已有声音和交付位置：`npm run render:pilot -- /path/to/voice/l01-pilot /path/to/l01-pilot.mp4`。

## 对帧返工

`src/data/cut.json` 是唯一画面时钟：60 fps，镜内帧从 0 起，字幕区间左闭右开。`cold_open` 覆盖整片 [0, 1291)，`token_atom` 覆盖 [1291, 2428)。

| 整片帧 | 看什么 |
| ---: | --- |
| 564 · 662 | 三个 r 落到哪两块；三位数 127 与 677 的切口是否一致 |
| 758 · 874 | 同一句道谢占几格；把最后一个空格留在提示里时切口移到哪 |
| 1071 · 1291 | 四条样本汇入切刀；接点两侧保持同一姿态 |
| 1568 · 1822 | 编码按原顺序交付三个 ID；解码沿下行通道返回连续字符串 |
| 2123 · 2236 | 上下文占用按整格计数；对应行的前 8 个向量分量依次抽出 |

数值来自[实际词表和嵌入行](sources.md)。场景分别在 `src/scenes/cold-open.ts`、`token-atom.ts`。例如在仓库根目录用实际送审版的帧号定位：

```bash
python3 production/cs336-lecture-animation/scripts/locate_feedback.py lectures/l01/src/data/cut.json '#1822'
```

提交前从仓库根目录依次运行：

```bash
python3 pipeline/lecture.py check l01
python3 -m unittest discover -s pipeline/tests
cd lectures/l01
npm run typecheck && npm run lint:visuals && npm run check:frames
```

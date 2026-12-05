# L13 Act 5 多模态审片报告（R1）

- **对象**：`feat/l13-40m-act5` @ `0669eb3`
- **审片母片**：`local/renders/l13/l13-40m-act5.mp4`（`26M`, `1920x1080`, `60fps`, `26,592` 帧 / `443.20s`）
- **审片结论**：**APPROVE（0 Blocking / 0 Non-blocking）**

## 1. 静态门禁、边界与帧钟校验
- **Diff 边界**：`git show --stat 0669eb3` 仅改动 `lectures/l13/src/acts/act5/` 下 8 个文件（`citations.ts`, `cut.json`, `dolma.ts`, `marks.ts`, `rules.ts`, `scenes.ts`, `sources.ts`, `web.ts`），未触碰 `intake/`、`pipeline/` 或其他幕。
- **配色宪法**：`python3 pipeline/check_palette.py lectures/l13` → **PASS（0 errors）**。
- **防回归红线**：`python3 pipeline/check_guardrails.py --strict-sub-coverage lectures/l13`（及 `intake/l13`）→ **PASS（0 errors, 0 warnings）**。
- **平滑位移静态扫描**：`lectures/l13/src/acts/act5/` 无 `Math.round`/`Math.floor`/`Math.ceil` 离散跳格隐患。
- **音画与帧钟锁定**：
  - 12 镜（`01_pile_volunteers` – `12_dolma_mixed_sources`）逐镜帧数与 `intake/l13/voice-manifest.json` 100% 精确一致：`26,412` 口播帧 + `180` 提问静默帧（`07_which_wikipedia` `holdFrames=180`）= **`26,592` 帧**。
  - `ffprobe`：video `443.2000s` / AAC `443.2000s`，`start_time=0.000000`，**AV Δ = `0.0ms`**。

## 2. 多模态逐帧像素实审（17 帧）
抽取全部 12 镜代表帧 + `s01` 3 时刻（含 `≈275B` 与锁定字幕 `约合两千七百 50 亿个词元。` 核对）+ `07_which_wikipedia` `PREHOLD`/`HOLD` 对比帧 + 末帧共 17 张 1080p PNG（位于 `local/tmp/review-l13-act5/`，审毕已清理）：
- **01–04（The Pile 语料家族与来源剖析）**：`22 sources` 蓝青条阵（`≈825 GB text` / `≈275B tokens`，与字幕精确呼应）、Enron 邮件（`≈500K messages` / `≈150 users`）、Project Gutenberg `PG-19` vs `Books3`（`≈196K books`）分流、Stack Exchange `Posts.xml`（`Title` / `ParentId` / `answer Body` / `[Score] 票数`）构图克制精准，零重叠。
- **05–06（MassiveText / MassiveWeb 与 Gopher）**：`MassiveWeb` 手写规则（`字母占比 · Alphabetic words`）与 `MassiveText 10.5 TB` vs `Gopher 300B tokens (≈12%)` 曝光比例尺层次清楚。
- **07（提问镜 `which_wikipedia`）**：`Wikipedia (References [1])` → `[?]` → `Page text (引用目标 · Cited page)` 对比清晰；`PREHOLD` 0 抢跑，`HOLD` 帧金色倒计时圆弧居中位于 `正样本 · Positive example` 与单行问题（`顺着一条引用链接，应该用哪一端的页面来确定分类器的正样本?`）之间，留白充足。
- **08–12（LLaMA / RedPajama / RefinedWeb / FineWeb / Dolma）**：`Page text` `20 languages` 四语料块、`The Pile → LLaMA → RedPajama v1 (Together)` 配方谱系、`RefinedWeb`（`5-gram` `MinHash` 金括号 + 红色虚线排除 `learned quality filter`）、`FineWeb` `95 snapshots` 扇形汇聚与去重括号，以及 `Dolma` 七源混合（含 `Toxicity` / `rules + Jigsaw classifier` 管线）视觉质量极高；末帧平滑淡出无残影。

## 3. 阻塞项与建议
- **Blocking**：无。
- **Non-blocking**：无。
- 可直接合并 `feat/l13-40m-act5` 至 `feat/l13-40m-scaffold`。

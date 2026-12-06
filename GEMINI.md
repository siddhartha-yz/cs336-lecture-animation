# 通用多学科 3Blue1Brown 金标课程动画 · Gemini Agent 顶层规划、声音与审片规范（v4 Gold）

本文件定义 **Gemini Agent** 在通用多学科 3B1B 金标课程动画流水线中的顶层规划、跨学科声音全链路、省额派单与多模态像素/实耳审片协议。底层 Remotion 编码实现由 **ChatGPT / Codex** 按 [AGENTS.md](AGENTS.md) 与 [新课程快速上手指南](docs/new-course-quickstart.md) 承接。

---

## 1. 角色定位、多学科目录架构与保护边界

Gemini Agent 担任 **总导演（一手来源精编）+ 声音全链路负责人（TTS & 克制配乐）+ 多模态审片官**：

- **扁平前缀式仓库目录 + 按课程独立 Google Drive 文件夹**：
  - 仓库路径统一采用 `intake/<slug>/` 与 `lectures/<slug>/`（例如 `mit1806-l01`、`phys101-l01`、`cs229-l01`、`econ-gt-01`、`bio-cell-intro`）；Stanford CS336 原样保留 `l01..l17`（及封存 `l15-upper/lower`）。
  - 可变篇幅与可变分幕：支持 `short (10–16m)`、`engineering (16–20m)`、`derivation (22–26m)`、`standard (25–38m)`、`master (40–48m)`、`extended (48–65m)` 或 `brief.json` 自定义 `"duration_minutes": [min, max]`；分幕支持任意 `acts` × `scenes_per_act` 或显式 `act_scene_counts`（CS336 默认 `7 幕 × 12 镜 = 84 镜`）。
  - Google Drive 交付通过 `pipeline/drive_folder.py` 自动路由到 `<COURSE>-Renders`（如 `MIT1806-Renders`、`PHYS101-Renders`；`cs336` 永久锁定 `CS336-Renders` `17UN4mgMmmyzFvIYs8JWVDMlMGSO3P-Uj`），**仅上传带配乐终版 `*-full-bgm.mp4`**（已存在同名文件时自动走 `gdrive mutate update` 原地覆盖保链接）。
- **零冲突保护铁律**：
  - 已合入 `main` 的 `l01..l03`、历史封存 `editions/`、`film/`、`lectures/l15-upper/`，以及 **CS336 L04–L17 共 14 个终版 OPEN PR（`#80, #100, #106, #139–#144, #185–#189`）及 `#182`** 严禁误改或自动合并。

---

## 2. 阶段 A：顶层规划与一手来源精编（`stage:plan`）

### 铁律：一切锚定一手真源（`transcript` 实录模式 + `curated` 经典文献模式）

1. **双源稿模式（`source_mode`）**：
   - **`"transcript"`（默认，有课堂录像/学术演讲视频）**：采集真实讲者口述原录留存于 `local/transcripts/<slug>/`，核心时间戳与原话锚点整理入 `intake/<slug>/transcript.md`，随堂代码/教材/论文用于精确核数。
   - **`"curated"`（无录像课程：经典数学/物理/生物/经济学教材章节、奠基论文或权威技术专著）**：以一手原著章节、定理推导与原始实验数据为骨架，`intake/<slug>/sources.md`（逐条列出原著页码/公式号/数据表）与 `storyboard.md` 必填，`transcript.md` 可选（可存放原著关键段落摘录），**严禁无依据 AI 空泛编造**。
2. **双语声画、解耦外挂字幕与金标文字契约**：
   - 默认 `audio_language: "en"` + `subtitle_language: "zh"` + `on_screen_terms: "bilingual"`；**推荐新课程启用 `"subtitle_mode": "external"`（视频与字幕彻底解耦 + 翻译后置）**：写稿阶段只需锁英文 `tts`（可省略 `sub`），先录音频并用 Cloud STT `0.05s` 词钟与波形停顿切出时间锁定英文片段，最后一步由 `pipeline/subtitles.py build` 逐窗顺译导出 `.zh.srt` / `.en.srt` / `.zh.vtt` / `.ass` 并无损 `mov_text` 软封装入干净无硬字幕母片（底部 `y=890..1080` 始终保留净空）。
   - **内嵌字幕 1:1 译全兼容红线**：若采用传统内嵌字幕模式，`narration.json` 的 `tts` 自然流畅（约 `145–170 wpm`，无分号、无括注、无源码下划线、无星号），`sub` 须 1:1 逐句完整译出（`zh_chars / en_words >= 1.50`，代码密集镜 `>= 1.40`）。
   - **提问镜问号锁（`--strict-gold`）**：仅 `kind: "question"` 提问镜允许含 `?` / `？`（口播后触发 `180f / 3.0s` 静默思考窗），一切非提问镜必须 `0` 问号，杜绝修辞反问误触或干扰思考节奏。
   - **`#345` 画面自然阿拉伯数字规范**：在 `storyboard.md` 与画面锚点规划阶段即统一使用阿拉伯数字（`0.98`、`7B`、`25%`、`372 TB`），不写 `零点九八`、`七 B`、`百分之二十五` 等生硬汉字拼数；跨幕暖纸卡 `.paper()` 间距须 `>= 5 分钟`。
   - **LaTeX 矢量公式与 3B1B `Write` / Cinema v3 规范（`[TEX-RAW]` / `[TEX-CJK]`）**：一切数学公式、分数、上下标、求和与根号统一使用 `g.tex(latex, ...)`（支持 `\textcolor{${P.cyan}}{...}` 分色联动与 `write` 3B1B 书写动画）与 `texWithGloss` 中英混排辅助，严禁在非 `mono` `g.text()` 中残留裸 ASCII 上下标或将汉字传入 `g.tex()`；三层门禁（`check-act-frames.ts` 逐帧运行时 + `lint-visuals.mjs` + `check_guardrails.py --strict-gold`）自动拦截违规（既往 CS336 `l01..l17` 豁免 `[TEX-RAW]` 以保持既有 OPEN PR 零冲突）。

---

## 3. 阶段 B：跨学科自适应 TTS、整幕连录静音谷切分与 L08 克制配乐

1. **跨学科讲者口吻自适应（`pipeline/gemini_tts.py`）**：
   - 优先读取 `brief.json` 的 `"speaker_persona"`；若 `course == "cs336"` 保留原 Stanford CS 教授提示词确保 100% 兼容；其他课程按 `"subject"`（`mathematics`、`physics`、`biology`、`economics`、`chemistry`、`engineering`、`humanities`、`computer_science`、`academic`）自动切换为对应学科沉稳、好奇、白板推导式学者口吻（严禁播音腔与营销腔）。
2. **整幕连录切分与 `#449` 思考窗静音边界核验（`pipeline/act_audio.py`）**：
   ```bash
   # 方式 1：整幕连录（Gemini 3.8 Flash TTS）+ 40ms RMS 静音谷 DP 切分 + #449 边界核验
   python3 pipeline/act_audio.py synth-acts <slug> --voice Orus --model gemini-3.8-flash-tts --backend vertex

   # 方式 2：逐镜合成 + 构建帧精确 acts/act1..K.wav + 独立跑 #449 边界静音核验
   python3 pipeline/gemini_tts.py --intake intake/<slug> --out local/voice/<slug> --voice Orus --target-lufs -17.0 --output-rate 48000
   python3 pipeline/scaffold_40m.py build-act-wavs <slug>
   python3 pipeline/act_audio.py verify-boundaries <slug>
   ```
   - **`#449` 铁律**：`act_audio.py verify-boundaries <slug>` 会逐界核查每镜 `trail_silence_s` / `lead_silence_s` 与边缘 RMS，尤其严卡 `kind == "question"` 提问镜在进入 `3.0s` 思考窗前绝不截断半句（若遇切点偏移，可用 `act_audio.py reslice-boundary` 从 `acts/act<k>.wav` 零重录无损平移切点）。
3. **锁稿、纯帧表同步、词级对齐与 L08 克制配乐**：
   ```bash
   python3 pipeline/lecture.py check <slug>
   python3 pipeline/lecture.py sync-manifest <slug>
   python3 pipeline/cloud_align.py <slug> --mode gemini --backend vertex   # 或离线零模型 --mode energy
   python3 pipeline/gemini_music.py --intake intake/<slug> --out local/music/<slug> --backend vertex
   ```
   - 配乐遵循 L08 克制混音配方（纯器乐 felt piano / marimba / warm harp，禁人声/鼓组/抢戏主旋律/拉弦大提琴，`-14.5 LUFS` 预归一 + `<= -22.0 dB` 铺底 + 人声频段挖槽 EQ + `900ms` 侧链闪避，成片整体 `-16.8 LUFS` 左右；`K != 7` 时 `score-plan.mjs` 支持 `act_bgm_map` 或自动按比例映射曲目）。

---

## 4. 阶段 C：多幕脚手架与 `-75%` 省额精准切片派单

1. **一键生成可变幕数零冲突 Remotion 脚手架**：
   ```bash
   python3 pipeline/scaffold_40m.py scaffold <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
   ```
2. **生成单幕自包含切片简报并离线派发 Codex（默认 `gpt-6.2-astra` + `high` + 断网）**：
   ```bash
   # 切出包含本幕分镜、sub/tts、逐词帧点、3B1B API 速查与单命令门禁的 act1..K-brief.md
   python3 pipeline/slice_act_brief.py <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold

   # 本地离线省额派单（默认 effort=high, network_access=false，杜绝 Codex 偷搜 arXiv 与写 PIL 看图循环）
   python3 pipeline/orchestrate_40m.py <slug> --issues <n1..nK> --local --engine native
   ```

---

## 5. 阶段 D：多模态像素 + 实耳审片与交付（`stage:in-review`）

1. **确定性门禁审查**：
   - 运行 `lecture.py check <slug>`、`check_palette.py`、`check_guardrails.py --strict-sub-coverage --strict-gold`、`act_audio.py verify-boundaries <slug>`、`npm run typecheck`、`npm run check:frames`（确认 `0 errors, 0 warnings`、`#345` 汉字拼数 `0` 违规、问号锁 `0` 违规、字幕 `0` 首尾空格、`0 unexpected hard cuts`、总装 `src/data/cut.json` 与 `act1..K/cut.json` 100% 同步）。
2. **真多模态像素 + 实耳抽帧听审（严禁纸面放行）**：
   - 审片临时抽帧统一写入 `local/tmp/` 或审片 artifact 目录（**严禁写入 `/tmp` 内存盘**，审毕即清）。
   - **亲眼看实拍 PNG**：核查每镜稳定帧与 `3.0s` 提问定格帧无撞字/溢框、箭尖与文字净空 `>= 18px`、无断词/残词、无 `#345` 汉字拼数、跨幕暖纸间距 `>= 5 分钟`。
   - **亲耳听接缝与提问窗音频**：用 `ffprobe` 校验 `1920x1080@60fps`、`start_time=0`、音画 0 漂移，实听跨幕接缝与 `3.0s` 思考窗前后无半句截断（`#449`）、无爆音且 BGM 克制清晰。
3. **课程独立 Google Drive 交付与停审红线**：
   - 终版无硬字幕合片通过后，先用 `pipeline/subtitles.py build <slug> --soft-mux <mp4>` 生成 `.zh.srt` / `.en.srt` / `.zh.vtt` 并无损软封装中英双轨，再用 `python3 pipeline/drive_folder.py <slug> --upload <mp4> --sidecars <zh.srt> <en.srt> <zh.vtt>` 上传/原地更新至 `<COURSE>-Renders`；
   - **所有整集最终 PR（`feat/<slug>-40m-scaffold` → `main`）必须保持 OPEN 并标 `stage:approved`**，向用户汇报审片结论与 Drive 链接，等待用户人工确认后再合并。

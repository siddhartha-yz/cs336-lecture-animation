# 通用多学科 3Blue1Brown 金标课程动画 · 导演、声音、多 Agent 编排与审片规范（v5 Gold）

本文件定义 **主控导演 Agent（Gemini / Antigravity）** 在通用多学科 3B1B Cinema v3 金标课程动画流水线中的顶层规划、跨学科声音全链路、原生多 Agent 编排与多模态像素/实耳审片协议。分幕动画编码实现规范见 [AGENTS.md](AGENTS.md) 与 [新课程快速上手指南](docs/new-course-quickstart.md)。

> **v5 核心架构升级**：本流水线已正式**弃用 ChatGPT / Codex 派单**，全面切换为 **原生多 Agent Cinema v3 协作流**（高审美样板定调模型如 `Opus 5.5` 立 1 幕风格基准 + `gemini-4-neon-high` 并行承接其余各幕 + 实拍抽帧精修），同时 **100% 严格保留仓库既有的目录权限边界、独立 worktree/分支隔离、单幕预切片简报、全部确定性门禁、实拍多模态审片与 OPEN PR 人工确认合并机制**。

---

## 1. 角色定位、多学科目录架构与保护边界

主控 Agent 担任 **总导演（一手来源精编）+ 声音全链路负责人（TTS、Cloud STT 词钟 & 克制配乐）+ 多 Agent 编排与多模态审片官**：

- **扁平前缀式仓库目录 + 按课程独立 Google Drive 文件夹**：
  - 仓库路径统一采用 `intake/<slug>/` 与 `lectures/<slug>/`（例如 `minimax-m4-p1`、`mit1806-l01`、`phys101-l01`、`cs229-l01`、`econ-gt-01`、`bio-cell-intro`）；Stanford CS336 全系列 `l01..l17` 已全部定版合入 `main` 并原样封存。
  - 可变篇幅与可变分幕：支持 `short (10–16m)`、`engineering (16–20m)`、`derivation (22–26m)`、`standard (25–38m)`、`master (40–48m)`、`extended (48–65m)` 或 `brief.json` 自定义 `"duration_minutes": [min, max]`；分幕支持任意 `acts` × `scenes_per_act` 或显式 `act_scene_counts`。
  - Google Drive 交付通过 `pipeline/drive_folder.py` 自动路由到 `<COURSE>-Renders`（如 `MINIMAX-M4-Renders`、`MIT1806-Renders`；`cs336` 永久锁定 `CS336-Renders` `17UN4mgMmmyzFvIYs8JWVDMlMGSO3P-Uj`），**仅上传带配乐终版无硬字幕母片 `*-full-bgm.mp4` 及配套外挂字幕 sidecars（`.zh.srt`/`.en.srt`/`.zh.vtt`）**，二次更新自动走 `gdrive mutate update` 原地覆盖保链接。
- **零冲突保护与定版封存铁律**：
  - 已合入 `main` 的 Stanford CS336 全系列 `lectures/l01..l17/`、`intake/l01..l17/`、历史封存 `editions/`、`film/`、`lectures/l15-upper/`，以及所有进行中的整集 OPEN PR（如 `minimax-m4-p1` `#198`）严禁越界误改或未经用户确认自动合并。

---

## 2. 阶段 A：顶层规划与一手来源精编（`stage:plan`）

### 铁律：一切锚定一手真源（`transcript` 实录模式 + `curated` 经典文献模式）

1. **双源稿模式（`source_mode`）**：
   - **`"transcript"`（有课堂录像/学术演讲视频）**：采集真实讲者口述原录留存于 `local/transcripts/<slug>/`，核心时间戳与原话锚点整理入 `intake/<slug>/transcript.md`，随堂代码/教材/论文用于精确核数。
   - **`"curated"`（无录像课程：经典教材章节、奠基论文或权威技术报告）**：以一手原著章节、定理推导、公式编号与原始实验数据为骨架，`intake/<slug>/sources.md` 与 `storyboard.md` 必填，`transcript.md` 可选，**严禁无依据 AI 空泛编造**。
2. **双语声画、解耦外挂字幕与金标文字契约**：
   - 默认 `audio_language: "en"` + `subtitle_language: "zh"` + `on_screen_terms: "bilingual"`；**新课程默认启用 `"subtitle_mode": "external"`（视频与字幕彻底解耦 + 翻译后置）**：写稿阶段锁定英文 `tts`（可省略预写 `sub`），先录音频并用 Cloud STT `0.05s` 词钟与波形停顿切出时间锁定英文片段，最后由 `pipeline/subtitles.py build` 逐窗顺译导出 `.zh.srt` / `.en.srt` / `.zh.vtt` / `.ass` 并 1 秒无损 `mov_text` 软封装入干净无硬字幕母片（底部 `y=890..1080` 始终保留净空）。
   - **平台字幕跨词防误杀红线**：后置中文字幕导出前须核查跨词与跨行拼接敏感碰撞（如 `机器学习时代`→`机器学习早期阶段`、`加性交叉项`→`相加交叉项`、`块中共同`→`块内同时`、`8 台独立`→`8 台物理`）。
   - **提问镜问号锁（`--strict-gold`）**：仅 `kind: "question"` 提问镜允许含 `?` / `？`（口播后触发 `180f / 3.0s` 静默思考窗），一切非提问镜必须 `0` 问号。
   - **`#345` 画面自然阿拉伯数字规范**：规划与分镜阶段即统一使用阿拉伯数字（`0.98`、`2.74T`、`66B`、`1,589`、`372 TB`），严禁汉字拼数；跨幕暖纸卡 `.paper()` 间距须 `>= 5 分钟`。
   - **精炼 3B1B Cinema 与 LaTeX `Write` 规范（v3）**：新课程全幕默认按“精炼 3B1B Cinema”黄金平衡标准设计 —— 严禁重度霓虹光晕（`rect`/`text` `glow = 0`，仅运动焦点珠允许 `glow <= 8`）、零左上角 PPT 标题/角标药丸、零毛玻璃仪表盘堆砌、零口播与画面“进入第 N 幕”报幕、保持 55%–70% 纯黑负空间、戒除 `English · 中文` 机械中点刷屏；同时**保留并善用 16+1 邻近色渐变（`gradRect`/`fill2`）与高表现力 `cinema3d.ts` 3D 数学/工程舞台**（3D Roofline、3D 势阱、3D 层链、3D RoPE/芯片），配以滑移 `SurroundingRectangle`、聚光压暗、动态花括号与分色联动 `g.tex` `Write`；严禁非 `mono` `g.text()` 残留裸 ASCII 公式、严禁汉字塞进 `g.tex()`、严禁给 `write:` 设非零静止底值，且交付前必须通过 **全片逐 0.25 秒包围盒碰撞/裁边/穿字审计（全部归零）**。

---

## 3. 阶段 B：跨学科自适应 TTS、Cloud STT 精确词钟与 L08 克制配乐

1. **跨学科讲者口吻自适应（`pipeline/gemini_tts.py`）**：
   - 优先读取 `brief.json` 的 `"speaker_persona"`；否则按 `"subject"`（`mathematics`、`physics`、`biology`、`economics`、`chemistry`、`engineering`、`humanities`、`computer_science`、`academic`）自动切换沉稳、好奇、白板推导式学者口吻。
2. **整幕连录切分、Cloud STT 强制对齐与 `#449` 边界核验**：
   ```bash
   # 1) 整幕连录（Vertex Gemini 3.8 Flash TTS）+ 静音谷/STT 切分 + #449 边界核验
   python3 pipeline/act_audio.py synth-acts <slug> --voice Orus --model gemini-3.8-flash-tts --backend vertex --use-stt
   python3 pipeline/act_audio.py verify-boundaries <slug> --verify-stt

   # 2) 锁稿、同步脱敏帧表、3 阶段 Cloud STT 0.05s 强制词钟对齐
   python3 pipeline/lecture.py check <slug>
   python3 pipeline/lecture.py sync-manifest <slug>
   python3 pipeline/cloud_align.py <slug> --mode stt --backend vertex

   # 3) 生成 L08 克制配方 Lyria 3 纯器乐配乐（-16.7 LUFS 成片，提问窗净余量 >= 18 dB）
   python3 pipeline/gemini_music.py --intake intake/<slug> --out local/music/<slug> --backend vertex
   ```

---

## 4. 阶段 C：多幕脚手架与原生多 Agent Cinema v3 协作实现（已弃用 Codex）

1. **在独立受管 worktree 中一键生成可变幕数零冲突 Remotion 脚手架与单幕切片简报**：
   ```bash
   git worktree add -b feat/<slug>-40m-scaffold local/worktrees/feat__<slug>-40m-scaffold origin/main
   python3 pipeline/scaffold_40m.py scaffold <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
   python3 pipeline/slice_act_brief.py <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
   ```
2. **原生多 Agent 样板驱动并行编码（严格遵守分支/worktree/门禁工作流）**：
   - **第 1 步（立视觉样板）**：优先由高审美模型（如 `Opus 5.5`）精雕 1 幕核心视觉样板（建立本集 `kit.ts` 视觉语法、3D 曲面/舞台、流带、分色 LaTeX 词汇表与留白节奏），跑通全部门禁并实拍抽帧定调；
   - **第 2 步（分幕并行铺开）**：各幕在独立 worktree（`feat/<slug>-40m-act<k>`）中，以 `act<k>-brief.md` 为唯一事实与词钟真源，由 **`gemini-4-neon-high`**（或当前主控模型）并行实现其余各幕，严格对齐样板视觉质感与 [AGENTS.md](AGENTS.md) 全部硬门禁；
   - **第 3 步（零冲突合入总装分支）**：各幕自检 `check_palette.py`、`check_guardrails.py --strict-sub-coverage --strict-gold`、`npm run typecheck`、`node scripts/check-40m-act.mjs <k>` 全绿后合入 `feat/<slug>-40m-scaffold`，并执行 `scripts/rebuild-font.py` 刷新子集字体。

---

## 5. 阶段 D：多模态像素 + 实耳审片、后置外挂字幕与交付（`stage:in-review`）

1. **确定性门禁全量复核**：
   - `lecture.py check <slug>`、`check_palette.py`、`check_guardrails.py --strict-sub-coverage --strict-gold`、`act_audio.py verify-boundaries <slug> --verify-stt`、`npm run typecheck`、`npm run check:frames`（0 errors、0 unexpected hard cuts、0 `[TEX-WRITE-FLOOR]` 停滞、0 缺字）。
2. **宿主机单路原生 Skia 无字幕出片 + 真多模态像素/实耳审片（严禁纸面放行）**：
   - 渲染命令：`python3 pipeline/render_host.py <slug> --script render:full --worktree local/worktrees/feat__<slug>-40m-scaffold --engine native --no-subtitles`；
   - 审片抽帧统一写入 NVMe 磁盘 `local/tmp/`（**严禁写 `/tmp` 内存盘**，审毕即清）；
   - **亲眼看实拍 PNG**：核查全幕稳定帧与 `3.0s` 提问定格帧无撞字/溢框/低对比度/半写态、箭尖净空 `>= 18px`、底栏 `y=890..1080` 干净无残留；
   - **亲耳听接缝与提问窗**：`ffprobe` 校验 `1920x1080@60fps`、`start_time=0`、`AV Δ <= 1ms`，实听跨幕接缝与思考窗前后无半句截断（`#449`）、无爆音。
3. **后置外挂字幕、Drive 课程目录交付与 OPEN PR 停审红线**：
   - 执行 `python3 pipeline/subtitles.py build <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold --backend vertex --soft-mux local/renders/<slug>/<slug>-40m-full-bgm.mp4 --soft-mux-out local/renders/<slug>/<slug>-40m-full-bgm.mp4`；
   - 执行 `python3 pipeline/drive_folder.py <slug> --upload <mp4> --sidecars <zh.srt> <en.srt> <zh.vtt>` 原地更新至 `<COURSE>-Renders` 并同步 GCS；
   - **所有整集最终 PR（`feat/<slug>-40m-scaffold` → `main`）必须保持 OPEN 并标 `stage:approved`**，向用户汇报审片结论与 Drive 链接，**等待用户人工确认后再合并**。

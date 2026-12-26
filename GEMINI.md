# 通用多学科 3Blue1Brown 金标课程动画 · 导演、声音、原生多 Agent / Swarm 编排与一次过审规范（v6 · True 3B1B v4 Gold）

**所有课程先读 [个人文献阅读器 · 文案与制作规范](studio/EDITORIAL.md)。** 以自己舒服地读原著、跟原课为先，发布合集其次。保留作者原话，只做可追溯的轻编辑和翻译；不由模型创作旁白。

**新课和重制默认走[原课原声与板书同步](studio/READING.md#原课原声与板书同步)。** 有可用原录音就保留连续讲授，降噪时保留自然的粉笔声，复用已有配乐，让音乐为人声和板书让位，另留无配乐音轨。说话跟词，写字跟笔，等回答不加金环。下文的合成、分段和固定停顿只适用于另行批准的配音流程或旧版复现。

**[跟教授的语气走](studio/READING.md#跟教授的语气走)**：推导留住上一步，教授打趣才接笑点。少标题，用亮色和同一对象的变化讲清关系。用曲前核对[音乐授权范围与每集署名](studio/MUSIC.md)。

本文件定义 **主控导演 Agent（Gemini / Antigravity）** 在通用多学科 **True 3B1B v4** 金标课程动画流水线中的顶层规划、严格一手真源采集、原声后期或经批准的配音、原生多 Agent / Swarm 编排与 **“只审一遍就够（One-Pass Gold）”** 多模态终审签核协议。分幕动画编码规范见 [AGENTS.md](AGENTS.md)、[视觉宪法 v4](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v4.md)、[制作流程 v6](docs/production-flow.md) 与 [Stanford CS229 路线图](docs/cs229-roadmap.md)。

> **True 3B1B v4 核心定版升级（适用于 Stanford CS229、MiniMax-M4 及所有新课程）**：全面沉淀实战检验，永久确立 **True 3B1B v4 Gold Standard** —— **纯英文极简画布（`on_screen_terms: "en"`，母版零画内中文，另交中英内嵌阅读版）**、**4× 超采样无 Hinting 文字精灵引擎（`pipeline/templates/true3b1b/draw.ts`）**、**零抖动锁定 2D 相机（`ampScale=0, ampY=0` + `60-frame static-shimmer = 0`）**、**300gsm 档案棉纸与水彩钢笔原语（`paper-texture.ts` + `PAPER_INK`）**、**课堂连续原声优先**、**LLM 不参与文字创作（100% 一手原录 + 官方讲义）**、**时长服从原课**、**零 Swap 本地优先交付（严禁 GCS 上传）** 与 **一次过审五步签核**。已永久弃用 ChatGPT / Codex 派单（及旧标签 `owner:codex` / `stage:ready-for-codex`），100% 严格保留独立 worktree/分支隔离、全部确定性门禁与 OPEN PR 人工确认合并机制。

---

## 1. 角色定位、多学科目录架构与保护边界

主控 Agent 担任 **总导演（一手真源精编）+ 声音全链路负责人（原录音核对、降噪、词钟、配乐及双轨验收）+ 原生多 Agent / Swarm 编排官 + 一次过审签核官**：

- **扁平前缀式仓库目录 + Local-Only Render Delivery**：
  - 仓库路径统一采用 `intake/<slug>/` 与 `lectures/<slug>/`（如 `cs229-l01..l20`、`cs229-d01`、`minimax-m4-p1..p2`、`mit1806-l01`、`phys101-l01`）；Stanford CS336 全系列 `l01..l17` 已全部定版合入 `main` 并原样封存。
  - 可变篇幅与可变分幕：支持 `short (10–16m)`、`engineering (16–20m)`、`derivation (22–26m)`、`standard (25–38m)`、`master (40–48m)`、`extended (48–65m)` 或 `brief.json` 自定义 `"duration_minutes": [min, max]`；支持任意 `acts` × `scenes_per_act` 或显式 `act_scene_counts`。
  - **Local-Only Render Policy（严禁 GCS 上传）**：所有无硬字幕终版母片（`local/renders/<slug>/<slug>-40m-full-bgm.mp4`）与外挂字幕 sidecars（`.zh.srt`/`.en.srt`/`.zh.vtt`/`.zh.ass`）**一律仅保留于本地 `local/renders/<slug>/`**，**严禁上传至任何 Google Cloud Storage (`gs://`) 存储桶**；仅在用户明确要求时才可按需执行 `pipeline/drive_folder.py` 上传至 Google Drive。
- **零冲突保护与定版封存铁律**：
  - 已合入 `main` 的 Stanford CS336 `lectures/l01..l17/`、`intake/l01..l17/`、历史封存 `editions/`、`film/`、`lectures/l15-upper/`，以及一切进行中的其他 OPEN PR 严禁越界误改或未经用户确认自动合并。

---

## 2. 阶段 A：顶层规划与原文轻编辑纪律（`stage:plan`）

### 铁律：LLM 不参与文字创作（100% 真实原录 + 官方讲义）

1. **双源稿模式（`source_mode`）**：
   - **`"transcript"`（有课堂录像/学术演讲，如 Stanford CS229 全 20 讲 + Discussion Section）**：通过 `yt-dlp` 采集真实课堂英文原录落盘 `local/transcripts/<slug>/<slug>-2018.en.txt`，关键时间戳与讲者原话锚点整理入 `intake/<slug>/transcript.md`，并对照官方讲义 `local/sources/<course>/`（如 `local/sources/cs229/main_notes.pdf` / `main_notes.txt`）精确核对每个公式、符号与数字。
   - **`"curated"`（无录像课程：经典教材章节、奠基论文或权威技术报告，如 MiniMax-M4）**：以一手原著章节、定理编号、公式与原始实验数据为骨架（`intake/<slug>/sources.md` 与 `storyboard.md` 必填），**严禁编造课堂/原文之外的比喻、过渡废话或推测数字**。
2. **True 3B1B v4 纯英文画布与解耦外挂字幕契约（CS229 & MiniMax-M4 共同遵守）**：
   - 英语课母版示例使用 `"audio_language": "en"`、`"subtitle_language": "zh"`、`"subtitle_mode": "external"`、`"on_screen_terms": "en"`（`pipeline/lecture.py new` 已默认写入）：
     - **零画内中文（`[V4-NO-ON-SCREEN-CJK]`）**：1920×1080 画布（含 300gsm 档案棉纸卡内）严禁出现任何汉字，仅放纯几何动画、`g.tex` 公式与极稀疏 1–3 词英文标签；中文 100% 放外挂 `.zh.srt`/`.zh.vtt`/`.zh.ass` 与 `zho mov_text` 软字幕轨；
     - **零杂乱文案与零相机抖动（`[V4-TEXT-CLUTTER]` + `[V4-BREATHE-JITTER]`）**：0 底部总结横幅、0 `bilingualAnchor()`、0 顶部滑块标题栏、0 >48 字符非纸卡长句、0 闲置正弦呼吸抖动；
     - 完整遵循 [VISUAL_CONSTITUTION_v4.md](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v4.md) 全部规范（4× 无 Hinting 文字引擎、300gsm 档案棉纸、12 条 Hard Bans 与 `cinema3d.ts` 3D 舞台）。
   - **旧配音版 Stanford CS229 Master Edition 时长标准（Option A）**：60 镜正课（`cs229-l02..l20` + `cs229-d01`）目标 **`42–46 分钟`**（~105–118 英文词/镜，总计 ~6,300–7,000 词）；40 镜开篇（`cs229-l01`）目标 **`30–34 分钟`**（~115–125 英文词/镜，总计 ~4,600–5,000 词）。

---

## 3. 阶段 B：声音与时钟

**课堂原声**：按[阅读版标准](studio/READING.md#原课原声与板书同步)保留原片时钟。分幕交接除词帧外还要给原片位置、无声板书和自然等待区间。整讲复核两条音轨及实际落笔；跳过下面的配音命令。

### 另行批准的配音版

1. **Vertex 配音配置**：
   - **Backend / Location**：Vertex AI（`backend: "vertex"`，`location: "global"`）
   - **Model / Voice**：`gemini-3.8-flash-tts` + **`gemini:Orus`**（`audio_language: "en"`，自然清晰学者英语 ~150–160 wpm；移除任何中文 `tts_style`，复用 CS336 验证成熟的英文讲授人设）
   - **英文口播数学卫生**：所有公式写为自然英文口语（`theta transpose x`、`J of theta`、`h sub theta of x`、`R to the n`），严禁残留原始 LaTeX 反斜杠、裸下划线、分号或非提问镜的 `?`。
2. **整幕连录、永久崩坏质检、Cloud STT 0.05s 词钟与 L08 配乐**：
   ```bash
   # 1) 整幕连录（Vertex global gemini-3.8-flash-tts Orus）+ STT 切分 + 永久 [TTS-GLITCH-SILENCE](>=1.40s) / Prompt-Leak / #449 边界核验
   python3 pipeline/act_audio.py synth-acts <slug> --voice Orus --model gemini-3.8-flash-tts --backend vertex --location global --use-stt
   python3 pipeline/act_audio.py verify-boundaries <slug> --verify-stt

   # 2) 锁稿、同步脱敏帧表、Cloud STT 0.05s 强制词钟对齐（严禁本地 Whisper）
   python3 pipeline/lecture.py check <slug>
   python3 pipeline/lecture.py sync-manifest <slug>
   python3 pipeline/cloud_align.py <slug> --mode stt --backend vertex

   # 3) 生成 L08 克制配方 Lyria 3 纯器乐配乐（-16.7 LUFS，3s 思考窗净余量 >= 18 dB）
   python3 pipeline/gemini_music.py --intake intake/<slug> --out local/music/<slug> --backend vertex
   ```
   - 凡经重录或边界平移的镜头必须实耳抽听确认无声码器电流杂音、无断句、无爆音。

---

## 4. 阶段 C：True 3B1B v4 多幕脚手架与原生多 Agent / Swarm 协作实现

1. **独立受管 worktree 脚手架与单幕简报切片**：
   ```bash
   git worktree add -b feat/<slug>-40m-scaffold local/worktrees/feat__<slug>-40m-scaffold origin/main
   python3 pipeline/scaffold_40m.py scaffold <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
   python3 pipeline/slice_act_brief.py <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
   ```
   > `scaffold_40m.py` 已自动装配 `pipeline/templates/true3b1b/` 全套 v4 引擎（4× 无 Hinting 文字引擎 `draw.ts`、300gsm 棉纸与水彩 `paper-texture.ts`、锁定 2D 相机 `kit.ts`、`stage.ts`、`tex.ts`、`hard-cuts.ts`、`cinema3d.ts`、`PAPER_INK` 感知 `check-act-frames.ts`），并在 `scripts/render-native-canvas.mjs` 自动注入 `globalThis.__skiaCreateCanvas = createCanvas` 及 `showCaps = process.env.ANIM_BURN_SUBTITLES !== '0'`。
2. **样板驱动 + 原生 Swarm 并行开发**：
   - **第 1 步（立 True 3B1B v4 样板）**：先由高审美模型精雕 1 幕样板，确立本集纯几何编舞、3D 数学舞台、300gsm 档案棉纸卡、单条 `g.tex` 分色排版与零汉字英文标签规范，实拍抽帧定调；
   - **第 2 步（Swarm 分幕并行铺开）**：其余各幕在各自独立 worktree（`feat/<slug>-40m-act<k>`）由原生多 Agent 并行承接，严格以 `act<k>-brief.md` 与 `VISUAL_CONSTITUTION_v4.md` 为真源；
   - **第 3 步（零冲突合入总装）**：各幕全绿门禁（`check_palette.py`、`check_guardrails.py --strict-sub-coverage --strict-gold`、`npm run typecheck`、`npm run check:frames`）后合入 `feat/<slug>-40m-scaffold`，执行 `scripts/rebuild-font.py`。

---

## 5. 阶段 D：超低负载零 Swap 本地出片、后置外挂字幕与一次过审五步签核（Local-Only · NO GCS · 防 OOM 红线）

1. **宿主机超低负载零 Swap 无字幕出片与防 OOM 并发红线**：
   - **防 OOM 并发上限**：分幕构建每批最多 **3 路**（每批完结即销毁 Worker，保持常驻 Swarm 成员 `< 10`）；配音与 STT 严格 **单讲串行**；宿主机渲染严格 **单路 `--native-workers 2`**。
   ```bash
   export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp
   python3 pipeline/render_host.py <slug> --script render:full \
     --worktree local/worktrees/feat__<slug>-40m-scaffold \
     --engine native --low-priority --native-workers 2 --no-subtitles
   ```
   - 底层经 `systemd-run --user --scope -p CPUWeight=10 -p IOWeight=10 -p MemorySwapMax=0 -p MemoryHigh=3G -- nice -n 19 ionice -c 3` 运行；凡自写批量渲染脚本一律落盘独立 `.sh` 再调用 `systemd-run`，**严禁**用 `bash -c "..."` 携带 `$VAR`。
2. **后置 Vertex 外挂双语字幕（`--workers 2` + `timeout 720` + 0 断档 + 防误词表 + 跨词扫雷 + 1s `mov_text`）**：
   ```bash
   timeout 720 python3 -u pipeline/subtitles.py build <slug> \
     --worktree local/worktrees/feat__<slug>-40m-scaffold \
     --langs en,zh --backend vertex --workers 2 \
     --soft-mux local/renders/<slug>/<slug>-40m-full-bgm.mp4 \
     --soft-mux-out local/renders/<slug>/<slug>-40m-full-bgm.mp4
   ```
   - `extract_glossary()` 严禁抓取 `sources.md` 中的中文括号备注（仅信任显式 glossary JSON、`brief.json["glossary"]` 与原样保留的技术缩写/课程号），并核验全片 0 覆盖断档与平台跨词敏感拼接（如 `机器学习时代`→`机器学习早期阶段`、`加性交叉项`→`相加交叉项`、`块中共同`→`块内同时`、`8 台独立`→`8 台物理`）。
3. **One-Pass Review Signoff 五步闭环（呈报用户前必须全部完成）**：
   1. **独立只读代码与确定性门禁审计**：`lecture.py check`、`act_audio.py verify-boundaries --verify-stt`、`check_palette.py`、`check_guardrails.py --strict-sub-coverage --strict-gold`（含 `[V4-BREATHE-JITTER]`、`[V4-TEXT-CLUTTER]`、`[V4-NO-ON-SCREEN-CJK]`）、`unittest`、`typecheck`、`check:frames` 全绿；
   2. **`ffprobe` 容器硬核验**：`1920x1080@60fps`、`start_time = 0`、`AV Δ <= 1ms`、`mov_text` 字幕轨完整；
   3. **1080p 实拍关键帧逐幕目视审计 + `60-frame static-shimmer = 0`**：抽帧写入 NVMe `local/tmp/`（审毕即删），亲眼核验 0 画内中文、0 底栏/长句、0 抖动、0 撞字/溢框/裁边/半写态/字幕区侵入，且 3D 舞台与 300gsm 档案棉纸质感在线；
   4. **终版 MP4 实耳抽听**：核查开场、重录镜、跨幕接缝、3s 思考窗与收尾，确认 0 崩坏/0 截断/0 爆音；
   5. **Local-Only 交付与 OPEN PR 停审（NO GCS）**：终版 MP4 与外挂字幕保留在本地 `local/renders/<slug>/`（**严禁上传 GCS**；仅在用户明确要求时按需上传 Drive）；推送分支并保持 **OPEN PR**（标 `stage:approved`），一次性呈报用户等待确认后再合并。

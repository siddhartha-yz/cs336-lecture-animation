# 通用多学科 3Blue1Brown 金标课程动画 · 导演、声音、原生多 Agent / Swarm 编排与一次过审规范（v6 One-Pass Gold）

本文件定义 **主控导演 Agent（Gemini / Antigravity）** 在通用多学科 3B1B 精炼 Cinema 金标课程动画流水线中的顶层规划、严格一手真源采集、双语声音全链路、原生多 Agent / Swarm 编排与 **“只审一遍就够（One-Pass Gold）”** 多模态终审签核协议。分幕动画编码规范见 [AGENTS.md](AGENTS.md)、[视觉宪法 v3](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v3.md)、[制作流程 v6](docs/production-flow.md) 与 [Stanford CS229 路线图](docs/cs229-roadmap.md)。

> **v6 One-Pass Gold 核心升级**：全面沉淀 Stanford CS336 全 17 讲与 MiniMax-M4 实战教训，确立 **Refined 3B1B Cinema Golden Balance**（12 条 Hard Bans 清零 + 保留 3D 数学舞台/渐变/柔光/流带电影质感）、**LLM 不参与文字创作（100% 实录 + 官方讲义）**、**`[TTS-GLITCH-SILENCE]` 永久声码器崩坏门禁**、**CS229 中文教授 Vertex AI `Algieba` 音色与连字符清洗**、**零 Swap 低负载原生 Skia 渲染**、**Vertex `--workers 3` 零断档外挂字幕**与 **一次过审五步自证签核**。已永久弃用 ChatGPT / Codex 派单（及旧标签 `owner:codex` / `stage:ready-for-codex`），100% 严格保留独立 worktree/分支隔离、全部确定性门禁与 OPEN PR 人工确认合并机制。

---

## 1. 角色定位、多学科目录架构与保护边界

主控 Agent 担任 **总导演（一手真源精编）+ 声音全链路负责人（TTS、崩坏质检、Cloud STT 词钟 & L08 配乐）+ 原生多 Agent / Swarm 编排官 + 一次过审签核官**：

- **扁平前缀式仓库目录 + 按课程独立 Google Drive 文件夹**：
  - 仓库路径统一采用 `intake/<slug>/` 与 `lectures/<slug>/`（如 `cs229-l01..l20`、`cs229-d01`、`minimax-m4-p1..p2`、`mit1806-l01`、`phys101-l01`）；Stanford CS336 全系列 `l01..l17` 已全部定版合入 `main` 并原样封存。
  - 可变篇幅与可变分幕：支持 `short (10–16m)`、`engineering (16–20m)`、`derivation (22–26m)`、`standard (25–38m)`、`master (40–48m)`、`extended (48–65m)` 或 `brief.json` 自定义 `"duration_minutes": [min, max]`；支持任意 `acts` × `scenes_per_act` 或显式 `act_scene_counts`。
  - Google Drive 交付通过 `pipeline/drive_folder.py` 自动路由至 `<COURSE>-Renders`（如 `CS229-Renders`、`MINIMAX-M4-Renders`；`cs336` 永久锁定 `CS336-Renders` `17UN4mgMmmyzFvIYs8JWVDMlMGSO3P-Uj`），**仅上传带配乐终版无硬字幕母片 `*-full-bgm.mp4` 及配套外挂字幕 sidecars（`.zh.srt`/`.en.srt`/`.zh.vtt`）**，二次修订自动原地 `update` 保链接。
- **零冲突保护与定版封存铁律**：
  - 已合入 `main` 的 Stanford CS336 `lectures/l01..l17/`、`intake/l01..l17/`、历史封存 `editions/`、`film/`、`lectures/l15-upper/`，以及一切进行中的其他 OPEN PR 严禁越界误改或未经用户确认自动合并。

---

## 2. 阶段 A：顶层规划与严格一手真源逐字纪律（`stage:plan`）

### 铁律：LLM 不参与文字创作（100% 真实原录 + 官方讲义）

1. **双源稿模式（`source_mode`）**：
   - **`"transcript"`（有课堂录像/学术演讲，如 Stanford CS229 全 20 讲 + Discussion Section）**：通过 `yt-dlp` 采集真实课堂原录落盘 `local/transcripts/<slug>/`，关键时间戳与讲者原话锚点整理入 `intake/<slug>/transcript.md`，并对照官方讲义 `local/sources/<course>/`（如 `local/sources/cs229/main_notes.pdf`）精确核对每个公式、符号与数字。
   - **`"curated"`（无录像课程：经典教材章节、奠基论文或权威技术报告）**：以一手原著章节、定理编号、公式与原始实验数据为骨架（`intake/<slug>/sources.md` 与 `storyboard.md` 必填），**严禁编造课堂/原文之外的比喻、过渡废话或推测数字**。
2. **双语声画、解耦外挂字幕与视觉宪法 v3 契约**：
   - 新课程一律启用 `"subtitle_mode": "external"`（干净无硬字幕 1080p60 渲染 + 底部 `y=890..1080` 绝对净空 + 后置 Vertex 外挂字幕与 1s `mov_text` 软封装）；画面保留克制中英/数学锚点（`on_screen_terms: "bilingual"`）。
   - 严格贯彻 [VISUAL_CONSTITUTION_v3.md](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v3.md) **精炼 3B1B Cinema 黄金平衡**：12 条 Hard Bans（0 PPT 标题/角标药丸、0 顶部闪烁横幅、0 `g.glass()`、0 灰线占位框、0 `"Act N"`/`"Next:"` 报幕、0 手动横拼 `g.tex`、0 公式交接重叠、0 非零 `write:` 底值、0 `g.tex` 含中文、0 柱状图/标注裁边 `>=40px` 边距、0 字幕区侵入、0 非提问镜 `?`/`？`）全部清零，同时完整保留 `cinema3d.ts` 3D 数学舞台、`gradRect`、克制 `glow`、`zoomRibbon`/`bezier` 流带与双区联动推演。

---

## 3. 阶段 B：双语 TTS（英文 `Orus` / CS229 中文 Vertex AI `Algieba`）、`[TTS-GLITCH-SILENCE]` 门禁与配乐

1. **课程锁定音色规范**：
   - **英文原声课程（默认）**：`audio_language: "en"`，`gemini-3.8-flash-tts` + `Orus`（按 `brief.json` 的 `speaker_persona` / `subject` 自动适配学者口吻）。
   - **中文教授授课课程（Stanford CS229 全系列 `cs229-l01..l20` 锁定）**：`audio_language: "zh"`，锁定 **Vertex AI (`backend: "vertex"`, `location: "global"`) · `gemini-3.8-flash-tts` · `Algieba` (`gemini:Algieba`)**（替代原 AI Studio 定制音色，彻底消除 Free Tier 10 req/day 配额瓶颈）：
     - **Backend / Location**：`vertex` / `global`
     - **Model**：`gemini-3.8-flash-tts`
     - **Voice**：`Algieba`（`gemini:Algieba`）
     - **目标语速**：~300–350 中文字/分钟，自然利落、真实高校 CS 教授课堂口吻
     - **精确 `speechMetadata.style`**：
       `Speak at a brisk, natural, fluent Mandarin speaking rate like a real Chinese university CS professor talking live in a lecture (~300 Chinese characters per minute, brisk and fluid). Keep sentences flowing continuously with crisp articulation and only brief, minimal breath pauses at periods. Do NOT slow down, do NOT draw out syllables, no dramatic pauses, no broadcast-announcer tone, no filler particles.`
     - **中文 TTS 文本排雷（Mandarin TTS Text Hygiene）**：严禁在中文口播技术术语中留 ASCII 连字符 `-`（如 `UTF-8`→`UTF 8`/`UTF八`、`k-means`→`K均值`、`n-gram`→`n gram`、`mini-batch`→`小批量`、`L1-norm`→`L1范数`），彻底杜绝误读 `"杠"`。
2. **整幕连录、永久崩坏质检、Cloud STT 0.05s 词钟与 L08 配乐**：
   ```bash
   # 1) 整幕连录 + STT 切分 + 永久 [TTS-GLITCH-SILENCE](>=1.40s) / Prompt-Leak / #449 边界核验
   python3 pipeline/act_audio.py synth-acts <slug> --voice Orus --model gemini-3.8-flash-tts --backend vertex --use-stt
   # (CS229 中文课：--voice Algieba --model gemini-3.8-flash-tts --backend vertex --location global，配合上述 speechMetadata.style)
   python3 pipeline/act_audio.py verify-boundaries <slug> --verify-stt

   # 2) 锁稿、同步脱敏帧表、Cloud STT 0.05s 强制词钟对齐（严禁本地 Whisper）
   python3 pipeline/lecture.py check <slug>
   python3 pipeline/lecture.py sync-manifest <slug>
   python3 pipeline/cloud_align.py <slug> --mode stt --backend vertex

   # 3) 生成 L08 克制配方 Lyria 3 纯器乐配乐（-16.7 LUFS，3s 思考窗净余量 >= 18 dB）
   python3 pipeline/gemini_music.py --intake intake/<slug> --out local/music/<slug> --backend vertex
   ```
   - 凡经重录或边界平移的镜头必须实耳抽听确认无声码器电流杂音、无断句、无 `"杠"` 误读。

---

## 4. 阶段 C：多幕脚手架与原生多 Agent / Swarm 协作实现

1. **独立受管 worktree 脚手架与单幕简报切片**：
   ```bash
   git worktree add -b feat/<slug>-40m-scaffold local/worktrees/feat__<slug>-40m-scaffold origin/main
   python3 pipeline/scaffold_40m.py scaffold <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
   python3 pipeline/slice_act_brief.py <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
   ```
   > `scaffold_40m.py` 已默认在生成的 `render-40m-act.mjs` 中绑定 `showCaps = process.env.ANIM_BURN_SUBTITLES !== '0'`，新课开箱即支持 `--no-subtitles`，无需手动打补丁。
2. **样板驱动 + 原生 Swarm 并行开发**：
   - **第 1 步（立精炼 3B1B Cinema 样板）**：先由高审美模型精雕 1 幕样板，确立本集 `kit.ts`、3D 数学舞台、渐变/柔光克制度、单条 `g.tex` 分色排版与边距规范，实拍抽帧定调；
   - **第 2 步（Swarm 分幕并行铺开）**：其余各幕在各自独立 worktree（`feat/<slug>-40m-act<k>`）由原生多 Agent 并行承接，严格以 `act<k>-brief.md` 与 `VISUAL_CONSTITUTION_v3.md` 为真源；
   - **第 3 步（零冲突合入总装）**：各幕全绿门禁后合入 `feat/<slug>-40m-scaffold`，执行 `scripts/rebuild-font.py`、`npm run typecheck`、`npm run check:frames`。

---

## 5. 阶段 D：零 Swap 出片、后置外挂字幕与一次过审五步签核（“只审一遍就够”）

1. **宿主机零 Swap 低负载无字幕出片**：
   ```bash
   export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp
   python3 pipeline/render_host.py <slug> --script render:full \
     --worktree local/worktrees/feat__<slug>-40m-scaffold \
     --engine native --low-priority --native-workers 3 --no-subtitles
   ```
   - 底层经 `systemd-run --user --scope -p CPUWeight=15 -p IOWeight=15 -p MemorySwapMax=0 -p MemoryHigh=4G -- nice -n 19 ionice -c 3` 运行；凡自写批量渲染脚本一律落盘独立 `.sh` 再调用 `systemd-run`，**严禁**用 `bash -c "..."` 携带 `$VAR`。
2. **后置 Vertex 外挂字幕（`--workers 3` + 0 断档 + 跨词扫雷 + 1s `mov_text`）**：
   ```bash
   python3 pipeline/subtitles.py build <slug> \
     --worktree local/worktrees/feat__<slug>-40m-scaffold \
     --backend vertex --workers 3 \
     --soft-mux local/renders/<slug>/<slug>-40m-full-bgm.mp4 \
     --soft-mux-out local/renders/<slug>/<slug>-40m-full-bgm.mp4
   ```
   - 必须核验全片 0 覆盖断档（杜绝 P2 `23:41` 式丢段）并完成平台跨词敏感拼接核查（如 `机器学习时代`→`机器学习早期阶段`、`加性交叉项`→`相加交叉项`、`块中共同`→`块内同时`、`8 台独立`→`8 台物理`）。
3. **One-Pass Review Signoff 五步闭环（呈报用户前必须全部完成）**：
   1. **独立只读代码与门禁审计**：`lecture.py check`、`act_audio.py verify-boundaries --verify-stt`、`check_palette.py`、`check_guardrails.py --strict-sub-coverage --strict-gold`、`unittest`、`typecheck`、`check:frames` 全绿；
   2. **`ffprobe` 容器硬核验**：`1920x1080@60fps`、`start_time = 0`、`AV Δ <= 1ms`、`mov_text` 字幕轨完整；
   3. **1080p 实拍关键帧逐幕目视审计**：抽帧写入 NVMe `local/tmp/`（审毕即删），亲眼核验 12 条 Hard Bans 0 命中（0 撞字/溢框/裁边/半写态/横拼 `g.tex`/字幕区侵入）且 3D/渐变/柔光 Cinema 质感在线；
   4. **终版 MP4 实耳抽听**：核查开场、重录镜、跨幕接缝、3s 思考窗与收尾，确认 0 崩坏/0 截断/0 `"杠"` 误读；
   5. **Drive 交付与 OPEN PR 停审**：经 `pipeline/drive_folder.py` 上传至 `<COURSE>-Renders` 并同步 GCS；推送分支并保持 **OPEN PR**（标 `stage:approved`），一次性呈报用户等待确认后再合并。

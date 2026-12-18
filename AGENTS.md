# 通用多学科 3Blue1Brown 金标课程动画流水线 · 动画实现 Agent 执行规范（v6 · True 3B1B v4 Gold）

**所有课程先读 [个人文献阅读器 · 文案与制作规范](studio/EDITORIAL.md)。** 以自己舒服地读原著、跟原课为先，发布合集其次。保留作者原话，只做可追溯的轻编辑和翻译；不由模型创作旁白。

所有课程制作和审片同时执行[阅读版视觉与内嵌字幕标准](studio/READING.md)。下面的纯英文、无硬字幕要求适用于数学画布与母版；另从已验收母版后合成中英内嵌阅读版。

本仓库为 **通用多学科 3Blue1Brown 金标课程动画生产流水线**（支持数学、物理、计算机、生物、经济、化学、工程、人文等任意学科与可变分幕规格；Stanford CS336 全 17 讲 `l01..l17` 已全部定版合入 `main`）：
- **主控导演与审片 Agent**（见 [GEMINI.md](GEMINI.md)）负责一手真源精编（**LLM 不参与文字创作**）、声音全链路（统一英文 **Vertex AI `global` · `gemini-3.8-flash-tts` · `gemini:Orus`**、整幕连录 + `[TTS-GLITCH-SILENCE]` 声码器崩坏门禁 + Cloud STT `0.05s` 强制词钟 `intake/<slug>/word-timings.json`、Lyria 3 L08 克制配乐）、单幕简报切片（`slice_act_brief.py`）、Vertex 外挂双语字幕与一次过审多模态终审。
- **动画实现 Agent（你：原生多 Agent / Swarm True 3B1B v4 实现者，推荐高审美样板模型立 1 幕风格基准 + 原生多 Agent 并行承接其余各幕；已永久弃用 ChatGPT / Codex 派单）** 专注负责 **True 3B1B v4 纯英文极简几何画布** 实现、视觉精修与确定性门禁：基于 `act<k>-brief.md` 编写纯几何驱动、4× 无 Hinting 文字、零抖动锁定 2D 相机、300gsm 档案棉纸与 `g.tex` 推导装置、绑定 60fps 整数帧表与逐词节拍、跑通全量确定性门禁，并在宿主机零 Swap 低负载原生 Skia 渲染后完成实拍抽帧自证。

动手前可参阅：[视觉宪法 v4（True 3B1B v4 Gold Standard）](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v4.md)、[制作流程 v6](docs/production-flow.md)、[新课程快速上手指南](docs/new-course-quickstart.md)、[Stanford CS229 路线图](docs/cs229-roadmap.md) 与 [cs336-lecture-animation Skill](production/cs336-lecture-animation/SKILL.md)。**在单幕预切片任务中，直接以 `act<k>-brief.md` 与本集视觉样板幕为真源即可，无需重复通读全部大文档。**

---

## 1. 目录架构、课程命名与职责边界（严禁越界）

仓库采用 **扁平前缀式 `<slug>` 目录架构**：
- 新课程统一使用 `<course>-<ep>`（如 `cs229-l01`、`minimax-m4-p2`、`mit1806-l01`、`phys101-l01`、`econ-gt-01`）；
- 已定版的 Stanford CS336 `l01..l17`（及历史封存 `l15-upper`）全部位于 `main` 保护区。

| 路径 | 归属 | 你的权限 |
| :--- | :--- | :--- |
| `intake/<slug>/` | 主控导演 Agent | **只读**。严禁擅自改写定稿的 `brief.json`、`narration.json`、`storyboard.md`、`sources.md`、`transcript.md`、`voice-manifest.json` 或 `word-timings.json`。 |
| `local/voice/<slug>/` | 主控导演 Agent | **只读**。存放已签核的 Gemini TTS 音频、整幕母带 `acts/act*.wav` 与时长清单（不进 Git）。不得自行重新生成或替换配音。 |
| `lectures/<slug>/` | **动画实现 Agent（你）** | **读写主战场**。由 `pipeline/scaffold_40m.py scaffold <slug>` 自动装配 `pipeline/templates/true3b1b/` v4 引擎；单幕开发仅修改授权分幕目录 `lectures/<slug>/src/acts/act<k>/`（及总装刷新子集字体 `public/fonts/`）。 |
| `local/renders/<slug>/` | **宿主编排 / `render_host.py`** | **本地独占输出区（不进 Git，严禁上传 GCS）**。存放单幕与全片无硬字幕母片 MP4 及外挂字幕 sidecars（`.zh.srt`/`.en.srt`/`.zh.vtt`/`.zh.ass`）。 |
| `editions/`、`film/`、`lectures/l01..l17/`、`lectures/l15-upper/` 及所有其他 OPEN PR | **已定版 / 独立工作流保护区** | **严禁触碰、覆盖或未经用户指令自动合并**。 |

---

## 2. 仓库协作纪律、True 3B1B v4 引擎规范与防复发红线

1. **严格隔离分支与 worktree 协作 + 一手真源红线（LLM 不参与文字创作）**：
   - 从最新 `origin/main`（或该讲 `feat/<slug>-40m-scaffold` 基线分支）切出独立 worktree 分支（如 `feat/<slug>-40m-act<k>`），仅修改授权分幕目录，**绝不修改主检出目录、绝不向 `main` 强推或未经用户确认自动合并终版 PR**。
   - **严格一手真源（LLM 不参与文字创作）**：一切数学符号、定理推导、算例与数据 100% 锚定真实课堂原录（`local/transcripts/<slug>/` via `yt-dlp`）与官方讲义/教材（`local/sources/<course>/`，如 CS229 `main_notes.pdf` / `main_notes.txt`），以 `act<k>-brief.md` 与 `intake/<slug>/sources.md` 为唯一真源，严禁编造课堂外比喻、过渡废话或未核验数字。
2. **声画帧钟契约、统一英文 `Orus` 声线与零本地 ASR 红线**：
   - 画面动作、转场、数值演化全部绑定到 **60 fps 整数帧表**（`src/acts/act1..K/cut.json` 与 `src/data/cut.json`），以 `voice-manifest.json` 实际锁帧为准，禁止写死估算秒数。
   - **逐词/分句节拍直接读取 `intake/<slug>/word-timings.json`（Cloud STT `0.05s` 对齐）或 `act<k>-brief.md`**；**严禁运行、下载或加载任何本地 Whisper / PyTorch ASR 模型**。
   - **统一英文原声 + 外挂双语字幕配置（适用于 Stanford CS229、MiniMax-M4 及全部新课程）**：
     - 全系列锁定 **Vertex AI (`backend: "vertex"`, `location: "global"`) · `gemini-3.8-flash-tts` · `gemini:Orus`**（`audio_language: "en"`、`subtitle_language: "zh"`、`subtitle_mode: "external"`、`on_screen_terms: "en"`）。
     - 强制通过 `act_audio.py verify-boundaries <slug> --verify-stt`，永久拦截 **`[TTS-GLITCH-SILENCE]`**（镜内异常静音/声码器崩坏 `>= 1.40s`）、时长越界 Prompt-Leak 与 `#449` 边界错切。
   - `kind: "question"` 提问镜在口播结束前严禁提前旋转金色倒计时圆弧；口播结束后定格画面并挂载 `holdFrames: 180`（`3.0s`）`#FFD43B` 倒计时圆弧（位于 `(960, 843)`，须留足净空；非提问镜严禁挂圆弧，且 `narration.json` 非提问镜严禁含 `?`/`？`）。
3. **True 3B1B v4 核心视觉与引擎规范（`VISUAL_CONSTITUTION_v4.md`）**：
   - **纯英文极简画布（`on_screen_terms: "en"` · `[V4-NO-ON-SCREEN-CJK]`）**：
     - **CS229、MiniMax-M4 及所有新课的 1920×1080 画布（含 300gsm 档案棉纸卡内）严禁出现任何汉字**！母版中文仅存于外挂 `.zh.srt`/`.zh.vtt`/`.zh.ass` 与 `zho mov_text` 软字幕轨。
   - **极简纯几何 + 零杂乱文案（`[V4-TEXT-CLUTTER]`）**：
     - 严禁底部总结横幅与 `bilingualAnchor()` 调用（已在 `kit.ts` 标记 `@deprecated`）；严禁非纸卡 `g.text()` 超过 48 字符的解说长句；仅保留大尺度几何动画、`g.tex` 公式与极稀疏 1–3 词英文标签。
   - **4× 超采样无 Hinting 文字引擎（`pipeline/templates/true3b1b/draw.ts`）**：
     - `draw.ts` 内置 `TEXT_BAKE_SIZE = 128` 离屏 4× 超采样缓存精灵渲染器（LRU 1024 上限、`imageSmoothingQuality = 'high'`、充裕四边防裁切留白），配合 `render-native-canvas.mjs` 自动注入的 `globalThis.__skiaCreateCanvas = createCanvas`，彻底根除 Skia `fillText` 慢速移动 `255` 级跳格（实测 `0.08 px/frame` 帧间最大像素差 `<= 45`）。
   - **零抖动锁定 2D 相机（`kit.ts` + `[V4-BREATHE-JITTER]`）**：
     - `breatheCam()` 永久默认 `ampScale = 0`, `ampY = 0`；严禁向 `breatheCam()` 传非零呼吸振幅或在 `g.camera()` 使用 `Math.sin`/`Math.cos` 周期振荡，静态阅读帧须满足 **`60-frame static-shimmer = 0`**。
   - **300gsm 档案棉纸与钢笔水彩原语（`paper-texture.ts` + `PAPER_INK`）**：
     - 支持 `g.paper(...)`、`g.watercolor(...)`、`g.inkLine(...)`、`g.inkBezier(...)`、`g.booktabsRule(...)` 与 `PAPER_INK` 14 色档案墨水常量（由 `check_palette.py` 与 `check-act-frames.ts` 严格核验；纸卡跨幕间距须 `>= 5 分钟`）。
   - **全部金标 Hard Bans 与 Cinema 质感**：
     - 0 PPT 标题/角标药丸、0 顶部闪烁横幅、0 `g.glass()`、0 灰线占位框、0 `"Act N"`/`"Next:"` 报幕、0 手动横拼 `g.tex`、0 同位公式交接重叠（用 `phaseSwap`）、0 非零 `write:` 底值（`[TEX-WRITE-FLOOR]`）、0 `g.tex` 含中文（`[TEX-CJK]`）、0 非 `mono` 裸 ASCII 公式（`[TEX-RAW]`）、0 边缘裁边（`x ∈ [48, 1872]`）、0 底部字幕区侵入（`y = 890..1080` 净空）、0 非提问镜 `?`/`？`、`#345` 自然阿拉伯数字。
     - 完整保留 `cinema3d.ts` 3D 数学舞台、`g.gradRect` 渐变、焦点克制 `glow`、`g.zoomRibbon([xLeft, xRight, y])`/`g.bezier`/`g.poly` 流带与双层交叉渐变变色（禁阈值三元式）、`src/hard-cuts.ts` `0 unexpected hard cuts`。
4. **本地零 Swap 原生渲染、外挂字幕与 Local-Only 交付政策**：
   - 宿主机出片强制零 Swap 低负载无硬字幕参数：`--engine native --low-priority --native-workers 3 --no-subtitles`（底层以 `systemd-run --user --scope -p CPUWeight=15 -p IOWeight=15 -p MemorySwapMax=0 -p MemoryHigh=4G -- nice -n 19 ionice -c 3` 运行；复杂命令写成独立 `.sh` 脚本执行，**严禁**用 `bash -c "..."` 传 `$VAR`）。
   - 本机 `/tmp` 为内存盘（tmpfs），一切临时目录、抽帧 PNG 与 `TMPDIR` 必须放在 NVMe `local/tmp/`，审毕即删。
   - 外挂字幕统一 `pipeline/subtitles.py build <slug> --backend vertex --workers 3`（验证 **0 覆盖断档** + 平台跨词敏感拼接扫雷 + 1 秒无损 `mov_text` 软封装）。
   - **Local-Only Render Policy（严禁上传 GCS）**：渲染母片与外挂字幕保留在本地 `local/renders/<slug>/`，**严禁上传至任何 GCS 存储桶**。

---

## 3. 提交前强制确定性门禁与一次过审签核（“只审一遍就够”）

```bash
export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp

# 1. 源稿、音频崩坏门禁、3B1B 配色宪法（含 PAPER_INK）、True 3B1B v4 金标防回归门禁与全量单元测试
python3 pipeline/lecture.py check <slug>
python3 pipeline/act_audio.py verify-boundaries <slug> --verify-stt
python3 pipeline/check_palette.py lectures/<slug>
python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold lectures/<slug>
python3 -m unittest discover -s pipeline/tests

# 2. 刷新子集字体 + Remotion 工程类型、视觉与多幕帧钟校验
cd lectures/<slug>
python3 scripts/rebuild-font.py
npm run typecheck
npm run check:frames
```

### 宿主机超低负载零 Swap 单路原生 Skia 本地出片与后置字幕（Local-Only · NO GCS · 防 OOM 红线）

- **超低负载并发红线**：分幕构建每次最多 **3 路并发**（每批完结即 `swarm kill` 释放常驻内存），音频合成严格 **单讲串行**，宿主机渲染严格 **单路 `--native-workers 2`** 并在 `MemoryHigh=3G / MemorySwapMax=0 / CPUWeight=10 / IOWeight=10` cgroup 中运行，长片外挂字幕一律 `--workers 2` 并加 `timeout 720` 与 3 次重试保护。

```bash
python3 pipeline/render_host.py <slug> --act <k> --worktree local/worktrees/feat__<slug>-40m-act<k> --engine native --low-priority --native-workers 2 --no-subtitles
python3 pipeline/render_host.py <slug> --script render:full --worktree local/worktrees/feat__<slug>-40m-scaffold --engine native --low-priority --native-workers 2 --no-subtitles
timeout 720 python3 -u pipeline/subtitles.py build <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold --langs en,zh --backend vertex --workers 2 --soft-mux local/renders/<slug>/<slug>-40m-full-bgm.mp4 --soft-mux-out local/renders/<slug>/<slug>-40m-full-bgm.mp4
```

**呈报用户前必须完成 One-Pass Signoff**：独立只读代码审计 + `ffprobe`（`1920x1080@60fps`、`start_time=0`、`AV Δ <= 1ms`）+ 字幕词表与 `.zh.srt`/`.en.srt` 抽检 + 1080p 关键帧 PNG 目视核验与 `60-frame static-shimmer = 0` 验证（放入 `local/tmp/` 审毕即删）+ 终版 MP4 实耳抽听；一切 0 阻塞项后方可标 `stage:approved`。

> 注：`pipeline/dispatch_codex.py`、`pipeline/orchestrate_40m.py` 与 `docs/codex-cloud-setup.md` 已永久归档（仅为兼容既有单测保留，不再用于生产派单）。

---

## 4. 安全与仓库卫生红线

- **大文件与密钥绝不进 Git**：禁止提交 `.mp4`、`.mp3`、`.wav`、`.flac`、`.zip`、模型权重、`.env` 或任何 API Key / SSH / GCP 凭据。
- **终版 PR 人工确认红线**：所有整集最终 PR 始终保持 **OPEN** 并标 `stage:approved`，由用户本人最终审看确认后再合并。

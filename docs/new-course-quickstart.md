# 新课程快速上手指南（True 3B1B v4 Gold · 4 步跑通任意学科纯英文极简 3B1B 一次过审动画）

**所有课程先读 [个人文献阅读器 · 文案与制作规范](../studio/EDITORIAL.md)。** 以自己舒服地读原著、跟原课为先，发布合集其次。保留作者原话，只做可追溯的轻编辑和翻译；不由模型创作旁白。

**新课和重制默认走[原课原声与板书同步](../studio/READING.md#原课原声与板书同步)。** 有可用原录音就保留连续讲授，降噪时保留自然的粉笔声，复用已有配乐，让音乐为人声和板书让位，另留无配乐音轨。说话跟词，写字跟笔，等回答不加金环。下文的合成、分段和固定停顿只适用于另行批准的配音流程或旧版复现。

本仓库为 **通用多学科 True 3B1B v4 金标课程动画流水线**，支持数学、物理、计算机、生物、经济、化学、工程、人文等任意学科、可变篇幅（10–65 分钟）与任意分幕/分镜规格（如 `4 幕 × 6 镜 = 24 镜`、`5 幕 × 8 镜 = 40 镜`、`6 幕 × 10 镜 = 60 镜` 或经典 `7 幕 × 12 镜 = 84 镜`），采用 **原生多 Agent / Swarm 协作 + `VISUAL_CONSTITUTION_v4.md`（纯英文零汉字画布 + 4× 无 Hinting 文字引擎 + 锁定 2D 相机 + 300gsm 档案棉纸）+ 连续课堂原声 + 零 Swap 本地优先渲染（严禁 GCS 上传）**，并对已合入 `main` 的 Stanford CS336 全 17 讲（`l01..l17`）保持 100% 零冲突兼容。

> 如复现旧版 **Stanford CS229（Autumn 2018 · Andrew Ng · 英文 `Orus` · Master Edition）**，请先阅读 [docs/cs229-roadmap.md](cs229-roadmap.md)。

---

## 有课堂录音时，先试一段真实推导

1. 选一段老师讲解、停下来写、再开口的原片。记录原片起点，把词帧、板书动作和双语字幕排在同一条时间线上。
2. 对听原录音、降噪干声和动态配乐版。按正常速度看老师停顿时写了什么；核对下一句开始时，画面能否直接指到刚写完的内容。
3. 沿用这条时钟做完整讲，逐段复核停顿。按[出片检查](../studio/READING.md#出片检查)验收母版和内嵌版。这条路线不运行下方的配音示例。

## 目录与交付约定速览

| 维度 | 规范 | 示例 |
| :--- | :--- | :--- |
| **讲次标识 `<slug>`** | 小写字母/数字 + 连字符扁平前缀 `<course>-<ep>`（CS336 保留 `l01..l17`） | `cs229-l01`、`minimax-m4-p2`、`mit1806-l01`、`phys101-l01` |
| **一手原录与讲义目录** | `local/transcripts/<slug>/`（`yt-dlp` 原录）与 `local/sources/<course>/`（官方讲义/PDF，不进 Git） | `local/sources/cs229/main_notes.pdf` |
| **定稿源包目录** | `intake/<slug>/`（纯文本进 Git，**LLM 不参与文字创作**，100% 忠于一手真源） | `intake/cs229-l02/` |
| **Remotion 工程目录** | `lectures/<slug>/`（`scaffold_40m.py` 自动装配 `pipeline/templates/true3b1b/` v4 引擎 + `__skiaCreateCanvas` + `showCaps`） | `lectures/cs229-l02/` |
| **旧版配音配置示例** | 英文 **Vertex AI `global` · `gemini-3.8-flash-tts` · `gemini:Orus`** + 纯英文零汉字画布（`on_screen_terms: "en"`） | `audio_language: "en"` |
| **字幕解耦模式** | 默认 `"subtitle_mode": "external"`（`--no-subtitles` 母片 + Vertex `--workers 3` 外挂 `.zh.srt`/`.en.srt`/`.zh.vtt` + 1s `mov_text`） | `subtitles.py build --workers 3 --soft-mux` |
| **渲染交付政策** | **Local-Only Render Delivery（严禁 GCS 上传）**：成片与外挂字幕保留在本地 `local/renders/<slug>/` | `local/renders/cs229-l02/` |

---

## 仅限另行批准的配音版：4 步实操演示（以 `phys101-l01` 或 `cs229-l02` 为例）

### 第 1 步：采集一手真源、初始化 Intake 源包并完成零编造定稿

```bash
export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp

python3 pipeline/lecture.py new phys101-l01 \
  --course phys101 \
  --course-title "Physics 101 · Classical Mechanics" \
  --subject physics \
  --title "Principle of Least Action" \
  --format standard \
  --source-mode curated \
  --acts 4 \
  --scenes-per-act 6
```

- `lecture.py new` 已自动为非 CS336 新课锁定 `"audio_language": "en"`, `"voice": "gemini:Orus"`, `"on_screen_terms": "en"`, `"subtitle_mode": "external"`。
- 若为课堂录像课（如 `cs229-l02`，`--source-mode transcript`），先用 `yt-dlp` 采集英文原录落盘 `local/transcripts/cs229-l02/` 并对照 `local/sources/cs229/main_notes.txt` 编写 `intake/<slug>/`；**LLM 不参与文字创作**，严禁编造课堂外比喻或未核验数字。
- 仅 `kind: "question"` 含 `?`；将 `"status"` 改为 `"ready"` 后运行校验：

```bash
python3 pipeline/lecture.py check phys101-l01
```

---

### 第 2 步：Vertex `Orus` TTS 整幕合成、`[TTS-GLITCH-SILENCE]` 质检、Cloud STT 词钟与 L08 配乐

```bash
# 2a. 整幕连录（Vertex AI global · gemini-3.8-flash-tts · Orus）+ STT 切分 + 永久崩坏与边界核验
python3 pipeline/act_audio.py synth-acts phys101-l01 \
  --voice Orus --model gemini-3.8-flash-tts --backend vertex --location global --use-stt
python3 pipeline/act_audio.py verify-boundaries phys101-l01 --verify-stt

# 2b. 同步脱敏纯帧表并生成 0.05s 精度逐词帧点表 word-timings.json（严禁本地 Whisper）
python3 pipeline/lecture.py sync-manifest phys101-l01
python3 pipeline/cloud_align.py phys101-l01 --mode stt --backend vertex

# 2c. 生成 L08 克制配方 Lyria 3 纯器乐配乐
python3 pipeline/gemini_music.py --intake intake/phys101-l01 --out local/music/phys101-l01 --backend vertex
```

---

### 第 3 步：独立 worktree True 3B1B v4 脚手架 + 原生多 Agent / Swarm 实现

```bash
git worktree add -b feat/phys101-l01-40m-scaffold \
  local/worktrees/feat__phys101-l01-40m-scaffold origin/main

# 3a. 一键生成多幕零冲突 Remotion 脚手架（自动装配 pipeline/templates/true3b1b/ 全套 v4 引擎）
python3 pipeline/scaffold_40m.py scaffold phys101-l01 \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold

# 3b. 切出全部单幕自包含简报
python3 pipeline/slice_act_brief.py phys101-l01 \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold
```

严格按 [VISUAL_CONSTITUTION_v4.md](../production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v4.md) 执行 **True 3B1B v4 Gold Standard**：
1. 高审美模型先精雕 1 幕视觉样板并抽帧定调（**0 画内汉字** `[V4-NO-ON-SCREEN-CJK]`、**0 底栏/`bilingualAnchor`/长句** `[V4-TEXT-CLUTTER]`、**0 闲置相机抖动** `[V4-BREATHE-JITTER]`、4× 超采样无 Hinting 文字引擎、300gsm 档案棉纸 + `PAPER_INK`、保留 `cinema3d.ts` 3D 数学舞台、`gradRect`、克制 `glow` 与流带）；
2. 其余各幕在独立分幕 worktree（`feat/<slug>-40m-act<k>`）由原生多 Agent / Swarm 并行实现；
3. 各幕单渲抽帧到 `local/tmp/` 亲眼核验并合入 `feat/<slug>-40m-scaffold`。

---

### 第 4 步：全量门禁、零 Swap 本地无字幕出片、Vertex 外挂字幕与一次过审签核（Local-Only · NO GCS）

```bash
export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp

# 4a. 全量确定性门禁 + 子集字体刷新
python3 pipeline/check_palette.py local/worktrees/feat__phys101-l01-40m-scaffold/lectures/phys101-l01
python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold \
  local/worktrees/feat__phys101-l01-40m-scaffold/lectures/phys101-l01
python3 -m unittest discover -s pipeline/tests
(cd local/worktrees/feat__phys101-l01-40m-scaffold/lectures/phys101-l01 && python3 scripts/rebuild-font.py && npm run typecheck && npm run check:frames)

# 4b. 宿主机零 Swap 低负载无字幕本地总装（systemd-run MemorySwapMax=0 + CPUWeight=15 + nice 19 + ionice -c 3）
python3 pipeline/render_host.py phys101-l01 \
  --script render:full \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold \
  --engine native --low-priority --native-workers 3 --no-subtitles

# 4c. 后置 Vertex 外挂双语字幕（--workers 3 + 重试 + 0 覆盖断档 + 跨词扫雷 + 1s mov_text）
python3 pipeline/subtitles.py build phys101-l01 \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold \
  --backend vertex --workers 3 \
  --soft-mux local/renders/phys101-l01/phys101-l01-40m-full-bgm.mp4 \
  --soft-mux-out local/renders/phys101-l01/phys101-l01-40m-full-bgm.mp4
```

完成 **One-Pass Signoff**（独立代码审计 + `ffprobe` + 1080p PNG 目视 + `60-frame static-shimmer = 0` + 终版 MP4 实耳抽听）后，母片与外挂字幕保留于本地 `local/renders/<slug>/`（**严禁上传 GCS**）；推送 `feat/<slug>-40m-scaffold` 并保持指向 `main` 的 **OPEN PR**（标 `stage:approved`），一次性呈报用户等待人工确认后再合并。

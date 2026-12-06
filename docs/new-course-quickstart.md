# 新课程快速上手指南（4 步跑通任意学科 3Blue1Brown 金标动画）

本仓库已全面解耦为 **通用多学科 3Blue1Brown 金标课程动画流水线**，支持数学、物理、计算机、生物、经济、化学、工程、人文等任意学科、可变篇幅（10–65 分钟）与任意分幕/分镜规格（如 `4 幕 × 6 镜 = 24 镜`、`5 幕 × 8 镜 = 40 镜` 或经典 `7 幕 × 12 镜 = 84 镜`），同时对既有 Stanford CS336（`l01..l17`）保持 100% 零冲突兼容。

---

## 目录与交付约定速览

| 维度 | 规范 | 示例 |
| :--- | :--- | :--- |
| **讲次标识 `<slug>`** | 小写字母/数字 + 连字符扁平前缀 `<course>-<ep>`（老 CS336 保留 `l01..l17`） | `mit1806-l01`、`phys101-l01`、`cs229-l01`、`econ-gt-01`、`bio-cell-intro` |
| **定稿源包目录** | `intake/<slug>/`（纯文本进 Git，不含音视频与本机路径） | `intake/phys101-l01/` |
| **Remotion 工程目录** | `lectures/<slug>/`（含 `src/acts/act1..K/` 零冲突并行分幕） | `lectures/phys101-l01/` |
| **源稿模式 `source_mode`** | `"transcript"`（课堂录像/演讲实录，默认）或 `"curated"`（无录像：经典教材/论文精编，`transcript.md` 可选） | `--source-mode curated` |
| **时长规格 `format`** | `short (10–16m)` / `engineering (16–20m)` / `derivation (22–26m)` / `standard (25–38m)` / `master (40–48m)` / `extended (48–65m)`（或 `--duration-minutes MIN MAX`） | `--format standard` |
| **Google Drive 归档** | 按课程自动创建/定位 `<COURSE>-Renders`（`cs336` 固定 `CS336-Renders`），仅上传 `*-full-bgm.mp4` | `PHYS101-Renders`、`MIT1806-Renders` |

---

## 完整 4 步实操演示（以非 CS 物理课 `phys101-l01` · 4 幕 × 6 镜 = 24 镜为例）

### 第 1 步：初始化新课 Intake 源包并完成精编定稿

```bash
export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp

# 创建物理学新课（4 幕 × 6 镜 = 24 镜，无录像经典教材精编模式 curated，25–38 分钟 standard 规格）
python3 pipeline/lecture.py new phys101-l01 \
  --course phys101 \
  --course-title "Physics 101 · Classical Mechanics" \
  --subject physics \
  --title "最小作用量原理：光与质点为什么走极值路径？" \
  --format standard \
  --source-mode curated \
  --acts 4 \
  --scenes-per-act 6
```

> 若是有公开课堂录像的 CS / 数学课（如 MIT 18.06 线性代数），直接省略 `--source-mode`（默认 `transcript`）：
> ```bash
> python3 pipeline/lecture.py new mit1806-l01 \
>   --course mit1806 \
>   --course-title "MIT 18.06 Linear Algebra" \
>   --subject mathematics \
>   --persona "a calm, geometric MIT linear algebra professor at the chalkboard" \
>   --title "矩阵乘法的四种几何视角：从列空间到秩一分解" \
>   --format standard \
>   --acts 5 \
>   --scenes-per-act 8
> ```

填写 `intake/phys101-l01/` 下的 `sources.md`、`storyboard.md`、`narration.json`（24 条意群，仅 `kind: "question"` 含问号，中文 `sub` 与英文 `tts` 1:1 逐句译全）与 `music.json`，将 `brief.json` 的 `"status"` 改为 `"ready"` 后运行门禁校验：

```bash
python3 pipeline/lecture.py check phys101-l01
```

---

### 第 2 步：跨学科自适应 TTS 定轨、`#449` 边界静音核验、词级对齐与配乐

`gemini_tts.py` 会自动根据 `subject: "physics"`（或自定义 `speaker_persona`）切换为沉稳白板推导式物理学者口吻（不带任何 Stanford CS 硬编码）：

```bash
# 2a. 整幕连录 + 静音谷自动切分 + #449 思考窗防截断核验（推荐金标快车道）
python3 pipeline/act_audio.py synth-acts phys101-l01 \
  --voice Orus --model gemini-3.8-flash-tts --backend vertex

# （或逐镜合成后构建分幕 WAV 并运行 #449 静音边界核验）
# python3 pipeline/gemini_tts.py --intake intake/phys101-l01 --out local/voice/phys101-l01 --voice Orus --target-lufs -17.0 --output-rate 48000
# python3 pipeline/scaffold_40m.py build-act-wavs phys101-l01
# python3 pipeline/act_audio.py verify-boundaries phys101-l01

# 2b. 同步脱敏纯帧表并生成逐词帧点表 word-timings.json（零本地 Whisper）
python3 pipeline/lecture.py sync-manifest phys101-l01
python3 pipeline/cloud_align.py phys101-l01 --mode gemini --backend vertex   # 离线可用 --mode energy

# 2c. 生成 L08 克制配方 Lyria 纯器乐配乐（K=4 幕时自动按比例映射曲目，也可在 brief.json 配 act_bgm_map）
python3 pipeline/gemini_music.py --intake intake/phys101-l01 --out local/music/phys101-l01 --backend vertex
```

---

### 第 3 步：一键生成可变幕数脚手架 + `-75%` 省额切片简报派发 Codex

在独立 Git worktree 中生成 `4 幕 × 6 镜` 零冲突 Remotion 工程与自包含单幕切片 `act1..4-brief.md`：

```bash
git worktree add -b feat/phys101-l01-40m-scaffold \
  local/worktrees/feat__phys101-l01-40m-scaffold origin/main

# 3a. 生成 4 幕 Remotion 脚手架（自动创建 src/acts/act1..4、package.json render:act1..4 / render:full 与比例 BGM 映射）
python3 pipeline/scaffold_40m.py scaffold phys101-l01 \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold

# 3b. 一键切出全部 4 幕自包含简报（内置 3B1B 画布 API 速查、#345 阿拉伯数字红线与单命令门禁）
python3 pipeline/slice_act_brief.py phys101-l01 \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold

# 3c. 本地离线省额派发 Codex（默认 gpt-6.2-astra + effort=high + 断网防搜 arXiv）+ 单路原生 Skia 直渲
python3 pipeline/orchestrate_40m.py phys101-l01 --issues <i1> <i2> <i3> <i4> --local --engine native
```

---

### 第 4 步：金标全套门禁、全片总装与课程专属 Google Drive 归档

各幕合入 `feat/phys101-l01-40m-scaffold` 后，跑通全量金标门禁、渲染带配乐终版母片，并上传至自动创建的 `PHYS101-Renders` 文件夹：

```bash
# 4a. 金标静态门禁（含 #345 画面汉字拼数拦截、提问镜问号锁、字幕零首尾空格与帧钟全检）
python3 pipeline/check_palette.py local/worktrees/feat__phys101-l01-40m-scaffold/lectures/phys101-l01
python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold \
  local/worktrees/feat__phys101-l01-40m-scaffold/lectures/phys101-l01
(cd local/worktrees/feat__phys101-l01-40m-scaffold/lectures/phys101-l01 && npm run typecheck && npm run check:frames)

# 4b. 宿主机单路总装合片（推荐加 --no-subtitles 产出干净无硬字幕母片，并由 subtitles.py 后置生成外挂中英字幕 + 1 秒无损 mov_text 软封装）
python3 pipeline/render_host.py phys101-l01 \
  --script render:full \
  --worktree feat/phys101-l01-40m-scaffold \
  --engine native --no-subtitles

python3 pipeline/subtitles.py build phys101-l01 \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold \
  --backend vertex \
  --soft-mux local/renders/phys101-l01/phys101-l01-40m-full-bgm.mp4 \
  --soft-mux-out local/renders/phys101-l01/phys101-l01-40m-full-bgm.mp4

# 4c. 自动查找/创建 Google Drive `PHYS101-Renders` 并上传母片 + 外挂字幕（二次修订自动原地 update 保链接）
python3 pipeline/drive_folder.py phys101-l01 \
  --upload local/renders/phys101-l01/phys101-l01-40m-full-bgm.mp4 \
  --sidecars \
    local/renders/phys101-l01/phys101-l01-40m-full-bgm.zh.srt \
    local/renders/phys101-l01/phys101-l01-40m-full-bgm.en.srt \
    local/renders/phys101-l01/phys101-l01-40m-full-bgm.zh.vtt
```

最后推送 `feat/phys101-l01-40m-scaffold` 并创建指向 `main` 的 **OPEN PR**（保持 OPEN 等待人工最终审看合并）。

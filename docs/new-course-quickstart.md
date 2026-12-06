# 新课程快速上手指南（v5 Gold · 4 步跑通任意学科 3Blue1Brown Cinema v3 金标动画）

本仓库为 **通用多学科 3Blue1Brown Cinema v3 金标课程动画流水线**，支持数学、物理、计算机、生物、经济、化学、工程、人文等任意学科、可变篇幅（10–65 分钟）与任意分幕/分镜规格（如 `4 幕 × 6 镜 = 24 镜`、`5 幕 × 8 镜 = 40 镜` 或经典 `7 幕 × 12 镜 = 84 镜`），已正式切换为 **全原生多 Agent Cinema v3 协作流（已弃用 Codex）**，并对已合入 `main` 的 Stanford CS336 全 17 讲（`l01..l17`）保持 100% 零冲突兼容。

---

## 目录与交付约定速览

| 维度 | 规范 | 示例 |
| :--- | :--- | :--- |
| **讲次标识 `<slug>`** | 小写字母/数字 + 连字符扁平前缀 `<course>-<ep>`（CS336 保留 `l01..l17`） | `minimax-m4-p2`、`mit1806-l01`、`phys101-l01`、`cs229-l01` |
| **定稿源包目录** | `intake/<slug>/`（纯文本进 Git，不含音视频与本机路径） | `intake/phys101-l01/` |
| **Remotion 工程目录** | `lectures/<slug>/`（含 `src/acts/act1..K/` 零冲突并行分幕） | `lectures/phys101-l01/` |
| **源稿模式 `source_mode`** | `"transcript"`（课堂录像实录）或 `"curated"`（经典教材/论文精编，`transcript.md` 可选） | `--source-mode curated` |
| **字幕解耦模式** | 推荐 `"subtitle_mode": "external"`（干净无硬字幕母片 + 后置中英外挂字幕与 1s `mov_text` 软封装） | `subtitles.py build --soft-mux` |
| **Google Drive 归档** | 按课程自动创建/定位 `<COURSE>-Renders`（`cs336` 固定 `CS336-Renders`），上传 `*-full-bgm.mp4` + sidecars | `PHYS101-Renders`、`MINIMAX-M4-Renders` |

---

## 完整 4 步实操演示（以物理学 `phys101-l01` · 4 幕 × 6 镜 = 24 镜为例）

### 第 1 步：初始化新课 Intake 源包并完成精编定稿

```bash
export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp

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

填写 `intake/phys101-l01/` 下的 `sources.md`、`storyboard.md`、`narration.json`（推荐在 `brief.json` 设 `"subtitle_mode": "external"`；仅 `kind: "question"` 含问号）与 `music.json`，将 `brief.json` 的 `"status"` 改为 `"ready"` 后运行校验：

```bash
python3 pipeline/lecture.py check phys101-l01
```

---

### 第 2 步：跨学科自适应 TTS、`#449` 边界核验、Cloud STT 词钟与配乐

```bash
# 2a. 整幕连录 + Cloud STT 辅助切分 + #449 思考窗防截断核验
python3 pipeline/act_audio.py synth-acts phys101-l01 \
  --voice Orus --model gemini-3.8-flash-tts --backend vertex --use-stt
python3 pipeline/act_audio.py verify-boundaries phys101-l01 --verify-stt

# 2b. 同步脱敏纯帧表并生成 0.05s 精度逐词帧点表 word-timings.json（零本地 Whisper）
python3 pipeline/lecture.py sync-manifest phys101-l01
python3 pipeline/cloud_align.py phys101-l01 --mode stt --backend vertex

# 2c. 生成 L08 克制配方 Lyria 3 纯器乐配乐
python3 pipeline/gemini_music.py --intake intake/phys101-l01 --out local/music/phys101-l01 --backend vertex
```

---

### 第 3 步：独立 worktree 脚手架 + 原生多 Agent Cinema v3 分幕实现（已弃用 Codex）

```bash
git worktree add -b feat/phys101-l01-40m-scaffold \
  local/worktrees/feat__phys101-l01-40m-scaffold origin/main

# 3a. 一键生成 4 幕零冲突 Remotion 脚手架（内置 Cinema v3 原语 + MathJax LaTeX 引擎）
python3 pipeline/scaffold_40m.py scaffold phys101-l01 \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold

# 3b. 切出全部 4 幕自包含简报（含单幕分镜、逐词帧点、Cinema v3 API 与门禁红线）
python3 pipeline/slice_act_brief.py phys101-l01 \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold
```

随后严格按仓库分幕 worktree 规范执行 **原生多 Agent Cinema v3 开发**：
1. 先由高审美模型（如 `Opus 5.5`）精雕 1 幕核心视觉样板并实拍抽帧定调；
2. 其余各幕在各自独立 worktree（`feat/phys101-l01-40m-act<k>`）中由 **`gemini-4-neon-high`**（或主控模型）基于 `act<k>-brief.md` 并行实现，全面采用 `cinema3d.ts`、`gradRect`、`zoomRibbon`、`glow` 与分色 LaTeX `Write`（严格遵守零 `write` 停滞与颜色交叉渐变规范）；
3. 每幕单渲后抽取关键稳定 PNG 到 `local/tmp/` 亲眼审片微调，全部绿灯后合入 `feat/phys101-l01-40m-scaffold`。

---

### 第 4 步：金标全量门禁、无硬字幕总装、后置外挂字幕与 Drive 归档

```bash
# 4a. 刷新子集字体 + 全量金标确定性门禁
python3 pipeline/check_palette.py local/worktrees/feat__phys101-l01-40m-scaffold/lectures/phys101-l01
python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold \
  local/worktrees/feat__phys101-l01-40m-scaffold/lectures/phys101-l01
(cd local/worktrees/feat__phys101-l01-40m-scaffold/lectures/phys101-l01 && python3 scripts/rebuild-font.py && npm run typecheck && npm run check:frames)

# 4b. 宿主机单路无硬字幕总装 + 后置外挂双语字幕与 1 秒无损 mov_text 软封装
python3 pipeline/render_host.py phys101-l01 \
  --script render:full \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold \
  --engine native --no-subtitles

python3 pipeline/subtitles.py build phys101-l01 \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold \
  --backend vertex \
  --soft-mux local/renders/phys101-l01/phys101-l01-40m-full-bgm.mp4 \
  --soft-mux-out local/renders/phys101-l01/phys101-l01-40m-full-bgm.mp4

# 4c. 自动定位/创建 Google Drive `PHYS101-Renders` 并上传母片 + 外挂字幕（二次修订原地 update 保链接）
python3 pipeline/drive_folder.py phys101-l01 \
  --upload local/renders/phys101-l01/phys101-l01-40m-full-bgm.mp4 \
  --sidecars \
    local/renders/phys101-l01/phys101-l01-40m-full-bgm.zh.srt \
    local/renders/phys101-l01/phys101-l01-40m-full-bgm.en.srt \
    local/renders/phys101-l01/phys101-l01-40m-full-bgm.zh.vtt
```

最后推送 `feat/phys101-l01-40m-scaffold` 并创建指向 `main` 的 **OPEN PR**（保持 OPEN 等待人工最终审看确认后再合并）。

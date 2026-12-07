# 新课程快速上手指南（v6 One-Pass Gold · 4 步跑通任意学科精炼 3B1B Cinema 一次过审动画）

本仓库为 **通用多学科 3Blue1Brown 精炼 Cinema 金标课程动画流水线**，支持数学、物理、计算机、生物、经济、化学、工程、人文等任意学科、可变篇幅（10–65 分钟）与任意分幕/分镜规格（如 `4 幕 × 6 镜 = 24 镜`、`5 幕 × 8 镜 = 40 镜` 或经典 `7 幕 × 12 镜 = 84 镜`），采用 **原生多 Agent / Swarm 协作 + `VISUAL_CONSTITUTION_v3.md` 精炼 Cinema 黄金平衡 + 零 Swap 低负载原生 Skia 渲染 + 一次过审签核**，并对已合入 `main` 的 Stanford CS336 全 17 讲（`l01..l17`）保持 100% 零冲突兼容。

> 如制作 **Stanford CS229（Autumn 2018 · Andrew Ng · 中文教授 Vertex AI `Algieba`）**，请先阅读 [docs/cs229-roadmap.md](cs229-roadmap.md)。

---

## 目录与交付约定速览

| 维度 | 规范 | 示例 |
| :--- | :--- | :--- |
| **讲次标识 `<slug>`** | 小写字母/数字 + 连字符扁平前缀 `<course>-<ep>`（CS336 保留 `l01..l17`） | `cs229-l01`、`minimax-m4-p2`、`mit1806-l01`、`phys101-l01` |
| **一手原录与讲义目录** | `local/transcripts/<slug>/`（`yt-dlp` 原录）与 `local/sources/<course>/`（官方讲义/PDF，不进 Git） | `local/sources/cs229/main_notes.pdf` |
| **定稿源包目录** | `intake/<slug>/`（纯文本进 Git，**LLM 不参与文字创作**，100% 忠于一手真源） | `intake/cs229-l02/` |
| **Remotion 工程目录** | `lectures/<slug>/`（`scaffold_40m.py` 已内置 `showCaps = ANIM_BURN_SUBTITLES !== '0'`） | `lectures/cs229-l02/` |
| **音频与音色配置** | 英文默认 `Orus`；中文授课课（CS229）锁定 Vertex AI (`global`) `Algieba` (`gemini:Algieba`) + 零连字符清洗 | `--model gemini-3.8-flash-tts` |
| **字幕解耦模式** | 强制 `"subtitle_mode": "external"`（`--no-subtitles` 母片 + Vertex `--workers 3` 外挂字幕 + 1s `mov_text`） | `subtitles.py build --workers 3 --soft-mux` |
| **Google Drive 归档** | 按课程自动创建/定位 `<COURSE>-Renders`（`cs336` 固定 `CS336-Renders`），上传 `*-full-bgm.mp4` + sidecars | `CS229-Renders`、`PHYS101-Renders` |

---

## 完整 4 步实操演示（以 `phys101-l01` 或 `cs229-l02` 为例）

### 第 1 步：采集一手真源、初始化 Intake 源包并完成零编造定稿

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

- 若为课堂录像课（如 `cs229-l02`，`--source-mode transcript`），先用 `yt-dlp` 采集原录落盘 `local/transcripts/cs229-l02/` 并对照 `local/sources/cs229/main_notes.pdf` 编写 `intake/<slug>/`；**LLM 不参与文字创作**，严禁编造课堂外比喻或未核验数字。
- 在 `brief.json` 确认 `"subtitle_mode": "external"`；仅 `kind: "question"` 含 `?`/`？`；中文口播 `tts` 严禁残留技术术语 ASCII 连字符（如 `k-means`→`K均值`、`UTF-8`→`UTF 8`）。将 `"status"` 改为 `"ready"` 后运行校验：

```bash
python3 pipeline/lecture.py check phys101-l01
```

---

### 第 2 步：TTS 整幕合成、`[TTS-GLITCH-SILENCE]` 质检、Cloud STT 词钟与 L08 配乐

```bash
# 2a. 整幕连录 + STT 切分 + 永久 [TTS-GLITCH-SILENCE](>=1.40s) / Prompt-Leak / #449 边界核验
python3 pipeline/act_audio.py synth-acts phys101-l01 \
  --voice Orus --model gemini-3.8-flash-tts --backend vertex --use-stt
# （注：CS229 中文课使用锁定 Vertex AI global 音色 Algieba / gemini:Algieba 与规范 speechMetadata.style）
python3 pipeline/act_audio.py verify-boundaries phys101-l01 --verify-stt

# 2b. 同步脱敏纯帧表并生成 0.05s 精度逐词帧点表 word-timings.json（严禁本地 Whisper）
python3 pipeline/lecture.py sync-manifest phys101-l01
python3 pipeline/cloud_align.py phys101-l01 --mode stt --backend vertex

# 2c. 生成 L08 克制配方 Lyria 3 纯器乐配乐
python3 pipeline/gemini_music.py --intake intake/phys101-l01 --out local/music/phys101-l01 --backend vertex
```

---

### 第 3 步：独立 worktree 脚手架 + 原生多 Agent / Swarm 精炼 Cinema 实现

```bash
git worktree add -b feat/phys101-l01-40m-scaffold \
  local/worktrees/feat__phys101-l01-40m-scaffold origin/main

# 3a. 一键生成多幕零冲突 Remotion 脚手架（默认 showCaps = process.env.ANIM_BURN_SUBTITLES !== '0'）
python3 pipeline/scaffold_40m.py scaffold phys101-l01 \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold

# 3b. 切出全部单幕自包含简报
python3 pipeline/slice_act_brief.py phys101-l01 \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold
```

严格按 [VISUAL_CONSTITUTION_v3.md](../production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v3.md) 执行 **精炼 3B1B Cinema 黄金平衡**：
1. 高审美模型先精雕 1 幕视觉样板并抽帧定调（12 条 Hard Bans 全部 0 命中：0 PPT 标题/角标、0 顶部横幅、0 `g.glass()`、0 灰线占位框、0 `"Act N"`/`"Next:"` 报幕、0 横拼 `g.tex`、0 公式交接重叠、0 非零 `write:` 底值、0 标签裁边 `>=40px` 边距、0 字幕区侵入；同时保留 `cinema3d.ts` 3D 数学舞台、`gradRect`、克制 `glow` 与流带）；
2. 其余各幕在独立分幕 worktree（`feat/<slug>-40m-act<k>`）由原生多 Agent / Swarm 并行实现；
3. 各幕单渲抽帧到 `local/tmp/` 亲眼核验并合入 `feat/<slug>-40m-scaffold`。

---

### 第 4 步：全量门禁、零 Swap 无字幕出片、Vertex 外挂字幕、一次过审签核与 Drive 归档

```bash
export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp

# 4a. 全量确定性门禁 + 子集字体刷新
python3 pipeline/check_palette.py local/worktrees/feat__phys101-l01-40m-scaffold/lectures/phys101-l01
python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold \
  local/worktrees/feat__phys101-l01-40m-scaffold/lectures/phys101-l01
python3 -m unittest discover -s pipeline/tests
(cd local/worktrees/feat__phys101-l01-40m-scaffold/lectures/phys101-l01 && python3 scripts/rebuild-font.py && npm run typecheck && npm run check:frames)

# 4b. 宿主机零 Swap 低负载无字幕总装（systemd-run MemorySwapMax=0 + CPUWeight=15 + nice 19 + ionice -c 3）
python3 pipeline/render_host.py phys101-l01 \
  --script render:full \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold \
  --engine native --low-priority --native-workers 3 --no-subtitles

# 4c. 后置 Vertex 外挂双语字幕（--workers 3 + 重试 + 0 断档 + 跨词扫雷 + 1s mov_text）
python3 pipeline/subtitles.py build phys101-l01 \
  --worktree local/worktrees/feat__phys101-l01-40m-scaffold \
  --backend vertex --workers 3 \
  --soft-mux local/renders/phys101-l01/phys101-l01-40m-full-bgm.mp4 \
  --soft-mux-out local/renders/phys101-l01/phys101-l01-40m-full-bgm.mp4

# 4d. 完成 One-Pass Signoff（独立代码审计 + ffprobe + 1080p PNG 目视 + 终版 MP4 实耳抽听）后上传 Drive
python3 pipeline/drive_folder.py phys101-l01 \
  --upload local/renders/phys101-l01/phys101-l01-40m-full-bgm.mp4 \
  --sidecars \
    local/renders/phys101-l01/phys101-l01-40m-full-bgm.zh.srt \
    local/renders/phys101-l01/phys101-l01-40m-full-bgm.en.srt \
    local/renders/phys101-l01/phys101-l01-40m-full-bgm.zh.vtt
```

最后推送 `feat/<slug>-40m-scaffold` 并保持指向 `main` 的 **OPEN PR**（标 `stage:approved`），一次性呈报用户等待人工确认后再合并。

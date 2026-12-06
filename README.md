# cs336-lecture-animation

通用多学科 **3Blue1Brown 电影级（Cinema v3）课程与论文精讲动画生产流水线**——忠实于一手课堂原录或经典教材/论文，采用 **英文学术原声 + 解耦外挂中英双语字幕 + 画面双语锚点 + 3D/MathJax 矢量 LaTeX `Write` 书写动画**，所有源稿、帧钟与 Remotion 代码完全可复剪。

> **里程碑**：**Stanford CS336 全 17 讲（`L01–L17`，共 1,428 镜 / ~13 小时正片）已全部完成 LaTeX 升级、全系列过审并合入 `main`！** 当前流水线已全面升级至 **v5 Gold（全原生多 Agent Cinema v3 协作流，已正式弃用 Codex）**。

---

## v5 全原生多 Agent GitHub 协作流

| 角色 | 负责内容 | 规范入口 |
| :--- | :--- | :--- |
| **主控导演与审片 Agent** | 一手原录/论文全深度精编、跨学科 Vertex Gemini TTS（`Orus`）、Cloud STT `0.05s` 强制词钟对齐、Lyria 3 克制配乐、单幕简报切片（`slice_act_brief.py`）、后置外挂双语字幕与**实拍 PNG + 实耳多模态终审** | [GEMINI.md](GEMINI.md) |
| **Cinema v3 动画实现 Agent**（高审美样板定调 + `gemini-4-neon-high` 并行分幕） | 严格在独立 worktree 分支承接单幕简报，基于 Cinema v3（`cinema3d.ts`、`gradRect`、`zoomRibbon`、`glow`、分色 MathJax `g.tex` `Write`）实现 60fps 精确动画，跑通全量确定性门禁与实拍抽帧精修 | [AGENTS.md](AGENTS.md) |

详细流程与指南：[制作流程 v5](docs/production-flow.md) · [新课程快速上手指南](docs/new-course-quickstart.md) · [全库实时状态快照](PIPELINE_STATE.md) · [视觉宪法 v2](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v2.md) · [已验证镜头做法](production/cs336-lecture-animation/references/shot-study.md)。

---

## 快速开始（新课程 / 论文精讲 4 步出片）

```bash
export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp

# 1. 立项并精编一手源稿（支持任意学科、可变幕数、transcript 实录或 curated 论文/教材模式）
python3 pipeline/lecture.py new <slug> --course <course> --subject <subject> --title '<标题>' --format master --acts 7 --scenes-per-act 12
python3 pipeline/lecture.py check <slug>

# 2. 声音全链路：整幕连录 TTS + Cloud STT 0.05s 词钟锁帧 + #449 边界核验 + Lyria 3 克制配乐
python3 pipeline/act_audio.py synth-acts <slug> --voice Orus --model gemini-3.8-flash-tts --backend vertex --use-stt
python3 pipeline/act_audio.py verify-boundaries <slug> --verify-stt
python3 pipeline/lecture.py sync-manifest <slug>
python3 pipeline/cloud_align.py <slug> --mode stt --backend vertex
python3 pipeline/gemini_music.py --intake intake/<slug> --out local/music/<slug> --backend vertex

# 3. 隔离 worktree 生成脚手架 + 单幕简报切片，由原生 Cinema v3 多 Agent 并行实现与门禁校验
git worktree add -b feat/<slug>-40m-scaffold local/worktrees/feat__<slug>-40m-scaffold origin/main
python3 pipeline/scaffold_40m.py scaffold <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
python3 pipeline/slice_act_brief.py <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
python3 pipeline/check_palette.py local/worktrees/feat__<slug>-40m-scaffold/lectures/<slug>
python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold local/worktrees/feat__<slug>-40m-scaffold/lectures/<slug>

# 4. 宿主机单路原生 Skia 无字幕渲染 + 后置外挂双语字幕软封装 + Google Drive 课程目录交付
python3 pipeline/render_host.py <slug> --script render:full --worktree local/worktrees/feat__<slug>-40m-scaffold --engine native --no-subtitles
python3 pipeline/subtitles.py build <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold --backend vertex --soft-mux local/renders/<slug>/<slug>-40m-full-bgm.mp4 --soft-mux-out local/renders/<slug>/<slug>-40m-full-bgm.mp4
python3 pipeline/drive_folder.py <slug> --upload local/renders/<slug>/<slug>-40m-full-bgm.mp4 --sidecars local/renders/<slug>/<slug>-40m-full-bgm.{zh.srt,en.srt,zh.vtt}
```

---

## 已合入与进行中系列

| 系列 / 讲次 | 状态 | 入口 |
| :--- | :--- | :--- |
| **Stanford CS336 全 17 讲（`L01–L17`）** | **已全系列过审并合入 `main`** | `lectures/l01/` … `lectures/l17/` · `intake/l01/` … `intake/l17/` · `reviews/` |
| **MiniMax-M4 论文精讲（上集 §1–§5）** | **Cinema v3 7/7 幕完工 · OPEN PR `#198`** | 分支 `feat/minimax-m4-p1-40m-scaffold` · [状态快照](PIPELINE_STATE.md) |
| **历史早期归档（L12 Cairo / L15 上）** | **只读封存** | [LECTURE12.md](LECTURE12.md) · [lectures/l15-upper/](lectures/l15-upper/) |

GitHub 公共仓库与 Actions 只存放文本源稿、Remotion 代码、审片归档、时钟与金标门禁校验；API 密钥、音视频与渲染母片均留在 `local/`，绝不进入 Git。

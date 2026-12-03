# CS336 动画流水线状态快照（PIPELINE_STATE）

> 更新时间：2026-12-03 12:02 (UTC+8)

## 1. 唯一主干分支
- **唯一推荐主干**：`main`（最新合并基线：`612428c`，后续只推 `origin/main`，停止 `main` 与 `v2/gemini-codex-workflow` 双推）。

## 2. 底座防复发门禁与 L02/L03 精修 PR 状态（已全链路闭环合入 `main`）
| PR | 分支 | 状态 | 说明 / 交付 |
| :--- | :--- | :--- | :--- |
| **#111** | `chore/infra-hard-cut-guardrails` → `main` | **MERGED** | 底座防复发模板、规范与自动化门禁合入 `main`（`612428c`）：`remotion-starter` 内置 `src/hard-cuts.ts` + `check-hard-cuts.ts` + `CS336_NATIVE_WORKERS`/`nice 19` + `<=60f` 尾空窗校验；`AGENTS.md`/`GEMINI.md`/`VISUAL_CONSTITUTION_v2.md`/派单与 PR 模板永久写入三类红线；新增 `pipeline/check_guardrails.py` 接入 `lecture.py`/CI/27 单测全绿 |
| **#108** | `fix/l02-polish` → `main` | **MERGED** | L02 全片精修打磨合入 `main`（`0190755`）：`src/story.ts` + `src/hard-step.ts` 消除 208 处误判硬切卡顿（全片 **209 → 1**），修复 Act 2 s07（`09:26`）重影卡顿与 1 帧闪烁、Act 2 s05 显微镜蓝点连续平滑、Act 3 s07（`16:36`）尾句字幕延后 +1.05s 对齐、`src/data/cut.json` 84/84 零偏差同步；更新母片：`local/renders/l02/l02-40m-full.mp4`（158M）与 `l02-40m-full-bgm.mp4`（167M）（1920×1080 60fps · `162,212f` · `2703.5333s` · AV 差 `0.3ms`） |
| **#109** | `fix/l03-polish` → `main` | **MERGED** | L03 全片精修打磨合入 `main`（`b878b66`）：`src/story.ts` + `src/hard-cuts.ts` 消除 268 处误判硬切卡顿（全片 **268 → 0**，含 Act 6 s03 26→0）；核实 `00:54` 标题/字幕/音轨均为正确 `CS336` 并修 Act 1 s02 箭头顶 `y=131→144` 不再贴字；补全 Act 1 s02（`01:08`，+5.93s）与 Act 4 s12（`26:53`，+4.65s）两处尾段漏字幕；Act 7 s09 连续平滑扫描；`src/data/cut.json` 84/84 零偏差同步；更新母片：`local/renders/l03/l03-40m-full.mp4`（177M）与 `l03-40m-full-bgm.mp4`（186M）（1920×1080 60fps · `168,252f` · `2804.2000s` · AV 差 `0.0ms`） |
| **#56** | `ci/l03-gates` → `main` | **MERGED** | `.github/workflows/production-check.yml` 已补接 `lectures/l03` 7 幕门禁与 1080p 抽帧探针（`fe3e91e`），GitHub Actions 全绿 |
| **#54** | `feat/l03-40m-scaffold` → `main` | **MERGED** | L03 首版完整正片（46.74m · 7 幕 84 镜 · `168,252f`）合入 `main`（`c1255ef`） |
| **#52/#46/#47/#48/#53/#50/#49** | `feat/l03-40m-act1..7` → `feat/l03-40m-scaffold` | MERGED | L03 全部 7 幕已完成 R1/R2 审片批准并合并 |

## 3. L04 交付与 PR 状态（已完成同步精修并重渲，PR #80 暂停等人工审看）
- **总装 PR**：**PR #80**（`feat/l04-40m-scaffold` → `main`，HEAD `692458c`，**OPEN / MERGEABLE / CLEAN**，GitHub Actions `source-and-render` 2/2 全绿，**按约定暂停等待用户人工审看确认后再合入 `main`**）
- **完整正片母片（精修重渲版）**：
  - 干声正片：`local/renders/l04/l04-40m-full.mp4`（190M · 1920×1080 60fps · `172,657f` · `2877.6167s` / `47.96m` · AAC 48kHz mono · AV 差 `0.7ms`）
  - 配乐正片：`local/renders/l04/l04-40m-full-bgm.mp4`（200M · 1920×1080 60fps · `172,657f` · `2877.6167s` / `47.96m` · AAC 48kHz stereo · AV 差 `0.7ms`，4 乐章 Lyria 3 + 侧链闪避）
- **同步精修复核**：`hardSwitches` **222 → 0**（Act 3 s04 `15:31.7` 双影消除）；Act 1 s03 `t` 金箭头连续平滑（`48 → 0.845 px/f`）；5 处字幕破折号/开引号切分清零；全套门禁 + `check_guardrails.py`（**0 errors, 0 warnings**）+ `src/data/cut.json` 84/84 同步全绿。

| 幕次 | Issue / PR | 分支 | 状态 | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| **总装** | **PR #80** | `feat/l04-40m-scaffold` → `main` | **OPEN（待人工审看）** | 7 幕 84 镜同步精修交付就绪，严禁自动合入 `main` |
| **Act 1–7** | #58–#64 / **PR #65–#68,#70,#71,#79** | `feat/l04-40m-act1..7` → `feat/l04-40m-scaffold` | MERGED | 全部 7 幕审片批准并合并 |

## 4. L05 交付与 PR 状态（已完成同步精修并重渲，PR #100 暂停等人工审看）
- **总装 PR**：**PR #100**（`feat/l05-40m-scaffold` → `main`，HEAD `5d7855f`，**OPEN / MERGEABLE / CLEAN**，**按约定暂停等待用户人工审看确认后再合入 `main`**）
- **完整正片母片（精修重渲版）**：
  - 干声正片：`local/renders/l05/l05-40m-full.mp4`（182M · 1920×1080 60fps · `168,384f` · `2806.4000s` / `46.77m` · AAC 48kHz mono · AV 差 `0.0ms`）
  - 配乐正片：`local/renders/l05/l05-40m-full-bgm.mp4`（192M · 1920×1080 60fps · `168,384f` · `2806.4000s` / `46.77m` · AAC 48kHz stereo · AV 差 `0.0ms`，4 乐章 Lyria 3 + 侧链闪避）
- **同步精修复核**：`hardSwitches` **233 → 0**（Act 6 s05 16→0）；补全 Act 2 s07（`10:11–10:14`，+3.10s 片头）与 Act 2 s12（`13:26–13:32`，+5.23s 片尾）两处漏字幕（`headGaps=0, tailGaps=0`）；Act 3 `transpose.ts` 与 Act 6 `matmul.ts` 离散跳格改连续滑移（峰值 `0.960 / 0.628 px/f`）；全套门禁 + `check_guardrails.py`（**0 errors, 0 warnings**）+ `src/data/cut.json` 84/84 同步全绿。

| 幕次 | Issue / PR | 分支 | 状态 | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| **总装** | **PR #100** | `feat/l05-40m-scaffold` → `main` | **OPEN（待人工审看）** | 7 幕 84 镜同步精修交付就绪，严禁自动合入 `main` |
| **Act 1–7** | #72–#78 / **PR #82–#85,#94–#96** | `feat/l05-40m-act1..7` → `feat/l05-40m-scaffold` | MERGED | 全部 7 幕审片批准并合并（6 幕 R1 一次过审 + Act 4 R2 过审） |

## 5. L06 交付与 PR 状态（已完成同步精修并重渲，PR #106 暂停等人工审看）
- **总装 PR**：**PR #106**（`feat/l06-40m-scaffold` → `main`，HEAD `03bd590`，**OPEN / MERGEABLE / CLEAN**，GitHub Actions `source-and-render` 2/2 全绿，**按约定暂停等待用户人工审看确认后再合入 `main`**）
- **完整正片母片（精修重渲版）**：
  - 干声正片：`local/renders/l06/l06-40m-full.mp4`（162M · 1920×1080 60fps · `164,105f` · `2735.0833s` / `45.58m` · AAC 48kHz mono · AV 差 `0.3ms`）
  - 配乐正片：`local/renders/l06/l06-40m-full-bgm.mp4`（172M · 1920×1080 60fps · `164,105f` · `2735.0833s` / `45.58m` · AAC 48kHz stereo · AV 差 `0.3ms`，4 乐章 Lyria 3 + 侧链闪避）
- **同步精修复核**：`hardSwitches` **214 → 0**（Act 3 s12 `19:21.2` 方块双影消除，Act 5 s07 13→0）；补全 Act 3 s01（`13:30–13:35`，+4.48s 片尾）漏字幕（`tailGaps=0`）；Act 3 `fusion.ts` GELU 探针去 `Math.round` 量化改为 784/784 帧连续推进（峰值 `1.135 px/f`）；全套门禁 + `check_guardrails.py`（**0 errors, 0 warnings**）+ `src/data/cut.json` 84/84 同步全绿。

| 幕次 | Issue / PR | 分支 | 状态 | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| **总装** | **PR #106** | `feat/l06-40m-scaffold` → `main` | **OPEN（待人工审看）** | 7 幕 84 镜同步精修交付就绪，严禁自动合入 `main` |
| **Act 1** | #86 / **PR #97** | `feat/l06-40m-act1` → `feat/l06-40m-scaffold` | MERGED | R1 一次过审批准并合并（22944f / 382.40s） |
| **Act 2** | #87 / **PR #98** | `feat/l06-40m-act2` → `feat/l06-40m-scaffold` | MERGED | R1 一次过审批准并合并（23893f / 398.22s） |
| **Act 3** | #88 / **PR #99** | `feat/l06-40m-act3` → `feat/l06-40m-scaffold` | MERGED | R1 一次过审批准并合并（24193f / 403.22s） |
| **Act 4** | #89 / **PR #102** | `feat/l06-40m-act4` → `feat/l06-40m-scaffold` | MERGED | R1 一次过审批准并合并（22964f / 382.73s） |
| **Act 5** | #90 / **PR #103** | `feat/l06-40m-act5` → `feat/l06-40m-scaffold` | MERGED | R1 一次过审批准并合并（23504f / 391.73s，零纸卡暗底琉璃） |
| **Act 6** | #91 / **PR #104** | `feat/l06-40m-act6` → `feat/l06-40m-scaffold` | MERGED | R1 一次过审批准并合并（22151f / 369.18s） |
| **Act 7** | #92 / **PR #105** | `feat/l06-40m-act7` → `feat/l06-40m-scaffold` | MERGED | R1→R2 审片批准并合并（24456f / 407.60s，修复 s12 过渡叠字） |

## 6. 本地 Worktree 状态
- 主仓：`cs336-lecture-animation` (`main`)
- L02 / L03 及精修热修 worktree（`fix__l02-polish`、`fix__l03-polish`）：**已全部清理**。
- L04 本地 worktree：`local/worktrees/feat__l04-40m-scaffold` 及 `feat__l04-40m-act1..7`（暂保留至 PR #80 人工审看合并后再统一清理）。
- L05 本地 worktree：`local/worktrees/feat__l05-40m-scaffold` 及 `feat__l05-40m-act1..7`（暂保留至 PR #100 人工审看合并后再统一清理）。
- L06 本地 worktree：`local/worktrees/feat__l06-40m-scaffold` 及 `feat__l06-40m-act1..7`（暂保留至 PR #106 人工审看合并后再统一清理）。

## 7. 底层运行硬约束（详见 `docs/codex-cloud-setup.md`）
- **Codex Cloud 暂缓自动路由**：`.env` **禁止写入 `CODEX_CLOUD_ENV`**（新版 CaaS 环境 `asenvcfg_...`/`ccarenv_...` 受上游 `openai/codex #50182/#56995` 影响，当前 CLI 无法识别）。
- **本地编码控并发与省额模型（已恢复白班低负载档位）**：显式传 `--local --model gpt-6.2-astra --effort max`，常规白班上限 `codex_workers <= 2`。
- **严禁本地 Whisper / ASR**：逐词节拍直读已入库的 `intake/<id>/word-timings.json`（或零模型 `pipeline/cloud_align.py --mode energy`）。
- **单路轻载渲染（已恢复白班低负载档位）**：所有正式渲染强制经 `pipeline/render_host.py`（内置 `/tmp/cs336-host-render.lock` 全局 `flock` 互斥锁）+ `nice 19 / ionice -c 3`，白班固定 `--native-workers 3`，严禁多路渲染并发。

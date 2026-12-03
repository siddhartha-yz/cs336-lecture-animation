# CS336 动画流水线状态快照（PIPELINE_STATE）

> 更新时间：2026-12-03 09:55 (UTC+8)

## 1. 唯一主干分支
- **唯一推荐主干**：`main`（最新合并基线：`b878b66`，后续只推 `origin/main`，停止 `main` 与 `v2/gemini-codex-workflow` 双推）。

## 2. L02 & L03 交付与精修 PR 状态（已全链路闭环合入 `main`）
| PR | 分支 | 状态 | 说明 / 交付 |
| :--- | :--- | :--- | :--- |
| **#108** | `fix/l02-polish` → `main` | **MERGED** | L02 全片精修打磨合入 `main`（`0190755`）：`src/story.ts` + `src/hard-step.ts` 消除 208 处误判硬切卡顿（全片 **209 → 1**），修复 Act 2 s07（`09:26`）重影卡顿与 1 帧闪烁、Act 2 s05 显微镜蓝点连续平滑、Act 3 s07（`16:36`）尾句字幕延后 +1.05s 对齐、`src/data/cut.json` 84/84 零偏差同步；更新母片：`local/renders/l02/l02-40m-full.mp4`（158M）与 `l02-40m-full-bgm.mp4`（167M）（1920×1080 60fps · `162,212f` · `2703.5333s` · AV 差 `0.3ms`） |
| **#109** | `fix/l03-polish` → `main` | **MERGED** | L03 全片精修打磨合入 `main`（`b878b66`）：`src/story.ts` + `src/hard-cuts.ts` 消除 268 处误判硬切卡顿（全片 **268 → 0**，含 Act 6 s03 26→0）；核实 `00:54` 标题/字幕/音轨均为正确 `CS336` 并修 Act 1 s02 箭头顶 `y=131→144` 不再贴字；补全 Act 1 s02（`01:08`，+5.93s）与 Act 4 s12（`26:53`，+4.65s）两处尾段漏字幕；Act 7 s09 连续平滑扫描；`src/data/cut.json` 84/84 零偏差同步；更新母片：`local/renders/l03/l03-40m-full.mp4`（177M）与 `l03-40m-full-bgm.mp4`（186M）（1920×1080 60fps · `168,252f` · `2804.2000s` · AV 差 `0.0ms`） |
| **#56** | `ci/l03-gates` → `main` | **MERGED** | `.github/workflows/production-check.yml` 已补接 `lectures/l03` 7 幕门禁与 1080p 抽帧探针（`fe3e91e`），GitHub Actions 全绿 |
| **#54** | `feat/l03-40m-scaffold` → `main` | **MERGED** | L03 首版完整正片（46.74m · 7 幕 84 镜 · `168,252f`）合入 `main`（`c1255ef`） |
| **#52/#46/#47/#48/#53/#50/#49** | `feat/l03-40m-act1..7` → `feat/l03-40m-scaffold` | MERGED | L03 全部 7 幕已完成 R1/R2 审片批准并合并 |

## 3. L04 交付与 PR 状态（全片已交付，PR #80 暂停等人工审看）
- **总装 PR**：**PR #80**（`feat/l04-40m-scaffold` → `main`，HEAD `a9b3221`，**OPEN / MERGEABLE / CLEAN**，**按约定暂停等待用户人工审看确认后再合入 `main`**）
- **完整正片母片**：
  - 干声正片：`local/renders/l04/l04-40m-full.mp4`（192 MB · 1920×1080 60fps · `172657f` · `2877.617s` / `47.96m` · AAC 48kHz mono）
  - 配乐正片：`local/renders/l04/l04-40m-full-bgm.mp4`（202 MB · 1920×1080 60fps · `172657f` · `2877.617s` / `47.96m` · AAC 48kHz stereo，4 乐章 Lyria 3 + 侧链闪避）
- **整片复核**：全套门禁（仓卫生、`unittest` 26/26、`check-all`、`check_palette`、`typecheck`、`check:frames` 84 镜、`src/data/cut.json` 84/84 精确对齐与 0 断词）及双母片 `ffprobe` + 抽帧全绿。

| 幕次 | Issue / PR | 分支 | 状态 | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| **总装** | **PR #80** | `feat/l04-40m-scaffold` → `main` | **OPEN（待人工审看）** | 7 幕 84 镜全片合片交付就绪，严禁自动合入 `main` |
| **Act 1–7** | #58–#64 / **PR #65–#68,#70,#71,#79** | `feat/l04-40m-act1..7` → `feat/l04-40m-scaffold` | MERGED | 全部 7 幕审片批准并合并 |

## 4. L05 交付与 PR 状态（全片已交付，PR #100 暂停等人工审看）
- **总装 PR**：**PR #100**（`feat/l05-40m-scaffold` → `main`，HEAD `ec3deef`，**OPEN / MERGEABLE / CLEAN**，**按约定暂停等待用户人工审看确认后再合入 `main`**；99 文件严格限定 `intake/l05/` & `lectures/l05/`）
- **完整正片母片**：
  - 干声正片：`local/renders/l05/l05-40m-full.mp4`（192 MB / 183 MiB · 1920×1080 60fps · `168384f` · `2806.400s` / `46.77m` · AAC 48kHz mono · AV 差 `0.0ms`）
  - 配乐正片：`local/renders/l05/l05-40m-full-bgm.mp4`（202 MB / 193 MiB · 1920×1080 60fps · `168384f` · `2806.400s` / `46.77m` · AAC 48kHz stereo · AV 差 `0.0ms`，4 乐章 Lyria 3 + 侧链闪避）
- **整片复核**：全套门禁（仓卫生、`unittest` 26/26、`check-all`、`check_palette` 5 工程、`typecheck`、`check:frames` 84 镜、`src/data/cut.json` 84/84 精确对齐与 0 断词、6 处纸卡间距 `>= 335.55s`）及双母片 `ffprobe` + 3 抽帧全绿。

| 幕次 | Issue / PR | 分支 | 状态 | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| **总装** | **PR #100** | `feat/l05-40m-scaffold` → `main` | **OPEN（待人工审看）** | 7 幕 84 镜全片合片交付就绪，严禁自动合入 `main` |
| **Act 1–7** | #72–#78 / **PR #82–#85,#94–#96** | `feat/l05-40m-act1..7` → `feat/l05-40m-scaffold` | MERGED | 全部 7 幕审片批准并合并（6 幕 R1 一次过审 + Act 4 R2 过审） |

## 5. L06 交付与 PR 状态（全片已交付，PR #106 暂停等人工审看）
- **总装 PR**：**PR #106**（`feat/l06-40m-scaffold` → `main`，HEAD `9dadaea`，**OPEN / MERGEABLE / CLEAN**，GitHub Actions `source-and-render` 2/2 全绿，**按约定暂停等待用户人工审看确认后再合入 `main`**；96 文件严格限定 `intake/l06/` & `lectures/l06/`）
- **完整正片母片**：
  - 干声正片：`local/renders/l06/l06-40m-full.mp4`（171 MB / 163 MiB · 1920×1080 60fps · `164105f` · `2735.083s` / `45.58m` · AAC 48kHz mono · AV 差 `0.3ms`）
  - 配乐正片：`local/renders/l06/l06-40m-full-bgm.mp4`（181 MB / 172 MiB · 1920×1080 60fps · `164105f` · `2735.083s` / `45.58m` · AAC 48kHz stereo · AV 差 `0.3ms`，4 乐章 Lyria 3 + 侧链闪避）
- **整片复核**：全套门禁（仓卫生、`unittest` 26/26、`check-all`、`check_palette` 5 工程、`typecheck`、`check:frames` 84 镜、`src/data/cut.json` 84/84 精确对齐与 0 断词、5 处纸卡间距 `>= 397.98s`、Act 5 暗底琉璃合规）及双母片 `ffprobe` + 3 抽帧全绿。

| 幕次 | Issue / PR | 分支 | 状态 | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| **总装** | **PR #106** | `feat/l06-40m-scaffold` → `main` | **OPEN（待人工审看）** | 7 幕 84 镜全片合片交付就绪，严禁自动合入 `main` |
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

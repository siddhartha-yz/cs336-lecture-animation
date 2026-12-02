# CS336 动画流水线状态快照（PIPELINE_STATE）

> 更新时间：2026-12-03 04:21 (UTC+8)

## 1. 唯一主干分支
- **唯一推荐主干**：`main`（最新合并基线：`9f19ca2`，后续只推 `origin/main`，停止 `main` 与 `v2/gemini-codex-workflow` 双推）。

## 2. L03 交付与 PR 状态（已全链路闭环合入 `main`）
| PR | 分支 | 状态 | 说明 / 交付 |
| :--- | :--- | :--- | :--- |
| **#56** | `ci/l03-gates` → `main` | **MERGED** | `.github/workflows/production-check.yml` 已补接 `lectures/l03` 7 幕门禁与 1080p 抽帧探针（`fe3e91e`），GitHub Actions 全绿 |
| **#54** | `feat/l03-40m-scaffold` → `main` | **MERGED** | L03 完整正片（46.74m · 7 幕 84 镜 · 168252 帧）已全套门禁复核并合入 `main`（`c1255ef`）；母片：`local/renders/l03/l03-40m-full.mp4`（178 MB）与 `l03-40m-full-bgm.mp4`（187 MB） |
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
| **Act 1** | #58 / **PR #65** | `feat/l04-40m-act1` → `feat/l04-40m-scaffold` | MERGED | R1→R2 审片批准并合并（24662f / 411.03s） |
| **Act 2** | #59 / **PR #66** | `feat/l04-40m-act2` → `feat/l04-40m-scaffold` | MERGED | R1→R2 审片批准并合并（24693f / 411.55s） |
| **Act 3** | #60 / **PR #67** | `feat/l04-40m-act3` → `feat/l04-40m-scaffold` | MERGED | R1→R2 审片批准并合并（23557f / 392.62s） |
| **Act 4** | #61 / **PR #68** | `feat/l04-40m-act4` → `feat/l04-40m-scaffold` | MERGED | R1→R2 审片批准并合并（25204f / 420.07s） |
| **Act 5** | #62 / **PR #70** | `feat/l04-40m-act5` → `feat/l04-40m-scaffold` | MERGED | R1 一次过审批准并合并（25790f / 429.83s） |
| **Act 6** | #63 / **PR #71** | `feat/l04-40m-act6` → `feat/l04-40m-scaffold` | MERGED | R1 一次过审批准并合并（23749f / 395.82s） |
| **Act 7** | #64 / **PR #79** | `feat/l04-40m-act7` → `feat/l04-40m-scaffold` | MERGED | R1 一次过审批准并合并（25002f / 416.70s） |

## 4. L05 生产进展（4/7 幕已合入总装分支）
- **总装分支**：`feat/l05-40m-scaffold`（HEAD `3648108`，46.77m · 7 幕 84 镜 · `168384f` @ 60fps，合入后全套门禁全绿；全部 7 幕合并合片后开最终 PR 并**暂停待人工审看，严禁自动合入 `main`**）。

| 幕次 | Issue / PR | 分支 | 状态 | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| **Act 1** | #72 / **PR #82** | `feat/l05-40m-act1` → `feat/l05-40m-scaffold` | MERGED | R1 一次过审批准并合并（24733f / 412.22s） |
| **Act 2** | #73 / **PR #84** | `feat/l05-40m-act2` → `feat/l05-40m-scaffold` | MERGED | R1 一次过审批准并合并（23992f / 399.87s） |
| **Act 3** | #74 / **PR #83** | `feat/l05-40m-act3` → `feat/l05-40m-scaffold` | MERGED | R1 一次过审批准并合并（24489f / 408.15s） |
| **Act 4** | #75 / **PR #85** | `feat/l05-40m-act4` → `feat/l05-40m-scaffold` | MERGED | R1→R2 审片批准并合并（24817f / 413.62s，修复 s01 右侧标签间距至 45–85px） |
| **Act 5** | #76 | `feat/l05-40m-act5` → `feat/l05-40m-scaffold` | IN PROGRESS | `@prod-l05` 生产中 |
| **Act 6** | #77 | `feat/l05-40m-act6` → `feat/l05-40m-scaffold` | IN PROGRESS | `@prod-l05` 生产中 |
| **Act 7** | #78 | `feat/l05-40m-act7` → `feat/l05-40m-scaffold` | IN PROGRESS | `@prod-l05` 生产中 |

## 5. L06 生产进展（并行启动）
- `@prod` 已按授权启动 L06 并行生产（目录与分支与 L04/L05 完全隔离：`intake/l06/`、`lectures/l06/`、`local/worktrees/feat__l06-40m-*`），正在解包音频定轨并搭建 `feat/l06-40m-scaffold` 脚手架。

## 6. 本地 Worktree 状态
- 主仓：`cs336-lecture-animation` (`main`)
- L03 本地 worktree：**已全部清理**（`feat__l03-40m-scaffold`、`feat__l03-40m-act1..act7` 及 `infra__ci-l03-gates` 均已清理完毕）。
- L04 本地 worktree：`local/worktrees/feat__l04-40m-scaffold` 及 `feat__l04-40m-act1..7`（暂保留至 PR #80 人工审看合并后再统一清理）。
- L05 本地 worktree：`local/worktrees/feat__l05-40m-scaffold` 及 `feat__l05-40m-act1..7`（`@prod-l05` 生产中）。
- L06 本地 worktree：`local/worktrees/feat__l06-40m-*`（`@prod` 建脚手架与生产中）。

## 7. 底层运行硬约束（详见 `docs/codex-cloud-setup.md`）
- **Codex Cloud 暂缓自动路由**：`.env` **禁止写入 `CODEX_CLOUD_ENV`**（新版 CaaS 环境 `asenvcfg_...`/`ccarenv_...` 受上游 `openai/codex #50182/#56995` 影响，当前 CLI 无法识别）。
- **本地编码控并发与省额模型**：显式传 `--local --model gpt-6.2-astra --effort max`，常规上限 `codex_workers = 2`（夜间经用户批准在可用内存 `>= 4096 MiB` 前提下临时放宽至 `3`）。
- **严禁本地 Whisper / ASR**：逐词节拍直读已入库的 `intake/<id>/word-timings.json`（或零模型 `pipeline/cloud_align.py --mode energy`）。
- **单路轻载渲染**：所有正式渲染强制经 `pipeline/render_host.py`（内置 `/tmp/cs336-host-render.lock` 全局 `flock` 互斥锁）+ `nice 19 / ionice -c 3`，常规 `--native-workers 3`（夜间经用户批准临时放宽至 `8`），严禁多路渲染并发。
